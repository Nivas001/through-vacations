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
  exports: { getServerSession: async () => session, getAuthEnv: async () => ({ TRAVEL_TEAM_EMAILS: "staff@example.test" }) },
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
    for (const resource of ["tours", "hotel-quotes", "hotel-vouchers", "flight-quotes", "ticket-vouchers", "papers", "settings", "clients", "hotels", "bookings", "files"]) assert.equal((await get(resource, "?q=asha")).http, status);
    for (const resource of ["tours", "hotel-quotes", "hotel-vouchers", "flight-quotes", "ticket-vouchers", "papers", "status", "sent", "email", "settings", "files"]) assert.equal((await post(resource, {})).http, status);
    for (const resource of ["tours", "hotel-quotes", "hotel-vouchers", "flight-quotes", "ticket-vouchers", "papers", "hotels", "files"]) assert.equal((await remove(resource, "a")).http, status);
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
  const v = H.voucherFromHotelQuote(q.details, q.costs, quote, T.DEFAULT_SETTINGS);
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
  const v = H.voucherFromHotelQuote(quote.details, quote.costs, quote, T.DEFAULT_SETTINGS);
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
  const v = H.voucherFromTour(details, details.options[0], details.options[0].stays[1], { number: "TV-QTN-0001", bookingRef: "TV-1" }, T.DEFAULT_SETTINGS);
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

// The customer's private page

const { POST: answerPost } = await import("../app/api/quotation/[token]/route.ts");
const { openLink } = await import("../lib/documents/links.ts");
const { tripDetailsSchema } = await import("../lib/travel/schemas.ts");
const { tripFrom } = await import("../lib/documents/booking.ts");
const customer = async (path, body, type = "application/json") => {
  const team = session;
  session = null;
  try {
    return await read(await answerPost(new Request(`https://example.test/api/quotation${path.slice(2)}`, { method: "POST", headers: { "Content-Type": type }, body: JSON.stringify(body) }), { params: Promise.resolve({ token: path.slice(3) }) }));
  } finally {
    session = team;
  }
};
const db = { prepare, batch };
const see = (path, today = "2026-12-26") => openLink(db, path.slice(3), today);
const share = (doc) => post("link", { id: doc.id, savedAt: doc.savedAt, on: true });
const far = { validUntil: "2099-01-01" };
const yes = (more) => ({ action: "accept", version: 1, option: 0, name: "Asha", agreed: true, ...more });

test("a customer link opens only its own quotation, and its address is not in the database", async () => {
  const doc = await share(await save("a", far));
  assert.equal(doc.http, 200);
  assert.match(doc.link.path, /^\/q\/[A-Za-z0-9_-]{24}$/);
  assert.equal((await share(doc)).link.path, doc.link.path, "sharing again keeps the same address");
  const token = doc.link.path.slice(3);
  const everything = sqlite.prepare("SELECT name FROM sqlite_master WHERE type = 'table'").all().map(({ name }) => JSON.stringify(sqlite.prepare(`SELECT * FROM "${name}"`).all())).join("");
  assert.ok(!everything.includes(token));
  assert.equal((await see(doc.link.path)).shared.contents.guest, "Mrs. Asha");
  const other = await share(await save("b", { ...far, guest: "Mr. Ravi" }));
  assert.notEqual(other.link.path, doc.link.path);
  for (const wrong of [token.slice(0, -1) + (token.endsWith("A") ? "B" : "A"), "", "a", doc.id, "%", token + "x"]) assert.equal(await see(`/q/${wrong}`), null, wrong);
  assert.equal((await customer("/q/AAAAAAAAAAAAAAAAAAAAAAAA", yes())).http, 404);
});

test("only the team can make, switch off or book, and vouchers have no link", async () => {
  const doc = await save("a", far);
  session = null;
  assert.equal((await share(doc)).http, 401);
  session = { user: { id: "customer", email: "c@example.test" } };
  assert.equal((await share(doc)).http, 403);
  assert.equal((await post("book", { id: "a", savedAt: doc.savedAt, option: 0 })).http, 403);
  assert.equal((await get("booking", "?reference=x")).http, 403);
  session = { user: { id: "staff", email: "staff@example.test", emailVerified: true } };
  const voucher = { details: { ...H.blankHotelVoucher(T.DEFAULT_SETTINGS), guest: "Asha" }, costs: H.blankHotelVoucherCosts() };
  const v = await post("hotel-vouchers", { id: "v", savedAt: null, ...voucher });
  assert.equal((await share(v)).http, 404);
});

test("switching a link off stops it for good, and deleting the quotation removes everything", async () => {
  const doc = await share(await save("a", far));
  const off = await post("link", { id: "a", savedAt: doc.savedAt, on: false });
  assert.equal(off.link, null);
  assert.equal(await see(doc.link.path), null);
  assert.equal((await customer(doc.link.path, yes())).http, 404);
  const again = await share(off);
  assert.notEqual(again.link.path, doc.link.path);
  assert.equal(await see(doc.link.path), null, "the old address stays off");
  await customer(again.link.path, { action: "ask", name: "Asha", message: "Is breakfast included?" });
  await remove("tours", "a");
  assert.equal(await see(again.link.path), null);
  for (const table of ["travel_document_links", "travel_document_answers", "travel_document_versions"]) assert.equal(sqlite.prepare(`SELECT COUNT(*) AS n FROM ${table}`).get().n, 0, table);
});

test("costs, notes and suppliers never reach the customer's page", async () => {
  const s = sample({ ...far, activities: [{ ...T.blankActivity(), name: "Boat", provider: "SECRET provider" }] });
  s.costs.note = "SECRET note";
  s.costs.shared.guide = 987654;
  const doc = await share(await post("tours", { id: "a", savedAt: null, ...s }));
  const page = JSON.stringify(await see(doc.link.path));
  assert.ok(!/SECRET|987654|98765 43210|"costs"|supplier|markup/i.test(page.replace(/"documentId.*?"shared"/, "")), page.slice(0, 400));
});

test("opening is recorded once, by the customer and not by the team", async () => {
  const doc = await share(await save("a", far));
  await post("sent", { id: "a", savedAt: doc.savedAt, how: "WhatsApp" });
  await answerPost(new Request("https://example.test/x", { method: "POST", headers: { "Content-Type": "application/json" }, body: '{"action":"viewed"}' }), { params: Promise.resolve({ token: doc.link.path.slice(3) }) });
  assert.deepEqual([(await get("tours", "?id=a")).status, (await get("tours", "?id=a")).link.openedAt], ["sent", null]);
  await customer(doc.link.path, { action: "viewed" });
  await customer(doc.link.path, { action: "viewed" });
  const seen = await get("tours", "?id=a");
  assert.equal(seen.status, "viewed");
  assert.ok(seen.link.openedAt);
  assert.equal(seen.events.filter((e) => e.what === "Opened the customer link").length, 1);
});

test("accepting keeps the option, price and name, tells the team, and works once", async () => {
  const doc = await share(await save("a", far));
  await post("sent", { id: "a", savedAt: doc.savedAt, how: "WhatsApp" });
  for (const [bad, why] of [[{ agreed: false }, /Tick the box/], [{ name: " " }, /your name/], [{ option: 7 }, /just changed/], [{ version: 2 }, /just changed/], [{ version: "1" }, /./]]) {
    const no = await customer(doc.link.path, yes(bad));
    assert.ok(no.http >= 400, JSON.stringify(bad));
    assert.match(no.error, why);
  }
  assert.equal(mail.length, 0);
  const done = await customer(doc.link.path, yes({ option: 1 }));
  assert.deepEqual([done.http, done.state, done.accepted.optionName, done.accepted.price, done.accepted.name], [201, "accepted", "Hotel option 02", 45000, "Asha"]);
  assert.equal(mail.length, 1);
  assert.match(mail[0].subject, /^Accepted: Mrs\. Asha/);
  assert.match(mail[0].html, /45,000/);
  assert.equal((await customer(doc.link.path, yes({ option: 1 }))).http, 200, "pressing twice is fine");
  assert.equal((await customer(doc.link.path, yes({ option: 0 }))).http, 409, "but not for another option");
  assert.equal(mail.length, 1);
  const saved = await get("tours", "?id=a");
  assert.deepEqual([saved.status, saved.answers.length, saved.answers[0].option], ["accepted", 1, 1]);
});

test("a changed quotation can't be accepted until it is sent again", async () => {
  const doc = await share(await save("a", far));
  const sent = await post("sent", { id: "a", savedAt: doc.savedAt, how: "WhatsApp" });
  await pause();
  const changed = await save("a", { ...far, title: "New plan" }, sent.savedAt);
  assert.equal(changed.version, 2);
  const before = await see(doc.link.path);
  assert.deepEqual([before.shared.state, before.shared.version, before.shared.contents.title], ["changing", 1, "Kerala tour"]);
  assert.equal((await customer(doc.link.path, yes())).http, 409);
  assert.equal((await customer(doc.link.path, yes({ version: 2 }))).http, 409);
  await post("sent", { id: "a", savedAt: changed.savedAt, how: "WhatsApp" });
  assert.equal((await see(doc.link.path)).shared.contents.title, "New plan");
  assert.equal((await customer(doc.link.path, yes())).http, 409, "a page left open from before is refused");
  assert.equal((await customer(doc.link.path, yes({ version: 2 }))).http, 201);
  // Changed after they accepted: their yes to version 2 is kept, and does not count for version 3.
  await pause();
  const third = await save("a", { ...far, title: "Third plan" }, changed.savedAt);
  await post("sent", { id: "a", savedAt: third.savedAt, how: "WhatsApp" });
  const now = await see(doc.link.path);
  assert.deepEqual([now.shared.state, now.shared.accepted], ["open", null]);
  assert.equal((await get("tours", "?id=a")).answers[0].version, 2);
});

test("before it is sent, the page follows the changes and no new version is made", async () => {
  const doc = await share(await save("a", far));
  await pause();
  const changed = await save("a", { ...far, title: "Better title" }, doc.savedAt);
  assert.deepEqual([changed.version, changed.status], [1, "draft"]);
  assert.equal((await see(doc.link.path)).shared.contents.title, "Better title");
  await customer(doc.link.path, { action: "viewed" });
  await pause();
  const after = await save("a", { ...far, title: "Changed after they read it" }, changed.savedAt);
  assert.deepEqual([after.version, after.status], [2, "amended"]);
  assert.equal((await see(doc.link.path)).shared.contents.title, "Better title");
});

test("expired, closed and price-less quotations can't be accepted", async () => {
  const old = await share(await save("a", { validUntil: "2026-12-25" }));
  assert.equal((await see(old.link.path, "2026-12-25")).shared.state, "open", "the last day still counts");
  assert.equal((await see(old.link.path, "2026-12-26")).shared.state, "expired");
  const doc = await share(await save("b", far));
  await post("status", { id: "b", status: "rejected" });
  assert.equal((await see(doc.link.path)).shared.state, "closed");
  assert.equal((await customer(doc.link.path, yes())).http, 409);
  const free = sample(far);
  free.costs = T.blankCosts();
  const none = await share(await post("tours", { id: "c", savedAt: null, ...free }));
  assert.match((await customer(none.link.path, yes())).error, /no price/);
});

test("questions reach the team, as plain text, and can't be sent without end", async () => {
  const doc = await share(await save("a", far));
  assert.equal((await customer(doc.link.path, { action: "ask", name: "Asha", message: "<img src=x> Any lift?" })).http, 201);
  assert.match(mail[0].html, /&lt;img src=x&gt; Any lift\?/);
  for (let i = 0; i < 4; i++) await customer(doc.link.path, { action: "ask", name: "Asha", message: `Question ${i}` });
  assert.equal((await customer(doc.link.path, { action: "ask", name: "Asha", message: "One more" })).http, 429);
  assert.equal(mail.length, 5);
  assert.equal((await customer(doc.link.path, { action: "ask", name: "Asha", message: "x".repeat(1001) })).http, 400);
  assert.equal((await customer(doc.link.path, { action: "ask", name: "Asha", message: "x".repeat(9000) })).http, 413);
  assert.equal((await customer(doc.link.path, { action: "viewed" }, "text/plain")).http, 415);
});

test("one booking is made from a quotation, however often it is asked for", async () => {
  const doc = await share(await save("a", { ...far, email: "Asha@Example.test", children: 1, notes: ["Carry ID"] }));
  await customer(doc.link.path, yes({ option: 1 }));
  const book = (more) => post("book", { id: "a", savedAt: doc.savedAt, option: 1, ...more });
  const [one, two] = await Promise.all([book(), book()]);
  assert.deepEqual([one.http, two.http].sort(), [200, 201]);
  assert.equal(one.bookingRef, two.bookingRef);
  assert.equal((await book({ option: 0 })).bookingRef, one.bookingRef);
  assert.equal(one.status, "confirmed");
  const rows = sqlite.prepare("SELECT * FROM travel_requests").all();
  assert.equal(rows.length, 1);
  const row = JSON.parse(rows[0].details);
  assert.deepEqual([rows[0].status, rows[0].party_size, rows[0].email, rows[0].phone, rows[0].traveler_id], ["contacted", 3, "asha@example.test", "919876543210", null]);
  assert.deepEqual([row.packageTitle, row.startDate, row.estimate, row.selectedOption, row.lead.phone, row.rooms], ["Kerala tour", "2027-01-12", 45000, "Hotel option 02", "+919876543210", 2]);
  const meta = sqlite.prepare("SELECT * FROM travel_request_meta").get();
  assert.equal(meta.confirmed_total, 45000);
  const trip = JSON.parse(meta.trip_details_json);
  assert.deepEqual([trip.publishedToProfile, trip.hotels.map((h) => [h.name, h.checkIn, h.checkOut]), trip.finalItinerary.length, trip.rulesAndNotes], [false, [["Grand", "2027-01-12", "2027-01-14"]], 3, ["Carry ID"]]);
  assert.ok(!/12000|supplier/i.test(rows[0].details + meta.trip_details_json));
  assert.equal((await see(doc.link.path)).shared.state, "booked");
  assert.deepEqual((await get("booking", `?reference=${one.bookingRef}`)).documents.map((d) => d.number), [one.number]);
  // Saving the quotation later must not cut it off from its booking.
  await pause();
  assert.equal((await save("a", { ...far, title: "Later" }, doc.savedAt)).bookingRef, one.bookingRef);
});

test("an account is linked only when its email address was proved", async () => {
  sqlite.exec("INSERT INTO user (id, name, email, email_verified, created_at, updated_at) VALUES ('u1', 'A', 'yes@example.test', 1, 0, 0), ('u2', 'B', 'no@example.test', 0, 0, 0)");
  for (const [id, email] of [["a", "yes@example.test"], ["b", "no@example.test"], ["c", ""]]) {
    const doc = await save(id, { ...far, email });
    assert.equal((await post("book", { id, savedAt: doc.savedAt, option: 0 })).http, 201);
  }
  assert.deepEqual(sqlite.prepare("SELECT traveler_id FROM travel_requests ORDER BY rowid").all().map((r) => r.traveler_id), ["u1", null, null]);
});

test("a booking needs a price, a date and a customer, and an unchanged quotation", async () => {
  const none = sample();
  none.costs = T.blankCosts();
  const free = await post("tours", { id: "a", savedAt: null, ...none });
  assert.match((await post("book", { id: "a", savedAt: free.savedAt, option: 0 })).error, /price/);
  const undated = await save("b", { startDate: "" });
  assert.match((await post("book", { id: "b", savedAt: undated.savedAt, option: 0 })).error, /day the trip starts/);
  const quiet = await save("c", { phone: "", email: "" });
  assert.match((await post("book", { id: "c", savedAt: quiet.savedAt, option: 0 })).error, /phone number or email/);
  assert.equal((await post("book", { id: "c", savedAt: "2020-01-01T00:00:00.000Z", option: 0 })).http, 409);
  assert.equal(sqlite.prepare("SELECT COUNT(*) AS n FROM travel_requests").get().n, 0);
});

test("a very long quotation still makes trip details the booking page can save", () => {
  const long = "word ".repeat(900);
  const day = (i) => ({ ...T.blankDay(), id: `d${i}`, title: long.slice(0, 200), from: long.slice(0, 200), activities: long, overnight: "stay", overnightText: long });
  const { details, costs } = sample({ days: Array.from({ length: 60 }, (_, i) => day(i)), notes: Array.from({ length: 50 }, () => long), transport: { vehicle: long, count: 3, ac: "AC", pickup: long, drop: long, covers: long } });
  details.options[0].stays = Array.from({ length: 30 }, (_, i) => ({ ...T.blankStay(), id: `s${i}`, hotel: long, location: long, roomType: long, mapUrl: "" }));
  const contents = customerContents(details, costs, T.DEFAULT_SETTINGS, { thvId: "T", number: "N" });
  const checked = tripDetailsSchema.safeParse(tripFrom({ kind: "tour", contents }, 0));
  assert.ok(checked.success, JSON.stringify(checked.error?.issues?.[0]));
});

test("a hotel quotation can be accepted, booked and made into a voucher that names its booking", async () => {
  const details = { ...H.blankHotelQuote(T.DEFAULT_SETTINGS), ...far, guest: "Bala", phone: "9876543210", checkIn: "2027-02-10", checkOut: "2027-02-12", hotel: { ...H.blankHotel(), name: "Sea House", city: "Goa", phone: "SECRET" }, rooms: [{ ...H.blankRoom(), id: "r1", type: "Deluxe", rooms: 2 }] };
  const quote = await share(await post("hotel-quotes", { id: "h", savedAt: null, details, costs: { ...H.blankHotelQuoteCosts(), final: 20000, supplier: "SECRET" } }));
  assert.ok(!JSON.stringify((await see(quote.link.path)).shared).includes("SECRET"));
  assert.equal((await customer(quote.link.path, yes())).accepted.optionName, "Sea House");
  const booked = await post("book", { id: "h", savedAt: quote.savedAt, option: 0 });
  assert.equal(booked.http, 201);
  assert.equal(JSON.parse(sqlite.prepare("SELECT details FROM travel_requests").get().details).startDate, "2027-02-10");
  const v = H.voucherFromHotelQuote(booked.details, booked.costs, booked, T.DEFAULT_SETTINGS);
  assert.equal(v.details.bookingRef, booked.bookingRef);
});

test("a quotation email opens the customer's page", async () => {
  const doc = await save("a", far);
  const pdf = Buffer.from("%PDF-1.7 test").toString("base64");
  const done = await post("email", { id: "a", savedAt: doc.savedAt, to: "asha@example.test", message: "", pdf });
  assert.equal(done.http, 200);
  assert.ok(mail[0].html.includes(done.link.path));
  assert.equal((await see(done.link.path)).shared.state, "open");
});

// Transport

const R = await import("../lib/documents/transport.ts");
const ids = { thvId: "T", number: "N" };
function ride(change = {}, money = {}) {
  const vehicle = (id, more) => ({ ...R.blankVehicle(), id, type: "Innova", ...more });
  const details = {
    ...R.blankTransportQuote(T.DEFAULT_SETTINGS), ...far, guest: "Mr. Ravi", phone: "98765 43210", tripName: "Ooty weekend", tripType: "Round trip", pickup: "Puducherry", drop: "Ooty", via: ["Salem", " "], startDate: "2027-02-05", startTime: "5:30 am", endDate: "2027-02-07",
    passengers: 10, km: 600, vehicles: [vehicle("v1", { count: 2, seats: 7 }), vehicle("v2", { type: "Tempo Traveller", seats: 12 })], schedule: [{ id: "d1", title: "Drive up", plan: "- Breakfast stop\n\n• Reach Ooty" }, { id: "d2", title: "", plan: "" }, { id: "d3", title: "Home", plan: "" }], ...change,
  };
  const costs = { ...R.blankTransportQuoteCosts(), vehicles: { v1: { by: "km", rate: 14, minKm: 250 }, v2: { by: "day", rate: 5000, minKm: null } }, bata: 400, ...money };
  costs.trip = { ...costs.trip, toll: 900, ...money.trip };
  return { details, costs };
}

test("transport: by the trip, day or kilometre, with the least km a day, bata, discount and tax", () => {
  const { details, costs } = ride({}, { markup: { kind: "%", value: 10 }, discount: { kind: "₹", value: 500 }, tax: { kind: "%", value: 5 } });
  const p = R.priceTransport(details, costs);
  // 250 km a day for 3 days is more than the 600 km of the trip.
  assert.deepEqual(p.vehicles.map((v) => [v.units, v.total]), [[750, 14 * 750 * 2], [3, 15000]]);
  assert.deepEqual([p.days, p.count, p.bata], [3, 3, 400 * 3 * 3]);
  assert.equal(p.supplier, 21000 + 15000 + 3600 + 900);
  assert.deepEqual([p.before, p.discount, p.tax, p.price], [44550, 500, 2203, 44550 - 500 + 2203]);
  assert.equal(p.profit, 44550 - 500 - 40500, "tax is not profit");
  assert.equal(p.advance + p.balance, p.price);
  assert.deepEqual(R.priceTransport({ ...details, km: 900 }, costs).vehicles[0].units, 900);
  assert.equal(R.priceTransport({ ...details, startDate: "", endDate: "", days: 4 }, costs).days, 4);
  assert.equal(R.priceTransport({ ...details, endDate: "" }, costs).days, 1);
  assert.deepEqual([R.priceTransport(details, { ...costs, lump: 30000 }).supplier, R.priceTransport(details, { ...costs, final: 100 }).belowCost], [30000, true]);
  assert.equal(R.priceTransport(details, { ...costs, discount: { kind: "₹", value: 9999999 } }).price, 0, "never below nothing");
});

test("transport: the lines a customer sees always add up to the total", () => {
  for (const [markup, discount, tax] of [[7.7, 3.3, 5], [0, 0, 18], [12.5, 0, 0], [33.3, 99.9, 12]]) {
    const { details, costs } = ride({}, { markup: { kind: "%", value: markup }, discount: { kind: "%", value: discount }, tax: { kind: "%", value: tax } });
    const doc = R.transportQuoteContents(details, costs, T.DEFAULT_SETTINGS, ids);
    if (doc.breakdown.length) assert.equal(doc.breakdown.reduce((n, row) => n + row.amount, 0), doc.price);
    else assert.ok(!discount && !tax);
    assert.equal(doc.payments.reduce((n, row) => n + row.amount, 0), doc.price);
    assert.deepEqual(R.transportQuoteContents(details, { ...costs, final: 9000 }, T.DEFAULT_SETTINGS, ids).breakdown, [], "a typed price has no lines");
    assert.deepEqual(R.transportQuoteContents({ ...details, showBreakdown: false }, costs, T.DEFAULT_SETTINGS, ids).breakdown, []);
  }
});

test("transport: the customer's copy says what is covered, and dates each day by its place", () => {
  const { details, costs } = ride({ extraKm: 18 });
  details.covers = { ...details.covers, fuel: { is: "included", rate: "left over" }, toll: { is: "extra", rate: "" }, night: { is: "extra", rate: "₹500 a night" } };
  const doc = R.transportQuoteContents(details, costs, T.DEFAULT_SETTINGS, ids);
  assert.deepEqual(doc.inclusions, ["Fuel"]);
  assert.deepEqual(doc.extras, [{ label: "Each extra kilometre", rate: "₹18" }, { label: "Toll", rate: "As charged on the trip" }, { label: "Night driving", rate: "₹500 a night" }]);
  assert.deepEqual(doc.schedule, [{ date: "2027-02-05", number: 1, title: "Drive up", plan: ["Breakfast stop", "Reach Ooty"] }, { date: "2027-02-07", number: 3, title: "Home", plan: [] }]);
  assert.deepEqual([doc.trip.via, doc.trip.days, doc.people, doc.cover], [["Salem"], 3, "10 passengers", "hills"]);
  const none = R.transportQuoteContents(R.blankTransportQuote(T.DEFAULT_SETTINGS), R.blankTransportQuoteCosts(), T.DEFAULT_SETTINGS, ids);
  assert.deepEqual([none.price, none.vehicles, none.schedule, none.policies, none.trip.days], [undefined, [], [], [], undefined]);
});

test("transport: problems are pointed out before sending", () => {
  const { details, costs } = ride({ passengers: 40, endDate: "2027-02-01" });
  const texts = R.transportQuoteProblems(details, costs, "2027-01-01").map((p) => p.text).join("|");
  for (const expected of [/26 seats for 40 passengers/, /return date is before/, /fuel, driver bata, toll/, /cancellation/]) assert.match(texts, expected);
  const v = { ...R.blankTransportVoucher(T.DEFAULT_SETTINGS), guest: "R", pickup: "P", startDate: "2027-02-05", startTime: "5 am" };
  assert.match(R.transportVoucherProblems(v, "2027-01-01").map((p) => p.text).join("|"), /they will follow/);
  const known = { ...v, vehicles: [{ ...v.vehicles[0], number: "PY 01", driver: "D", driverPhone: "1" }], emergency: { name: "", phone: "1" } };
  assert.deepEqual(R.transportVoucherProblems(known, "2027-01-01"), []);
});

test("transport: quotation, voucher, numbers, booking and the customer's page", async () => {
  const quote = await share(await saveAs("transport-quotes", "r", ride({ email: "ravi@example.test" }, { final: 45000 })));
  assert.equal(quote.http, 200, quote.error);
  assert.deepEqual([quote.thvId, quote.number], ["THV000001", "TV-TRN-0001"]);
  assert.deepEqual((await get("transport-quotes", "?q=ooty")).documents.map((d) => [d.title, d.destination, d.startDate, d.price]), [["Ooty weekend", "Ooty", "2027-02-05", "₹45,000"]]);
  assert.equal((await customer(quote.link.path, yes())).accepted.optionName, "Ooty weekend");
  assert.match(mail[0].html, /Ooty weekend/);
  const booked = await post("book", { id: "r", savedAt: quote.savedAt, option: 0 });
  assert.equal(booked.http, 201, booked.error);
  const row = JSON.parse(sqlite.prepare("SELECT details FROM travel_requests").get().details);
  assert.deepEqual([row.packageTitle, row.startDate, row.adults, row.children, row.rooms, row.estimate], ["Ooty weekend", "2027-02-05", 10, 0, 0, 45000]);
  const trip = tripDetailsSchema.parse(JSON.parse(sqlite.prepare("SELECT trip_details_json FROM travel_request_meta").get().trip_details_json));
  assert.deepEqual(trip.transport.map((t) => [t.mode, t.pickupPoint, t.reportingTime]), [["2 × Innova", "Puducherry", "5:30 am"], ["Tempo Traveller", "Puducherry", "5:30 am"]]);
  assert.deepEqual(trip.finalItinerary.map((d) => d.title), ["Drive up", "Home"]);

  const made = R.voucherFromTransportQuote(booked.details, booked.costs, booked, T.DEFAULT_SETTINGS);
  assert.deepEqual([made.details.vehicles.length, made.details.returnTo, made.details.bookingRef, made.details.quotationRef, made.costs.cost, made.costs.price], [3, "Puducherry", booked.bookingRef, "TV-TRN-0001", 40500, 45000]);
  const voucher = await saveAs("transport-vouchers", "w", made, null, "r");
  assert.equal(voucher.http, 200, voucher.error);
  assert.deepEqual([voucher.thvId, voucher.number], ["THV000001", "TV-TV-0001"]);
  assert.equal((await share(voucher)).http, 404, "a voucher has no customer page");
  assert.deepEqual((await get("booking", `?reference=${booked.bookingRef}`)).documents.map((d) => d.number), ["TV-TRN-0001", "TV-TV-0001"]);
  assert.equal((await get("hotel-vouchers", "?id=w")).http, 404);
  // Driver added after it was sent: the passenger gets version 2.
  await post("sent", { id: "w", savedAt: voucher.savedAt, how: "WhatsApp" });
  await pause();
  const later = await saveAs("transport-vouchers", "w", { details: { ...voucher.details, vehicles: voucher.details.vehicles.map((v) => ({ ...v, number: "py 01 ab 1234", driver: "Kumar" })) }, costs: voucher.costs }, voucher.savedAt);
  assert.deepEqual([later.version, later.status], [2, "amended"]);
});

test("transport: no cost, operator or note leaves the team, and the customer's phone is only on the driver's copy", async () => {
  let n = 700_000;
  const planted = [];
  const mark = () => { n += 13; planted.push(String(n), n.toLocaleString("en-IN")); return n; };
  const q = ride({ km: null }, { vehicles: { v1: { by: "package", rate: mark(), minKm: null }, v2: { by: "day", rate: mark(), minKm: null } }, extraKm: 3, extraKmRate: mark(), bata: mark(), trip: Object.fromEntries(Object.keys(R.TRIP_COSTS).map((k) => [k, mark()])), service: mark(), markup: { kind: "₹", value: mark() }, final: 50000, supplier: "SECRET-S", supplierContact: "SECRET-C", note: "SECRET-N" });
  const v = R.voucherFromTransportQuote(q.details, q.costs, { number: "Q", bookingRef: "B" }, T.DEFAULT_SETTINGS);
  v.costs = { ...v.costs, cost: mark(), price: mark(), paid: mark(), supplierPayment: "Part paid", note: "SECRET-N" };
  const copies = {
    quote: R.transportQuoteContents(q.details, q.costs, T.DEFAULT_SETTINGS, ids), voucher: R.transportVoucherContents(v.details, T.DEFAULT_SETTINGS, ids),
    operator: R.transportSupplierContents({ voucher: v.details }, "operator", T.DEFAULT_SETTINGS, ids), asked: R.transportSupplierContents({ quote: q.details }, "operator", T.DEFAULT_SETTINGS, ids), driver: R.transportSupplierContents({ voucher: v.details }, "driver", T.DEFAULT_SETTINGS, ids),
  };
  for (const [name, doc] of Object.entries(copies)) {
    const text = JSON.stringify(doc);
    assert.match(text, /Ooty/);
    assert.doesNotMatch(text, /SECRET|Part paid/, name);
    for (const value of planted) assert.ok(!text.includes(value), `${value} is on the ${name} copy`);
    if (name !== "quote") assert.doesNotMatch(text, /50000|50,000/, name);
    assert.equal(/98765/.test(text), name === "voucher" || name === "driver", name);
  }
  assert.match(JSON.stringify(R.transportVoucherInternal(v.details, v.costs, ids)), /SECRET-S/);
});

test("transport: a tour's vehicle becomes a voucher with its days, and unsafe details are refused", async () => {
  const { details } = sample();
  details.transport = { ...details.transport, vehicle: "Innova Crysta", count: 2, pickup: "Kochi airport", drop: "Kochi" };
  const v = R.transportVoucherFromTour(details, { number: "TV-QTN-0001", bookingRef: "" }, T.DEFAULT_SETTINGS);
  assert.deepEqual([v.details.vehicles.map((x) => x.type), v.details.startDate, v.details.endDate, v.details.schedule.length, v.details.passengers], [["Innova Crysta", "Innova Crysta"], "2027-01-12", "2027-01-14", 3, 2]);
  assert.equal((await saveAs("transport-vouchers", "x", v)).http, 200);
  assert.match((await saveAs("transport-quotes", "y", ride({ pickupMap: "javascript:alert(1)" }))).error, /map link/i);
  assert.match((await saveAs("transport-quotes", "y", ride({ guest: "", pickup: "", tripName: "" }))).error, /customer's name or the pickup/);
});

test("transport: settings saved before transport existed still open and save", async () => {
  const { transportPolicies: _p, transportInstructions: _i, ...older } = T.DEFAULT_SETTINGS;
  void _p; void _i;
  sqlite.prepare("INSERT INTO travel_document_settings (id, value, saved_at) VALUES (1, ?, '2026-01-01')").run(JSON.stringify(older));
  const { settings, savedAt, series } = await get("settings");
  assert.deepEqual([settings.transportPolicies.length, settings.transportInstructions.length], [9, 1]);
  assert.ok(series.some((s) => s.name === "transport-voucher" && s.prefix === "TV-TV-"));
  assert.equal((await post("settings", { savedAt, settings, series })).http, 200);
});

// Activities

const A = await import("../lib/documents/activity.ts");
function fun(change = {}, money = {}) {
  const item = (id, more) => ({ ...A.blankQuoteActivity(), id, ...more });
  const details = {
    ...A.blankActivityQuote(T.DEFAULT_SETTINGS), ...far, guest: "Ms. Uma", phone: "98765 43210", destination: "Pondicherry", adults: 4, children: 1, childAges: "11",
    activities: [
      item("a1", { name: "Scuba dive", category: "Scuba Diving", location: "Rock Beach", date: "2027-02-14", time: "7 am", reporting: "Front desk", provider: "SECRET-PROVIDER", adults: 3, children: 0 }),
      item("a2", { name: "Boat ride", date: "2027-02-13", duration: "1 hour" }), item("a3", {}),
    ], ...change,
  };
  const rates = (more) => ({ ...A.blankRates(), ...more });
  return { details, costs: { ...A.blankActivityQuoteCosts(), activities: { a1: rates({ adult: 3000, child: 1000, equipment: 500 }), a2: rates({ adult: 400, child: 200, group: 100 }) }, ...money } };
}

test("activities: each one counts its own people, then markup, discount and tax", () => {
  const { details, costs } = fun({}, { markup: { kind: "%", value: 10 }, discount: { kind: "₹", value: 200 }, tax: { kind: "%", value: 5 } });
  const p = A.priceActivities(details, costs);
  assert.deepEqual(p.activities.map((a) => a.total), [3 * 3000 + 500, 4 * 400 + 200 + 100, 0]);
  assert.deepEqual([p.supplier, p.before, p.tax, p.price], [11400, 12540, 617, 12540 - 200 + 617]);
  assert.deepEqual([p.profit, p.perPerson, p.advance + p.balance], [940, Math.round(p.price / 5), p.price]);
  assert.equal(A.priceActivities(details, { ...costs, lump: 5000 }).supplier, 5000);
  assert.equal(A.priceActivities({ ...details, adults: null, children: null }, costs).perPerson, 0);
  const doc = A.activityQuoteContents({ ...details, showPerPerson: true }, costs, T.DEFAULT_SETTINGS, ids);
  assert.equal(doc.breakdown.reduce((n, row) => n + row.amount, 0), doc.price);
  assert.equal(doc.perPerson, p.perPerson);
});

test("activities: the customer's copy names who joins, the days and what is covered, and never the provider", () => {
  const { details, costs } = fun({ names: ["Uma", " "] });
  details.covers = { ...details.covers, safety: { is: "included", rate: "" }, transfers: { is: "extra", rate: "" } };
  const doc = A.activityQuoteContents(details, costs, T.DEFAULT_SETTINGS, ids);
  assert.deepEqual([doc.title, doc.startDate, doc.endDate, doc.people, doc.names, doc.cover], ["Scuba dive and Boat ride", "2027-02-13", "2027-02-14", "4 adults and 1 child", ["Uma"], "beach"]);
  assert.deepEqual(doc.activities.map((a) => [a.name, a.people]), [["Scuba dive", "3 adults"], ["Boat ride", undefined]], "an unnamed one is not printed");
  assert.deepEqual([doc.inclusions, doc.extras], [["Safety equipment"], [{ label: "Transfers", rate: "Ask us for the price" }]]);
  assert.doesNotMatch(JSON.stringify(doc), /SECRET/);
  assert.match(JSON.stringify(A.activityQuoteInternal(details, costs, ids)), /SECRET-PROVIDER/);
  assert.equal(A.activityTitle({ title: "", destination: "Goa", activities: ["a", "b", "c"].map((name) => ({ name })) }), "3 activities in Goa");
  const none = A.activityQuoteContents(A.blankActivityQuote(T.DEFAULT_SETTINGS), A.blankActivityQuoteCosts(), T.DEFAULT_SETTINGS, ids);
  assert.deepEqual([none.price, none.activities, none.policies, none.startDate], [undefined, [], [], undefined]);
});

test("activities: quotation, booking, one voucher for each, and the customer's page", async () => {
  const quote = await share(await saveAs("activity-quotes", "f", fun({}, { final: 15000, supplier: "SECRET-S" })));
  assert.equal(quote.http, 200, quote.error);
  assert.equal(quote.number, "TV-ACT-0001");
  assert.deepEqual((await get("activity-quotes", "?q=scuba")).documents.map((d) => [d.title, d.destination, d.startDate, d.price]), [["Scuba dive and Boat ride", "Pondicherry", "2027-02-13", "₹15,000"]]);
  assert.doesNotMatch(JSON.stringify((await see(quote.link.path)).shared), /SECRET/);
  assert.equal((await customer(quote.link.path, yes())).accepted.optionName, "Scuba dive and Boat ride");
  const booked = await post("book", { id: "f", savedAt: quote.savedAt, option: 0 });
  assert.equal(booked.http, 201, booked.error);
  const row = JSON.parse(sqlite.prepare("SELECT details FROM travel_requests").get().details);
  assert.deepEqual([row.startDate, row.adults, row.children, row.rooms], ["2027-02-13", 4, 1, 0]);
  const trip = tripDetailsSchema.parse(JSON.parse(sqlite.prepare("SELECT trip_details_json FROM travel_request_meta").get().trip_details_json));
  assert.deepEqual(trip.finalItinerary.map((d) => d.title), ["Boat ride", "Scuba dive"], "in the order of the days");
  assert.match(trip.finalItinerary[1].description, /14 Feb 2027, 7 am\nReport at Front desk/);
  assert.doesNotMatch(JSON.stringify(trip), /SECRET/);

  const [dive, boat] = booked.details.activities;
  const made = A.voucherFromActivityQuote(booked.details, booked.costs, dive, booked, T.DEFAULT_SETTINGS);
  assert.deepEqual([made.details.adults, made.details.children, made.details.tickets, made.details.activity.provider, made.costs.price, made.costs.cost], [3, null, 3, "SECRET-PROVIDER", null, null], "the price is for both, so it is not copied to one");
  const one = await saveAs("activity-vouchers", "g1", made, null, "f");
  const two = await saveAs("activity-vouchers", "g2", A.voucherFromActivityQuote(booked.details, booked.costs, boat, booked, T.DEFAULT_SETTINGS), null, "f");
  assert.deepEqual([one.http, one.number, two.number, one.thvId, two.thvId], [200, "TV-AV-0001", "TV-AV-0002", "THV000001", "THV000001"]);
  assert.deepEqual((await get("booking", `?reference=${booked.bookingRef}`)).documents.map((d) => d.number), ["TV-ACT-0001", "TV-AV-0001", "TV-AV-0002"]);
  assert.equal((await share(one)).http, 404);
  const single = fun({ activities: [fun().details.activities[1]] });
  assert.equal(A.voucherFromActivityQuote(single.details, { ...single.costs, final: 3000 }, single.details.activities[0], { number: "", bookingRef: "" }, T.DEFAULT_SETTINGS).costs.price, 3000);
});

test("activities: no money or note is on a voucher, and the provider gets no phone number", () => {
  const { details } = fun();
  const v = { ...A.blankActivityVoucher(T.DEFAULT_SETTINGS), guest: "Uma", phone: "98765 43210", bookingRef: "TV-BOOK", activity: details.activities[0], reportTime: "6:45 am", payment: "Prepaid", requests: ["Can't swim"], names: ["Uma"] };
  const mine = JSON.stringify(A.activityVoucherContents(v, T.DEFAULT_SETTINGS, ids)), theirs = JSON.stringify(A.activityProviderContents(v, T.DEFAULT_SETTINGS, ids));
  assert.match(mine, /98765/);
  assert.match(theirs, /Can't swim/);
  assert.doesNotMatch(theirs, /98765|TV-BOOK|Prepaid/);
  const texts = (more) => A.activityVoucherProblems({ ...v, ...more }, "2027-01-01").map((p) => p.text).join("|");
  assert.match(texts({}), /no confirmation number/);
  assert.match(texts({ bookingState: "On request", ticketRef: "X" }), /still says/);
  assert.equal(texts({ confirmationNumber: "X" }), "");
});

test("activities: one from a tour takes its day and people, and settings from before still open", async () => {
  const { details } = sample({ activities: [{ ...T.blankActivity(), id: "x", name: "Boat", dayId: "d2", time: "3 pm", provider: "P", remarks: "Bring a cap" }] });
  const v = A.voucherFromTourActivity(details, details.activities[0], { number: "Q", bookingRef: "" }, T.DEFAULT_SETTINGS);
  assert.deepEqual([v.details.activity.date, v.details.activity.time, v.details.tickets, v.details.requests, v.costs], ["2027-01-13", "3 pm", 2, ["Bring a cap"], A.blankActivityVoucherCosts()]);
  assert.equal((await saveAs("activity-vouchers", "z", v)).http, 200);
  assert.match((await saveAs("activity-quotes", "y", fun({ activities: [{ ...fun().details.activities[0], mapUrl: "http://x" }] }))).error, /map link/i);
  const { activityPolicies: _p, activityInstructions: _i, ...older } = T.DEFAULT_SETTINGS;
  void _p; void _i;
  sqlite.prepare("INSERT INTO travel_document_settings (id, value, saved_at) VALUES (1, ?, '2026-01-01')").run(JSON.stringify(older));
  assert.equal((await get("settings")).settings.activityPolicies.length, 7);
});

// Flights and trains

const K = await import("../lib/documents/ticket.ts");
const P = await import("../lib/documents/papers.ts");
const leg = (id, more) => ({ ...K.blankLeg(), id, carrier: "Sample Air", ...more });
function trip(change = {}, money = {}) {
  const details = {
    ...K.blankTicketQuote("flight", T.DEFAULT_SETTINGS), ...far, guest: "Ms. Uma", phone: "98765 43210", adults: 2, children: 1, infants: 1, tripType: "Round trip",
    journeys: [
      { id: "j1", legs: [
        leg("l1", { number: "SA 1", from: "Chennai (MAA)", to: "Mumbai (BOM), T2", date: "2027-02-12", time: "21:40", arriveDate: "2027-02-12", arriveTime: "23:35", baggage: "25 kg" }),
        leg("l2", { number: "SA 2", from: "Mumbai (BOM), T2", to: "Dubai (DXB)", date: "2027-02-13", time: "01:50", arriveDate: "2027-02-13", arriveTime: "03:45" }),
      ] },
      { id: "j2", legs: [leg("l3", { number: "SA 3", from: "Dubai (DXB)", to: "Chennai (MAA)", date: "2027-02-17", time: "22:15", arriveDate: "2027-02-18", arriveTime: "03:55" })] },
    ],
    passengers: [{ ...K.blankPassenger(), id: "p1", name: "UMA S", seat: "12A" }, { ...K.blankPassenger("Child"), id: "p2", name: " " }], ...change,
  };
  const { lines, ...rest } = money;
  return { details, costs: { ...K.blankTicketQuoteCosts(), adult: 20000, child: 15000, infant: 2000, ...rest, lines: { ...K.blankTicketQuoteCosts().lines, taxes: 9000, fee: 800, ...lines } } };
}

test("tickets: fares, charges, markup and the supplier's own price", () => {
  const { details, costs } = trip({}, { markup: { kind: "%", value: 10 }, discount: { kind: "₹", value: 500 } });
  const p = K.priceTicket("flight", details, costs);
  const paidOn = 2 * 20000 + 15000 + 2000 + 9000;
  assert.deepEqual([p.supplier, p.before, p.price, p.profit], [paidOn, paidOn * 1.1 + 800, paidOn * 1.1 + 300, paidOn * 0.1 + 300]);
  const rows = K.ticketQuoteContents("flight", details, costs, T.DEFAULT_SETTINGS, ids).breakdown;
  assert.deepEqual(rows, [{ label: "Fare", amount: 57000 + 6600 }, { label: "Airline taxes", amount: 9000 }, { label: "Convenience fee", amount: 800 }, { label: "Discount", amount: -500 }]);
  assert.equal(rows.reduce((n, row) => n + row.amount, 0), p.price);
  const cheaper = K.priceTicket("flight", details, { ...costs, lump: 60000 });
  assert.deepEqual([cheaper.price, cheaper.supplier, cheaper.profit], [p.price, 60000, p.price - 60000], "a cheaper supplier earns more and changes nothing for the customer");
  assert.equal(K.priceTicket("flight", details, { ...costs, lump: 90000 }).belowCost, true);
  assert.equal(K.priceTicket("train", details, costs).used.join(), "fee", "airline taxes left over do not reach a train");
  assert.deepEqual(K.ticketQuoteContents("flight", details, { ...costs, final: 70000 }, T.DEFAULT_SETTINGS, ids).breakdown, []);
  assert.deepEqual([p.perPerson, K.priceTicket("flight", { ...details, children: null, infants: null }, { ...costs, final: 50000 }).perPerson], [0, 25000], "an average of different fares would mislead");
});

test("tickets: titles, dates, waiting time and what the customer is shown", () => {
  const { details, costs } = trip({}, { supplier: "SECRET-S", note: "SECRET-N", lump: 61234 });
  const doc = K.ticketQuoteContents("flight", details, costs, T.DEFAULT_SETTINGS, ids);
  assert.deepEqual([doc.title, doc.startDate, doc.endDate, doc.people, doc.cover], ["Chennai to Dubai flights, round trip", "2027-02-12", "2027-02-17", "2 adults, 1 child and 1 infant", "dubai"]);
  assert.deepEqual(doc.journeys.map((j) => [j.label, j.legs.length]), [["Going", 2], ["Return", 1]]);
  assert.deepEqual([doc.journeys[0].legs[0].wait, doc.journeys[0].legs[1].wait], [undefined, "2 h 15 min"]);
  assert.deepEqual(doc.passengers, [{ name: "UMA S", type: "Adult", age: undefined, gender: undefined, berth: undefined }], "an unnamed row, seats and tickets are not on a quotation");
  assert.doesNotMatch(JSON.stringify(doc), /SECRET|61234|12A/);
  assert.match(JSON.stringify(K.ticketQuoteInternal("flight", details, costs, ids)), /SECRET-S.*SECRET-N/);
  assert.deepEqual(K.ticketDates(details), { first: "2027-02-12", back: "2027-02-17", last: "2027-02-18" });
  const oneWay = K.ticketQuoteContents("flight", { ...details, tripType: "One way" }, costs, T.DEFAULT_SETTINGS, ids);
  assert.deepEqual([oneWay.title, oneWay.journeys.length, oneWay.endDate], ["Chennai to Dubai flight", 1, undefined], "the return is kept but not printed");
  assert.equal(K.ticketTitle("flight", { ...details, tripType: "Multi-city" }), "Chennai, Dubai and Chennai flights");
  assert.equal(K.trainDuration(leg("t", { date: "2027-02-05", time: "21:40", arriveDate: "2027-02-06", arriveTime: "05:25" })), "7 h 45 min");
  assert.equal(K.ticketCover("train", { tripType: "One way", journeys: [] }), "hills");
  const none = K.ticketQuoteContents("train", K.blankTicketQuote("train", T.DEFAULT_SETTINGS), K.blankTicketQuoteCosts(), T.DEFAULT_SETTINGS, ids);
  assert.deepEqual([none.title, none.price, none.journeys, none.policies], ["Trains", undefined, [], []]);
});

test("tickets: mistakes in the times, dates and names are pointed out", () => {
  const { details, costs } = trip();
  const said = (change, mode = "flight") => K.ticketQuoteProblems(mode, { ...details, ...change }, costs, "2027-01-01").map((p) => `${p.serious ? "!" : ""}${p.text}`).join("|");
  const with1 = (more) => [{ ...details.journeys[0], legs: [details.journeys[0].legs[0], { ...details.journeys[0].legs[1], ...more }] }, details.journeys[1]];
  assert.match(said({ journeys: with1({ time: "23:00", date: "2027-02-12" }) }), /!Sample Air SA 2 leaves before the one before it arrives/);
  assert.match(said({ journeys: with1({ time: "00:05" }) }), /only 30 minutes to change/);
  assert.match(said({ journeys: with1({ from: "Delhi (DEL)" }) }), /leaves from Delhi, but the one before it arrives at Mumbai/);
  assert.match(said({ journeys: with1({ arriveDate: "2027-02-12" }) }), /(^|\|)Sample Air SA 2 arrives before it leaves/);
  assert.match(said({ journeys: with1({ arriveDate: "2027-02-12" }) }, "train"), /!Sample Air SA 2 arrives before it leaves/);
  assert.match(said({ journeys: [details.journeys[0]] }), /!Add the flight back/);
  assert.match(said({ journeys: [details.journeys[0], { id: "j2", legs: [{ ...details.journeys[1].legs[0], date: "2027-02-10", arriveDate: "2027-02-11" }] }] }), /!The return is before/);
  assert.match(said({}), /There is 1 name for 4 passengers/);
  assert.match(said({ infants: 3 }), /more infants than adults/);
});

test("tickets: quotation, customer's page, booking and ticket", async () => {
  const quote = await share(await saveAs("flight-quotes", "f", trip({}, { supplier: "SECRET-S", lump: 61234 })));
  assert.equal(quote.http, 200, quote.error);
  assert.equal(quote.number, "TV-FLT-0001");
  assert.deepEqual((await get("flight-quotes", "?q=dubai")).documents.map((d) => [d.title, d.destination, d.startDate, d.price]), [["Chennai to Dubai flights, round trip", "Dubai", "2027-02-12", "₹66,800"]]);
  assert.equal((await get("train-quotes")).documents.length, 0);
  assert.doesNotMatch(JSON.stringify((await see(quote.link.path)).shared), /SECRET|61234/);
  assert.equal((await customer(quote.link.path, yes())).accepted.price, 66800);
  const booked = await post("book", { id: "f", savedAt: quote.savedAt, option: 0 });
  assert.equal(booked.http, 201, booked.error);
  const row = JSON.parse(sqlite.prepare("SELECT details FROM travel_requests").get().details);
  assert.deepEqual([row.startDate, row.adults, row.children], ["2027-02-12", 2, 2]);
  const details = tripDetailsSchema.parse(JSON.parse(sqlite.prepare("SELECT trip_details_json FROM travel_request_meta").get().trip_details_json));
  assert.deepEqual(details.transport.map((t) => [t.mode, t.reportingTime]), [["Sample Air SA 1", "12 Feb 2027, leaves 21:40"], ["Sample Air SA 2", "13 Feb 2027, leaves 01:50"], ["Sample Air SA 3", "17 Feb 2027, leaves 22:15"]]);

  const made = K.voucherFromTicketQuote("flight", booked.details, booked.costs, booked, T.DEFAULT_SETTINGS);
  assert.deepEqual([made.costs.cost, made.costs.price, made.details.bookingRef], [61234, 66800, booked.bookingRef]);
  assert.match(K.ticketVoucherProblems({ ...made.details, bookingState: "Confirmed" }, "2027-01-01").map((p) => p.text).join(), /there is no PNR/);
  made.details.journeys[0].legs[0].pnr = "AB12CD";
  const ticket = await saveAs("ticket-vouchers", "g", made, null, "f");
  assert.deepEqual([ticket.http, ticket.number, ticket.thvId], [200, "TV-TKT-0001", "THV000001"]);
  const shown = JSON.stringify(K.ticketVoucherContents(ticket.details, T.DEFAULT_SETTINGS, ids));
  assert.match(shown, /AB12CD.*12A/);
  assert.doesNotMatch(shown, /SECRET|61234|66800/);
  assert.equal((await share(ticket)).http, 404, "a ticket has no customer link");
  assert.match((await saveAs("train-quotes", "t", trip({ journeys: [{ id: "j", legs: [leg("l", { time: "9 am" })] }] }))).error, /departure|time/i);
  const train = await saveAs("train-quotes", "t", trip());
  assert.deepEqual([train.http, train.number], [200, "TV-RAIL-0001"]);
});

test("passport details stay out of everything else, are noted when opened, and are erased", async () => {
  const quote = await share(await saveAs("flight-quotes", "f", trip()));
  const papers = [{ id: "p1", born: "1990-01-01", passport: "Z1234567", expires: "2030-01-01", country: "India" }, { id: "p2", born: "", passport: "", expires: "", country: "" }];
  assert.equal((await post("papers", { document: "f", papers })).kept, 1);
  assert.equal((await post("papers", { document: "f", papers: [{ ...papers[0], passport: "<b>" }] })).http, 400);
  assert.deepEqual((await get("papers", "?document=f")).papers, undefined, "only the number is sent until someone opens them");
  assert.equal((await get("papers", "?document=f&open=1")).papers[0].passport, "Z1234567");
  assert.deepEqual(sqlite.prepare("SELECT what FROM travel_activity ORDER BY rowid").all().map((r) => r.what), ["Saved passport details", "Opened passport details"]);
  assert.doesNotMatch(JSON.stringify([await get("flight-quotes", "?id=f"), (await see(quote.link.path)).shared, sqlite.prepare("SELECT details FROM travel_documents").all(), sqlite.prepare("SELECT contents FROM travel_document_versions").all(), sqlite.prepare("SELECT * FROM travel_activity").all()]), /Z1234567|1990-01-01/);
  const other = await saveAs("train-quotes", "t", trip());
  assert.equal(other.http, 200);
  assert.equal((await post("papers", { document: "t", papers })).http, 404, "only a flight quotation keeps them");

  const db = { prepare: (sql) => ({ bind: (...values) => ({ run: async () => ({ meta: { changes: Number(sqlite.prepare(sql).run(...values).changes) } }) }), all: async () => ({ results: sqlite.prepare(sql).all() }) }) };
  assert.equal(await P.eraseOldPapers(db, "2027-05-19"), 0, "90 days after 18 February has not passed");
  assert.equal(await P.eraseOldPapers(db, "2027-05-20"), 1);
  assert.equal((await get("papers", "?document=f")).kept, 0);
  await post("papers", { document: "f", papers });
  assert.equal((await post("papers", { document: "f", papers: [papers[1]] })).kept, 0, "clearing every box erases them");
  await post("papers", { document: "f", papers });
  assert.equal((await remove("flight-quotes", "f")).http, 200);
  assert.equal(sqlite.prepare("SELECT COUNT(*) AS n FROM travel_document_papers").get().n, 0);
});

test("tickets: only a ticket's own chosen files go with the email", async () => {
  const pdf = Buffer.from("%PDF-1.4 sample copy for the customer").toString("base64");
  const ticket = await saveAs("ticket-vouchers", "g", { details: { ...K.blankTicketVoucher(T.DEFAULT_SETTINGS), guest: "Uma", email: "uma@example.test", journeys: trip().details.journeys }, costs: K.blankTicketVoucherCosts() });
  const hotel = await saveAs("activity-vouchers", "h", { details: { ...A.blankActivityVoucher(T.DEFAULT_SETTINGS), guest: "Uma" }, costs: A.blankActivityVoucherCosts() });
  sqlite.prepare("INSERT INTO travel_files VALUES (?, ?, ?, 'application/pdf', ?, 'a', '2027-01-01')").run("e1", "g", "e-ticket.pdf", 9);
  sqlite.prepare("INSERT INTO travel_file_parts VALUES ('e1', 0, ?)").run(Buffer.from("%PDF-real").toString("base64"));
  sqlite.prepare("INSERT INTO travel_files VALUES (?, ?, ?, 'application/pdf', ?, 'a', '2027-01-01')").run("e2", "h", "invoice.pdf", 9);
  const send = (doc, files) => post("email", { id: doc.id, savedAt: doc.savedAt, to: "uma@example.test", message: "", pdf, files });
  const before = mail.length;
  assert.equal((await send(ticket, ["e2"])).http, 409, "another document's file");
  assert.equal((await send(hotel, ["e2"])).http, 409, "a provider's confirmation is never sent to a customer");
  assert.equal(mail.length, before);
  const sent = await send(ticket, ["e1"]);
  assert.equal(sent.http, 200, sent.error);
  assert.deepEqual(mail.at(-1).attachments.map((a) => [a.filename, Buffer.from(a.content, "base64").toString().slice(0, 9)]), [["Through Vacations TV-TKT-0001.pdf", "%PDF-1.4 "], ["e-ticket.pdf", "%PDF-real"]]);
  assert.match(mail.at(-1).subject, /^Your ticket from/);
  assert.ok(sent.events.some((e) => /with e-ticket\.pdf/.test(e.what)));
});

test("tickets: settings and quotations saved before flights existed still open and save", async () => {
  const { flightPolicies: _a, flightInstructions: _b, trainPolicies: _c, trainInstructions: _d, ...older } = T.DEFAULT_SETTINGS;
  void _a; void _b; void _c; void _d;
  sqlite.prepare("INSERT INTO travel_document_settings (id, value, saved_at) VALUES (1, ?, '2026-01-01')").run(JSON.stringify(older));
  const { settings, savedAt, series } = await get("settings");
  assert.deepEqual([settings.flightPolicies.length, settings.trainPolicies.length], [7, 5]);
  assert.deepEqual(series.filter((s) => ["flight", "train", "ticket-voucher"].includes(s.name)).map((s) => s.prefix), ["TV-FLT-", "TV-TKT-", "TV-RAIL-"]);
  assert.equal((await post("settings", { savedAt, settings, series })).http, 200);
});
