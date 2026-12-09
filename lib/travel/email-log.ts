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

export type ResendQuotaSummary = {
  tierName: string;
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

export const RESEND_FREE_DAILY_LIMIT = 100;
export const RESEND_FREE_MONTHLY_LIMIT = 3000;

function makeLogId() {
  return `eml_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`;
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

export async function getResendQuotaSummary(db: EmailLogDb): Promise<ResendQuotaSummary> {
  const now = new Date();
  const todayUtc = now.toISOString().slice(0, 10); // YYYY-MM-DD
  const monthUtc = now.toISOString().slice(0, 7); // YYYY-MM
  const sevenDaysAgo = new Date(now.getTime() - 6 * 86_400_000).toISOString().slice(0, 10);

  let dailyBroadcast = 0;
  let dailyTransactional = 0;
  let dailyFailed = 0;
  let monthlyBroadcast = 0;
  let monthlyTransactional = 0;
  let monthlyFailed = 0;

  const dayMap = new Map<string, { broadcast: number; transactional: number }>();
  for (let i = 6; i >= 0; i--) {
    const d = new Date(now.getTime() - i * 86_400_000).toISOString().slice(0, 10);
    dayMap.set(d, { broadcast: 0, transactional: 0 });
  }

  try {
    const [dailyRows, monthlyRows, trendRows] = await Promise.all([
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
    ]);

    for (const r of dailyRows.results) {
      const n = Number(r.cnt) || 0;
      if (r.status === "sent") {
        if (r.source === "broadcast") dailyBroadcast += n;
        else dailyTransactional += n;
      } else {
        dailyFailed += n;
      }
    }

    for (const r of monthlyRows.results) {
      const n = Number(r.cnt) || 0;
      if (r.status === "sent") {
        if (r.source === "broadcast") monthlyBroadcast += n;
        else monthlyTransactional += n;
      } else {
        monthlyFailed += n;
      }
    }

    for (const r of trendRows.results) {
      const bucket = dayMap.get(r.day);
      if (!bucket) continue;
      const n = Number(r.cnt) || 0;
      if (r.source === "broadcast") bucket.broadcast += n;
      else bucket.transactional += n;
    }
  } catch {
    // Table may not exist before migration; return clean zeros
  }

  const dailyUsed = dailyBroadcast + dailyTransactional;
  const monthlyUsed = monthlyBroadcast + monthlyTransactional;

  return {
    tierName: "Resend Free Tier",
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
