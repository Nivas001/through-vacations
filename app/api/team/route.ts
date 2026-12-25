import { PERMISSIONS, ROLES } from "@/lib/auth/permissions";
import { fixedOwners, requireTeam } from "@/lib/auth/team";
import { siteUrl } from "@/lib/site";
import { logActivity } from "@/lib/travel/activity";
import { travelDb } from "@/lib/travel/db";
import { dispatchTeamInvite } from "@/lib/travel/notify";
import { listActivity, listTeam, removePerson, savePerson, teamInput } from "@/lib/travel/team";

const output = (data: unknown, status = 200) => Response.json(data, { status, headers: { "Cache-Control": "private, no-store" } });
const error = (message: string, status = 400) => output({ error: message }, status);
function failed(cause: unknown) {
  console.error("Team request failed", cause);
  return error("The team could not be reached just now. Please try again.", 503);
}

export async function GET(request: Request) {
  const member = await requireTeam("team");
  if (member instanceof Response) return member;
  const query = new URL(request.url).searchParams;
  try {
    const db = await travelDb();
    if (query.get("show") !== "history") return output({ people: await listTeam(db, await fixedOwners()) });
    const offset = Number(query.get("offset"));
    return output(await listActivity(db, { who: query.get("who") ?? "", offset: Number.isSafeInteger(offset) && offset > 0 ? offset : 0 }));
  } catch (cause) {
    return failed(cause);
  }
}

export async function POST(request: Request) {
  if (!request.headers.get("content-type")?.startsWith("application/json")) return error("Send a JSON request.", 415);
  const member = await requireTeam("team");
  if (member instanceof Response) return member;
  const input = teamInput.safeParse(await request.json().catch(() => null));
  if (!input.success) return error(input.error.issues[0].message);
  const { invite, ...person } = input.data;
  if (person.email === member.email) return error("You can't change your own access. Ask another owner.", 409);
  try {
    const owners = await fixedOwners();
    if (owners.includes(person.email)) return error("This person is already an owner.", 409);
    const db = await travelDb();
    const result = await savePerson(db, person, member.email);
    if (result === "exists") return error("This email address is already in the team.", 409);
    if (result === "changed") return error("Someone else changed this person first. Close this and look at the list again.", 409);
    const people = await listTeam(db, owners);
    const saved = people.find((p) => p.email === person.email);
    const extras = saved?.extra.length ? `. Can also: ${saved.extra.map((e) => PERMISSIONS[e].label.toLowerCase()).join(", ")}` : "";
    await logActivity(db, member, `${person.savedAt === null ? "Added" : "Changed the access of"} ${person.name} (${person.email}), ${person.savedAt === null ? "as" : "now"} ${ROLES[person.role].label}${extras}`);
    const email = invite ? await dispatchTeamInvite({ name: person.name, email: person.email, role: ROLES[person.role].label, url: `${siteUrl}/admin/website` }) : null;
    return output({ people, email }, person.savedAt === null ? 201 : 200);
  } catch (cause) {
    return failed(cause);
  }
}

export async function DELETE(request: Request) {
  const member = await requireTeam("team");
  if (member instanceof Response) return member;
  const email = (new URL(request.url).searchParams.get("email") ?? "").trim().toLowerCase();
  if (email === member.email) return error("You can't remove yourself. Ask another owner.", 409);
  try {
    const db = await travelDb();
    const gone = await removePerson(db, email);
    if (!gone) return error("This person is not in the team any more.", 404);
    await logActivity(db, member, `Removed ${gone.name} (${email}) from the team`);
    return output({ people: await listTeam(db, await fixedOwners()) });
  } catch (cause) {
    return failed(cause);
  }
}
