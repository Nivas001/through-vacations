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

// D1 runs one batch at a time.
let queue = Promise.resolve();
mock.module("@opennextjs/cloudflare", { exports: { getCloudflareContext: () => ({ env: { TRAVEL_DB: { prepare, batch: (steps) => (queue = queue.catch(() => {}).then(() => batch(steps))) }, RESEND_API_KEY: "test-key", BETTER_AUTH_SECRET: "test-secret-at-least-16" } }) } });
mock.module(new URL("lib/auth/server.ts", project), {
  exports: { getServerSession: async () => session, isTeamMember: async (user) => user?.id === "staff", getAuthEnv: async () => ({}) },
});
const { GET, POST, DELETE } = await import("../app/api/documents/[resource]/route.ts");
const T = await import("../lib/documents/tour.ts");
const { priceOption } = await import("../lib/documents/pricing.ts");
const { customerContents, tourProblems } = await import("../lib/documents/tour-contents.ts");
const H = await import("../lib/documents/hotel.ts");
const { deleteMedia } = await import("../lib/travel/media.ts");

const dir = new URL("migrations/", project);
const files = readdirSync(dir).filter((n) => n.endsWith(".sql")).sort();
const migrate = (names) => names.forEach((f) => sqlite.exec(readFileSync(new URL(f, dir), "utf8")));
let mail;

beforeEach(() => {
  sqlite = new DatabaseSync(":memory:");
  sqlite.exec("PRAGMA foreign_keys = ON");
  migrate(files);
  session = { user: { id: "staff", email: "staff@example.test", emailVerified: true } };
  mail = [];
  globalThis.fetch = async (_url, init) => { mail.push(JSON.parse(init.body)); return Response.json({ id: "email" }); };
});
afterEach(() => { sqlite.close(); globalThis.fetch = realFetch; });

const at = (resource) => ({ params: Promise.resolve({ resource }) });
const url = (resource, search = "") => `https://example.test/api/documents/${resource}${search}`;
const read = async (res) => ({ http: res.status, ...(await res.json()) });
const get = async (resource, search) => read(await GET(new Request(url(resource, search)), at(resource)));
const post = async (resource, body) => read(await POST(new Request(url(resource), { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) }), at(resource)));
const remove = async (resource, id) => read(await DELETE(new Request(url(resource, `?id=${encodeURIComponent(id)}`), { method: "DELETE" }), at(resource)));
const pause = () => new Promise((done) => setTimeout(done, 3));

/** Two hotels in option 1, one in option 2, over three days. */
function sample(change = {}) {
  const day = (id, more) => ({ ...T.blankDay(), id, title: `Title ${id}`, ...more });
  const stay = (id, hotel, more) => ({ ...T.blankStay(), id, hotel, location: "Munnar", ...more });
  const details = {
    ...T.blankTour(T.DEFAULT_SETTINGS), guest: "Mrs. Asha", phone: "+91 98765 43210", destination: "Kerala", startDate: "2027-01-12",
    days: [day("d1", { from: "Kochi", activities: "- Arrive\n\n• Rest", meals: ["Dinner"] }), day("d2"), day("d3", { to: "Kochi" })],
    options: [
      { id: "o1", name: "Hotel option 01", nights: { d1: "s1", d2: "s2" }, stays: [stay("s1", "Hill House", { mealPlan: "MAP", mapUrl: "https://maps.app.goo.gl/x" }), stay("s2", "Lake Inn", { location: "Thekkady" })] },
      { id: "o2", name: "Hotel option 02", nights: { d1: "s3", d2: "s3" }, stays: [stay("s3", "Grand", { rooms: 2 })] },
    ],
    ...change,
  };
  const line = (rate, more) => ({ ...T.blankStayCosts(), rate, ...more });
  const costs = { ...T.blankCosts(), options: {
    o1: { ...T.blankOptionCosts(), stays: { s1: line(4000), s2: line(3500, { meals: 500 }) }, markup: { kind: "%", value: 15 }, discount: { kind: "₹", value: 500 } },
    o2: { ...T.blankOptionCosts(), stays: { s3: line(6000) }, final: 45000 },
  } };
  costs.shared.transport = 12000;
  return { details, costs };
}
const save = (id, change, savedAt = null, costs) => { const s = sample(change); return post("tours", { id, savedAt, details: s.details, costs: { ...s.costs, ...costs } }); };

test("each option has its own price, and shared costs are added to every option", () => {
  const { details, costs } = sample();
  const [one, two] = details.options.map((o) => priceOption(details, costs, o));
  assert.equal(one.supplier, 4000 + 3500 + 500 + 12000);
  assert.equal(one.price, Math.round(20000 * 1.15 - 500));
  assert.equal(one.profit, one.price - 20000);
  assert.deepEqual([one.advance, one.balance], [11250, 11250]);
  assert.deepEqual([two.stays[0].rooms, two.supplier, two.price, two.profit], [6000 * 2 * 2, 36000, 45000, 9000]);
  costs.options.o2.stays.s3.rate = 1;
  assert.equal(priceOption(details, costs, details.options[0]).price, one.price, "changing option 2 leaves option 1 alone");
});

test("one lump supplier price replaces the lines, and a price below cost is pointed out", () => {
  const { details, costs } = sample();
  costs.options.o1 = { ...costs.options.o1, lump: 30000, final: 29000 };
  const one = priceOption(details, costs, details.options[0]);
  assert.deepEqual([one.supplier, one.price, one.profit, one.belowCost], [30000, 29000, -1000, true]);
  assert.ok(tourProblems(details, costs, "2027-01-01").some((p) => p.serious && /below what it costs/.test(p.text)));
});

test("payments always add up to the price", () => {
  for (const [advance, second] of [[{ kind: "%", value: 33 }, 1000], [{ kind: "₹", value: 999999 }, 5000], [{ kind: "%", value: null }, null], [{ kind: "₹", value: 20000 }, 9999999]]) {
    const { details, costs } = sample();
    details.payment = { ...details.payment, advance, second };
    const p = priceOption(details, costs, details.options[0]);
    assert.equal(p.advance + p.second + p.balance, p.price);
    assert.ok(p.advance >= 0 && p.second >= 0 && p.balance >= 0);
  }
});

test("hotel dates, nights and meals follow the days", () => {
  const { details } = sample();
  const [option] = details.options;
  assert.deepEqual(T.stayDates(details, option, option.stays[0]), { days: "Day 1", checkIn: "2027-01-12", checkOut: "2027-01-13", nights: 1, fromDays: true });
  assert.deepEqual(T.stayDates(details, details.options[1], details.options[1].stays[0]), { days: "Days 1 and 2", checkIn: "2027-01-12", checkOut: "2027-01-14", nights: 2, fromDays: true });
  assert.deepEqual(T.mealsFromHotels(details, option).map((d) => d.meals), [["Dinner"], ["Breakfast"], []]);
  assert.equal(T.nextOptionName([{ name: "Hotel option 01" }, { name: "Hotel option 03" }]), "Hotel option 02");
});

test("nothing internal ever reaches the customer's document", async () => {
  const { details, costs } = sample();
  let n = 7000000;
  const planted = [];
  const mark = () => { n += 13; planted.push(n); return n; };
  for (const key of Object.keys(costs.shared)) costs.shared[key] = mark();
  for (const option of Object.values(costs.options)) {
    option.service = mark(); option.lump = mark(); option.markup = { kind: "₹", value: mark() }; option.discount = { kind: "₹", value: mark() }; option.final = 50000;
    for (const stay of Object.values(option.stays)) for (const key of Object.keys(stay)) stay[key] = mark();
  }
  costs.note = "SECRET-NOTE";
  details.activities = [{ ...T.blankActivity(), name: "Boat ride", provider: "SECRET-PROVIDER" }];
  await post("tours", { id: "a", savedAt: null, details, costs });
  const { savedAt } = await get("tours", "?id=a");
  await post("sent", { id: "a", savedAt, how: "WhatsApp" });
  const outputs = [JSON.stringify(customerContents(details, costs, T.DEFAULT_SETTINGS, { thvId: "THV1", number: "1" })), JSON.stringify(await get("tours", "?id=a&version=1")), sqlite.prepare("SELECT details || price || title AS all_text FROM travel_documents").get().all_text.replace("SECRET-PROVIDER", "")];
  for (const text of outputs) {
    assert.match(text, /Boat ride|50,000/);
    assert.doesNotMatch(text, /SECRET/);
    for (const value of planted) assert.ok(!text.includes(String(value)), `${value} leaked`);
  }
});

test("the customer's document leaves out whatever was not filled in", () => {
  const { details, costs } = sample();
  const doc = JSON.parse(JSON.stringify(customerContents(details, costs, T.DEFAULT_SETTINGS, { thvId: "THV1", number: "1" })));
  assert.equal(doc.options[0].stays[0].mapUrl, "https://maps.app.goo.gl/x");
  assert.ok(!("mapUrl" in doc.options[0].stays[1]));
  assert.deepEqual([doc.bank, doc.transport, doc.activities, doc.signature], [undefined, undefined, undefined, undefined]);
  assert.deepEqual(doc.plan[0].activities, ["Arrive", "Rest"]);
  assert.deepEqual(doc.route, [{ place: "Kochi" }, { place: "Munnar", nights: 1 }, { place: "Thekkady", nights: 1 }, { place: "Kochi" }]);
  assert.deepEqual([doc.nights, doc.days, doc.endDate], [2, 3, "2027-01-14"]);
});

test("a quotation keeps everything, and its numbers count up and are never reused", async () => {
  const first = await save("a");
  assert.equal(first.http, 200, first.error);
  assert.deepEqual([first.thvId, first.number, first.status, first.version], ["THV000001", "TV-QTN-0001", "draft", 1]);
  const { details, costs } = sample();
  assert.deepEqual({ ...first.details, clientId: "" }, { ...details, days: details.days.map((d) => ({ ...d, activities: d.activities.trim() })) });
  assert.deepEqual(first.costs, costs);
  await Promise.all([save("b"), save("c")]);
  assert.deepEqual((await get("tours")).documents.map((d) => d.thvId).sort(), ["THV000001", "THV000002", "THV000003"]);
  assert.equal((await remove("tours", "c")).http, 200);
  assert.equal((await remove("tours", "c")).http, 404);
  assert.equal((await save("d")).thvId, "THV000004");
  assert.doesNotMatch(JSON.stringify(sqlite.prepare("SELECT * FROM travel_documents WHERE id = 'c'").get()), /Asha|98765/);
});

test("two people editing can't overwrite each other, and a repeated first save makes one quotation", async () => {
  const first = await save("a");
  assert.equal((await save("a")).number, first.number);
  await pause();
  const second = await save("a", { destination: "Goa" }, first.savedAt);
  assert.equal(second.details.destination, "Goa");
  const late = await save("a", { destination: "Ooty" }, first.savedAt, { note: "late" });
  assert.equal(late.http, 409);
  const now = await get("tours", "?id=a");
  assert.deepEqual([now.details.destination, now.costs.note, now.thvId], ["Goa", "", first.thvId]);
  assert.equal(sqlite.prepare("SELECT next FROM travel_number_series WHERE name = 'thv'").get().next, 2);
});

test("what was sent is kept, and changing it afterwards makes version 2", async () => {
  const first = await save("a");
  const sent = await post("sent", { id: "a", savedAt: first.savedAt, how: "WhatsApp" });
  assert.deepEqual([sent.status, sent.versions.length, sent.events[0].what], ["sent", 1, "Sent on WhatsApp"]);
  await pause();
  const internal = await save("a", {}, sent.savedAt, { note: "team only" });
  assert.deepEqual([internal.status, internal.version], ["sent", 1], "a private note is not a new version");
  await pause();
  const changed = await save("a", { destination: "Goa" }, internal.savedAt, { note: "team only" });
  assert.deepEqual([changed.status, changed.version, changed.thvId], ["amended", 2, first.thvId]);
  assert.equal((await get("tours", "?id=a&version=1")).destination, "Kerala");
  await post("sent", { id: "a", savedAt: changed.savedAt, how: "download" });
  assert.equal((await get("tours", "?id=a&version=2")).destination, "Goa");
  assert.equal((await post("sent", { id: "a", savedAt: first.savedAt, how: "WhatsApp" })).http, 409);
});

test("the cover follows the destination, can be chosen, and is never a new version", async () => {
  const { COVERS, coverFor } = await import("../lib/documents/cover.ts");
  const places = { Alleppey: "backwaters", "Kerala, India": "backwaters", Maldives: "maldives", Srinagar: "kashmir", "Kashmir houseboat stay": "kashmir", "Leh Ladakh": "ladakh", Manali: "snow", Dubai: "dubai", Madurai: "temple", Mahabalipuram: "temple", Agra: "taj", Jaipur: "palace", Singapore: "singapore", Munnar: "hills", Chikkamagaluru: "hills", Goa: "beach", "Andaman Islands": "island", "Ubud, Bali": "bali", "Krabi island tour": "thailand" };
  for (const [place, cover] of Object.entries(places)) assert.equal(coverFor(place), cover, place);
  // A photo of one place must never stand for another, so places without their own photo get the clouds.
  for (const place of ["Tokyo", "Switzerland", "Varanasi", "Paris", "", undefined]) assert.equal(coverFor(place), "travel", place);
  assert.equal(coverFor("Family holiday", "Ooty", "India"), "hills");
  for (const name of Object.keys(COVERS)) assert.ok(existsSync(new URL(`../public/media/covers/${name}.jpg`, import.meta.url)), name);
  const first = await save("a");
  await post("sent", { id: "a", savedAt: first.savedAt, how: "WhatsApp" });
  // A copy kept by the version before covers existed has no such field at all.
  const row = sqlite.prepare("SELECT contents FROM travel_document_versions").get();
  const { cover: _cover, ...before } = JSON.parse(row.contents);
  void _cover;
  sqlite.prepare("UPDATE travel_document_versions SET contents = ?").run(JSON.stringify(before));
  await pause();
  const chosen = await save("a", { cover: "snow" }, first.savedAt);
  assert.deepEqual([chosen.http, chosen.details.cover, chosen.version, chosen.status], [200, "snow", 1, "sent"]);
  const own = "/api/media/m_0123456789abcdef0123456789abcdef";
  assert.deepEqual([(await save("b", { cover: own })).details.cover, (await save("c", { cover: "" })).http], [own, 200]);
  for (const cover of ["moon", "toString", "https://example.test/a.jpg", "/api/media/../x"]) assert.equal((await save("d", { cover })).http, 400, cover);
});

test("emailing sends the PDF, records it, and refuses anything that is not a PDF", async () => {
  const { savedAt } = await save("a");
  const pdf = Buffer.from("%PDF-1.7 test").toString("base64");
  const body = { id: "a", savedAt, to: "asha@example.test", message: "<b>Hi</b>", pdf };
  const done = await post("email", body);
  assert.deepEqual([done.http, done.status, done.events[0].what], [200, "sent", "Emailed to asha@example.test"]);
  assert.deepEqual([mail[0].to, mail[0].attachments[0].content, mail[0].attachments[0].filename], [["asha@example.test"], pdf, "Through Vacations THV000001.pdf"]);
  assert.match(mail[0].html, /&lt;b&gt;Hi/);
  assert.equal((await post("email", { ...body, pdf: Buffer.from("<html>").toString("base64") })).http, 400);
  assert.equal((await post("email", { ...body, to: "nope" })).http, 400);
  assert.equal(mail.length, 1);
  globalThis.fetch = async () => new Response("no", { status: 500 });
  await save("b");
  const b = await get("tours", "?id=b");
  assert.equal((await post("email", { ...body, id: "b", savedAt: b.savedAt })).http, 502);
  assert.equal((await get("tours", "?id=b")).status, "draft", "a failed email is not recorded as sent");
});

test("the same customer is found by phone or email, however it is typed", async () => {
  const a = await save("a");
  const b = await save("b", { guest: "Asha K", phone: "09876543210", email: "asha@example.test" });
  assert.equal(b.details.clientId, a.details.clientId);
  const c = await save("c", { guest: "Bala", phone: "+44 7700 900123" });
  assert.notEqual(c.details.clientId, a.details.clientId);
  assert.equal((await save("d", { phone: "", email: "" })).details.clientId, "");
  sqlite.prepare("INSERT INTO user (id, name, email, email_verified, created_at, updated_at) VALUES ('w', 'Asha Website', 'web@example.test', 1, 0, 0)").run();
  assert.deepEqual((await get("clients", "?q=asha")).clients.map((x) => x.name), ["Mrs. Asha", "Asha Website"]);
  assert.equal((await get("clients", "?q=98765")).clients.length, 1);
  assert.equal((await get("clients", "?q=a")).clients.length, 0);
});

test("hotels are remembered, a blank never wipes them, and their photos can't be deleted", async () => {
  const photo = `/api/media/m_${"a".repeat(32)}`;
  sqlite.prepare("INSERT INTO travel_media (id, content_type, filename, data_base64, byte_size, uploaded_by) VALUES (?, 'image/png', 'x', '', 1, 'x')").run(photo.slice(11));
  const { details, costs } = sample();
  details.options[0].stays[0] = { ...details.options[0].stays[0], photos: [photo] };
  details.options[1].stays.push({ ...T.blankStay(), hotel: "Hill House", location: "Munnar" });
  assert.equal((await post("tours", { id: "a", savedAt: null, details, costs })).http, 200);
  await save("b", { options: [{ id: "o", name: "One", nights: {}, stays: [{ ...T.blankStay(), hotel: "HILL HOUSE", location: "munnar" }] }] });
  const [hotel] = (await get("hotels", "?q=hill")).hotels;
  assert.deepEqual([hotel.mapUrl, hotel.photos], ["https://maps.app.goo.gl/x", [photo]]);
  assert.equal(await deleteMedia({ prepare }, photo.slice(11)), "in-use");
  assert.equal((await remove("hotels", hotel.id)).http, 200);
});

test("search, status, month and expiry in the list", async () => {
  await save("a", { validUntil: "2020-01-01" });
  await save("b", { guest: "Bala 50% off", startDate: "2027-03-01" });
  const ids = async (search) => (await get("tours", search)).documents.map((d) => d.id);
  assert.deepEqual(await ids("?q=THV000002"), ["b"]);
  assert.deepEqual(await ids("?q=%25"), ["b"]);
  assert.deepEqual(await ids("?month=2027-01"), ["a"]);
  assert.equal((await post("status", { id: "a", status: "pending" })).http, 200);
  assert.deepEqual(await ids("?status=expired"), ["a"]);
  assert.equal((await post("status", { id: "a", status: "flying" })).http, 400);
});

test("unsafe or oversized details are refused in plain words", async () => {
  const stays = (more) => ({ options: [{ id: "o", name: "One", nights: {}, stays: [{ ...T.blankStay(), hotel: "H", ...more }] }] });
  assert.equal((await save("a", stays({ mapUrl: "javascript:alert(1)" }))).error, "Hotel option 1, hotel 1, map link: Paste the full map link, starting with https://.");
  assert.match((await save("a", stays({ photos: ["https://evil.test/x.png"] }))).error, /photos/);
  assert.match((await save("a", { guest: "x".repeat(161) })).error, /Customer name: this is too long/);
  assert.match((await save("a", { guest: "", destination: "" })).error, /customer's name or a destination/);
  assert.equal((await get("tours")).documents.length, 0);
});

test("settings are shared by new quotations, guard against overwriting, and numbers only go up", async () => {
  const { settings, savedAt, series } = await get("settings");
  assert.equal(savedAt, null);
  const next = { ...settings, notes: ["Carry ID"], bank: { ...settings.bank, account: "123", upi: "tv@upi", holder: "TV" } };
  const saved = await post("settings", { savedAt, settings: next, series: series.map((s) => ({ ...s, next: 500 })) });
  assert.equal(saved.http, 200, saved.error);
  assert.equal((await post("settings", { savedAt: null, settings, series: [] })).http, 409);
  assert.equal((await post("settings", { savedAt: saved.savedAt, settings: next, series: [{ name: "thv", prefix: "THV", next: 3 }] })).series.find((s) => s.name === "thv").next, 500);
  assert.equal((await save("a")).thvId, "THV000500");
  const tour = T.blankTour(next);
  assert.deepEqual([tour.notes, tour.bank.show], [["Carry ID"], true]);
  tour.notes.push("Only here");
  assert.deepEqual(next.notes, ["Carry ID"]);
  assert.match(customerContents(tour, T.blankCosts(), next, { thvId: "", number: "" }).bank.qr, /^upi:\/\/pay\?pa=tv%40upi&pn=TV&cu=INR$/);
});

test("itineraries from the old quote builder open in the new form, with nothing lost", async () => {
  sqlite.close();
  sqlite = new DatabaseSync(":memory:");
  migrate(files.filter((f) => f < "0017"));
  const old = { id: "qt-1", title: "Munnar family", destination: "Munnar", travelDates: "15–18 Jan", passengers: "10 Adults + 2 Children", hotelDetails: "Hill House", roomConfig: "3 rooms", transportation: "AC Sedan", mealPlan: "CP (Daily Breakfast)", sightseeing: "Day 1: Arrive\nRest\nDay 2: Tour", inclusions: "One\nTwo", exclusions: "", totalPrice: "₹49,990 total", paymentTerms: "Half now", cancellationPolicy: "Ask us", updatedAt: "2026-12-01T00:00:00.000Z" };
  sqlite.prepare("INSERT INTO travel_site_store (key, value, updated_at) VALUES ('quote_itineraries', ?, '')").run(JSON.stringify([old]));
  migrate(files.filter((f) => f >= "0017"));
  assert.equal((await get("tours")).documents[0].title, "Munnar family");
  const { details, costs, savedAt, thvId } = await get("tours", "?id=qt-1");
  assert.equal(thvId, "");
  assert.deepEqual(details.days.map((d) => [d.title, d.activities]), [["Arrive", "Rest"], ["Tour", ""]]);
  assert.deepEqual([details.adults, details.children, details.options[0].stays[0].hotel, details.options[0].stays[0].mealPlan], [10, 2, "Hill House", "CP"]);
  assert.equal(costs.options[details.options[0].id].final, 49990);
  assert.match(costs.note, /15–18 Jan/);
  assert.deepEqual(details.terms.map((t) => t.heading), ["Payment", "Cancellation"]);
  const saved = await post("tours", { id: "qt-1", savedAt, details, costs });
  assert.equal(saved.thvId, "THV000001", saved.error);
  assert.ok(sqlite.prepare("SELECT value FROM travel_site_store WHERE key = 'quote_itineraries'").get());
});

test("only the team can use any of it", async () => {
  await save("a");
  for (const [who, status] of [[null, 401], [{ user: { id: "asha", email: "asha@example.test", emailVerified: true } }, 403]]) {
    session = who;
    for (const resource of ["tours", "hotel-quotes", "hotel-vouchers", "settings", "clients", "hotels", "bookings", "files"]) assert.equal((await get(resource, "?q=asha")).http, status);
    for (const resource of ["tours", "hotel-quotes", "hotel-vouchers", "status", "sent", "email", "settings", "files"]) assert.equal((await post(resource, {})).http, status);
    for (const resource of ["tours", "hotel-quotes", "hotel-vouchers", "hotels", "files"]) assert.equal((await remove(resource, "a")).http, status);
  }
});

/** A quotation for 2 rooms and 1 room over two nights. */
function hotelQuote(change = {}, money = {}) {
  const room = (id, more) => ({ ...H.blankRoom(), id, category: `Cat ${id}`, ...more });
  const details = {
    ...H.blankHotelQuote(T.DEFAULT_SETTINGS), guest: "Mrs. Asha", phone: "98765 43210", checkIn: "2027-01-12", checkOut: "2027-01-14",
    hotel: { ...H.blankHotel(), name: "Hill House", city: "Munnar", phone: "HOTEL-PHONE", email: "desk@hotel.test", website: "HOTEL-SITE", mapUrl: "https://maps.app.goo.gl/x" },
    rooms: [room("r1", { rooms: 2, mealPlan: "MAP" }), room("r2")], ...change,
  };
  const costs = { ...H.blankHotelQuoteCosts(), rates: { r1: 3000, r2: 5000 }, meals: 1000, markup: { kind: "%", value: 10 }, ...money };
  return { details, costs };
}
const saveAs = (resource, id, form, savedAt = null, parentId = null) => post(resource, { id, savedAt, parentId, ...form });

test("hotel prices add up, and the price per room shows only for one kind of room", () => {
  const { details, costs } = hotelQuote();
  const p = H.priceHotel(details, costs);
  assert.deepEqual([p.nights, p.count, p.supplier, p.price, p.profit], [2, 3, 3000 * 2 * 2 + 5000 * 2 + 1000, 25300, 2300]);
  assert.equal(p.advance + p.balance, p.price);
  assert.deepEqual(H.hotelQuoteContents(details, costs, T.DEFAULT_SETTINGS, { thvId: "T", number: "N" }).rates, [{ label: "For one night", amount: 12650 }]);
  const one = hotelQuote({ rooms: [{ ...details.rooms[0] }] });
  assert.equal(H.hotelQuoteContents(one.details, one.costs, T.DEFAULT_SETTINGS, { thvId: "T", number: "N" }).rates.length, 2);
  assert.equal(H.priceHotel(details, { ...costs, lump: 9000, final: 8000 }).belowCost, true);
  assert.equal(H.nightsBetween("2027-01-14", "2027-01-12"), 0);
});

test("no cost, supplier or note reaches the guest or the hotel, and the right contacts stay off each copy", async () => {
  let n = 8000000;
  const planted = [];
  const mark = () => { n += 17; planted.push(String(n), n.toLocaleString("en-IN")); return n; };
  const q = hotelQuote({}, { rates: { r1: mark(), r2: mark() }, lump: mark(), extraBed: mark(), meals: mark(), guests: mark(), taxes: mark(), other: mark(), service: mark(), final: 50000, markup: { kind: "₹", value: mark() }, discount: { kind: "₹", value: mark() }, supplier: "SECRET-S", supplierContact: "SECRET-C", note: "SECRET-N" });
  const quote = await saveAs("hotel-quotes", "q", q);
  assert.equal(quote.http, 200, quote.error);
  await post("sent", { id: "q", savedAt: quote.savedAt, how: "WhatsApp" });
  const v = H.voucherFromHotelQuote(q.details, q.costs, quote.number, T.DEFAULT_SETTINGS);
  v.costs = { ...v.costs, cost: mark(), price: mark(), paid: mark(), supplierPayment: "Part paid", note: "SECRET-N" };
  const voucher = await saveAs("hotel-vouchers", "v", v, null, "q");
  assert.equal(voucher.http, 200, voucher.error);
  await post("sent", { id: "v", savedAt: voucher.savedAt, how: "WhatsApp" });
  const ids = { thvId: "T", number: "N" };
  const guestQuote = JSON.stringify(await get("hotel-quotes", "?id=q&version=1"));
  const guestVoucher = JSON.stringify(await get("hotel-vouchers", "?id=v&version=1"));
  const hotelCopies = [JSON.stringify(H.supplierContents({ quote: q.details }, T.DEFAULT_SETTINGS, ids)), JSON.stringify(H.supplierContents({ voucher: v.details }, T.DEFAULT_SETTINGS, ids))];
  for (const text of [guestQuote, guestVoucher, ...hotelCopies]) {
    assert.match(text, /Hill House/);
    assert.doesNotMatch(text, /SECRET|Part paid/);
    for (const value of planted) assert.ok(!text.includes(value), `${value} leaked`);
  }
  assert.doesNotMatch(guestQuote, /HOTEL-PHONE|desk@hotel|HOTEL-SITE/, "the hotel's contacts are not on a quotation");
  assert.match(guestVoucher, /HOTEL-PHONE/);
  for (const text of hotelCopies) assert.doesNotMatch(text, /98765|50000|50,000/, "the hotel sees no guest phone and no price");
  const internal = JSON.stringify(H.hotelVoucherInternal(v.details, v.costs, ids));
  assert.match(internal, /SECRET-S/);
});

test("a voucher keeps the quotation's THV ID and gets its own number", async () => {
  const quote = await saveAs("hotel-quotes", "q", hotelQuote());
  assert.deepEqual([quote.thvId, quote.number], ["THV000001", "TV-HOT-0001"]);
  const v = H.voucherFromHotelQuote(quote.details, quote.costs, quote.number, T.DEFAULT_SETTINGS);
  assert.deepEqual([v.details.bookingState, v.details.quotationRef, v.costs.cost, v.costs.price], ["On request", "TV-HOT-0001", 23000, 25300]);
  const voucher = await saveAs("hotel-vouchers", "v", v, null, "q");
  assert.deepEqual([voucher.thvId, voucher.number, voucher.parentId], ["THV000001", "TV-HV-0001", "q"]);
  assert.deepEqual((await get("hotel-quotes", "?id=q")).related.map((d) => d.number), ["TV-HV-0001"]);
  assert.equal((await saveAs("hotel-vouchers", "alone", { details: { ...H.blankHotelVoucher(T.DEFAULT_SETTINGS), guest: "Bala" }, costs: H.blankHotelVoucherCosts() })).thvId, "THV000002");
  assert.equal((await get("tours", "?id=v")).http, 404, "a voucher is not a tour");
  assert.equal((await remove("tours", "v")).http, 404);
  assert.equal((await saveAs("tours", "v", sample(), voucher.savedAt)).http, 404, "one kind can't be saved over another");
  const lists = await Promise.all(["tours", "hotel-quotes", "hotel-vouchers"].map((r) => get(r)));
  assert.deepEqual(lists.map((l) => l.documents.length), [0, 1, 2]);
});

test("a voucher from a tour takes that hotel's nights and no money", () => {
  const { details } = sample();
  const v = H.voucherFromTour(details, details.options[0], details.options[0].stays[1], "TV-QTN-0001", T.DEFAULT_SETTINGS);
  assert.deepEqual([v.details.hotel.name, v.details.hotel.city, v.details.checkIn, v.details.checkOut, v.details.guest], ["Lake Inn", "Thekkady", "2027-01-13", "2027-01-14", "Mrs. Asha"]);
  assert.deepEqual(v.costs, H.blankHotelVoucherCosts());
});

test("day-use visits print instead of nights, and a voucher that says Confirmed without proof is pointed out", () => {
  const v = { ...H.blankHotelVoucher(T.DEFAULT_SETTINGS), guest: "Ms. N", use: "day", checkIn: "2027-01-12", checkOut: "2027-01-14", earlyCheckIn: true, visits: [{ id: "1", date: "2027-01-12", time: "5:30 am", duration: "2.5 hours" }, { id: "2", date: "", time: "", duration: "" }] };
  const doc = H.hotelVoucherContents(v, T.DEFAULT_SETTINGS, { thvId: "T", number: "N" });
  assert.deepEqual([doc.stay, doc.confirmed, doc.visits.length], [undefined, [], 1]);
  assert.ok(H.hotelVoucherProblems(v, "2027-01-01").some((p) => p.serious && /no confirmation number/.test(p.text)));
  assert.ok(!H.hotelVoucherProblems({ ...v, confirmedBy: "Mr. C" }, "2027-01-01").some((p) => /no confirmation number/.test(p.text)));
});

test("private files keep every byte, are checked, and go when the document goes", async () => {
  await saveAs("hotel-quotes", "q", hotelQuote());
  const upload = (bytes, document = "q", name = "ok.pdf") => { const f = new FormData(); f.append("file", new File([bytes], name)); f.append("document", document); return POST(new Request(url("files"), { method: "POST", body: f }), at("files")).then(read); };
  const big = new Uint8Array(2_900_001).map((_, i) => (i * 31) % 251);
  big.set(new TextEncoder().encode("%PDF-1.7"));
  const saved = await upload(big, "q", "Confirmation <1>.pdf");
  assert.equal(saved.http, 201, saved.error);
  assert.equal(saved.files[0].filename, "Confirmation _1_.pdf");
  const res = await GET(new Request(url("files", `?id=${saved.files[0].id}`)), at("files"));
  assert.deepEqual([res.headers.get("content-type"), res.headers.get("content-disposition").startsWith("attachment"), res.headers.get("cache-control")], ["application/pdf", true, "private, no-store"]);
  assert.ok(Buffer.from(await res.arrayBuffer()).equals(Buffer.from(big)));
  assert.equal((await upload(new TextEncoder().encode("<html><script>"))).http, 415);
  assert.equal((await upload(big, "nope")).http, 404);
  assert.equal((await upload(new Uint8Array(5_000_001))).http, 413);
  await remove("hotel-quotes", "q");
  assert.equal(sqlite.prepare("SELECT (SELECT COUNT(*) FROM travel_files) + (SELECT COUNT(*) FROM travel_file_parts) AS n").get().n, 0);
});

test("bookings can be found to link a voucher, and the hotel's contacts are remembered", async () => {
  sqlite.prepare("INSERT INTO travel_requests (reference, request_key, kind, party_size, status, email, phone, created_at, details) VALUES ('TV-ABC12', 'k', 'booking', 2, 'confirmed', 'asha@example.test', '9876543210', '2027', ?)").run(JSON.stringify({ lead: { name: "Asha K" }, packageTitle: "Munnar", startDate: "2027-01-12" }));
  for (const q of ["ABC12", "asha k", "98765"]) assert.deepEqual((await get("bookings", `?q=${encodeURIComponent(q)}`)).bookings.map((b) => [b.reference, b.name, b.title]), [["TV-ABC12", "Asha K", "Munnar"]]);
  await saveAs("hotel-vouchers", "v", { details: { ...H.blankHotelVoucher(T.DEFAULT_SETTINGS), guest: "Asha", bookingRef: "TV-ABC12", hotel: { ...H.blankHotel(), name: "Hill House", city: "Munnar", address: "12 Road", phone: "0486" } }, costs: H.blankHotelVoucherCosts() });
  assert.deepEqual((await get("hotel-vouchers", "?q=ABC12")).documents.map((d) => d.id), ["v"]);
  const [hotel] = (await get("hotels", "?q=hill")).hotels;
  assert.deepEqual([hotel.name, hotel.city, hotel.address, hotel.phone], ["Hill House", "Munnar", "12 Road", "0486"]);
});
