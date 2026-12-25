import { getCloudflareContext } from "@opennextjs/cloudflare";
import { COMPANY, siteDefaults, siteUrl } from "@/lib/site";
import { toWhatsAppDigits } from "@/lib/phone";
import { recordEmailLogs, recordResendQuotaHeaders, type EmailLogDb } from "@/lib/travel/email-log";
import { cleanSubject, escHtml } from "@/lib/travel/email-templates";
import type { TravelDb } from "@/lib/travel/db";
import { recordCreatorNotificationLog } from "./db";
import { CREATOR_STATUS_LABELS, type CreatorApplicationRecord } from "./types";

type CreatorNotifyEnv = CloudflareEnv & {
  TRAVEL_DB?: TravelDb & EmailLogDb;
  RESEND_API_KEY?: string;
  RESEND_FROM?: string;
  DESK_NOTIFY_EMAIL?: string;
  WHATSAPP_CLOUD_TOKEN?: string;
  WHATSAPP_PHONE_NUMBER_ID?: string;
};

export type CreatorEmailTemplateKey =
  | "application_received"
  | "admin_new_application"
  | "selected"
  | "not_selected"
  | "status_update"
  | "registration_reminder";

export type CreatorWhatsAppTemplateKey = "application_received" | "selected" | "status_update" | "registration_reminder";

function buildBrandedCreatorEmail(opts: {
  eyebrow: string;
  heading: string;
  bodyParagraphs: string[];
  details?: Array<{ label: string; value: string; mono?: boolean }>;
  ctaLabel?: string;
  ctaHref?: string;
  footerNote?: string;
}): string {
  const detailRows = opts.details?.length
    ? `<table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="margin:20px 0;border:1px solid #e2e8f0;border-radius:12px;overflow:hidden;border-collapse:separate;background:#f8fafc;">
        ${opts.details
          .map(
            (d) => `<tr>
              <td style="padding:10px 14px;font-size:12px;color:#64748b;font-weight:600;border-bottom:1px solid #e2e8f0;width:38%;">${escHtml(d.label)}</td>
              <td style="padding:10px 14px;font-size:13px;color:#0f172a;font-weight:700;border-bottom:1px solid #e2e8f0;${d.mono ? "font-family:ui-monospace,SFMono-Regular,Menlo,Consolas,monospace;letter-spacing:0.04em;" : ""}">${escHtml(d.value)}</td>
            </tr>`,
          )
          .join("")}
      </table>`
    : "";

  const ctaHtml =
    opts.ctaLabel && opts.ctaHref
      ? `<div style="margin:24px 0 8px;">
           <a href="${escHtml(opts.ctaHref)}" style="display:inline-block;background:#1e4be6;color:#ffffff;text-decoration:none;font-weight:700;font-size:14px;padding:12px 22px;border-radius:999px;">
             ${escHtml(opts.ctaLabel)}
           </a>
         </div>`
      : "";

  return `<!doctype html>
<html lang="en">
<head><meta charset="utf-8" /><meta name="viewport" content="width=device-width,initial-scale=1" /></head>
<body style="margin:0;padding:24px 12px;background:#f1f5f9;font-family:-apple-system,BlinkMacSystemFont,Segoe UI,Roboto,Helvetica,Arial,sans-serif;color:#0f172a;">
  <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:600px;margin:0 auto;background:#ffffff;border-radius:18px;overflow:hidden;border:1px solid #e2e8f0;">
    <tr>
      <td style="background:#1e4be6;padding:24px 28px;color:#ffffff;">
        <div style="font-size:11px;font-weight:700;letter-spacing:0.14em;text-transform:uppercase;color:#ffd23f;">${escHtml(opts.eyebrow)}</div>
        <h1 style="margin:8px 0 0;font-size:22px;line-height:1.25;font-weight:800;color:#ffffff;">${escHtml(opts.heading)}</h1>
      </td>
    </tr>
    <tr>
      <td style="padding:26px 28px;font-size:14px;line-height:1.65;color:#1e293b;">
        ${opts.bodyParagraphs.map((p) => `<p style="margin:0 0 14px;">${escHtml(p)}</p>`).join("")}
        ${detailRows}
        ${ctaHtml}
        ${opts.footerNote ? `<p style="margin:18px 0 0;font-size:12px;color:#64748b;">${escHtml(opts.footerNote)}</p>` : ""}
      </td>
    </tr>
    <tr>
      <td style="padding:18px 28px;background:#f8fafc;border-top:1px solid #e2e8f0;font-size:12px;color:#64748b;line-height:1.5;">
        <strong style="color:#0f172a;">Through Vacations Team</strong> · Travel • Explore • Create • Connect<br />
        Email: ${escHtml(COMPANY.emails.general)} · WhatsApp: ${escHtml(siteDefaults.phone)} · Instagram: @throughvacations
      </td>
    </tr>
  </table>
</body>
</html>`;
}

export function buildCreatorEmailContent(
  templateKey: CreatorEmailTemplateKey,
  app: CreatorApplicationRecord,
  extra?: { travelDates?: string; customMessage?: string },
): { subject: string; html: string } {
  const trackUrl = `${siteUrl}/creator-opportunities/track`;

  switch (templateKey) {
    case "application_received":
      return {
        subject: "Through Vacations – Creator Application Received",
        html: buildBrandedCreatorEmail({
          eyebrow: "THROUGH VACATIONS CREATOR PROGRAMME",
          heading: "Application Received Successfully",
          bodyParagraphs: [
            `Dear ${app.fullName},`,
            "Greetings from Through Vacations!",
            "Thank you for applying to the Through Vacations Creator Programme. We have successfully received your application.",
            "Our team will review your profile and submitted information. You will receive an update regarding the next stage through your registered email or WhatsApp number.",
            "Please keep your Application Token safe for future reference.",
          ],
          details: [
            { label: "Application Token", value: app.token, mono: true },
            { label: "Programme", value: app.programmeName },
            { label: "Preferred Destination", value: app.preferredDestination },
            { label: "Current Status", value: "Application Received – Under Review" },
          ],
          ctaLabel: "Track Your Application →",
          ctaHref: trackUrl,
          footerNote: "Your application token confirms successful submission only. It does not guarantee selection.",
        }),
      };

    case "admin_new_application":
      return {
        subject: `New Creator Application: ${app.fullName} (${app.token})`,
        html: buildBrandedCreatorEmail({
          eyebrow: "ADMIN ALERT · CREATOR CRM",
          heading: `${app.fullName} applied for ${app.preferredDestination}`,
          bodyParagraphs: [
            `A new Creator Programme application has been recorded and assigned token ${app.token}.`,
            `Motivation: ${app.motivation}`,
          ],
          details: [
            { label: "Application Token", value: app.token, mono: true },
            { label: "Applicant", value: `${app.fullName} (${app.ageAtApply} yrs, ${app.city}, ${app.state})` },
            { label: "Contact", value: `${app.emailRaw} · ${app.mobileRaw}` },
            { label: "Primary Platform", value: `${app.primaryPlatform || "Provided"} (${app.maxFollowers.toLocaleString("en-IN")} followers)` },
            { label: "Categories", value: app.categories.join(", ") },
            { label: "Preferred Destination", value: `${app.preferredDestination} (${app.preferredMonth})` },
          ],
          ctaLabel: "Open Creator CRM →",
          ctaHref: `${siteUrl}/admin/website/creators`,
        }),
      };

    case "selected":
      return {
        subject: "Congratulations! You Have Been Selected – Through Vacations Creator Programme",
        html: buildBrandedCreatorEmail({
          eyebrow: "SELECTION NOTIFICATION · CREATOR COMMUNITY",
          heading: "Congratulations! You Have Been Selected",
          bodyParagraphs: [
            `Dear ${app.fullName},`,
            "Congratulations! We are happy to inform you that you have been selected for the Through Vacations Creator Programme.",
            "Our team will contact you with the package details, participation fee (if applicable), inclusions, exclusions and registration instructions.",
            "Please follow the instructions and complete the confirmation formalities within the communicated deadline.",
            ...(extra?.customMessage ? [extra.customMessage] : []),
            "We look forward to welcoming you to the Through Vacations Creator Community!",
          ],
          details: [
            { label: "Applicant Name", value: app.fullName },
            { label: "Application Token", value: app.token, mono: true },
            { label: "Destination", value: app.preferredDestination },
            { label: "Travel Dates", value: extra?.travelDates || app.preferredMonth || "To be communicated shortly" },
            { label: "Status", value: "Selected" },
          ],
          ctaLabel: "Track Your Application →",
          ctaHref: trackUrl,
        }),
      };

    case "not_selected":
      return {
        subject: "Update on Your Through Vacations Creator Programme Application",
        html: buildBrandedCreatorEmail({
          eyebrow: "APPLICATION UPDATE",
          heading: "Update on Your Creator Application",
          bodyParagraphs: [
            `Dear ${app.fullName},`,
            "Thank you for showing interest in the Through Vacations Creator Programme.",
            "After reviewing your application, we regret to inform you that you have not been selected for the current opportunity.",
            "This decision applies only to the present programme or batch. We encourage you to continue creating content and apply for our future opportunities.",
            ...(extra?.customMessage ? [extra.customMessage] : []),
            "Thank you for considering Through Vacations.",
          ],
          details: [
            { label: "Application Token", value: app.token, mono: true },
            { label: "Destination", value: app.preferredDestination },
            { label: "Status", value: "Not Selected" },
          ],
        }),
      };

    case "registration_reminder":
      return {
        subject: `Reminder: Complete Your Registration – ${app.token}`,
        html: buildBrandedCreatorEmail({
          eyebrow: "REGISTRATION REMINDER",
          heading: "Complete Your Creator Trip Registration",
          bodyParagraphs: [
            `Dear ${app.fullName},`,
            `This is a friendly reminder to complete your registration formalities for the Through Vacations Creator Programme (${app.preferredDestination}).`,
            ...(extra?.customMessage ? [extra.customMessage] : []),
            "Reply to this email or message us on WhatsApp if you need any assistance.",
          ],
          details: [
            { label: "Application Token", value: app.token, mono: true },
            { label: "Destination", value: app.preferredDestination },
            { label: "Travel Dates", value: extra?.travelDates || app.preferredMonth },
            { label: "Current Status", value: CREATOR_STATUS_LABELS[app.status] },
          ],
          ctaLabel: "Track Your Application →",
          ctaHref: trackUrl,
        }),
      };

    case "status_update":
    default:
      return {
        subject: `Creator Application Update (${app.token}) – ${CREATOR_STATUS_LABELS[app.status]}`,
        html: buildBrandedCreatorEmail({
          eyebrow: "APPLICATION STATUS UPDATE",
          heading: `Status Updated: ${CREATOR_STATUS_LABELS[app.status]}`,
          bodyParagraphs: [
            `Dear ${app.fullName},`,
            `Your Through Vacations Creator Programme application status has been updated to ${CREATOR_STATUS_LABELS[app.status]}.`,
            ...(extra?.customMessage ? [extra.customMessage] : []),
          ],
          details: [
            { label: "Application Token", value: app.token, mono: true },
            { label: "Destination", value: app.preferredDestination },
            { label: "Current Status", value: CREATOR_STATUS_LABELS[app.status] },
          ],
          ctaLabel: "Track Your Application →",
          ctaHref: trackUrl,
        }),
      };
  }
}

/** Builds exact WhatsApp messages from Doc §9B & §9E + wa.me link. */
export function buildCreatorWhatsAppMessage(
  templateKey: CreatorWhatsAppTemplateKey,
  app: CreatorApplicationRecord,
  extra?: { travelDates?: string; customMessage?: string },
): { text: string; href: string } {
  let text = "";
  if (templateKey === "application_received") {
    text = [
      `Hello ${app.fullName}!`,
      "",
      "Greetings from Through Vacations!",
      "",
      "Your application for the *Through Vacations Creator Programme* has been successfully received.",
      "",
      `Application Token: ${app.token}`,
      "Status: Application Received – Under Review",
      "",
      "Please save your token number to track your application.",
      "Our team will review your profile and update you about the selection process.",
      "",
      "Thank you for applying!",
      "*Through Vacations Team*",
    ].join("\n");
  } else if (templateKey === "selected") {
    text = [
      `Hello ${app.fullName}!`,
      "",
      "Congratulations! Your application has been selected for the *Through Vacations Creator Programme*.",
      "",
      `Destination: ${app.preferredDestination}`,
      `Travel Dates: ${extra?.travelDates || app.preferredMonth || "To be shared shortly"}`,
      `Application Token: ${app.token}`,
      "",
      ...(extra?.customMessage ? [extra.customMessage, ""] : []),
      "Our team will share the package details and registration instructions shortly.",
      "",
      "Welcome to the Through Vacations Creator Community!",
    ].join("\n");
  } else if (templateKey === "registration_reminder") {
    text = [
      `Hello ${app.fullName}!`,
      "",
      `Friendly reminder to complete your registration for the *Through Vacations Creator Programme* (${app.preferredDestination}).`,
      `Application Token: ${app.token}`,
      ...(extra?.customMessage ? ["", extra.customMessage] : []),
      "",
      "Reply here if you need any help!",
      "*Through Vacations Team*",
    ].join("\n");
  } else {
    text = [
      `Hello ${app.fullName}!`,
      "",
      `Your Through Vacations Creator Programme application (${app.token}) status is now: *${CREATOR_STATUS_LABELS[app.status]}*.`,
      ...(extra?.customMessage ? ["", extra.customMessage] : []),
      "",
      `Track anytime: ${siteUrl}/creator-opportunities/track`,
      "*Through Vacations Team*",
    ].join("\n");
  }

  const digits = toWhatsAppDigits(app.whatsappRaw || app.mobileRaw);
  const href = digits
    ? `https://wa.me/${digits}?text=${encodeURIComponent(text)}`
    : `https://wa.me/${siteDefaults.whatsapp}?text=${encodeURIComponent(text)}`;
  return { text, href };
}

/** Ready WhatsApp links for each message, with the current dates and message in them. */
export function creatorWhatsAppLinks(detail: { application: CreatorApplicationRecord; registration: { confirmedTravelDates: string } | null }): Record<CreatorWhatsAppTemplateKey, string> {
  const extra = { travelDates: detail.registration?.confirmedTravelDates, customMessage: detail.application.publicMessage || undefined };
  const link = (key: CreatorWhatsAppTemplateKey) => buildCreatorWhatsAppMessage(key, detail.application, extra).href;
  return { application_received: link("application_received"), selected: link("selected"), registration_reminder: link("registration_reminder"), status_update: link("status_update") };
}

async function getNotifyRuntime() {
  const { env, ctx } = await getCloudflareContext({ async: true });
  const cfg = env as CreatorNotifyEnv;
  const apiKey = cfg.RESEND_API_KEY || process.env.RESEND_API_KEY;
  const from = cfg.RESEND_FROM || process.env.RESEND_FROM || `${COMPANY.brand} <${COMPANY.emails.general}>`;
  const deskTo = cfg.DESK_NOTIFY_EMAIL || process.env.DESK_NOTIFY_EMAIL || COMPANY.emails.general;
  return { db: cfg.TRAVEL_DB, apiKey, from, deskTo, ctx, cfg };
}

/**
 * Sends a single Creator Programme email via Resend and logs the exact result (sent or failed)
 * in `creator_notification_logs` so admins get failure alerts and 1-click Retry.
 */
export async function sendCreatorEmailNow(opts: {
  db: TravelDb;
  app: CreatorApplicationRecord;
  templateKey: CreatorEmailTemplateKey;
  recipient?: string;
  extra?: { travelDates?: string; customMessage?: string };
  existingLogId?: string;
}): Promise<{ ok: boolean; logId: string; error?: string }> {
  const { apiKey, from, deskTo, db: envDb } = await getNotifyRuntime();
  const db = opts.db || envDb;
  const recipient =
    opts.recipient || (opts.templateKey === "admin_new_application" ? deskTo : opts.app.emailRaw);
  const { subject, html } = buildCreatorEmailContent(opts.templateKey, opts.app, opts.extra);
  const cleanedSubject = cleanSubject(subject);

  if (!apiKey) {
    const errorMessage = "RESEND_API_KEY is not configured in this environment.";
    const logId = await recordCreatorNotificationLog(db, {
      id: opts.existingLogId,
      applicationId: opts.app.id,
      channel: "email",
      templateKey: opts.templateKey,
      recipient,
      subject: cleanedSubject,
      status: "failed",
      errorMessage,
    });
    return { ok: false, logId, error: errorMessage };
  }

  try {
    const res = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        from,
        to: [recipient],
        reply_to: opts.templateKey === "admin_new_application" ? opts.app.emailRaw : COMPANY.emails.general,
        subject: cleanedSubject,
        html,
      }),
    });

    if (res.ok) {
      const data = (await res.json().catch(() => null)) as { id?: string } | null;
      const resendId = data?.id ?? null;
      const logId = await recordCreatorNotificationLog(db, {
        id: opts.existingLogId,
        applicationId: opts.app.id,
        channel: "email",
        templateKey: opts.templateKey,
        recipient,
        subject: cleanedSubject,
        status: "sent",
        providerRef: resendId,
        errorMessage: null,
      });

      const emailLogDb = db as unknown as EmailLogDb;
      await Promise.allSettled([
        recordResendQuotaHeaders(emailLogDb, res.headers),
        recordEmailLogs(emailLogDb, [
          {
            source: "transactional",
            category: `creator_${opts.templateKey}`,
            recipientEmail: recipient,
            subject: cleanedSubject,
            status: "sent",
            resendId,
          },
        ]),
      ]);
      return { ok: true, logId };
    }

    const body = await res.text().catch(() => "");
    const errorMessage = `HTTP ${res.status}: ${body.slice(0, 180)}`;
    const logId = await recordCreatorNotificationLog(db, {
      id: opts.existingLogId,
      applicationId: opts.app.id,
      channel: "email",
      templateKey: opts.templateKey,
      recipient,
      subject: cleanedSubject,
      status: "failed",
      errorMessage,
    });
    return { ok: false, logId, error: errorMessage };
  } catch (cause) {
    const errorMessage = cause instanceof Error ? cause.message.slice(0, 180) : "Network error sending email";
    const logId = await recordCreatorNotificationLog(db, {
      id: opts.existingLogId,
      applicationId: opts.app.id,
      channel: "email",
      templateKey: opts.templateKey,
      recipient,
      subject: cleanedSubject,
      status: "failed",
      errorMessage,
    });
    return { ok: false, logId, error: errorMessage };
  }
}

/**
 * Non-blocking post-submission dispatcher: application is ALREADY committed in D1,
 * so email/WhatsApp failures are logged for admin retry without ever failing the submission.
 */
export async function dispatchCreatorSubmissionNotifications(db: TravelDb, app: CreatorApplicationRecord) {
  try {
    const { ctx } = await getNotifyRuntime();
    const work = async () => {
      await Promise.allSettled([
        sendCreatorEmailNow({ db, app, templateKey: "application_received" }),
        sendCreatorEmailNow({ db, app, templateKey: "admin_new_application" }),
        recordCreatorNotificationLog(db, {
          applicationId: app.id,
          channel: "whatsapp",
          templateKey: "application_received",
          recipient: app.whatsappRaw || app.mobileRaw,
          subject: "WhatsApp Confirmation Ready",
          status: "manual_ready",
        }),
      ]);
    };
    if (ctx?.waitUntil) ctx.waitUntil(work());
    else void work();
  } catch (cause) {
    console.error("Creator submission notification dispatch error", cause);
  }
}
