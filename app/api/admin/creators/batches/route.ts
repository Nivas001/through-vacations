import { getServerSession, isTeamMember } from "@/lib/auth/server";
import { listCreatorBatches, saveCreatorBatch } from "@/lib/creators/db";
import { creatorBatchInput } from "@/lib/creators/schemas";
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

export async function GET() {
  const team = await requireTeam();
  if (!team) return json({ error: "Authorised admin access required." }, 403);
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
  const team = await requireTeam();
  if (!team) return json({ error: "Authorised admin access required." }, 403);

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
    return json({ ok: true, batch }, 200);
  } catch (cause) {
    console.error("Admin creator batch save failed", cause);
    return json({ error: "Could not save creator batch." }, 500);
  }
}
