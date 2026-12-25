import type { Noun } from "@/lib/documents/kinds";
import { getCloudflareContext } from "@opennextjs/cloudflare";
import { COMPANY, whatsappLink } from "@/lib/site";
import { recordEmailLogs, recordResendQuotaHeaders, type EmailLogDb } from "@/lib/travel/email-log";
import {
  buildCustomerLeadEmail,
  buildDeskLeadEmail,
  buildOtpEmail,
  buildPaidInvoiceEmail,
  buildPasswordResetEmail,
  buildDocumentEmail, buildTeamInviteEmail,
  buildQuotationAnswerEmail,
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
  /** Added to the team's email only. The customer's copy goes to an unchecked address, so it must not repeat free text. */
  deskLines?: string[];
  whatsappMessage?: string;
};

async function sendResend(
  apiKey: string,
  payload: { from: string; to: string[]; reply_to?: string; subject: string; html: string; attachments?: { filename: string; content: string }[] },
  category = "transactional",
): Promise<boolean> {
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
  return res.ok;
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
        detailsLines: [...(notice.detailsLines ?? []), ...(notice.deskLines ?? [])],
      });

      const jobs: Promise<boolean>[] = [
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

/** Whether the mail service took the email, and why not, so the team is never told it went when it did not. */
export type EmailOutcome = { sent: boolean; reason?: string };

export async function dispatchTripUpdateEmail(input: {
  customerEmail: string;
  customerName: string;
  reference: string;
  tripTitle: string;
  statusLabel: string;
  note?: string;
  /** False while the trip details are hidden or empty, so the email does not promise them. */
  detailsShared: boolean;
  /** False when the customer never signed in and has no Active trips page to open. */
  hasAccount?: boolean;
  invoice?: InvoiceEmailSummary;
}): Promise<EmailOutcome> {
  if (!input.customerEmail) return { sent: false, reason: "This customer has no email address." };
  try {
    const { apiKey, from } = await getResendConfig();
    if (!apiKey) {
      console.info(JSON.stringify({ event: "trip_update_email_skipped", reference: input.reference, emailConfigured: false }));
      return { sent: false, reason: "Email is not set up on this server." };
    }
    const { subject, html } = buildTripUpdateEmail(input);
    const sent = await sendResend(apiKey, {
      from,
      to: [input.customerEmail],
      reply_to: COMPANY.emails.general,
      subject,
      html,
    });
    return sent ? { sent } : { sent, reason: "The mail service did not accept the email." };
  } catch (cause) {
    console.error("Trip update email failed", cause);
    return { sent: false, reason: "The mail service could not be reached." };
  }
}

export async function dispatchPaidInvoiceEmail(input: {
  customerEmail: string;
  customerName: string;
  reference: string;
  tripTitle: string;
  hasAccount?: boolean;
  invoice: InvoiceEmailSummary;
}): Promise<EmailOutcome> {
  if (!input.customerEmail) return { sent: false, reason: "This customer has no email address." };
  try {
    const { apiKey, from } = await getResendConfig();
    if (!apiKey) {
      console.info(JSON.stringify({ event: "paid_invoice_email_skipped", reference: input.reference, emailConfigured: false }));
      return { sent: false, reason: "Email is not set up on this server." };
    }
    const { subject, html } = buildPaidInvoiceEmail(input);
    const sent = await sendResend(apiKey, {
      from,
      to: [input.customerEmail],
      reply_to: COMPANY.emails.general,
      subject,
      html,
    });
    return sent ? { sent } : { sent, reason: "The invoice was not sent. The mail service did not accept the email." };
  } catch (cause) {
    console.error("Paid invoice email failed", cause);
    return { sent: false, reason: "The invoice was not sent. The mail service could not be reached." };
  }
}

/** Tells the team that a customer accepted a quotation or asked something. The answer is already saved, so a failed email loses nothing. */
export async function dispatchQuotationAnswer(input: Parameters<typeof buildQuotationAnswerEmail>[0]): Promise<void> {
  try {
    const { apiKey, from, deskTo, ctx } = await getResendConfig();
    if (!apiKey) return;
    const { subject, html } = buildQuotationAnswerEmail(input);
    const work = sendResend(apiKey, { from, to: [deskTo], subject, html }, "quotation").catch((cause: unknown) => console.error("Quotation answer email failed", cause));
    if (ctx?.waitUntil) ctx.waitUntil(work);
    else await work;
  } catch (cause) {
    console.error("Quotation answer email skipped", cause);
  }
}

/** Sends a quotation or voucher PDF. `message` is what the team typed, shown as plain text. */
export async function dispatchDocumentEmail(input: {
  url?: string; to: string; message: string; pdf: string; noun: Noun; thvId: string; number: string; guest: string; title: string; consultant: { name: string; phone: string }; replyTo: string;
  /** Sent with the PDF, such as an e-ticket, in base64. */
  files?: { filename: string; content: string }[];
}): Promise<EmailOutcome> {
  try {
    const { apiKey, from } = await getResendConfig();
    if (!apiKey) return { sent: false, reason: "Email is not set up on this server, so nothing was sent." };
    const { subject, html } = buildDocumentEmail(input);
    const sent = await sendResend(apiKey, {
      from, to: [input.to], reply_to: input.replyTo, subject, html,
      attachments: [{ filename: `Through Vacations ${input.noun !== "quotation" ? input.number : input.thvId}.pdf`, content: input.pdf }, ...(input.files ?? [])],
    }, input.noun);
    return sent ? { sent } : { sent, reason: "The email was not sent. The mail service did not accept it." };
  } catch (cause) {
    console.error("Document email failed", cause);
    return { sent: false, reason: "The email was not sent. The mail service could not be reached." };
  }
}

export async function dispatchTeamInvite(input: Parameters<typeof buildTeamInviteEmail>[0]): Promise<EmailOutcome> {
  try {
    const { apiKey, from } = await getResendConfig();
    if (!apiKey) return { sent: false, reason: "Email is not set up on this server." };
    const sent = await sendResend(apiKey, { from, to: [input.email], ...buildTeamInviteEmail(input) }, "team-invite");
    return sent ? { sent } : { sent, reason: "The mail service did not accept the email." };
  } catch (cause) {
    console.error("Team invite failed", cause);
    return { sent: false, reason: "The mail service could not be reached." };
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
