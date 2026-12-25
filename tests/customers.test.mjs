import assert from "node:assert/strict";
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { registerHooks } from "node:module";
import { DatabaseSync } from "node:sqlite";
import { afterEach, beforeEach, mock, test } from "node:test";

const project = new URL("../", import.meta.url);
registerHooks({
  resolve(specifier, context, nextResolve) {
    const alias = specifier.startsWith("@/");
    if (alias || (specifier.startsWith(".") && context.parentURL?.startsWith(project.href))) {
      const typescript = new URL(`${(alias ? new URL(specifier.slice(2), project) : new URL(specifier, context.parentURL)).href}.ts`);
      if (existsSync(typescript)) return nextResolve(typescript.href, context);
    }
    return nextResolve(specifier, context);
  },
});

let sqlite;
/** Emails the fake mail service was asked to send. Nothing leaves this process. */
let sent;
let mailWorks;
let session;
const realFetch = globalThis.fetch;

function prepare(sql) {
  const statement = (values) => ({
    bind: (...args) => statement(args),
    all: async () => ({ results: sqlite.prepare(sql).all(...values) }),
    first: async () => sqlite.prepare(sql).get(...values) ?? null,
    run: async () => ({ meta: { changes: sqlite.prepare(sql).run(...values).changes } }),
  });
  return statement([]);
}
async function batch(commands) {
  sqlite.exec("BEGIN");
  try {
    const results = [];
    for (const command of commands) results.push(await command.run());
    sqlite.exec("COMMIT");
    return results;
  } catch (cause) {
    sqlite.exec("ROLLBACK");
    throw cause;
  }
}

mock.module("@opennextjs/cloudflare", { exports: { getCloudflareContext: () => ({ env: { TRAVEL_DB: { prepare, batch }, RESEND_API_KEY: "test-key", BETTER_AUTH_SECRET: "test-secret-at-least-16" } }) } });
mock.module(new URL("lib/auth/server.ts", project), {
  exports: { getServerSession: async () => session, isTeamMember: async (user) => user?.id === "staff", getAuthEnv: async () => ({}) },
});

const { GET, POST } = await import("../app/api/travel/[resource]/route.ts");
const { evaluateSeasonalCheckIn } = await import("../lib/travel/achievements.ts");
const { getUserAchievements, grantAchievement, travelDb } = await import("../lib/travel/db.ts");
const { customerName, customerMoney } = await import("../lib/travel/customers.ts");

beforeEach(() => {
  sqlite = new DatabaseSync(":memory:");
  const dir = new URL("migrations/", project);
  for (const f of readdirSync(dir).filter((n) => n.endsWith(".sql")).sort()) sqlite.exec(readFileSync(new URL(f, dir), "utf8"));
  session = { user: { id: "staff", email: "staff@example.test", emailVerified: true } };
  sent = [];
  mailWorks = true;
  globalThis.fetch = async (url, init) => {
    assert.match(String(url), /^https:\/\/api\.resend\.com\//);
    if (mailWorks) sent.push(JSON.parse(init.body));
    return Response.json({ id: "email" });
  };
});
afterEach(() => { sqlite.close(); globalThis.fetch = realFetch; });

const read = async (res) => ({ status: res.status, ...(await res.json()) });
const params = (resource) => ({ params: Promise.resolve({ resource }) });
const get = (resource, search = "") => GET(new Request(`https://example.test/api/travel/${resource}${search}`), params(resource)).then(read);
const award = (action, slug, targetUserId = "asha") => POST(new Request("https://example.test/api/travel/achievements", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ action, slug, targetUserId }) }), params("achievements")).then(read);
const addUser = (id, created = 1) => sqlite.prepare("INSERT INTO user (id, name, email, created_at, updated_at) VALUES (?, '', ?, ?, 1)").run(id, `${id}@example.test`, created);
const addTrip = (reference, traveler, kind, status) => sqlite.prepare("INSERT INTO travel_requests (reference, request_key, traveler_id, kind, party_size, status, email, phone, created_at, details) VALUES (?, ?, ?, ?, 2, ?, '', '', '2026-12-01T00:00:00.000Z', ?)").run(reference, reference, traveler, kind, status, JSON.stringify({ reference, estimate: 20000 }));
const slugs = async () => (await getUserAchievements(await travelDb(), "asha")).map((a) => a.slug);

test("an achievement the team takes away stays away until the team gives it back", async () => {
  addUser("asha");
  const db = await travelDb();
  await grantAchievement(db, "asha", "first-light", null);
  assert.deepEqual(await slugs(), ["first-light"]);
  assert.deepEqual((await award("revoke", "first-light")).achievements, []);
  await grantAchievement(db, "asha", "first-light", null, "system");
  await evaluateSeasonalCheckIn(db, "asha");
  assert.equal((await slugs()).includes("first-light"), false);
  assert.equal((await get("customers")).customers[0].achievements.includes("first-light"), false);
  await award("grant", "first-light");
  assert.equal((await slugs()).includes("first-light"), true);
});

test("giving an achievement twice keeps the first one", async () => {
  addUser("asha");
  await award("grant", "first-light");
  sqlite.exec("UPDATE travel_user_achievements SET revealed_at = 'seen', awarded_at = 'first'");
  await award("grant", "first-light");
  const [kept] = await getUserAchievements(await travelDb(), "asha");
  assert.deepEqual([kept.awardedAt, kept.revealedAt], ["first", "seen"]);
  assert.equal((await award("grant", "first-light", "nobody")).status, 404);
});

test("only real bookings are counted, and the total covers every customer", async () => {
  for (let i = 0; i < 201; i++) addUser(`u${i}`, i);
  addUser("asha", 999);
  addTrip("TV-1", "asha", "booking", "confirmed");
  addTrip("TV-2", "asha", "booking", "cancelled");
  addTrip("Q-10", "asha", "quote", "new");
  const page = await get("customers");
  assert.deepEqual([page.customers.length, page.hasMore, page.total], [200, true, 202]);
  assert.equal(page.customers[0].bookingsCount, 1);
});

test("the team sees one customer's trips, and customers cannot", async () => {
  addUser("asha");
  addTrip("TV-1", "asha", "booking", "confirmed");
  addTrip("TV-9", null, "booking", "new");
  assert.deepEqual((await get("customer-trips", "?id=asha")).requests.map((r) => r.row.reference), ["TV-1"]);
  assert.equal((await get("customer-trips")).status, 404);
  session = { user: { id: "asha", emailVerified: true } };
  assert.equal((await get("customer-trips", "?id=asha")).status, 403);
  assert.equal((await award("grant", "first-light")).status, 403);
});

test("people without a name are still recognisable, and money leaves out cancelled trips", () => {
  assert.equal(customerName({ name: " ", email: "dev.kumar@example.test" }), "dev.kumar");
  assert.equal(customerName({ name: "Asha", email: "a@example.test" }), "Asha");
  const trip = (status, paid) => ({ kind: "booking", departureId: null, row: { status, estimate: 20000 }, payments: [{ amount: paid }] });
  assert.deepEqual(customerMoney([trip("confirmed", 5000), trip("cancelled", 1000), trip("paid", 20000)]), { paid: 26000, due: 15000 });
});
