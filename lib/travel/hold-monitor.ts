import { COMPANY, siteDefaults, siteUrl } from "../site";

export type HoldMonitorDb = {
  prepare(query: string): {
    bind(...values: unknown[]): {
      all<T = Record<string, unknown>>(): Promise<{ results: T[] }>;
      run(): Promise<{ meta: { changes: number } }>;
    };
    all<T = Record<string, unknown>>(): Promise<{ results: T[] }>;
  };
};

export type HoldMonitorEnv = {
  TRAVEL_DB?: HoldMonitorDb;
  RESEND_API_KEY?: string;
  RESEND_FROM?: string;
  DESK_NOTIFY_EMAIL?: string;
};

type HeldRow = {
  reference: string;
  party_size: number;
  created_at: string;
  details: string;
  hold_alert_sent_at: string | null;
};

export type ExpiredHoldItem = {
  reference: string;
  packageTitle: string;
  startDate: string;
  seats: number;
  customerName: string;
  customerPhone: string;
  customerEmail: string;
  holdExpiresAt: string;
  hoursOverdue: number;
};

export type HoldCheckResult = {
  checkedAt: string;
  totalHeld: number;
  expiredCount: number;
  alertedCount: number;
  emailSent: boolean;
  expired: ExpiredHoldItem[];
};

function esc(value: string) {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

/**
 * Inspects D1 for expired `status = 'held'` stranger/group trip seat holds and emails
 * a digest to the Puducherry admin desk via Resend. Safe to run from both Cloudflare
 * scheduled() cron triggers and on-demand admin checks.
 */
export async function runExpiredHoldCheck(
  env: HoldMonitorEnv,
  options?: { forceEmail?: boolean },
): Promise<HoldCheckResult> {
  const checkedAt = new Date().toISOString();
  const nowMs = Date.now();
  const db = env.TRAVEL_DB;
  if (!db) {
    return { checkedAt, totalHeld: 0, expiredCount: 0, alertedCount: 0, emailSent: false, expired: [] };
  }

  const { results } = await db
    .prepare(
      `SELECT r.reference, r.party_size, r.created_at, r.details, m.hold_alert_sent_at
       FROM travel_requests r
       LEFT JOIN travel_request_meta m ON m.reference = r.reference
       WHERE r.kind = 'booking' AND r.status = 'held'
       ORDER BY r.created_at ASC
       LIMIT 200`,
    )
    .all<HeldRow>();

  const expired: ExpiredHoldItem[] = [];
  const toAlert: ExpiredHoldItem[] = [];

  for (const row of results) {
    let parsed: {
      packageTitle?: string;
      startDate?: string;
      holdExpiresAt?: string;
      lead?: { name?: string; phone?: string; email?: string };
    } = {};
    try {
      parsed = JSON.parse(row.details) as typeof parsed;
    } catch {
      continue;
    }

    const fallbackExpiryMs = new Date(row.created_at).getTime() + 48 * 3_600_000;
    const expiryIso = parsed.holdExpiresAt || new Date(fallbackExpiryMs).toISOString();
    const expiryMs = new Date(expiryIso).getTime();
    if (!Number.isFinite(expiryMs) || expiryMs >= nowMs) continue;

    const item: ExpiredHoldItem = {
      reference: row.reference,
      packageTitle: parsed.packageTitle || "Upcoming Event",
      startDate: parsed.startDate || "",
      seats: Math.max(1, Number(row.party_size) || 1),
      customerName: parsed.lead?.name || "Traveller",
      customerPhone: parsed.lead?.phone || "",
      customerEmail: parsed.lead?.email || "",
      holdExpiresAt: expiryIso,
      hoursOverdue: Math.max(1, Math.round((nowMs - expiryMs) / 3_600_000)),
    };
    expired.push(item);

    // Avoid re-alerting the same expired hold within 24 hours unless forceEmail is set
    const lastAlertMs = row.hold_alert_sent_at ? new Date(row.hold_alert_sent_at).getTime() : 0;
    const shouldAlert = options?.forceEmail || !lastAlertMs || nowMs - lastAlertMs >= 24 * 3_600_000;
    if (shouldAlert) toAlert.push(item);
  }

  let emailSent = false;
  const apiKey = env.RESEND_API_KEY || (typeof process !== "undefined" ? process.env.RESEND_API_KEY : undefined);

  if (toAlert.length > 0 && apiKey) {
    const from = env.RESEND_FROM || (typeof process !== "undefined" ? process.env.RESEND_FROM : undefined) || `${COMPANY.brand} <${COMPANY.emails.general}>`;
    const deskTo = env.DESK_NOTIFY_EMAIL || (typeof process !== "undefined" ? process.env.DESK_NOTIFY_EMAIL : undefined) || COMPANY.emails.general;

    const rowsHtml = toAlert
      .map((item) => {
        const cleanPhone = item.customerPhone.replace(/\D/g, "");
        const waHref = cleanPhone
          ? `https://wa.me/${cleanPhone.length === 10 ? `91${cleanPhone}` : cleanPhone}?text=${encodeURIComponent(
              `Hi ${item.customerName}, checking in from Through Vacations regarding your blocked seats (${item.seats}) for ${item.packageTitle} (Ref: ${item.reference}). Let us know if you'd like to confirm!`,
            )}`
          : "";
        return `
          <tr>
            <td style="padding:10px;border-bottom:1px solid #e5e7eb;font-family:monospace;font-size:12px"><strong>${esc(item.reference)}</strong></td>
            <td style="padding:10px;border-bottom:1px solid #e5e7eb;font-size:13px"><strong>${esc(item.packageTitle)}</strong><br/><span style="color:#6b7280">${esc(item.startDate)} · ${item.seats} seat${item.seats > 1 ? "s" : ""}</span></td>
            <td style="padding:10px;border-bottom:1px solid #e5e7eb;font-size:13px">${esc(item.customerName)}<br/><span style="color:#6b7280">${esc(item.customerPhone)}</span></td>
            <td style="padding:10px;border-bottom:1px solid #e5e7eb;font-size:12px;color:#b91c1c;font-weight:700">${item.hoursOverdue}h overdue</td>
            <td style="padding:10px;border-bottom:1px solid #e5e7eb;font-size:12px">${waHref ? `<a href="${waHref}" style="color:#15803d;font-weight:700;text-decoration:none">WhatsApp</a>` : "—"}</td>
          </tr>`;
      })
      .join("");

    const html = `
      <div style="font-family:system-ui,-apple-system,sans-serif;max-width:640px;margin:0 auto;padding:24px;color:#111827">
        <p style="font-size:11px;font-weight:700;letter-spacing:.16em;text-transform:uppercase;color:#b91c1c;margin:0">Through Vacations · Seat Hold Alert</p>
        <h2 style="margin:8px 0 12px;font-size:22px">${toAlert.length} expired seat hold${toAlert.length > 1 ? "s" : ""} need follow-up</h2>
        <p style="margin:0 0 16px;line-height:1.5;color:#4b5563">
          These customers blocked seats on upcoming events past their hold window without confirmation. Follow up on WhatsApp or release the seats in the Admin Travel Desk so other travellers can book them.
        </p>
        <table style="width:100%;border-collapse:collapse;margin:0 0 20px">
          <thead>
            <tr style="background:#f9fafb;text-align:left;font-size:11px;text-transform:uppercase;color:#6b7280">
              <th style="padding:8px 10px">Ref</th>
              <th style="padding:8px 10px">Event</th>
              <th style="padding:8px 10px">Customer</th>
              <th style="padding:8px 10px">Overdue</th>
              <th style="padding:8px 10px">Action</th>
            </tr>
          </thead>
          <tbody>${rowsHtml}</tbody>
        </table>
        <p style="margin:0"><a href="${siteUrl}/admin/website" style="display:inline-block;background:#1e4be6;color:#fff;padding:10px 18px;border-radius:8px;text-decoration:none;font-weight:700">Open Admin Travel Desk</a></p>
        <hr style="border:none;border-top:1px solid #e5e7eb;margin:24px 0" />
        <p style="font-size:12px;color:#6b7280;margin:0">${COMPANY.brand} · ${siteDefaults.phone}</p>
      </div>
    `;

    try {
      const res = await fetch("https://api.resend.com/emails", {
        method: "POST",
        headers: { Authorization: `Bearer ${apiKey}`, "Content-Type": "application/json" },
        body: JSON.stringify({
          from,
          to: [deskTo],
          subject: `[ACTION NEEDED] ${toAlert.length} expired seat hold${toAlert.length > 1 ? "s" : ""} — Through Vacations`,
          html,
        }),
      });
      if (res.ok) {
        emailSent = true;
        for (const item of toAlert) {
          await db
            .prepare(
              `INSERT INTO travel_request_meta (reference, hold_alert_sent_at, updated_at)
               VALUES (?, ?, ?)
               ON CONFLICT(reference) DO UPDATE SET hold_alert_sent_at = excluded.hold_alert_sent_at, updated_at = excluded.updated_at`,
            )
            .bind(item.reference, checkedAt, checkedAt)
            .run()
            .catch(() => {});
        }
      } else {
        const body = await res.text().catch(() => "");
        console.error("Expired hold digest email failed", { status: res.status, body });
      }
    } catch (cause) {
      console.error("Expired hold digest error", cause);
    }
  } else if (toAlert.length > 0) {
    console.info(JSON.stringify({ event: "expired_holds_detected", count: toAlert.length, emailConfigured: false }));
  }

  // Automatically cancel all expired unpaid holds so seats return to availability
  await db
    .prepare(
      `UPDATE travel_requests
       SET status = 'cancelled'
       WHERE kind = 'booking'
         AND status = 'held'
         AND unixepoch(COALESCE(json_extract(details, '$.holdExpiresAt'), datetime(created_at, '+48 hours'))) < unixepoch('now')`,
    )
    .bind()
    .run()
    .catch(() => {});

  return {
    checkedAt,
    totalHeld: results.length,
    expiredCount: expired.length,
    alertedCount: toAlert.length,
    emailSent,
    expired,
  };
}
