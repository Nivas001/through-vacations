import { getServerSession, isTeamMember } from "@/lib/auth/server";
import { getCreatorApplicationDetail, updateCreatorApplicationAdmin } from "@/lib/creators/db";
import {
  buildCreatorWhatsAppMessage,
  sendCreatorEmailNow,
  type CreatorEmailTemplateKey,
} from "@/lib/creators/notify";
import { creatorAdminUpdateInput } from "@/lib/creators/schemas";
import { travelDb } from "@/lib/travel/db";

const json = (data: unknown, status = 200) =>
  Response.json(data, { status, headers: { "Cache-Control": "private, no-store" } });

async function requireTeam() {
  const session = await getServerSession();
  if (!session?.user || !(await isTeamMember(session.user))) {
    return null;
  }
  return session.user;
}

export async function GET(
  _request: Request,
  context: { params: Promise<{ id: string }> },
) {
  const team = await requireTeam();
  if (!team) return json({ error: "Authorised admin access required." }, 403);

  const { id } = await context.params;
  try {
    const db = await travelDb();
    const detail = await getCreatorApplicationDetail(db, id);
    if (!detail) return json({ error: "Applicant not found." }, 404);

    const waLinks = {
      application_received: buildCreatorWhatsAppMessage("application_received", detail.application).href,
      selected: buildCreatorWhatsAppMessage("selected", detail.application, {
        travelDates: detail.registration?.confirmedTravelDates,
        customMessage: detail.application.publicMessage || undefined,
      }).href,
      registration_reminder: buildCreatorWhatsAppMessage("registration_reminder", detail.application, {
        customMessage: detail.application.publicMessage || undefined,
      }).href,
      status_update: buildCreatorWhatsAppMessage("status_update", detail.application, {
        customMessage: detail.application.publicMessage || undefined,
      }).href,
    };

    return json({ ...detail, waLinks }, 200);
  } catch (cause) {
    console.error("Admin creator detail failed", cause);
    return json({ error: "Could not load applicant details." }, 500);
  }
}

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> },
) {
  const team = await requireTeam();
  if (!team) return json({ error: "Authorised admin access required." }, 403);

  const contentType = request.headers.get("content-type") ?? "";
  if (!contentType.includes("application/json")) {
    return json({ error: "Expected JSON request body." }, 415);
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return json({ error: "Invalid JSON payload." }, 400);
  }

  const parsed = creatorAdminUpdateInput.safeParse(body);
  if (!parsed.success) {
    return json({ error: parsed.error.issues[0]?.message || "Invalid update payload." }, 400);
  }

  const { id } = await context.params;
  try {
    const db = await travelDb();
    const updated = await updateCreatorApplicationAdmin(
      db,
      id,
      parsed.data,
      team.email || "admin@throughvacations.com",
    );
    if (!updated) return json({ error: "Applicant not found." }, 404);

    let notificationResult: { ok: boolean; error?: string } | null = null;
    if (parsed.data.notifyApplicant) {
      let templateKey: CreatorEmailTemplateKey = "status_update";
      if (updated.application.status === "selected") templateKey = "selected";
      else if (updated.application.status === "not_selected") templateKey = "not_selected";
      else if (updated.application.status === "registration_pending") templateKey = "registration_reminder";

      notificationResult = await sendCreatorEmailNow({
        db,
        app: updated.application,
        templateKey,
        extra: {
          travelDates: updated.registration?.confirmedTravelDates,
          customMessage: updated.application.publicMessage || undefined,
        },
      });
    }

    const refreshed = (await getCreatorApplicationDetail(db, id)) ?? updated;
    return json({ ok: true, ...refreshed, notificationResult }, 200);
  } catch (cause) {
    console.error("Admin creator update failed", cause);
    return json({ error: "Could not update applicant record." }, 500);
  }
}
