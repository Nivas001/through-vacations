export type EmailLogDb = {
  prepare(query: string): {
    bind(...values: unknown[]): {
      all<T = Record<string, unknown>>(): Promise<{ results: T[] }>;
      first<T = Record<string, unknown>>(): Promise<T | null>;
      run(): Promise<{ meta?: { changes?: number } }>;
    };
    all<T = Record<string, unknown>>(): Promise<{ results: T[] }>;
    first<T = Record<string, unknown>>(): Promise<T | null>;
  };
};

export type EmailLogEntry = {
  source: "broadcast" | "transactional";
  category: string;
  recipientEmail: string;
  subject: string;
  broadcastId?: string | null;
  status: "sent" | "failed";
  resendId?: string | null;
  errorMessage?: string | null;
};

export type ResendQuotaSource = "resend_api" | "resend_headers" | "local_log";

export type ResendQuotaSummary = {
  tierName: string;
  source: ResendQuotaSource;
  syncedAt: string | null;
  syncNote?: string | null;
  dailyLimit: number;
  monthlyLimit: number;
  dailyUsed: number;
  dailyBroadcast: number;
  dailyTransactional: number;
  dailyFailed: number;
  dailyRemaining: number;
  monthlyUsed: number;
  monthlyBroadcast: number;
  monthlyTransactional: number;
  monthlyFailed: number;
  monthlyRemaining: number;
  dailyResetAt: string;
  monthlyResetAt: string;
  recent7d: { day: string; broadcast: number; transactional: number; total: number }[];
};

type ResendQuotaSnapshot = {
  dailyUsed?: number;
  dailyDayUtc?: string;
  monthlyUsed?: number;
  monthlyMonthUtc?: string;
  updatedAt: string;
};

type ResendListedEmail = {
  id?: string;
  to?: string[] | string | null;
  cc?: string[] | string | null;
  bcc?: string[] | string | null;
  created_at?: string;
  last_event?: string | null;
};

export const RESEND_FREE_DAILY_LIMIT = 100;
export const RESEND_FREE_MONTHLY_LIMIT = 3000;
const RESEND_QUOTA_SNAPSHOT_KEY = "resend_quota_snapshot";

function makeLogId() {
  return `eml_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`;
}

function parseQuotaHeader(headers: Headers | null | undefined, name: string): number | null {
  if (!headers) return null;
  const raw = headers.get(name);
  if (!raw) return null;
  const parsed = Number.parseInt(raw.trim(), 10);
  return Number.isFinite(parsed) && parsed >= 0 ? parsed : null;
}

/**
 * Persists Resend's official `x-resend-daily-quota` and `x-resend-monthly-quota`
 * response headers into `travel_site_store` whenever an API call completes.
 * Never throws so email delivery paths remain resilient.
 */
export async function recordResendQuotaHeaders(
  db: EmailLogDb | undefined | null,
  headers: Headers | null | undefined,
): Promise<void> {
  if (!db || !headers) return;
  const daily = parseQuotaHeader(headers, "x-resend-daily-quota");
  const monthly = parseQuotaHeader(headers, "x-resend-monthly-quota");
  if (daily === null && monthly === null) return;

  const now = new Date();
  const todayUtc = now.toISOString().slice(0, 10);
  const monthUtc = now.toISOString().slice(0, 7);

  try {
    const existingRow = await db
      .prepare("SELECT value FROM travel_site_store WHERE key = ?")
      .bind(RESEND_QUOTA_SNAPSHOT_KEY)
      .first<{ value: string }>();

    let existing: ResendQuotaSnapshot | null = null;
    if (existingRow?.value) {
      try {
        existing = JSON.parse(existingRow.value) as ResendQuotaSnapshot;
      } catch {
        existing = null;
      }
    }

    const next: ResendQuotaSnapshot = {
      dailyUsed:
        daily !== null
          ? daily
          : existing?.dailyDayUtc === todayUtc
            ? existing.dailyUsed
            : undefined,
      dailyDayUtc: daily !== null ? todayUtc : existing?.dailyDayUtc,
      monthlyUsed:
        monthly !== null
          ? monthly
          : existing?.monthlyMonthUtc === monthUtc
            ? existing.monthlyUsed
            : undefined,
      monthlyMonthUtc: monthly !== null ? monthUtc : existing?.monthlyMonthUtc,
      updatedAt: now.toISOString(),
    };

    await db
      .prepare(
        `INSERT INTO travel_site_store (key, value, updated_at)
         VALUES (?, ?, ?)
         ON CONFLICT(key) DO UPDATE SET value = excluded.value, updated_at = excluded.updated_at`,
      )
      .bind(RESEND_QUOTA_SNAPSHOT_KEY, JSON.stringify(next), now.toISOString())
      .run();
  } catch {
    // Non-fatal telemetry
  }
}

/**
 * Records one or more Resend delivery attempts into D1 `travel_email_log`.
 * Never throws so email delivery paths remain resilient even if logging fails.
 */
export async function recordEmailLogs(db: EmailLogDb | undefined | null, entries: EmailLogEntry[]): Promise<void> {
  if (!db || entries.length === 0) return;
  const nowIso = new Date().toISOString().replace("T", " ").slice(0, 19);

  for (const entry of entries) {
    try {
      await db
        .prepare(
          `INSERT INTO travel_email_log
            (id, source, category, recipient_email, subject, broadcast_id, status, resend_id, error_message, created_at)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        )
        .bind(
          makeLogId(),
          entry.source,
          entry.category.slice(0, 48),
          entry.recipientEmail.trim().toLowerCase().slice(0, 200),
          entry.subject.slice(0, 180),
          entry.broadcastId ?? null,
          entry.status,
          entry.resendId ? entry.resendId.slice(0, 120) : null,
          entry.errorMessage ? entry.errorMessage.slice(0, 240) : null,
          nowIso,
        )
        .run();
    } catch {
      // Ignore if migration hasn't run yet or transient D1 error
    }
  }
}

function nextUtcMidnightIso(now: Date): string {
  const next = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate() + 1, 0, 0, 0));
  return next.toISOString();
}

function nextUtcMonthIso(now: Date): string {
  const next = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() + 1, 1, 0, 0, 0));
  return next.toISOString();
}

function countRecipients(field: string[] | string | null | undefined): number {
  if (!field) return 0;
  if (Array.isArray(field)) return field.filter((v) => typeof v === "string" && v.trim().length > 0).length;
  return field.trim().length > 0 ? 1 : 0;
}

function parseResendUtcDate(raw: string | undefined): Date | null {
  if (!raw) return null;
  // Resend returns PostgreSQL-style UTC timestamps like "2026-12-09 17:20:00.123456+00"
  // which V8 rejects unless "+00" is normalized to "+00:00" and space to "T".
  let s = raw.trim();
  if (!s) return null;
  s = s.replace(" ", "T");
  if (/[+-]\d{2}$/.test(s)) s += ":00";
  else if (/[+-]\d{4}$/.test(s)) s = s.replace(/([+-]\d{2})(\d{2})$/, "$1:$2");
  else if (!/(Z|[+-]\d{2}:\d{2})$/i.test(s)) s += "Z";
  const d = new Date(s);
  return Number.isNaN(d.getTime()) ? null : d;
}

type LiveResendResult =
  | {
      ok: true;
      dailyUsed: number;
      dailyBroadcast: number;
      dailyTransactional: number;
      monthlyUsed: number;
      monthlyBroadcast: number;
      monthlyTransactional: number;
      dayMap: Map<string, { broadcast: number; transactional: number }>;
      headerDaily: number | null;
      headerMonthly: number | null;
    }
  | {
      ok: false;
      restricted: boolean;
      error: string;
    };

async function fetchLiveResendUsage(
  apiKey: string,
  todayUtc: string,
  monthUtc: string,
  sevenDaysAgo: string,
  broadcastResendIds: Set<string>,
  now: Date,
): Promise<LiveResendResult> {
  const monthStart = `${monthUtc}-01`;
  const cutoffDay = sevenDaysAgo < monthStart ? sevenDaysAgo : monthStart;

  const dayMap = new Map<string, { broadcast: number; transactional: number }>();
  for (let i = 6; i >= 0; i--) {
    const d = new Date(now.getTime() - i * 86_400_000).toISOString().slice(0, 10);
    dayMap.set(d, { broadcast: 0, transactional: 0 });
  }

  let dailyUsed = 0;
  let dailyBroadcast = 0;
  let dailyTransactional = 0;
  let monthlyUsed = 0;
  let monthlyBroadcast = 0;
  let monthlyTransactional = 0;
  let headerDaily: number | null = null;
  let headerMonthly: number | null = null;

  let afterCursor: string | null = null;
  const seenIds = new Set<string>();
  const MAX_PAGES = 35; // Up to 3,500 emails (covers Free Tier 3,000/mo + buffer)

  for (let page = 0; page < MAX_PAGES; page++) {
    const url = new URL("https://api.resend.com/emails");
    url.searchParams.set("limit", "100");
    if (afterCursor) url.searchParams.set("after", afterCursor);

    let res: Response;
    try {
      res = await fetch(url.toString(), {
        method: "GET",
        headers: {
          Authorization: `Bearer ${apiKey}`,
          "User-Agent": "through-vacations/1.0",
        },
        signal: AbortSignal.timeout(8000),
      });
    } catch (err) {
      if (page > 0) break;
      return {
        ok: false,
        restricted: false,
        error: err instanceof Error ? err.message : "Network error reaching Resend API",
      };
    }

    const hDaily = parseQuotaHeader(res.headers, "x-resend-daily-quota");
    const hMonthly = parseQuotaHeader(res.headers, "x-resend-monthly-quota");
    if (hDaily !== null) headerDaily = hDaily;
    if (hMonthly !== null) headerMonthly = hMonthly;

    if (!res.ok) {
      if (page > 0) break; // Return partial count if rate-limited mid-pagination
      const bodyText = await res.text().catch(() => "");
      const restricted =
        res.status === 401 ||
        res.status === 403 ||
        bodyText.toLowerCase().includes("restricted_api_key");
      return {
        ok: false,
        restricted,
        error: `HTTP ${res.status}`,
      };
    }

    const payload = (await res.json().catch(() => null)) as {
      data?: ResendListedEmail[];
      has_more?: boolean;
    } | null;

    const rows = Array.isArray(payload?.data) ? payload.data : [];
    if (rows.length === 0) break;

    let oldestDayOnPage: string | null = null;
    let lastIdOnPage: string | null = null;

    for (const email of rows) {
      const id = typeof email.id === "string" ? email.id : "";
      if (id) {
        if (seenIds.has(id)) continue;
        seenIds.add(id);
        lastIdOnPage = id;
      }

      const created = parseResendUtcDate(email.created_at);
      if (!created) continue;

      const emailDay = created.toISOString().slice(0, 10);
      const emailMonth = emailDay.slice(0, 7);
      oldestDayOnPage = emailDay;

      // Resend counts every To/CC/BCC recipient toward sending quota
      const weight = Math.max(
        1,
        countRecipients(email.to) + countRecipients(email.cc) + countRecipients(email.bcc),
      );
      const isBroadcast = Boolean(id && broadcastResendIds.has(id));

      if (emailDay === todayUtc) {
        dailyUsed += weight;
        if (isBroadcast) dailyBroadcast += weight;
        else dailyTransactional += weight;
      }

      if (emailMonth === monthUtc) {
        monthlyUsed += weight;
        if (isBroadcast) monthlyBroadcast += weight;
        else monthlyTransactional += weight;
      }

      const bucket = dayMap.get(emailDay);
      if (bucket) {
        if (isBroadcast) bucket.broadcast += weight;
        else bucket.transactional += weight;
      }
    }

    if (!payload?.has_more || !lastIdOnPage) break;
    if (oldestDayOnPage && oldestDayOnPage < cutoffDay) break;
    afterCursor = lastIdOnPage;
  }

  return {
    ok: true,
    dailyUsed,
    dailyBroadcast,
    dailyTransactional,
    monthlyUsed,
    monthlyBroadcast,
    monthlyTransactional,
    dayMap,
    headerDaily,
    headerMonthly,
  };
}

export async function getResendQuotaSummary(
  db: EmailLogDb,
  apiKey?: string | null,
): Promise<ResendQuotaSummary> {
  const now = new Date();
  const todayUtc = now.toISOString().slice(0, 10); // YYYY-MM-DD
  const monthUtc = now.toISOString().slice(0, 7); // YYYY-MM
  const sevenDaysAgo = new Date(now.getTime() - 6 * 86_400_000).toISOString().slice(0, 10);

  let localDailyBroadcast = 0;
  let localDailyTransactional = 0;
  let dailyFailed = 0;
  let localMonthlyBroadcast = 0;
  let localMonthlyTransactional = 0;
  let monthlyFailed = 0;
  const broadcastResendIds = new Set<string>();
  let snapshot: ResendQuotaSnapshot | null = null;

  const localDayMap = new Map<string, { broadcast: number; transactional: number }>();
  for (let i = 6; i >= 0; i--) {
    const d = new Date(now.getTime() - i * 86_400_000).toISOString().slice(0, 10);
    localDayMap.set(d, { broadcast: 0, transactional: 0 });
  }

  try {
    const [dailyRows, monthlyRows, trendRows, broadcastIdRows, snapshotRow] = await Promise.all([
      db
        .prepare(
          `SELECT source, status, COUNT(*) AS cnt
           FROM travel_email_log
           WHERE substr(created_at, 1, 10) = ?
           GROUP BY source, status`,
        )
        .bind(todayUtc)
        .all<{ source: string; status: string; cnt: number }>(),
      db
        .prepare(
          `SELECT source, status, COUNT(*) AS cnt
           FROM travel_email_log
           WHERE substr(created_at, 1, 7) = ?
           GROUP BY source, status`,
        )
        .bind(monthUtc)
        .all<{ source: string; status: string; cnt: number }>(),
      db
        .prepare(
          `SELECT substr(created_at, 1, 10) AS day, source, COUNT(*) AS cnt
           FROM travel_email_log
           WHERE status = 'sent' AND substr(created_at, 1, 10) >= ?
           GROUP BY day, source
           ORDER BY day ASC`,
        )
        .bind(sevenDaysAgo)
        .all<{ day: string; source: string; cnt: number }>(),
      db
        .prepare(
          `SELECT resend_id
           FROM travel_email_log
           WHERE source = 'broadcast' AND resend_id IS NOT NULL AND substr(created_at, 1, 7) >= ?`,
        )
        .bind(sevenDaysAgo.slice(0, 7) < monthUtc ? sevenDaysAgo.slice(0, 7) : monthUtc)
        .all<{ resend_id: string }>(),
      db
        .prepare("SELECT value FROM travel_site_store WHERE key = ?")
        .bind(RESEND_QUOTA_SNAPSHOT_KEY)
        .first<{ value: string }>()
        .catch(() => null),
    ]);

    for (const r of dailyRows.results) {
      const n = Number(r.cnt) || 0;
      if (r.status === "sent") {
        if (r.source === "broadcast") localDailyBroadcast += n;
        else localDailyTransactional += n;
      } else {
        dailyFailed += n;
      }
    }

    for (const r of monthlyRows.results) {
      const n = Number(r.cnt) || 0;
      if (r.status === "sent") {
        if (r.source === "broadcast") localMonthlyBroadcast += n;
        else localMonthlyTransactional += n;
      } else {
        monthlyFailed += n;
      }
    }

    for (const r of trendRows.results) {
      const bucket = localDayMap.get(r.day);
      if (!bucket) continue;
      const n = Number(r.cnt) || 0;
      if (r.source === "broadcast") bucket.broadcast += n;
      else bucket.transactional += n;
    }

    for (const r of broadcastIdRows.results) {
      if (r.resend_id) broadcastResendIds.add(r.resend_id);
    }

    if (snapshotRow?.value) {
      try {
        snapshot = JSON.parse(snapshotRow.value) as ResendQuotaSnapshot;
      } catch {
        snapshot = null;
      }
    }
  } catch {
    // Table may not exist before migration; return clean zeros
  }

  const snapshotDaily =
    snapshot && snapshot.dailyDayUtc === todayUtc && typeof snapshot.dailyUsed === "number"
      ? snapshot.dailyUsed
      : null;
  const snapshotMonthly =
    snapshot && snapshot.monthlyMonthUtc === monthUtc && typeof snapshot.monthlyUsed === "number"
      ? snapshot.monthlyUsed
      : null;

  let source: ResendQuotaSource = "local_log";
  let syncedAt: string | null = null;
  let syncNote: string | null = null;

  let dailyUsed = localDailyBroadcast + localDailyTransactional;
  let dailyBroadcast = localDailyBroadcast;
  let dailyTransactional = localDailyTransactional;
  let monthlyUsed = localMonthlyBroadcast + localMonthlyTransactional;
  let monthlyBroadcast = localMonthlyBroadcast;
  let monthlyTransactional = localMonthlyTransactional;
  let dayMap = localDayMap;

  const trimmedKey = apiKey?.trim();
  if (trimmedKey) {
    const live = await fetchLiveResendUsage(
      trimmedKey,
      todayUtc,
      monthUtc,
      sevenDaysAgo,
      broadcastResendIds,
      now,
    );

    if (live.ok) {
      source = "resend_api";
      syncedAt = now.toISOString();
      dayMap = live.dayMap;

      dailyUsed = Math.max(live.dailyUsed, live.headerDaily ?? 0, snapshotDaily ?? 0);
      dailyBroadcast = Math.min(live.dailyBroadcast, dailyUsed);
      dailyTransactional = Math.max(0, dailyUsed - dailyBroadcast);

      monthlyUsed = Math.max(live.monthlyUsed, live.headerMonthly ?? 0, snapshotMonthly ?? 0);
      monthlyBroadcast = Math.min(live.monthlyBroadcast, monthlyUsed);
      monthlyTransactional = Math.max(0, monthlyUsed - monthlyBroadcast);
    } else {
      if (live.restricted) {
        syncNote =
          "Resend API key is sending-only (cannot list sent emails). Use a Full Access Resend API key for live historical usage sync.";
      }
      if (snapshotDaily !== null || snapshotMonthly !== null) {
        source = "resend_headers";
        syncedAt = snapshot?.updatedAt ?? null;
        if (snapshotDaily !== null) {
          dailyUsed = Math.max(dailyUsed, snapshotDaily);
          dailyTransactional = Math.max(0, dailyUsed - dailyBroadcast);
        }
        if (snapshotMonthly !== null) {
          monthlyUsed = Math.max(monthlyUsed, snapshotMonthly);
          monthlyTransactional = Math.max(0, monthlyUsed - monthlyBroadcast);
        }
      }
    }
  } else if (snapshotDaily !== null || snapshotMonthly !== null) {
    source = "resend_headers";
    syncedAt = snapshot?.updatedAt ?? null;
    if (snapshotDaily !== null) {
      dailyUsed = Math.max(dailyUsed, snapshotDaily);
      dailyTransactional = Math.max(0, dailyUsed - dailyBroadcast);
    }
    if (snapshotMonthly !== null) {
      monthlyUsed = Math.max(monthlyUsed, snapshotMonthly);
      monthlyTransactional = Math.max(0, monthlyUsed - monthlyBroadcast);
    }
  }

  return {
    tierName: "Resend Free Tier",
    source,
    syncedAt,
    syncNote,
    dailyLimit: RESEND_FREE_DAILY_LIMIT,
    monthlyLimit: RESEND_FREE_MONTHLY_LIMIT,
    dailyUsed,
    dailyBroadcast,
    dailyTransactional,
    dailyFailed,
    dailyRemaining: Math.max(0, RESEND_FREE_DAILY_LIMIT - dailyUsed),
    monthlyUsed,
    monthlyBroadcast,
    monthlyTransactional,
    monthlyFailed,
    monthlyRemaining: Math.max(0, RESEND_FREE_MONTHLY_LIMIT - monthlyUsed),
    dailyResetAt: nextUtcMidnightIso(now),
    monthlyResetAt: nextUtcMonthIso(now),
    recent7d: Array.from(dayMap.entries()).map(([day, v]) => ({
      day,
      broadcast: v.broadcast,
      transactional: v.transactional,
      total: v.broadcast + v.transactional,
    })),
  };
}
