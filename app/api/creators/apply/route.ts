import { travelDb } from "@/lib/travel/db";
import { createCreatorApplication, listCreatorBatches } from "@/lib/creators/db";
import { buildCreatorWhatsAppMessage, dispatchCreatorSubmissionNotifications } from "@/lib/creators/notify";
import { creatorApplicationInput } from "@/lib/creators/schemas";
import { DEFAULT_PONDICHERRY_BATCH } from "@/lib/creators/types";

const json = (data: unknown, status = 200) =>
  Response.json(data, { status, headers: { "Cache-Control": "private, no-store" } });

export async function GET() {
  try {
    const db = await travelDb();
    const batches = await listCreatorBatches(db, true);
    return Response.json({ batches }, { status: 200, headers: { "Cache-Control": "public, max-age=60" } });
  } catch {
    return Response.json({ batches: [DEFAULT_PONDICHERRY_BATCH] }, { status: 200 });
  }
}

export async function POST(request: Request) {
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

  const parsed = creatorApplicationInput.safeParse(body);
  if (!parsed.success) {
    const firstIssue = parsed.error.issues[0];
    return json(
      {
        error: firstIssue?.message || "Please check all required fields and try again.",
        field: firstIssue?.path?.join(".") || undefined,
      },
      400,
    );
  }

  try {
    const db = await travelDb();
    const app = await createCreatorApplication(db, parsed.data);

    // Save-first, non-blocking notifications: failures are logged in D1 for Admin retry
    // and never block or roll back the applicant's saved application.
    await dispatchCreatorSubmissionNotifications(db, app);

    const wa = buildCreatorWhatsAppMessage("application_received", app);

    return json(
      {
        ok: true,
        token: app.token,
        applicantName: app.fullName,
        programmeName: app.programmeName,
        preferredDestination: app.preferredDestination,
        submittedAt: app.createdAt,
        whatsappHref: wa.href,
      },
      201,
    );
  } catch (cause) {
    console.error("Creator application submission failed", cause);
    return json(
      { error: "We could not submit your application right now. Please try again in a moment." },
      500,
    );
  }
}
