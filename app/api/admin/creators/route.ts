import { requireTeam } from "@/lib/auth/team";
import { listCreatorApplicationsAdmin } from "@/lib/creators/db";
import { travelDb } from "@/lib/travel/db";

const json = (data: unknown, status = 200) =>
  Response.json(data, { status, headers: { "Cache-Control": "private, no-store" } });

export async function GET(request: Request) {
  const team = await requireTeam("marketing");
  if (team instanceof Response) return team;

  try {
    const url = new URL(request.url);
    const db = await travelDb();
    const data = await listCreatorApplicationsAdmin(db, {
      q: url.searchParams.get("q") || undefined,
      status: url.searchParams.get("status") || undefined,
      destination: url.searchParams.get("destination") || undefined,
      category: url.searchParams.get("category") || undefined,
      fromDate: url.searchParams.get("fromDate") || undefined,
      toDate: url.searchParams.get("toDate") || undefined,
      mediaConsent: url.searchParams.get("mediaConsent") || undefined,
    });
    return json(data, 200);
  } catch (cause) {
    console.error("Admin creators list failed", cause);
    return json({ error: "Could not load creator applications." }, 500);
  }
}
