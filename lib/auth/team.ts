import { travelDb } from "@/lib/travel/db";
import { ADMIN_EMAILS } from "@/lib/phone";
import { permissionsOf, type Permission, type Role, type TeamMember } from "./permissions";
import { getAuthEnv, getServerSession } from "./server";

type SignedIn = { id: string; name?: string | null; email?: string | null; emailVerified?: boolean | null } | null | undefined;

/** The owners written into the website's own configuration. They can't be removed from inside the admin. */
export async function fixedOwners(): Promise<string[]> {
  const env = await getAuthEnv().catch(() => null);
  const list = env?.TRAVEL_TEAM_EMAILS || process.env.TRAVEL_TEAM_EMAILS;
  return (list ? list.split(",") : [...ADMIN_EMAILS]).map((email) => email.trim().toLowerCase()).filter(Boolean);
}

/**
 * Who this is in the team, or null. Read from the database on every request, so a change or a removal counts at once.
 * An unproved email address is never enough.
 */
export async function getTeamMember(user: SignedIn): Promise<TeamMember | null> {
  const email = user?.email?.trim().toLowerCase();
  if (!user || !email || user.emailVerified !== true) return null;
  if ((await fixedOwners()).includes(email)) return { email, name: user.name || email, role: "owner", can: permissionsOf("owner") };
  try {
    const row = await (await travelDb()).prepare("SELECT name, role, extra FROM travel_staff WHERE email = ?").bind(email).first<{ name: string; role: Role; extra: string }>();
    return row && { email, name: row.name, role: row.role, can: permissionsOf(row.role, JSON.parse(row.extra) as string[]) };
  } catch (cause) {
    console.error("Could not read the team", cause);
    return null;
  }
}

export const isTeamMember = async (user: SignedIn) => Boolean(await getTeamMember(user));

const refuse = (error: string, status: number) => Response.json({ error }, { status, headers: { "Cache-Control": "private, no-store" } });
export const notAllowed = () => refuse("Your access doesn't include this. Ask an owner if you need it.", 403);

/** The signed-in team member, or the refusal to send back. */
export async function requireTeam(needs?: Permission): Promise<TeamMember | Response> {
  const user = (await getServerSession())?.user;
  if (!user) return refuse("Sign in to continue.", 401);
  const member = await getTeamMember(user);
  if (!member) return refuse("This page is for the Through Vacations team.", 403);
  return !needs || member.can.includes(needs) ? member : notAllowed();
}
