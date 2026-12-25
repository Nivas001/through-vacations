import { z } from "zod";
import { permissionsOf, STAFF_EXTRAS, type Permission, type Role, type StaffExtra } from "@/lib/auth/permissions";
import type { TravelDb } from "./db";

export type TeamPerson = {
  email: string; name: string; role: Role; extra: StaffExtra[]; can: Permission[];
  /** An owner from the website's configuration, who can't be changed here. */
  fixed: boolean;
  /** Whether they have ever signed in, and when they were last active if they still are. */
  hasAccount: boolean; lastSeen: string | null; savedAt: string | null;
};
export type Activity = { at: string; who: string; what: string; about: string };

export const teamInput = z.object({
  email: z.string().trim().toLowerCase().email("Check the email address.").max(254, "Check the email address."),
  name: z.string().trim().min(2, "Type their name.").max(80, "Use a shorter name."),
  role: z.enum(["owner", "manager", "staff"], { message: "Choose a role." }),
  extra: z.array(z.enum(STAFF_EXTRAS)).max(STAFF_EXTRAS.length).default([]),
  /** When the copy being edited was saved, or null for someone new. */
  savedAt: z.string().max(40).nullable(),
  invite: z.boolean().default(false),
});

const accounts = async (db: TravelDb, emails: string[]) => {
  if (!emails.length) return new Map<string, { name: string; seen: number | null }>();
  const { results } = await db.prepare(`
    SELECT lower(u.email) AS email, u.name, (SELECT MAX(s.updated_at) FROM session s WHERE s.user_id = u.id) AS seen
    FROM user u WHERE lower(u.email) IN (SELECT value FROM json_each(?))
  `).bind(JSON.stringify(emails)).all<{ email: string; name: string; seen: number | null }>();
  return new Map(results.map((r) => [r.email, r]));
};
const when = (value: number | null | undefined) => (value ? new Date(value).toISOString() : null);

export async function listTeam(db: TravelDb, owners: string[]): Promise<TeamPerson[]> {
  const { results } = await db.prepare("SELECT email, name, role, extra, saved_at AS savedAt FROM travel_staff ORDER BY name COLLATE NOCASE").bind().all<{ email: string; name: string; role: Role; extra: string; savedAt: string }>();
  const added = results.filter((r) => !owners.includes(r.email));
  const known = await accounts(db, [...owners, ...added.map((r) => r.email)]);
  return [
    ...owners.map((email): TeamPerson => ({ email, name: known.get(email)?.name || email, role: "owner", extra: [], can: permissionsOf("owner"), fixed: true, hasAccount: known.has(email), lastSeen: when(known.get(email)?.seen), savedAt: null })),
    ...added.map((r): TeamPerson => {
      const extra = r.role === "staff" ? STAFF_EXTRAS.filter((e) => (JSON.parse(r.extra) as string[]).includes(e)) : [];
      return { email: r.email, name: r.name, role: r.role, extra, can: permissionsOf(r.role, extra), fixed: false, hasAccount: known.has(r.email), lastSeen: when(known.get(r.email)?.seen), savedAt: r.savedAt };
    }),
  ];
}

/** "exists" when a new person is already there; "changed" when someone else saved or removed them first. */
export async function savePerson(db: TravelDb, input: Pick<z.infer<typeof teamInput>, "email" | "name" | "role" | "extra" | "savedAt">, who: string): Promise<"saved" | "exists" | "changed"> {
  const now = new Date().toISOString();
  const extra = JSON.stringify(input.role === "staff" ? STAFF_EXTRAS.filter((e) => input.extra.includes(e)) : []);
  const done = input.savedAt === null
    ? await db.prepare("INSERT INTO travel_staff (email, name, role, extra, added_at, added_by, saved_at) VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?5) ON CONFLICT(email) DO NOTHING").bind(input.email, input.name, input.role, extra, now, who).run()
    : await db.prepare("UPDATE travel_staff SET name = ?2, role = ?3, extra = ?4, saved_at = ?5 WHERE email = ?1 AND saved_at = ?6").bind(input.email, input.name, input.role, extra, now, input.savedAt).run();
  return done.meta.changes ? "saved" : input.savedAt === null ? "exists" : "changed";
}

export const removePerson = (db: TravelDb, email: string) => db.prepare("DELETE FROM travel_staff WHERE email = ? RETURNING name").bind(email).first<{ name: string }>();

const PAGE = 50;
/** Everything the team did, newest first, with the history of every quotation and voucher. */
export async function listActivity(db: TravelDb, filter: { who: string; offset: number }): Promise<{ activity: Activity[]; hasMore: boolean }> {
  const { results } = await db.prepare(`
    SELECT at, who, what, about FROM travel_activity WHERE ?1 = '' OR who = ?1
    UNION ALL
    SELECT e.at, e.who, e.what, COALESCE(d.number, '') AS about FROM travel_document_events e JOIN travel_documents d ON d.id = e.document_id WHERE ?1 = '' OR e.who = ?1
    ORDER BY at DESC LIMIT ${PAGE + 1} OFFSET ?2
  `).bind(filter.who, filter.offset).all<Activity>();
  return { activity: results.slice(0, PAGE), hasMore: results.length > PAGE };
}
