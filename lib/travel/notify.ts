import { getCloudflareContext } from "@opennextjs/cloudflare";
import { COMPANY, siteDefaults, siteUrl, whatsappLink } from "@/lib/site";

type NotifyEnv = CloudflareEnv & {
  RESEND_API_KEY?: string;
  RESEND_FROM?: string;
  DESK_NOTIFY_EMAIL?: string;
};

export type LeadNotice = {
  kind: "booking" | "seat_hold" | "quote" | "flight" | "passport" | "b2b" | "contact" | "callback";
  reference: string;
  customerName: string;
  customerEmail?: string;
  customerPhone?: string;
  summary: string;
  detailsLines?: string[];
  whatsappMessage?: string;
};

function esc(value: string) {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function cleanSubject(value: string) {
  return value.replace(/[\r\n]+/g, " ").trim();
}

async function sendResend(apiKey: string, payload: { from: string; to: string[]; reply_to?: string; subject: string; html: string }) {
  const res = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${apiKey}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ ...payload, subject: cleanSubject(payload.subject) }),
  });
  if (!res.ok) {
    const body = await res.text().catch(() => "");
    console.error("Resend email delivery failed", { status: res.status, body });
  }
}

async function getResendConfig() {
  const { env, ctx } = await getCloudflareContext({ async: true });
  const cfg = env as NotifyEnv;
  const apiKey = cfg.RESEND_API_KEY || process.env.RESEND_API_KEY;
  const from = cfg.RESEND_FROM || process.env.RESEND_FROM || `${COMPANY.brand} <${COMPANY.emails.general}>`;
  const deskTo = cfg.DESK_NOTIFY_EMAIL || process.env.DESK_NOTIFY_EMAIL || COMPANY.emails.general;
  return { apiKey, from, deskTo, ctx };
}

/**
 * Non-blocking transactional email dispatcher using Resend over fetch (Cloudflare Workers compatible).
 * Automatically runs via ctx.waitUntil() when RESEND_API_KEY is configured; safely logs and returns otherwise.
 */
export async function dispatchLeadNotifications(notice: LeadNotice) {
  try {
    const { apiKey, from, deskTo, ctx } = await getResendConfig();
    if (!apiKey) {
      console.info(JSON.stringify({ event: "lead_recorded", kind: notice.kind, reference: notice.reference, emailConfigured: false }));
      return;
    }

    const kindLabel = notice.kind === "seat_hold" ? "SEATS BLOCKED" : notice.kind.toUpperCase();
    const extraHtml = notice.detailsLines?.length
      ? `<ul style="margin:0 0 16px;padding-left:18px;color:#374151;line-height:1.6">${notice.detailsLines.map((l) => `<li>${esc(l)}</li>`).join("")}</ul>`
      : "";
    const waHref = whatsappLink(notice.whatsappMessage || `Hi Through Vacations! Regarding my reference ${notice.reference}.`);

    const work = async () => {
      const deskHtml = `
        <div style="font-family:system-ui,-apple-system,sans-serif;max-width:560px;margin:0 auto;padding:24px;color:#111827">
          <p style="font-size:11px;font-weight:700;letter-spacing:.16em;text-transform:uppercase;color:#1e4be6;margin:0">Through Vacations · ${esc(kindLabel)}</p>
          <h2 style="margin:8px 0 16px;font-size:22px">${esc(notice.reference)} — ${esc(notice.customerName)}</h2>
          <p style="margin:0 0 12px;line-height:1.5"><strong>Summary:</strong> ${esc(notice.summary)}</p>
          ${extraHtml}
          ${notice.customerPhone ? `<p style="margin:0 0 6px"><strong>Phone / WhatsApp:</strong> ${esc(notice.customerPhone)}</p>` : ""}
          ${notice.customerEmail ? `<p style="margin:0 0 16px"><strong>Email:</strong> ${esc(notice.customerEmail)}</p>` : ""}
          <p style="margin:20px 0 0"><a href="${siteUrl}/admin/website" style="display:inline-block;background:#1e4be6;color:#fff;padding:10px 18px;border-radius:8px;text-decoration:none;font-weight:700">Open Travel Desk</a></p>
        </div>
      `;

      const jobs: Promise<void>[] = [
        sendResend(apiKey, {
          from,
          to: [deskTo],
          ...(notice.customerEmail ? { reply_to: notice.customerEmail } : {}),
          subject: `[${kindLabel}] ${notice.reference} · ${notice.customerName}`,
          html: deskHtml,
        }),
      ];

      if (notice.customerEmail) {
        const headline = notice.kind === "seat_hold"
          ? `Your seats are temporarily blocked, ${esc(notice.customerName)}`
          : `We received your booking request, ${esc(notice.customerName)}`;
        const custHtml = `
          <div style="font-family:system-ui,-apple-system,sans-serif;max-width:560px;margin:0 auto;padding:24px;color:#111827">
            <p style="font-size:11px;font-weight:700;letter-spacing:.16em;text-transform:uppercase;color:#1e4be6;margin:0">${COMPANY.brand} · ${COMPANY.tagline}</p>
            <h2 style="margin:8px 0 12px;font-size:22px">${headline}</h2>
            <p style="margin:0 0 12px;line-height:1.5">Your reference number is <strong>${esc(notice.reference)}</strong>.</p>
            <p style="margin:0 0 12px;line-height:1.5;color:#4b5563">${esc(notice.summary)}</p>
            ${extraHtml}
            <p style="margin:0 0 20px;line-height:1.5;color:#4b5563">Our Puducherry travel desk (${COMPANY.hours}) will connect with you on WhatsApp/call to finalize details and payment. Once confirmed, your full itinerary, hotels, transport, and payment receipts will appear live in your Profile.</p>
            <p style="margin:0 0 12px">
              <a href="${waHref}" style="display:inline-block;background:#25D366;color:#fff;padding:10px 18px;border-radius:8px;text-decoration:none;font-weight:700;margin-right:8px">Chat on WhatsApp</a>
              <a href="${siteUrl}/profile" style="display:inline-block;background:#1e4be6;color:#fff;padding:10px 18px;border-radius:8px;text-decoration:none;font-weight:700">Open My Profile</a>
            </p>
            <hr style="border:none;border-top:1px solid #e5e7eb;margin:24px 0" />
            <p style="font-size:12px;color:#6b7280;margin:0">${COMPANY.brand} · ${COMPANY.address} · ${siteDefaults.phone}</p>
          </div>
        `;
        jobs.push(
          sendResend(apiKey, {
            from,
            to: [notice.customerEmail],
            reply_to: COMPANY.emails.general,
            subject: notice.kind === "seat_hold"
              ? `Through Vacations — Seats Blocked (${notice.reference})`
              : `Through Vacations — Request ${notice.reference} received`,
            html: custHtml,
          }),
        );
      }

      await Promise.allSettled(jobs);
    };

    if (ctx?.waitUntil) ctx.waitUntil(work());
    else void work();
  } catch (cause) {
    console.error("Lead notification skipped", cause);
  }
}

export async function dispatchTripUpdateEmail(input: {
  customerEmail: string;
  customerName: string;
  reference: string;
  tripTitle: string;
  statusLabel: string;
  note?: string;
}) {
  if (!input.customerEmail) return;
  try {
    const { apiKey, from, ctx } = await getResendConfig();
    if (!apiKey) {
      console.info(JSON.stringify({ event: "trip_update_email_skipped", reference: input.reference, emailConfigured: false }));
      return;
    }

    const work = async () => {
      const html = `
        <div style="font-family:system-ui,-apple-system,sans-serif;max-width:560px;margin:0 auto;padding:24px;color:#111827">
          <p style="font-size:11px;font-weight:700;letter-spacing:.16em;text-transform:uppercase;color:#1e4be6;margin:0">${COMPANY.brand} · Trip Update</p>
          <h2 style="margin:8px 0 12px;font-size:22px">Your trip details are ready, ${esc(input.customerName)}</h2>
          <p style="margin:0 0 10px;line-height:1.5"><strong>Trip:</strong> ${esc(input.tripTitle)} (${esc(input.reference)})</p>
          <p style="margin:0 0 12px;line-height:1.5"><strong>Status:</strong> ${esc(input.statusLabel)}</p>
          ${input.note ? `<p style="margin:0 0 16px;padding:12px;background:#f3f4f6;border-radius:8px;line-height:1.5;color:#374151">${esc(input.note)}</p>` : ""}
          <p style="margin:0 0 20px;line-height:1.5;color:#4b5563">Sign in to your Through Vacations Profile to view your confirmed itinerary, hotel details, pickup schedule, coordinator contact, payment summary, and vouchers.</p>
          <p style="margin:0"><a href="${siteUrl}/profile" style="display:inline-block;background:#1e4be6;color:#fff;padding:10px 18px;border-radius:8px;text-decoration:none;font-weight:700">View My Trip in Profile</a></p>
          <hr style="border:none;border-top:1px solid #e5e7eb;margin:24px 0" />
          <p style="font-size:12px;color:#6b7280;margin:0">${COMPANY.brand} · ${siteDefaults.phone}</p>
        </div>
      `;
      await sendResend(apiKey, {
        from,
        to: [input.customerEmail],
        reply_to: COMPANY.emails.general,
        subject: `Through Vacations — Trip details updated (${input.reference})`,
        html,
      });
    };

    if (ctx?.waitUntil) ctx.waitUntil(work());
    else void work();
  } catch (cause) {
    console.error("Trip update email failed", cause);
  }
}

export async function dispatchOtpEmail(input: { email: string; otp: string; type?: string }) {
  const { apiKey, from } = await getResendConfig();
  if (!apiKey) {
    if (process.env.NODE_ENV === "development") {
      console.info(`[DEV EMAIL OTP] ${input.email} -> ${input.otp} (${input.type ?? "sign-in"})`);
      return;
    }
    throw new Error("Email verification codes are not enabled on this server yet. Please use Continue with Google (Gmail) above.");
  }

  const html = `
    <div style="font-family:system-ui,-apple-system,sans-serif;max-width:520px;margin:0 auto;padding:24px;color:#111827">
      <p style="font-size:11px;font-weight:700;letter-spacing:.16em;text-transform:uppercase;color:#1e4be6;margin:0">${COMPANY.brand} · Login Code</p>
      <h2 style="margin:8px 0 12px;font-size:22px">Your sign-in verification code</h2>
      <p style="margin:0 0 18px;line-height:1.5;color:#4b5563">Enter this 6-digit code to sign in to your Through Vacations account. It expires in 5 minutes.</p>
      <div style="margin:0 0 20px;padding:18px 20px;border-radius:14px;background:#f1f3fa;border:1px solid #d9dff1;text-align:center">
        <span style="font-family:ui-monospace,SFMono-Regular,Menlo,monospace;font-size:32px;font-weight:800;letter-spacing:.32em;color:#0a1a7a">${esc(input.otp)}</span>
      </div>
      <p style="margin:0 0 18px;font-size:13px;line-height:1.5;color:#6b7280">If you didn't request this code, you can safely ignore this email.</p>
      <hr style="border:none;border-top:1px solid #e5e7eb;margin:20px 0" />
      <p style="font-size:12px;color:#6b7280;margin:0">${COMPANY.brand} · ${COMPANY.address} · ${siteDefaults.phone}</p>
    </div>
  `;
  const res = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${apiKey}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      from,
      to: [input.email],
      reply_to: COMPANY.emails.general,
      subject: "Your Through Vacations sign-in verification code",
      html,
    }),
  });
  if (!res.ok) {
    const body = await res.text().catch(() => "");
    console.error("OTP Resend delivery failed", { status: res.status, body });
    throw new Error("We couldn't deliver the verification email right now. Please try Continue with Google (Gmail).");
  }
}

export async function dispatchPasswordResetEmail(input: { email: string; name?: string; url: string }) {
  try {
    const { apiKey, from, ctx } = await getResendConfig();
    if (!apiKey) {
      console.info(JSON.stringify({ event: "password_reset_email_skipped", email: input.email, emailConfigured: false }));
      return;
    }

    const work = async () => {
      const html = `
        <div style="font-family:system-ui,-apple-system,sans-serif;max-width:560px;margin:0 auto;padding:24px;color:#111827">
          <p style="font-size:11px;font-weight:700;letter-spacing:.16em;text-transform:uppercase;color:#1e4be6;margin:0">${COMPANY.brand} · Password Reset</p>
          <h2 style="margin:8px 0 12px;font-size:22px">Reset your password${input.name ? `, ${esc(input.name)}` : ""}</h2>
          <p style="margin:0 0 18px;line-height:1.5;color:#4b5563">Click the button below to choose a new password for your Through Vacations account. If you didn't request this, you can safely ignore this email.</p>
          <p style="margin:0 0 20px"><a href="${esc(input.url)}" style="display:inline-block;background:#1e4be6;color:#fff;padding:12px 20px;border-radius:8px;text-decoration:none;font-weight:700">Reset Password</a></p>
          <p style="font-size:12px;color:#6b7280;margin:0">${COMPANY.brand} · ${siteDefaults.phone}</p>
        </div>
      `;
      await sendResend(apiKey, {
        from,
        to: [input.email],
        reply_to: COMPANY.emails.general,
        subject: "Through Vacations — Reset your password",
        html,
      });
    };

    if (ctx?.waitUntil) ctx.waitUntil(work());
    else void work();
  } catch (cause) {
    console.error("Password reset email failed", cause);
  }
}

export async function dispatchReviewSubmittedEmail(input: {
  customerName: string;
  destination: string;
  bookingReference: string;
  rating: number;
  quote: string;
}) {
  try {
    const { apiKey, from, deskTo, ctx } = await getResendConfig();
    if (!apiKey) {
      console.info(JSON.stringify({ event: "customer_review_submitted", reference: input.bookingReference, emailConfigured: false }));
      return;
    }

    const work = async () => {
      const stars = "★".repeat(Math.max(1, Math.min(5, input.rating)));
      const html = `
        <div style="font-family:system-ui,-apple-system,sans-serif;max-width:560px;margin:0 auto;padding:24px;color:#111827">
          <p style="font-size:11px;font-weight:700;letter-spacing:.16em;text-transform:uppercase;color:#1e4be6;margin:0">${COMPANY.brand} · Pending Customer Review</p>
          <h2 style="margin:8px 0 12px;font-size:22px">${esc(input.customerName)} reviewed ${esc(input.destination)}</h2>
          <p style="margin:0 0 8px"><strong>Booking Ref:</strong> ${esc(input.bookingReference)} · <strong>Rating:</strong> <span style="color:#d97706">${stars}</span> (${input.rating}/5)</p>
          <blockquote style="margin:12px 0 20px;padding:12px 16px;border-left:4px solid #1e4be6;background:#f8fafc;color:#374151;line-height:1.6">${esc(input.quote)}</blockquote>
          <p style="margin:0 0 16px;font-size:13px;color:#4b5563">Approving and publishing this review in Admin Travel Desk will automatically showcase it on the site and unlock the traveller's <strong>Trip Stories</strong> holographic badge.</p>
          <p style="margin:0"><a href="${siteUrl}/admin/website" style="display:inline-block;background:#1e4be6;color:#fff;padding:10px 18px;border-radius:8px;text-decoration:none;font-weight:700">Review &amp; Approve in Travel Desk</a></p>
        </div>
      `;
      await sendResend(apiKey, {
        from,
        to: [deskTo],
        subject: `[REVIEW PENDING] ${input.customerName} · ${input.destination} (${input.rating}★)`,
        html,
      });
    };

    if (ctx?.waitUntil) ctx.waitUntil(work());
    else void work();
  } catch (cause) {
    console.error("Review submitted notification failed", cause);
  }
}
