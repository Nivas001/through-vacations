/** Both of the site's database helpers fit this. */
type Notebook = { prepare(sql: string): { bind(...values: unknown[]): { run(): Promise<unknown> } } };

/** Notes what someone in the team did. The work itself is already saved, so a problem here never undoes it. */
export async function logActivity(db: Notebook, who: { email: string } | null | undefined, what: string, about = ""): Promise<void> {
  if (!who) return;
  try {
    await db.prepare("INSERT INTO travel_activity (at, who, what, about) VALUES (?, ?, ?, ?)").bind(new Date().toISOString(), who.email, what.slice(0, 300), about.slice(0, 80)).run();
  } catch (cause) {
    console.error("Activity was not noted", cause);
  }
}
