import { COMPANY, siteUrl } from "../site";
import { recordEmailLogs, recordResendQuotaHeaders, type EmailLogDb } from "./email-log";
import { buildBroadcastEmail, type BroadcastDesign } from "./email-templates";
import { hmacUnsubscribeHex } from "./unsubscribe-hmac";

export type BroadcastDb = EmailLogDb & {
  batch?(statements: unknown[]): Promise<unknown[]>;
};

export type BroadcastWorkerEnv = {
  TRAVEL_DB?: BroadcastDb;
  RESEND_API_KEY?: string;
  RESEND_FROM?: string;
  BETTER_AUTH_SECRET?: string;
};

export type AudienceKind = "users" | "departure" | "subscribers" | "custom";

export type BroadcastStatus = "draft" | "scheduled" | "sending" | "sent" | "partial" | "failed" | "cancelled";

export type BroadcastRecipient = {
  email: string;
  name: string;
  meta?: string;
  status?: string;
  seats?: number;
  createdAt?: string;
  groupName?: string;
  source?: string;
};

export type BroadcastCampaign = {
  id: string;
  subject: string;
  headline: string;
  badgeText: string;
  message: string;
  ctaLabel: string;
  ctaUrl: string;
  highlightLabel: string;
  highlightValue: string;
  highlightNote: string;
  design: BroadcastDesign | null;
  audienceKind: AudienceKind;
  audienceLabel: string;
  departureId: string | null;
  includeHeld: boolean;
  selectedRecipients: BroadcastRecipient[] | null;
  /** People the team unticked. null on emails saved before this was recorded. */
  excludedEmails: string[] | null;
  recipientCount: number;
  sentCount: number;
  failedCount: number;
  status: BroadcastStatus;
  scheduledFor: string | null;
  sentAt: string | null;
  sentBy: string;
  createdAt: string;
  updatedAt: string;
};

export const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function firstNameOrFallback(name?: string | null): string {
  const cleaned = (name || "").trim();
  if (!cleaned) return "Traveller";
  const first = cleaned.split(/\s+/)[0] || "Traveller";
  return first.slice(0, 40);
}

export function personalizeText(template: string, name?: string | null): string {
  const firstName = firstNameOrFallback(name);
  return template.replace(/\{\{\s*name\s*\}\}/gi, firstName);
}

function statusPriority(status: string): number {
  switch (status) {
    case "paid":
      return 4;
    case "confirmed":
      return 3;
    case "completed":
      return 2;
    case "held":
      return 1;
    default:
      return 0;
  }
}

export function formatPackageSlug(slug: string): string {
  return slug
    .split("-")
    .filter(Boolean)
    .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
    .join(" ");
}

export async function ensureSubscriberColumns(db: BroadcastDb) {
  await db.prepare("ALTER TABLE travel_subscribers ADD COLUMN name TEXT NOT NULL DEFAULT ''").bind().run().catch(() => {});
  await db.prepare("ALTER TABLE travel_subscribers ADD COLUMN group_name TEXT NOT NULL DEFAULT ''").bind().run().catch(() => {});
  await db.prepare("ALTER TABLE travel_subscribers ADD COLUMN source TEXT NOT NULL DEFAULT 'website'").bind().run().catch(() => {});
}

export async function resolveAudienceRecipients(
  db: BroadcastDb,
  audienceKind: AudienceKind,
  options?: {
    departureId?: string;
    includeHeld?: boolean;
    customRecipients?: BroadcastRecipient[];
    subscriberGroup?: string;
    subscriberGroups?: string[];
  },
): Promise<{ recipients: BroadcastRecipient[]; label: string }> {
  if (audienceKind === "custom") {
    const map = new Map<string, BroadcastRecipient>();
    for (const item of options?.customRecipients ?? []) {
      const email = (item.email || "").trim().toLowerCase();
      if (!EMAIL_RE.test(email)) continue;
      if (!map.has(email)) {
        map.set(email, {
          email,
          name: (item.name || "").trim(),
          meta: item.meta || "Custom pick",
        });
      }
    }
    return {
      recipients: Array.from(map.values()),
      label: `Custom Pick (${map.size})`,
    };
  }

  if (audienceKind === "users") {
    const { results } = await db
      .prepare(
        `SELECT name, email, role, created_at
         FROM user
         ORDER BY created_at DESC
         LIMIT 5000`,
      )
      .all<{ name: string; email: string; role: string; created_at: number | string }>()
      .catch(() => ({ results: [] as { name: string; email: string; role: string; created_at: number | string }[] }));

    const map = new Map<string, BroadcastRecipient>();
    for (const row of results) {
      const email = (row.email || "").trim().toLowerCase();
      if (!EMAIL_RE.test(email) || map.has(email)) continue;
      const joinedIso =
        typeof row.created_at === "number"
          ? new Date(row.created_at > 1e12 ? row.created_at : row.created_at * 1000).toISOString().slice(0, 10)
          : String(row.created_at || "").slice(0, 10);
      map.set(email, {
        email,
        name: (row.name || "").trim(),
        meta: row.role === "admin" ? "Admin" : "Registered Member",
        status: row.role || "traveler",
        createdAt: joinedIso,
      });
    }
    return { recipients: Array.from(map.values()), label: "All Registered Users" };
  }

  if (audienceKind === "subscribers") {
    await ensureSubscriberColumns(db);
    const groupFilters = Array.from(
      new Set(
        [...(options?.subscriberGroups ?? []), ...(options?.subscriberGroup ? [options.subscriberGroup] : [])]
          .map((g) => g.trim())
          .filter(Boolean),
      ),
    );
    const [subRes, userRes] = await Promise.all([
      (groupFilters.length > 0
        ? db
            .prepare(
              `SELECT email, name, group_name, source, created_at
               FROM travel_subscribers
               WHERE LOWER(TRIM(group_name)) IN (${groupFilters.map(() => "LOWER(?)").join(", ")})
               ORDER BY created_at DESC
               LIMIT 5000`,
            )
            .bind(...groupFilters)
            .all<{ email: string; name?: string; group_name?: string; source?: string; created_at: string }>()
        : db
            .prepare(
              `SELECT email, name, group_name, source, created_at
               FROM travel_subscribers
               ORDER BY created_at DESC
               LIMIT 5000`,
            )
            .all<{ email: string; name?: string; group_name?: string; source?: string; created_at: string }>()
      ).catch(() => ({
        results: [] as { email: string; name?: string; group_name?: string; source?: string; created_at: string }[],
      })),
      db
        .prepare("SELECT email, name FROM user LIMIT 5000")
        .all<{ email: string; name: string }>()
        .catch(() => ({ results: [] as { email: string; name: string }[] })),
    ]);

    const nameByEmail = new Map<string, string>();
    for (const u of userRes.results) {
      const e = (u.email || "").trim().toLowerCase();
      if (e && u.name) nameByEmail.set(e, u.name.trim());
    }

    const map = new Map<string, BroadcastRecipient>();
    for (const row of subRes.results) {
      const email = (row.email || "").trim().toLowerCase();
      if (!EMAIL_RE.test(email) || map.has(email)) continue;
      const groupName = (row.group_name || "").trim();
      const source = (row.source || "website").trim();
      const name = (row.name || "").trim() || nameByEmail.get(email) || "";
      map.set(email, {
        email,
        name,
        meta: groupName || "Newsletter Subscriber",
        status: "subscribed",
        createdAt: (row.created_at || "").slice(0, 10),
        groupName,
        source,
      });
    }
    const label =
      groupFilters.length === 0
        ? "Newsletter & Contact Lists"
        : groupFilters.length === 1
          ? `Category: ${groupFilters[0]}`
          : `Categories (${groupFilters.length}): ${groupFilters.slice(0, 2).join(", ")}${groupFilters.length > 2 ? ` +${groupFilters.length - 2}` : ""}`;
    return {
      recipients: Array.from(map.values()),
      label,
    };
  }

  // audienceKind === "departure" (Stranger Trip Group)
  const departureId = (options?.departureId || "").trim();
  if (!departureId) {
    return { recipients: [], label: "Stranger Trip Group" };
  }

  const allowedStatuses = options?.includeHeld
    ? ["confirmed", "paid", "completed", "held"]
    : ["confirmed", "paid", "completed"];

  const placeholders = allowedStatuses.map(() => "?").join(", ");
  const { results } = await db
    .prepare(
      `SELECT r.email, r.status, r.party_size, r.created_at, r.details, u.name AS user_name, u.email AS user_email
       FROM travel_requests r
       LEFT JOIN user u ON u.id = r.traveler_id
       WHERE r.kind = 'booking'
         AND r.departure_id = ?
         AND r.status IN (${placeholders})
       ORDER BY r.created_at DESC
       LIMIT 500`,
    )
    .bind(departureId, ...allowedStatuses)
    .all<{
      email: string;
      status: string;
      party_size: number;
      created_at: string;
      details: string;
      user_name: string | null;
      user_email: string | null;
    }>()
    .catch(() => ({
      results: [] as {
        email: string;
        status: string;
        party_size: number;
        created_at: string;
        details: string;
        user_name: string | null;
        user_email: string | null;
      }[],
    }));

  const map = new Map<string, BroadcastRecipient>();
  for (const row of results) {
    let parsed: {
      email?: string;
      name?: string;
      lead?: { email?: string; name?: string };
      customer?: { email?: string; name?: string };
    } = {};
    try {
      parsed = JSON.parse(row.details) as typeof parsed;
    } catch {
      // ignore malformed JSON
    }
    const email = (
      row.email ||
      parsed.lead?.email ||
      parsed.email ||
      parsed.customer?.email ||
      row.user_email ||
      ""
    )
      .trim()
      .toLowerCase();
    if (!EMAIL_RE.test(email)) continue;

    const name = (parsed.lead?.name || parsed.name || parsed.customer?.name || row.user_name || "").trim();
    const seats = Math.max(1, Number(row.party_size) || 1);
    const existing = map.get(email);
    if (!existing || statusPriority(row.status) > statusPriority(existing.status || "")) {
      map.set(email, {
        email,
        name: name || existing?.name || "",
        status: row.status,
        seats: (existing?.seats ?? 0) + seats,
        meta: `${row.status.toUpperCase()} · ${seats} seat${seats > 1 ? "s" : ""}`,
        createdAt: (row.created_at || "").slice(0, 10),
      });
    } else if (existing) {
      existing.seats = (existing.seats ?? 0) + seats;
      existing.meta = `${(existing.status || row.status).toUpperCase()} · ${existing.seats} seat${existing.seats > 1 ? "s" : ""}`;
    }
  }

  const depRow = await db
    .prepare("SELECT package_slug, start_date FROM travel_departures WHERE id = ?")
    .bind(departureId)
    .first<{ package_slug: string; start_date: string }>()
    .catch(() => null);

  const label = depRow
    ? `Stranger Trip: ${formatPackageSlug(depRow.package_slug)} (${depRow.start_date})`
    : `Stranger Trip (${departureId})`;

  return { recipients: Array.from(map.values()), label };
}

/**
 * The people an email was saved for, less anyone who has unsubscribed since.
 * null means no list was ever saved (very old rows); an empty list means nobody, never "everyone".
 */
export async function savedRecipients(
  db: BroadcastDb,
  audienceKind: AudienceKind,
  json: string | null,
): Promise<BroadcastRecipient[] | null> {
  if (!json) return null;
  let saved: unknown;
  try {
    saved = JSON.parse(json);
  } catch {
    return null;
  }
  if (!Array.isArray(saved)) return null;
  const valid = (saved as BroadcastRecipient[]).filter((r) => EMAIL_RE.test((r.email || "").trim().toLowerCase()));
  if (audienceKind !== "subscribers" || valid.length === 0) return valid;
  // Unsubscribing removes the contact, so whoever is no longer on the list must not be emailed.
  const { results } = await db.prepare("SELECT LOWER(TRIM(email)) AS email FROM travel_subscribers").all<{ email: string }>();
  const current = new Set(results.map((r) => r.email));
  return valid.filter((r) => current.has(r.email.trim().toLowerCase()));
}

export type DispatchBroadcastInput = {
  id: string;
  audienceKind: AudienceKind;
  subject: string;
  badgeText: string;
  headline: string;
  message: string;
  highlightLabel?: string;
  highlightValue?: string;
  highlightNote?: string;
  ctaLabel?: string;
  ctaUrl?: string;
  design?: BroadcastDesign;
  recipients: BroadcastRecipient[];
};

export async function dispatchBroadcastBatch(
  db: BroadcastDb,
  config: { apiKey: string; from: string; signingSecret?: string | null },
  input: DispatchBroadcastInput,
): Promise<{ sentCount: number; failedCount: number; status: BroadcastStatus }> {
  let sentCount = 0;
  let failedCount = 0;
  const CHUNK_SIZE = 50;

  for (let i = 0; i < input.recipients.length; i += CHUNK_SIZE) {
    if (i > 0) {
      // Respect Resend's 2 req/sec rate limit across multi-chunk bulk sends
      await new Promise((resolve) => setTimeout(resolve, 550));
    }
    const chunk = input.recipients.slice(i, i + CHUNK_SIZE);
    const prepared = await Promise.all(
      chunk.map(async (recipient) => {
        let unsubUrl: string | undefined;
        // Hand-picked people are marketing too, so they can also opt out. Trip and account emails are not.
        if (["subscribers", "custom"].includes(input.audienceKind) && config.signingSecret) {
          const sig = await hmacUnsubscribeHex(config.signingSecret, recipient.email);
          unsubUrl = `${siteUrl}/api/broadcasts/unsubscribe?email=${encodeURIComponent(recipient.email)}&sig=${sig}`;
        }

        const personalizedSubject = personalizeText(input.subject, recipient.name);
        const personalizedHeadline = personalizeText(input.headline, recipient.name);
        const personalizedMessage = personalizeText(input.message, recipient.name);
        const personalizedHighlightNote = input.highlightNote
          ? personalizeText(input.highlightNote, recipient.name)
          : undefined;

        const personalizedDesign: BroadcastDesign | undefined = input.design
          ? {
              ...input.design,
              preheader: input.design.preheader ? personalizeText(input.design.preheader, recipient.name) : undefined,
              heroCaption: input.design.heroCaption ? personalizeText(input.design.heroCaption, recipient.name) : undefined,
              whatsappMessage: input.design.whatsappMessage
                ? personalizeText(input.design.whatsappMessage, recipient.name)
                : undefined,
            }
          : undefined;

        const built = buildBroadcastEmail({
          subject: personalizedSubject,
          badgeText: input.badgeText,
          headline: personalizedHeadline,
          message: personalizedMessage,
          highlightLabel: input.highlightLabel || undefined,
          highlightValue: input.highlightValue || undefined,
          highlightNote: personalizedHighlightNote,
          ctaLabel: input.ctaLabel || undefined,
          ctaUrl: input.ctaUrl || undefined,
          unsubscribeUrl: unsubUrl,
          design: personalizedDesign,
        });

        return {
          recipient,
          subject: built.subject,
          payload: {
            from: config.from,
            to: [recipient.email],
            reply_to: COMPANY.emails.general,
            subject: built.subject,
            html: built.html,
          },
        };
      }),
    );

    try {
      const res = await fetch("https://api.resend.com/emails/batch", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${config.apiKey}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify(prepared.map((p) => p.payload)),
      });

      await recordResendQuotaHeaders(db, res.headers);
      if (res.ok) {
        const body = (await res.json().catch(() => null)) as { data?: { id?: string }[] } | null;
        const ids = body?.data ?? [];
        sentCount += chunk.length;
        await recordEmailLogs(
          db,
          prepared.map((p, idx) => ({
            source: "broadcast",
            category: `broadcast_${input.audienceKind}`,
            recipientEmail: p.recipient.email,
            subject: p.subject,
            broadcastId: input.id,
            status: "sent",
            resendId: ids[idx]?.id ?? null,
          })),
        );
      } else {
        const errText = await res.text().catch(() => "");
        failedCount += chunk.length;
        await recordEmailLogs(
          db,
          prepared.map((p) => ({
            source: "broadcast",
            category: `broadcast_${input.audienceKind}`,
            recipientEmail: p.recipient.email,
            subject: p.subject,
            broadcastId: input.id,
            status: "failed",
            errorMessage: `HTTP ${res.status}: ${errText.slice(0, 160)}`,
          })),
        );
      }
    } catch (err) {
      failedCount += chunk.length;
      const errMsg = err instanceof Error ? err.message : "Network error";
      await recordEmailLogs(
        db,
        prepared.map((p) => ({
          source: "broadcast",
          category: `broadcast_${input.audienceKind}`,
          recipientEmail: p.recipient.email,
          subject: p.subject,
          broadcastId: input.id,
          status: "failed",
          errorMessage: errMsg.slice(0, 160),
        })),
      );
    }
  }

  const finalStatus: BroadcastStatus =
    sentCount > 0 && failedCount === 0
      ? "sent"
      : sentCount > 0 && failedCount > 0
        ? "partial"
        : "failed";

  return { sentCount, failedCount, status: finalStatus };
}

type DueScheduledRow = {
  id: string;
  subject: string;
  headline: string;
  badge_text: string;
  message: string;
  cta_label: string;
  cta_url: string;
  highlight_label: string;
  highlight_value: string;
  highlight_note: string;
  design_json?: string | null;
  audience_kind: string;
  departure_id: string | null;
  include_held: number;
  selected_recipients_json: string | null;
};

/**
 * Runs on Cloudflare Cron (every 15 mins) to dispatch any due scheduled broadcasts.
 */
export async function processScheduledBroadcasts(env: BroadcastWorkerEnv): Promise<{
  checked: number;
  dispatched: number;
  sentEmails: number;
  failedEmails: number;
}> {
  const db = env.TRAVEL_DB;
  const apiKey = env.RESEND_API_KEY || (typeof process !== "undefined" ? process.env.RESEND_API_KEY : undefined);
  if (!db || !apiKey) {
    return { checked: 0, dispatched: 0, sentEmails: 0, failedEmails: 0 };
  }

  const from =
    env.RESEND_FROM ||
    (typeof process !== "undefined" ? process.env.RESEND_FROM : undefined) ||
    `${COMPANY.brand} <${COMPANY.emails.general}>`;
  const signingSecret =
    env.BETTER_AUTH_SECRET || (typeof process !== "undefined" ? process.env.BETTER_AUTH_SECRET : undefined) || null;

  const { results } = await db
    .prepare(
      `SELECT id, subject, headline, badge_text, message, cta_label, cta_url,
              highlight_label, highlight_value, highlight_note, design_json,
              audience_kind, departure_id, include_held, selected_recipients_json
       FROM travel_broadcasts
       WHERE status = 'scheduled'
         AND scheduled_for IS NOT NULL
         AND unixepoch(scheduled_for) <= unixepoch('now')
       ORDER BY scheduled_for ASC
       LIMIT 10`,
    )
    .all<DueScheduledRow>()
    .catch(() => ({ results: [] as DueScheduledRow[] }));

  let dispatched = 0;
  let sentEmails = 0;
  let failedEmails = 0;

  for (const row of results) {
    // Atomic claim so overlapping cron ticks never double-send
    const claim = await db
      .prepare(
        `UPDATE travel_broadcasts
         SET status = 'sending', updated_at = datetime('now')
         WHERE id = ? AND status = 'scheduled'`,
      )
      .bind(row.id)
      .run()
      .catch(() => ({ meta: { changes: 0 } }));

    if (!claim.meta?.changes) continue;

    const audienceKind = (
      ["users", "departure", "subscribers", "custom"].includes(row.audience_kind)
        ? row.audience_kind
        : "subscribers"
    ) as AudienceKind;

    let recipients: BroadcastRecipient[];
    try {
      recipients =
        (await savedRecipients(db, audienceKind, row.selected_recipients_json)) ??
        (
          await resolveAudienceRecipients(db, audienceKind, {
            departureId: row.departure_id || undefined,
            includeHeld: Boolean(row.include_held),
          })
        ).recipients;
    } catch {
      // The list could not be read, so leave the email scheduled for the next run.
      await db.prepare("UPDATE travel_broadcasts SET status = 'scheduled' WHERE id = ? AND status = 'sending'").bind(row.id).run().catch(() => {});
      continue;
    }

    if (recipients.length === 0) {
      await db
        .prepare(
          `UPDATE travel_broadcasts
           SET status = 'failed', recipient_count = 0, sent_count = 0, failed_count = 0, updated_at = datetime('now')
           WHERE id = ?`,
        )
        .bind(row.id)
        .run()
        .catch(() => {});
      continue;
    }

    let parsedDesign: BroadcastDesign | undefined;
    if (row.design_json) {
      try {
        parsedDesign = JSON.parse(row.design_json) as BroadcastDesign;
      } catch {
        parsedDesign = undefined;
      }
    }

    const result = await dispatchBroadcastBatch(
      db,
      { apiKey, from, signingSecret },
      {
        id: row.id,
        audienceKind,
        subject: row.subject,
        badgeText: row.badge_text ?? "",
        headline: row.headline,
        message: row.message,
        highlightLabel: row.highlight_label || undefined,
        highlightValue: row.highlight_value || undefined,
        highlightNote: row.highlight_note || undefined,
        ctaLabel: row.cta_label || undefined,
        ctaUrl: row.cta_url || undefined,
        design: parsedDesign,
        recipients,
      },
    );

    const nowIso = new Date().toISOString();
    await db
      .prepare(
        `UPDATE travel_broadcasts
         SET status = ?, recipient_count = ?, sent_count = ?, failed_count = ?, sent_at = ?, updated_at = datetime('now')
         WHERE id = ?`,
      )
      .bind(result.status, recipients.length, result.sentCount, result.failedCount, nowIso, row.id)
      .run()
      .catch(() => {});

    dispatched += 1;
    sentEmails += result.sentCount;
    failedEmails += result.failedCount;
  }

  return { checked: results.length, dispatched, sentEmails, failedEmails };
}
