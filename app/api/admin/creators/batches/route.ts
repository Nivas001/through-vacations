import { requireTeam } from "@/lib/auth/team";
import { listCreatorBatches, saveCreatorBatch } from "@/lib/creators/db";
import { creatorBatchInput } from "@/lib/creators/schemas";
import { logActivity } from "@/lib/travel/activity";
import { travelDb } from "@/lib/travel/db";

const json = (data: unknown, status = 200) =>
  Response.json(data, { status, headers: { "Cache-Control": "private, no-store" } });

export async function GET() {
  const team = await requireTeam("marketing");
  if (team instanceof Response) return team;
  try {
    const db = await travelDb();
    const batches = await listCreatorBatches(db, false);
    return json({ batches }, 200);
  } catch (cause) {
    console.error("Admin creator batches list failed", cause);
    return json({ error: "Could not load creator batches." }, 500);
  }
}

export async function POST(request: Request) {
  const team = await requireTeam("marketing");
  if (team instanceof Response) return team;

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return json({ error: "Invalid JSON payload." }, 400);
  }

  const parsed = creatorBatchInput.safeParse(body);
  if (!parsed.success) {
    return json({ error: parsed.error.issues[0]?.message || "Invalid batch details." }, 400);
  }

  try {
    const db = await travelDb();
    const batch = await saveCreatorBatch(db, parsed.data);
    await logActivity(db, team, "Changed a creator batch");
    return json({ ok: true, batch }, 200);
  } catch (cause) {
    console.error("Admin creator batch save failed", cause);
    return json({ error: "Could not save creator batch." }, 500);
  }
}
