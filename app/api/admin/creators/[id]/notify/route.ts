import { z } from "zod";
import { getServerSession, isTeamMember } from "@/lib/auth/server";
import {
  getCreatorApplicationDetail,
  getCreatorNotificationLog,
  recordCreatorNotificationLog,
} from "@/lib/creators/db";
import {
  buildCreatorWhatsAppMessage,
  sendCreatorEmailNow,
  type CreatorEmailTemplateKey,
  type CreatorWhatsAppTemplateKey,
} from "@/lib/creators/notify";
import { travelDb } from "@/lib/travel/db";

const json = (data: unknown, status = 200) =>
  Response.json(data, { status, headers: { "Cache-Control": "private, no-store" } });

const notifyActionSchema = z.object({
  channel: z.enum(["email", "whatsapp"]).default("email"),
  templateKey: z
    .enum([
      "application_received",
      "admin_new_application",
      "selected",
      "not_selected",
      "status_update",
      "registration_reminder",
    ])
    .optional(),
  retryLogId: z.string().trim().max(80).optional(),
  customMessage: z.string().trim().max(1000).optional(),
});

async function requireTeam() {
  const session = await getServerSession();
  if (!session?.user || !(await isTeamMember(session.user))) {
    return null;
  }
  return session.user;
}

export async function POST(
  request: Request,
  context: { params: Promise<{ id: string }> },
) {
  const team = await requireTeam();
  if (!team) return json({ error: "Authorised admin access required." }, 403);

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return json({ error: "Invalid JSON payload." }, 400);
  }

  const parsed = notifyActionSchema.safeParse(body);
  if (!parsed.success) {
    return json({ error: "Invalid notification request." }, 400);
  }

  const { id } = await context.params;
  try {
    const db = await travelDb();
    const detail = await getCreatorApplicationDetail(db, id);
    if (!detail) return json({ error: "Applicant not found." }, 404);

    let templateKey = parsed.data.templateKey;
    let existingLogId = parsed.data.retryLogId;

    if (existingLogId) {
      const existingLog = await getCreatorNotificationLog(db, existingLogId);
      if (existingLog && existingLog.applicationId === detail.application.id) {
        templateKey = existingLog.templateKey as CreatorEmailTemplateKey;
      } else {
        existingLogId = undefined;
      }
    }

    if (parsed.data.channel === "whatsapp") {
      const waKey: CreatorWhatsAppTemplateKey =
        templateKey === "selected" || templateKey === "registration_reminder" || templateKey === "application_received"
          ? templateKey
          : "status_update";

      const wa = buildCreatorWhatsAppMessage(waKey, detail.application, {
        travelDates: detail.registration?.confirmedTravelDates,
        customMessage: parsed.data.customMessage ?? (detail.application.publicMessage || undefined),
      });

      await recordCreatorNotificationLog(db, {
        id: existingLogId,
        applicationId: detail.application.id,
        channel: "whatsapp",
        templateKey: waKey,
        recipient: detail.application.whatsappRaw || detail.application.mobileRaw,
        subject: `WhatsApp (${waKey})`,
        status: "sent",
        providerRef: "wa.me-manual",
      });

      return json({ ok: true, channel: "whatsapp", href: wa.href, text: wa.text }, 200);
    }

    const emailKey: CreatorEmailTemplateKey = templateKey || "status_update";
    const result = await sendCreatorEmailNow({
      db,
      app: detail.application,
      templateKey: emailKey,
      existingLogId,
      extra: {
        travelDates: detail.registration?.confirmedTravelDates,
        customMessage: parsed.data.customMessage ?? (detail.application.publicMessage || undefined),
      },
    });

    return json(
      { ok: result.ok, logId: result.logId, error: result.error },
      result.ok ? 200 : 502,
    );
  } catch (cause) {
    console.error("Admin creator notify failed", cause);
    return json({ error: "Failed to dispatch notification." }, 500);
  }
}
