import { getCloudflareContext } from "@opennextjs/cloudflare";
import { COMPANY, whatsappLink } from "@/lib/site";
import { recordEmailLogs, recordResendQuotaHeaders, type EmailLogDb } from "@/lib/travel/email-log";
import {
  buildCustomerLeadEmail,
  buildDeskLeadEmail,
  buildOtpEmail,
  buildPaidInvoiceEmail,
  buildPasswordResetEmail,
  buildReviewSubmittedEmail,
  buildTripUpdateEmail,
  cleanSubject,
  type InvoiceEmailSummary,
} from "@/lib/travel/email-templates";

export type { InvoiceEmailSummary };

type NotifyEnv = CloudflareEnv & {
  TRAVEL_DB?: EmailLogDb;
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

async function sendResend(
  apiKey: string,
  payload: { from: string; to: string[]; reply_to?: string; subject: string; html: string },
  category = "transactional",
) {
  const cleanedSubject = cleanSubject(payload.subject);
  const res = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${apiKey}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ ...payload, subject: cleanedSubject }),
  });
  let resendId: string | null = null;
  let errorMessage: string | null = null;
  if (res.ok) {
    const data = (await res.json().catch(() => null)) as { id?: string } | null;
    resendId = data?.id ?? null;
  } else {
    const body = await res.text().catch(() => "");
    errorMessage = `HTTP ${res.status}: ${body.slice(0, 160)}`;
    console.error("Resend email delivery failed", { status: res.status, body });
  }

  try {
    const { env } = await getCloudflareContext({ async: true });
    const db = (env as NotifyEnv).TRAVEL_DB;
    if (db) {
      await Promise.all([
        recordResendQuotaHeaders(db, res.headers),
        recordEmailLogs(
          db,
          payload.to.map((recipientEmail) => ({
            source: "transactional",
            category,
            recipientEmail,
            subject: cleanedSubject,
            status: res.ok ? "sent" : "failed",
            resendId,
            errorMessage,
          })),
        ),
      ]);
    }
  } catch {
    // non-fatal telemetry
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

    const waHref = whatsappLink(notice.whatsappMessage || `Hi Through Vacations! Regarding my reference ${notice.reference}.`);

    const work = async () => {
      const deskEmail = buildDeskLeadEmail({
        kind: notice.kind,
        reference: notice.reference,
        customerName: notice.customerName,
        customerEmail: notice.customerEmail,
        customerPhone: notice.customerPhone,
        summary: notice.summary,
        detailsLines: notice.detailsLines,
      });

      const jobs: Promise<void>[] = [
        sendResend(apiKey, {
          from,
          to: [deskTo],
          ...(notice.customerEmail ? { reply_to: notice.customerEmail } : {}),
          subject: deskEmail.subject,
          html: deskEmail.html,
        }),
      ];

      if (notice.customerEmail) {
        const custEmail = buildCustomerLeadEmail({
          kind: notice.kind,
          reference: notice.reference,
          customerName: notice.customerName,
          summary: notice.summary,
          detailsLines: notice.detailsLines,
          whatsappHref: waHref,
        });
        jobs.push(
          sendResend(apiKey, {
            from,
            to: [notice.customerEmail],
            reply_to: COMPANY.emails.general,
            subject: custEmail.subject,
            html: custEmail.html,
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
  invoice?: InvoiceEmailSummary;
}) {
  if (!input.customerEmail) return;
  try {
    const { apiKey, from, ctx } = await getResendConfig();
    if (!apiKey) {
      console.info(JSON.stringify({ event: "trip_update_email_skipped", reference: input.reference, emailConfigured: false }));
      return;
    }

    const work = async () => {
      const { subject, html } = buildTripUpdateEmail({
        customerName: input.customerName,
        reference: input.reference,
        tripTitle: input.tripTitle,
        statusLabel: input.statusLabel,
        note: input.note,
        invoice: input.invoice,
      });
      await sendResend(apiKey, {
        from,
        to: [input.customerEmail],
        reply_to: COMPANY.emails.general,
        subject,
        html,
      });
    };

    if (ctx?.waitUntil) ctx.waitUntil(work());
    else void work();
  } catch (cause) {
    console.error("Trip update email skipped", cause);
  }
}

export async function dispatchPaidInvoiceEmail(input: {
  customerEmail: string;
  customerName: string;
  reference: string;
  tripTitle: string;
  invoice: InvoiceEmailSummary;
}): Promise<{ sent: boolean; reason?: string }> {
  if (!input.customerEmail) return { sent: false, reason: "Customer has no email address on file." };
  try {
    const { apiKey, from } = await getResendConfig();
    if (!apiKey) {
      console.info(JSON.stringify({ event: "paid_invoice_email_skipped", reference: input.reference, emailConfigured: false }));
      return { sent: false, reason: "Email sending (RESEND_API_KEY) is not configured in this environment." };
    }
    const { subject, html } = buildPaidInvoiceEmail({
      customerName: input.customerName,
      reference: input.reference,
      tripTitle: input.tripTitle,
      invoice: input.invoice,
    });
    await sendResend(apiKey, {
      from,
      to: [input.customerEmail],
      reply_to: COMPANY.emails.general,
      subject,
      html,
    });
    return { sent: true };
  } catch (cause) {
    console.error("Paid invoice email failed", cause);
    return { sent: false, reason: "Could not send invoice email right now." };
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

  const { subject, html } = buildOtpEmail({ otp: input.otp });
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
      subject,
      html,
    }),
  });
  if (!res.ok) {
    const body = await res.text().catch(() => "");
    console.error("OTP Resend delivery failed", { status: res.status, body });
    try {
      const { env } = await getCloudflareContext({ async: true });
      const db = (env as NotifyEnv).TRAVEL_DB;
      if (db) {
        await Promise.all([
          recordResendQuotaHeaders(db, res.headers),
          recordEmailLogs(db, [
            {
              source: "transactional",
              category: "auth_otp",
              recipientEmail: input.email,
              subject,
              status: "failed",
              errorMessage: `HTTP ${res.status}: ${body.slice(0, 160)}`,
            },
          ]),
        ]);
      }
    } catch {
      // non-fatal telemetry
    }
    throw new Error("We couldn't deliver the verification email right now. Please try Continue with Google (Gmail).");
  }

  try {
    const data = (await res.json().catch(() => null)) as { id?: string } | null;
    const { env } = await getCloudflareContext({ async: true });
    const db = (env as NotifyEnv).TRAVEL_DB;
    if (db) {
      await Promise.all([
        recordResendQuotaHeaders(db, res.headers),
        recordEmailLogs(db, [
          {
            source: "transactional",
            category: "auth_otp",
            recipientEmail: input.email,
            subject,
            status: "sent",
            resendId: data?.id ?? null,
          },
        ]),
      ]);
    }
  } catch {
    // non-fatal telemetry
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
      const { subject, html } = buildPasswordResetEmail({
        name: input.name,
        url: input.url,
      });
      await sendResend(apiKey, {
        from,
        to: [input.email],
        reply_to: COMPANY.emails.general,
        subject,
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
      const { subject, html } = buildReviewSubmittedEmail({
        customerName: input.customerName,
        destination: input.destination,
        bookingReference: input.bookingReference,
        rating: input.rating,
        quote: input.quote,
      });
      await sendResend(apiKey, {
        from,
        to: [deskTo],
        subject,
        html,
      });
    };

    if (ctx?.waitUntil) ctx.waitUntil(work());
    else void work();
  } catch (cause) {
    console.error("Review submitted notification failed", cause);
  }
}
