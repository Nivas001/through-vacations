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

const { GET, POST, DELETE } = await import("../app/api/travel/[resource]/route.ts");
const B = await import("../lib/travel/booking.ts");
const D = await import("../components/travel/booking/draft.ts");
const { emptyTripDetails } = await import("../lib/travel/types.ts");
const { packages } = await import("../lib/mock/packages.ts");

const staff = { user: { id: "staff", name: "Staff", email: "staff@example.test", emailVerified: true } };
const customer = { user: { id: "asha", name: "Asha", email: "asha@example.test", emailVerified: true } };

beforeEach(() => {
  sqlite = new DatabaseSync(":memory:");
  const dir = new URL("migrations/", project);
  for (const f of readdirSync(dir).filter((n) => n.endsWith(".sql")).sort()) sqlite.exec(readFileSync(new URL(f, dir), "utf8"));
  sqlite.exec("INSERT INTO user (id, name, email, created_at, updated_at) VALUES ('asha', 'Asha', 'asha@example.test', 1, 1)");
  session = staff;
  sent = [];
  mailWorks = true;
  globalThis.fetch = async (url, init) => {
    assert.match(String(url), /^https:\/\/api\.resend\.com\//);
    if (!mailWorks) return Response.json({ message: "refused" }, { status: 422 });
    sent.push(JSON.parse(init.body));
    return Response.json({ id: "email" });
  };
});
afterEach(() => { sqlite.close(); globalThis.fetch = realFetch; });

const call = async (handler, resource, search = "", init) => {
  const res = await handler(new Request(`https://example.test/api/travel/${resource}${search}`, init), { params: Promise.resolve({ resource }) });
  return { status: res.status, ...(await res.json()) };
};
const post = (resource, body) => call(POST, resource, "", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
const read = (reference) => call(GET, "request", `?reference=${reference}`);
const removePayment = (id) => call(DELETE, "payments", `?id=${id}`, { method: "DELETE" });

function add(reference, { kind = "booking", status = "new", userId = "asha", departureId = null, details = {}, createdAt = new Date().toISOString(), size = 2 } = {}) {
  const contact = { name: "Asha", email: "asha@example.test", phone: "+919876543210", city: "Puducherry" };
  const row = kind === "booking"
    ? { reference, packageTitle: "Kashmir", packageSlug: "kashmir", startDate: "2099-01-05", adults: 2, children: 0, rooms: 1, estimate: 20000, lead: contact, createdAt, ...details }
    : { reference, destinations: "Bali", travellers: 2, ...contact, createdAt, ...details };
  sqlite.prepare("INSERT INTO travel_requests (reference, request_key, traveler_id, kind, departure_id, party_size, status, email, phone, created_at, details) VALUES (?, ?, ?, ?, ?, ?, ?, 'asha@example.test', '919876543210', ?, ?)")
    .run(reference, reference, userId, kind, departureId, size, status, createdAt, JSON.stringify(row));
}
const addTrip = (seats, details = {}) => sqlite.prepare("INSERT INTO travel_departures (id, package_slug, start_date, published, status, seats_total, seats_booked, details) VALUES ('trip', 'kashmir', '2099-01-05', 1, 'open', ?, 0, ?)").run(seats, JSON.stringify(details));
const statusOf = (reference) => sqlite.prepare("SELECT status FROM travel_requests WHERE reference = ?").get(reference).status;
const hotel = { name: "Snow Valley", city: "", checkIn: "", checkOut: "", roomType: "" };

test("a payment that settles the price marks the booking paid; deleting it undoes that", async () => {
  add("TV-A", { status: "confirmed" });
  await post("payments", { reference: "TV-A", amount: 5000, method: "upi", confirmedTotal: 15000 });
  const full = await post("payments", { reference: "TV-A", amount: 10000, method: "cash" });
  assert.equal(full.request.row.status, "paid");
  assert.equal((await post("payments", { reference: "TV-A", amount: 1, method: "upi" })).status, 409);

  const after = await removePayment(full.payment.id);
  assert.equal(after.request.row.status, "confirmed");
  assert.deepEqual(after.request.payments.map((p) => p.amount), [5000]);
  assert.equal((await removePayment(full.payment.id)).status, 404);

  session = customer;
  assert.equal((await call(GET, "my-invoice", "?reference=TV-A")).status, 403);
});

test("raising the price reopens a paid booking, and matching the payments settles it", async () => {
  add("TV-A", { status: "confirmed" });
  await post("payments", { reference: "TV-A", amount: 20000, method: "bank" });
  assert.equal(statusOf("TV-A"), "paid");
  const raised = await post("trip-details", { reference: "TV-A", confirmedTotal: 24000 });
  assert.equal(raised.row.status, "confirmed");
  assert.equal(B.paymentSummary(raised).balance, 4000);
  assert.equal((await post("trip-details", { reference: "TV-A", confirmedTotal: 20000 })).row.status, "paid");
  // A status the team chooses in the same save wins, and other bookings are never moved on their own.
  assert.equal((await post("trip-details", { reference: "TV-A", confirmedTotal: 30000, status: "completed" })).row.status, "completed");
});

test("two people recording a payment at once cannot go past the price", async () => {
  add("TV-A", { status: "confirmed" });
  const { recordPayment, travelDb } = await import("../lib/travel/db.ts");
  const db = await travelDb();
  const pay = () => recordPayment(db, { reference: "TV-A", amount: 15000, method: "upi", note: "", recordedBy: "Staff", limit: 20000 });
  assert.ok(await pay());
  assert.equal(await pay(), null);
  assert.equal(sqlite.prepare("SELECT SUM(amount) AS n FROM travel_payments").get().n, 15000);
});

test("only recorded money makes a priced trip paid in full", () => {
  const trip = (status, extra) => ({ kind: "booking", departureId: null, row: { status, estimate: 20000 }, payments: [{ amount: 5000 }], ...extra });
  assert.equal(B.paymentSummary(trip("completed")).paidInFull, false);
  assert.equal(B.paymentSummary(trip("completed")).balance, 15000);
  assert.equal(B.paymentSummary(trip("confirmed", { confirmedTotal: 5000 })).paidInFull, true);
  assert.equal(B.paymentSummary(trip("confirmed", { confirmedTotal: 4000 })).overpaid, 1000);
  assert.equal(B.paymentSummary({ ...trip("paid"), row: { status: "paid", estimate: null } }).paidInFull, true);
});

test("a private note never shares empty trip details with the customer", async () => {
  add("TV-A");
  await post("trip-details", { reference: "TV-A", internalNotes: "Call the hotel", followUp: "2026-12-28" });
  const saved = await read("TV-A");
  assert.equal(saved.tripDetails, null);
  assert.equal(saved.followUp, "2026-12-28");
  // Bookings saved before this fix hold a published but empty record.
  assert.equal(B.sharedTripDetails({ ...saved, tripDetails: { ...emptyTripDetails(), publishedToProfile: true } }), null);

  session = customer;
  const mine = (await call(GET, "account")).requests[0];
  assert.equal(mine.internalNotes, undefined);
  assert.equal(mine.followUp, undefined);
  assert.equal(mine.hasAccount, undefined);
});

test("day numbers follow the order of the plan, even after one is removed", async () => {
  add("TV-A");
  const days = [1, 3, 3].map((day, i) => ({ day, title: `Stop ${i + 1}`, description: "" }));
  const saved = await post("trip-details", { reference: "TV-A", tripDetails: { ...emptyTripDetails(), finalItinerary: days } });
  assert.deepEqual(saved.tripDetails.finalItinerary.map((d) => d.day), [1, 2, 3]);
});

test("an expired hold cannot be confirmed once its seats are gone", async () => {
  addTrip(2);
  add("TV-OLD", { status: "held", departureId: "trip", details: { holdExpiresAt: "2020-01-01T00:00:00.000Z" } });
  add("TV-NEW", { status: "confirmed", departureId: "trip", userId: null });
  const refused = await post("trip-details", { reference: "TV-OLD", status: "confirmed" });
  assert.equal(refused.status, 409);
  assert.match(refused.error, /enough seats/);
  assert.notEqual(statusOf("TV-OLD"), "confirmed");

  await post("trip-details", { reference: "TV-NEW", status: "cancelled" });
  assert.equal((await post("trip-details", { reference: "TV-OLD", status: "confirmed" })).row.status, "confirmed");
});

test("blocking seats again gives them a new end time, and only group trips have seats to block", async () => {
  addTrip(4, { holdHours: 24 });
  add("TV-A", { status: "contacted", departureId: "trip", details: { holdExpiresAt: "2020-01-01T00:00:00.000Z" } });
  const held = await post("trip-details", { reference: "TV-A", status: "held" });
  const hours = (Date.parse(held.row.holdExpiresAt) - Date.now()) / 3_600_000;
  assert.ok(hours > 23.9 && hours < 24.1);
  await call(GET, "departures");
  assert.equal(statusOf("TV-A"), "held");
  assert.equal((await post("trip-details", { reference: "TV-A", status: "held" })).row.holdExpiresAt, held.row.holdExpiresAt);

  add("TV-B", { createdAt: "2020-01-01T00:00:00.000Z" });
  assert.equal((await post("trip-details", { reference: "TV-B", status: "held" })).status, 404);
  assert.equal(statusOf("TV-B"), "new");
});

test("a payment on an expired hold explains what to do and saves nothing", async () => {
  addTrip(4);
  add("TV-A", { status: "held", departureId: "trip", details: { holdExpiresAt: "2020-01-01T00:00:00.000Z" } });
  const refused = await post("payments", { reference: "TV-A", amount: 1000, method: "upi", confirmBooking: true });
  assert.equal(refused.status, 409);
  assert.match(refused.error, /run out/);
  assert.equal(sqlite.prepare("SELECT COUNT(*) AS n FROM travel_payments").get().n, 0);
});

test("the team is told when an email was refused", async () => {
  add("TV-A", { status: "confirmed" });
  await post("payments", { reference: "TV-A", amount: 20000, method: "upi" });
  assert.equal((await post("send-invoice", { reference: "TV-A" })).status, 200);
  mailWorks = false;
  assert.equal((await post("send-invoice", { reference: "TV-A" })).status, 400);
  const update = await post("trip-details", { reference: "TV-A", internalNotes: "Kept", notifyCustomer: true });
  assert.equal(update.status, 200);
  assert.equal(update.email.sent, false);
  assert.equal(update.internalNotes, "Kept");
});

test("update emails only promise details the customer can open", async () => {
  add("TV-A", { status: "confirmed" });
  add("Q-BALI", { kind: "quote", userId: null });
  const details = { ...emptyTripDetails(), welcomeNote: "Draft for later", hotels: [hotel] };
  await post("trip-details", { reference: "TV-A", tripDetails: { ...details, publishedToProfile: false }, notifyCustomer: true });
  assert.doesNotMatch(sent[0].html, /Draft for later|details are ready|under Active trips/);
  await post("trip-details", { reference: "TV-A", tripDetails: { ...details, publishedToProfile: true }, notifyCustomer: true });
  assert.match(sent[1].html, /Draft for later/);
  assert.match(sent[1].html, /under Active trips/);
  const guest = await post("trip-details", { reference: "Q-BALI", tripDetails: { ...details, publishedToProfile: true }, notifyCustomer: true });
  assert.equal(guest.hasAccount, false);
  assert.match(sent[2].html, /Draft for later/);
  assert.doesNotMatch(sent[2].html, /View My Trip|under Active trips/);
});

test("invoices for quote requests can be verified", async () => {
  add("Q-BALI", { kind: "quote" });
  assert.equal(B.referenceFromInvoice(B.invoiceNumberOf("Q-BALI")), "Q-BALI");
  assert.equal(B.referenceFromInvoice(B.invoiceNumberOf("TV-A")), "TV-A");
  sqlite.prepare("UPDATE travel_requests SET details = json_set(details, '$.phone', '+919876543210')").run();
  assert.equal((await call(GET, "verify-invoice", "?code=INV-Q-BALI&phoneLast4=3210")).verified, true);
});

test("the day plan comes from what the customer booked", () => {
  const pkg = packages.find((p) => p.modes?.length && !p.itinerary.length);
  const mode = pkg.modes[0];
  const plan = mode.plans[0];
  const duration = plan.tabLabel ? `${plan.tabLabel} · ${plan.durationLabel}` : plan.durationLabel;
  const row = { startDate: "2099-01-05", selectedMode: mode.label, selectedDuration: duration };
  assert.deepEqual(B.bookedDayPlan(row, pkg).map((d) => d.title), plan.itinerary.map((d) => d.title));
  const own = { endDate: "2099-01-07", customItinerary: [{ title: "Bus from Chennai", description: "Evening" }] };
  assert.deepEqual(B.bookedDayPlan(row, pkg, own).map((d) => d.title), ["Bus from Chennai"]);
  assert.deepEqual(B.bookedDayPlan(row, null), []);
});

test("amounts can be typed the way people write them", () => {
  assert.equal(B.parseRupees("₹15,000"), 15000);
  assert.equal(B.parseRupees(" 15000 "), 15000);
  for (const bad of ["", "15000.50", "1e5", "-20", "abc", "999999999"]) assert.equal(B.parseRupees(bad), null);
});

test("trip details round-trip through the form without looking changed", () => {
  const details = { ...emptyTripDetails(), hotels: [hotel], rulesAndNotes: ["Carry ID"], publishedToProfile: true };
  const draft = D.tripDraft(details);
  assert.equal(D.sameTrip(draft, D.tripDraft(details)), true);
  assert.equal(D.sameTrip({ ...draft, hotels: [...draft.hotels, D.blankHotel()] }, draft), true);
  assert.equal(D.sameTrip({ ...draft, rules: "Carry ID\nBe early" }, draft), false);
  assert.equal(D.sameTrip(D.tripDraft(null), D.tripDraft(undefined)), true);
});

test("trip detail problems name the row, and pasted links are completed", () => {
  const draft = D.tripDraft(null);
  assert.deepEqual(D.tripProblems(draft), {});
  const bad = D.tripProblems({
    ...draft,
    hotels: [D.blankHotel(), { ...D.blankHotel(), city: "Manali" }],
    vouchers: [{ label: "Ticket", url: "drive.google.com/file/1", category: "ticket" }, { label: "Bad", url: "not a link", category: "other" }],
    coordinator: { name: "", role: "", phone: "+9198765", whatsapp: "" },
  });
  // Row numbers match the screen, where the empty first hotel is still shown.
  assert.equal(bad["hotels.1.name"], "Hotel 2: add the hotel name.");
  assert.match(bad["vouchers.1.url"], /^Document 2: the link/);
  assert.equal(bad["vouchers.0.url"], undefined);
  assert.ok(bad["coordinator.phone"] && bad["coordinator.name"]);
  assert.equal(D.tidyLink("drive.google.com/file/1"), "https://drive.google.com/file/1");
  assert.equal(D.tidyLink("/media/a.pdf"), "/media/a.pdf");
});
