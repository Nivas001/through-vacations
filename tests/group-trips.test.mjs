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
const { GET, POST, DELETE } = await import("../app/api/travel/[resource]/route.ts");
const G = await import("../lib/travel/group-trips.ts");
const { indiaDate } = await import("../lib/travel/types.ts");
const { packages } = await import("../lib/mock/packages.ts");

const slug = packages.find((p) => p.published).slug;
const today = indiaDate();
const soon = G.plusDays(today, 30);

beforeEach(() => {
  sqlite = new DatabaseSync(":memory:");
  const dir = new URL("migrations/", project);
  for (const f of readdirSync(dir).filter((n) => n.endsWith(".sql")).sort()) sqlite.exec(readFileSync(new URL(f, dir), "utf8"));
  session = { user: { id: "staff", email: "staff@example.test", emailVerified: true } };
  sqlite.prepare("INSERT INTO user (id, name, email, email_verified, created_at, updated_at) VALUES ('asha', 'Asha', 'asha@example.test', 1, 0, 0)").run();
  globalThis.fetch = async () => Response.json({ id: "email" });
});
afterEach(() => { sqlite.close(); globalThis.fetch = realFetch; });

const read = async (res) => ({ status: res.status, ...(await res.json()) });
const params = (resource) => ({ params: Promise.resolve({ resource }) });
const get = async (resource, search = "") => (await GET(new Request(`https://example.test/api/travel/${resource}${search}`), params(resource))).json();
const post = (resource, body) => POST(new Request(`https://example.test/api/travel/${resource}`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) }), params(resource)).then(read);
const remove = (id) => DELETE(new Request(`https://example.test/api/travel/schedule?id=${id}`, { method: "DELETE" }), params("schedule")).then(read);

const trip = (change = {}) => ({ ...G.newTrip("trip-1"), packageSlug: slug, startDate: soon, endDate: G.plusDays(soon, 3), published: true, seatsTotal: 20, ...change });
const create = (change) => post("schedule", { ...trip(change), create: true });
function book(reference, { status = "confirmed", size = 2, details = {} } = {}) {
  sqlite.prepare("INSERT INTO travel_requests (reference, request_key, traveler_id, kind, departure_id, party_size, status, email, phone, created_at, details) VALUES (?, ?, NULL, 'booking', 'trip-1', ?, ?, 'asha@example.test', '919876543210', ?, ?)")
    .run(reference, reference, size, status, new Date().toISOString(), JSON.stringify({ reference, adults: size, children: 0, lead: { name: "Asha" }, ...details }));
}
const banner = { id: "banner-1", enabled: true, departureId: "trip-1", badge: "20/20 seats left", title: "Hills — 20 seats left!", description: "Go", image: "/media/manali.webp", ctaLabel: "View", href: "/upcoming/trip-1", updatedAt: "2026-01-01T00:00:00.000Z" };
const putBanner = (change = {}) => sqlite.prepare("INSERT INTO travel_site_store (key, value, updated_at) VALUES ('floating_banner', ?, '')").run(JSON.stringify({ ...banner, ...change }));
const visitorBanner = async () => { const was = session; session = null; try { return (await get("cms", "?key=floating_banner")).data; } finally { session = was; } };

test("two people editing one trip can't undo each other", async () => {
  const { trip: first } = await create();
  const mine = await post("schedule", { ...first, price: 9000 });
  assert.equal(mine.trip.price, 9000);
  const theirs = await post("schedule", { ...first, from: "Madurai" });
  assert.equal(theirs.status, 409);
  assert.match(theirs.error, /Someone else saved/);
  assert.equal((await get("schedule"))[0].price, 9000);
  assert.equal((await create()).status, 409, "adding the same trip twice does not replace it");
});

test("a trip saved before versions were kept can still be edited", async () => {
  const old = trip();
  sqlite.prepare("INSERT INTO travel_departures (id, package_slug, start_date, published, status, seats_total, seats_booked, details) VALUES ('trip-1', ?, ?, 1, 'open', 20, 0, ?)").run(slug, soon, JSON.stringify(old));
  assert.equal((await post("schedule", { ...old, note: "New" })).trip.note, "New");
});

test("a deleted trip stays deleted", async () => {
  const { trip: saved } = await create();
  assert.equal((await remove("trip-1")).status, 200);
  assert.equal((await remove("trip-1")).status, 404);
  assert.equal((await post("schedule", saved)).status, 404);
  assert.equal((await get("schedule")).length, 0);
});

test("saving says what is wrong in plain words", async () => {
  assert.match((await create({ startDate: "2020-01-01", endDate: "2020-01-02" })).error, /already passed/);
  assert.match((await create({ rules: ["x".repeat(401)] })).error, /^Trip rules, line 1: this is too long/);
  assert.match((await create({ endDate: today })).error, /^Returns on/);
  const { trip: saved } = await create();
  book("TV-1", { size: 6 });
  assert.equal((await post("schedule", { ...saved, seatsTotal: 8, seatsBooked: 3 })).error, "6 seats are booked on the website and 3 by phone or in the office, so the trip needs at least 9.");
  assert.match((await post("schedule", { ...saved, startDate: G.plusDays(soon, 1) })).error, /Copy the trip/);
  assert.equal((await post("schedule", { ...saved, price: 7000 })).status, 200);
  assert.match((await remove("trip-1")).error, /has bookings/);
});

test("a trip that has left can still be edited, but not moved to another past day", async () => {
  const past = trip({ startDate: "2020-01-01", endDate: "2020-01-04" });
  sqlite.prepare("INSERT INTO travel_departures (id, package_slug, start_date, published, status, seats_total, seats_booked, details) VALUES ('trip-1', ?, '2020-01-01', 1, 'open', 20, 0, ?)").run(slug, JSON.stringify(past));
  const { trip: saved } = await post("schedule", { ...past, note: "Went well" });
  assert.equal(saved.note, "Went well");
  assert.equal((await post("schedule", { ...saved, startDate: "2020-01-02" })).status, 400);
});

test("the team sees who is on a trip; nobody else can", async () => {
  await create();
  book("TV-1");
  book("TV-2", { status: "cancelled" });
  assert.deepEqual((await get("departure-bookings", "?id=trip-1")).requests.map((r) => r.row.reference).sort(), ["TV-1", "TV-2"]);
  session = { user: { id: "asha", email: "asha@example.test", emailVerified: true } };
  assert.ok((await get("departure-bookings", "?id=trip-1")).error);
  session = null;
  assert.ok((await get("departure-bookings", "?id=trip-1")).error);
});

test("the floating banner follows its trip", async () => {
  const { trip: saved } = await create();
  putBanner();
  book("TV-1", { size: 6 });
  assert.equal((await visitorBanner()).badge, "14/20 seats left");
  assert.equal((await visitorBanner()).title, "Hills — 14 seats left!");
  const full = await post("schedule", { ...saved, status: "full" });
  assert.equal((await visitorBanner()).badge, "Sold out");
  assert.equal((await visitorBanner()).title, "Hills");
  const hidden = await post("schedule", { ...full.trip, published: false });
  assert.equal(hidden.bannerStopped, true);
  assert.equal(await visitorBanner(), null);
  assert.equal(JSON.parse(sqlite.prepare("SELECT value FROM travel_site_store").get().value).enabled, false);
});

test("a banner without a trip is left alone, and one for a trip that has left is not shown", () => {
  const plain = { ...banner, departureId: undefined };
  assert.equal(G.bannerForVisitors(plain, null, today), plain);
  assert.equal(G.bannerForVisitors(banner, null, today), null);
  assert.equal(G.bannerForVisitors(banner, { ...trip({ startDate: G.plusDays(today, -1) }), websiteSeats: 0 }, today), null);
  assert.equal(G.bannerForVisitors({ ...banner, title: "Hills", badge: "Early bird" }, { ...trip(), websiteSeats: 0 }, today).badge, "Early bird");
});

test("the form keeps every detail and catches mistakes", () => {
  const saved = { ...trip({ price: 8500, customItinerary: [{ title: "Arrive", description: "" }], status: "filling" }), websiteSeats: 5 };
  const draft = G.draftOf(saved);
  const plain = { ...saved };
  delete plain.websiteSeats;
  assert.deepEqual(G.tripOf("trip-1", draft), { ...plain, inclusions: [], exclusions: [] });
  assert.deepEqual(G.tripProblems(draft, today, saved), {});
  assert.deepEqual(Object.keys(G.tripProblems({ ...draft, seatsTotal: "4", price: "12.5", holdHours: "0", travellerTypes: [], startDate: "" }, today, saved)).sort(), ["holdHours", "price", "seatsTotal", "startDate", "travellerTypes"]);
  assert.equal(G.moveStart(draft, G.plusDays(soon, 10), 9).endDate, G.plusDays(soon, 13));
  assert.equal(G.draftOf({ ...saved, status: "closed" }).show, "hidden");
  assert.equal(G.wrongHoursInRules({ ...draft, holdHours: "24" }), "48");
  assert.equal(G.wrongHoursInRules(draft), "");
  const copy = G.copyTrip({ ...saved, seatsBooked: 3 }, "trip-2");
  assert.deepEqual([copy.published, copy.seatsBooked, copy.startDate], [false, 0, ""]);
  assert.equal(G.tripLength("2026-12-30", "2027-01-02"), "3 nights, 4 days");
});
