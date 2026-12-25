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
let mail;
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
  exports: { getServerSession: async () => session, getAuthEnv: async () => ({ TRAVEL_TEAM_EMAILS: "Owner@example.test, second@example.test" }) },
});
const team = await import("../app/api/team/route.ts");
const documents = await import("../app/api/documents/[resource]/route.ts");
const travel = await import("../app/api/travel/[resource]/route.ts");
const services = await import("../app/api/services/route.ts");
const media = await import("../app/api/media/route.ts");
const broadcasts = await import("../app/api/broadcasts/route.ts");
const broadcastMedia = await import("../app/api/broadcasts/media/route.ts");
const analytics = await import("../app/api/analytics/overview/route.ts");
const creators = await import("../app/api/admin/creators/route.ts");
const creator = await import("../app/api/admin/creators/[id]/route.ts");
const creatorNotify = await import("../app/api/admin/creators/[id]/notify/route.ts");
const batches = await import("../app/api/admin/creators/batches/route.ts");
const { permissionsOf, PERMISSIONS, STAFF_EXTRAS, canOpen } = await import("../lib/auth/permissions.ts");
const { getTeamMember } = await import("../lib/auth/team.ts");
const { priceOption } = await import("../lib/documents/pricing.ts");
const T = await import("../lib/documents/tour.ts");
const H = await import("../lib/documents/hotel.ts");

const dir = new URL("migrations/", project);
const files = readdirSync(dir).filter((n) => n.endsWith(".sql")).sort();
const signIn = (email, emailVerified = true) => { session = email ? { user: { id: email, name: email, email, emailVerified } } : null; };
beforeEach(() => {
  sqlite = new DatabaseSync(":memory:");
  sqlite.exec("PRAGMA foreign_keys = ON");
  for (const f of files) sqlite.exec(readFileSync(new URL(f, dir), "utf8"));
  mail = [];
  globalThis.fetch = async (_url, init) => { mail.push(JSON.parse(init.body)); return Response.json({ id: "email" }); };
  signIn("owner@example.test");
});
afterEach(() => { sqlite.close(); globalThis.fetch = realFetch; });

const read = async (res) => ({ http: res.status, ...(await res.json().catch(() => ({}))) });
const req = (path, method = "GET", body) => new Request(`https://example.test${path}`, { method, ...(body ? { headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) } : {}) });
const at = (resource) => ({ params: Promise.resolve({ resource }) });
const docs = {
  get: async (resource, search = "") => read(await documents.GET(req(`/api/documents/${resource}${search}`), at(resource))),
  post: async (resource, body) => read(await documents.POST(req(`/api/documents/${resource}`, "POST", body), at(resource))),
  remove: async (resource, id) => read(await documents.DELETE(req(`/api/documents/${resource}?id=${id}`, "DELETE"), at(resource))),
};
const desk = {
  get: async (resource, search = "") => read(await travel.GET(req(`/api/travel/${resource}${search}`), at(resource))),
  post: async (resource, body) => read(await travel.POST(req(`/api/travel/${resource}`, "POST", body), at(resource))),
  remove: async (resource, id) => read(await travel.DELETE(req(`/api/travel/${resource}?id=${id}`, "DELETE"), at(resource))),
};
const people = async () => read(await team.GET(req("/api/team")));
const history = async (who = "") => (await read(await team.GET(req(`/api/team?show=history&who=${who}`)))).activity;
const put = async (person) => read(await team.POST(req("/api/team", "POST", { savedAt: null, extra: [], name: "Meena", email: "meena@example.test", role: "staff", ...person })));
const removePerson = async (email) => read(await team.DELETE(req(`/api/team?email=${email}`, "DELETE")));
/** Adds someone as the owner, then signs in as them. */
async function workAs(role, extra = [], email = "meena@example.test") {
  signIn("owner@example.test");
  const added = await put({ role, extra, email });
  assert.equal(added.http, 201, added.error);
  signIn(email);
}
const pause = () => new Promise((done) => setTimeout(done, 3));

/** Every cost is a number that appears nowhere else, so any leak shows. */
function tour() {
  let n = 71_000;
  const secret = () => (n += 31);
  const stay = (id, hotel, more) => ({ ...T.blankStay(), id, hotel, location: "Munnar", ...more });
  const details = {
    ...T.blankTour(T.DEFAULT_SETTINGS), guest: "Mrs. Asha", phone: "+91 98765 43210", destination: "Kerala", startDate: "2027-01-12",
    days: ["d1", "d2", "d3"].map((id) => ({ ...T.blankDay(), id, title: id })),
    options: [{ id: "o1", name: "One", nights: { d1: "s1", d2: "s1" }, stays: [stay("s1", "Hill House")] }, { id: "o2", name: "Two", nights: { d1: "s2" }, stays: [stay("s2", "Grand")] }],
  };
  const line = () => Object.fromEntries(Object.keys(T.blankStayCosts()).map((key) => [key, secret()]));
  const costs = {
    shared: Object.fromEntries(Object.keys(T.SHARED_COSTS).map((key) => [key, secret()])),
    options: {
      o1: { lump: null, stays: { s1: line() }, service: secret(), markup: { kind: "₹", value: secret() }, discount: { kind: "₹", value: secret() }, final: null },
      o2: { lump: secret(), stays: { s2: line() }, service: secret(), markup: { kind: "%", value: 12.5 }, discount: { kind: "₹", value: secret() }, final: 9_900_000 },
    },
    note: "SECRET-NOTE",
  };
  return { details, costs };
}
const NO_LEAK = /\b7[12]\d{3}\b|SECRET|12\.5/;
const prices = (doc) => doc.details.options.map((o) => priceOption(doc.details, doc.costs, o).price);
const storedCosts = (id) => JSON.parse(sqlite.prepare("SELECT details FROM travel_document_costs WHERE document_id = ?").get(id).details);

test("roles: an owner can do everything, a manager all but the team and bank, staff only what is switched on", () => {
  assert.deepEqual(permissionsOf("owner"), Object.keys(PERMISSIONS));
  assert.deepEqual(Object.keys(PERMISSIONS).filter((p) => !permissionsOf("manager").includes(p)), ["bank", "team"]);
  assert.deepEqual(permissionsOf("staff"), []);
  assert.deepEqual(permissionsOf("staff", ["costs", "team", "bank", "settings", "nonsense"]), ["costs"], "a role's own powers can't be switched on for staff");
  assert.ok(canOpen([], "bookings") && !canOpen([], "team") && !canOpen(permissionsOf("manager"), "team"));
});

test("only an address the owner added, and its person has proved, is in the team; removing it works at once", async () => {
  const { id } = await getTeamMember({ id: "x", email: "OWNER@example.test", emailVerified: true }).then((m) => ({ id: m.role }));
  assert.equal(id, "owner");
  assert.equal(await getTeamMember({ id: "x", email: "owner@example.test", emailVerified: false }), null);
  assert.equal(await getTeamMember({ id: "x", email: "meena@example.test", emailVerified: true }), null);
  await workAs("staff", [], "Meena@Example.test");
  signIn("meena@example.test");
  assert.equal((await docs.get("tours")).http, 200);
  signIn("meena@example.test", false);
  assert.equal((await docs.get("tours")).http, 403, "an unproved email address");
  signIn("owner@example.test");
  assert.equal((await removePerson("meena@example.test")).http, 200);
  signIn("meena@example.test");
  assert.equal((await docs.get("tours")).http, 403);
  assert.equal((await desk.get("requests")).http, 403);
});

test("only owners reach the team page, nobody can change themselves, and the fixed owners stay", async () => {
  for (const [who, status] of [[null, 401], ["stranger@example.test", 403]]) {
    signIn(who);
    assert.deepEqual([(await people()).http, (await put({})).http, (await removePerson("second@example.test")).http], [status, status, status]);
  }
  for (const role of ["staff", "manager"]) {
    const email = `${role}@example.test`;
    await workAs(role, STAFF_EXTRAS, email);
    assert.deepEqual([(await people()).http, (await put({ email, role: "owner" })).http, (await removePerson(email)).http], [403, 403, 403]);
    assert.equal((await read(await team.GET(req("/api/team?show=history")))).http, 403);
  }
  await workAs("owner", [], "partner@example.test");
  assert.equal((await put({ email: "partner@example.test", role: "staff" })).http, 409, "your own access");
  assert.equal((await removePerson("partner@example.test")).http, 409);
  assert.equal((await put({ email: "owner@example.test", role: "staff" })).http, 409);
  assert.equal((await removePerson("owner@example.test")).http, 404);
  const list = (await people()).people;
  assert.deepEqual(list.filter((p) => p.fixed).map((p) => p.email), ["owner@example.test", "second@example.test"]);
});

test("adding, changing and checking a person", async () => {
  assert.equal((await put({ email: "nope" })).http, 400);
  assert.equal((await put({ role: "king" })).http, 400);
  assert.equal((await put({ extra: ["team"] })).http, 400, "the team can't be handed to staff");
  const added = await put({ extra: ["costs"] });
  assert.equal(added.http, 201);
  assert.equal(mail.length, 0, "nothing is emailed unless asked");
  const [meena] = added.people.filter((p) => !p.fixed);
  assert.deepEqual([meena.email, meena.extra, meena.hasAccount, meena.lastSeen], ["meena@example.test", ["costs"], false, null]);
  assert.equal((await put({})).http, 409, "already there");
  await pause();
  const changed = await put({ role: "manager", extra: ["costs"], savedAt: meena.savedAt });
  assert.deepEqual([changed.http, changed.people.at(-1).role, changed.people.at(-1).extra], [200, "manager", []]);
  assert.equal((await put({ role: "owner", savedAt: meena.savedAt })).http, 409, "an old copy can't undo a newer change");
  const invited = await put({ email: "bala@example.test", name: "Bala <b>", invite: true });
  assert.deepEqual([invited.email.sent, mail.length, mail[0].to], [true, 1, ["bala@example.test"]]);
  assert.ok(mail[0].html.includes("Bala &lt;b&gt;") && mail[0].html.includes("/admin/website"));
});

/** Every request that needs more than being in the team. */
const GUARDED = {
  delete: { "a quotation": () => docs.remove("tours", "x"), "a hotel quotation": () => docs.remove("hotel-quotes", "x"), "a voucher": () => docs.remove("hotel-vouchers", "x"), "a transport quotation": () => docs.remove("transport-quotes", "x"), "a transport voucher": () => docs.remove("transport-vouchers", "x"), "an activity quotation": () => docs.remove("activity-quotes", "x"), "an activity voucher": () => docs.remove("activity-vouchers", "x"), "a flight quotation": () => docs.remove("flight-quotes", "x"), "a train quotation": () => docs.remove("train-quotes", "x"), "a ticket": () => docs.remove("ticket-vouchers", "x"), "a payment": () => desk.remove("payments", "x"), "a group trip": () => desk.remove("schedule", "x") },
  website: {
    content: () => desk.post("cms", { key: "offers", data: [] }), banner: () => desk.post("cms", { key: "floating_banner", data: {} }), packages: () => desk.post("packages", []), "delete a photo": async () => read(await media.DELETE(req("/api/media?id=x", "DELETE"))),
    ...Object.fromEntries(["create_testimonial", "update_testimonial", "delete_testimonial", "anything"].map((action) => [action, async () => read(await services.PATCH(req("/api/services", "PATCH", { action })))])),
    subscribers: async () => read(await services.GET(req("/api/services?kind=subscribers"))),
  },
  marketing: {
    campaigns: async () => read(await broadcasts.GET(req("/api/broadcasts"))), send: async () => read(await broadcasts.POST(req("/api/broadcasts", "POST", { action: "delete", id: "x" }))),
    pictures: async () => read(await broadcastMedia.GET(req("/api/broadcasts/media"))), creators: async () => read(await creators.GET(req("/api/admin/creators"))),
    creator: async () => read(await creator.PATCH(req("/api/admin/creators/x", "PATCH", {}), { params: Promise.resolve({ id: "x" }) })), creatorDetail: async () => read(await creator.GET(req("/api/admin/creators/x"), { params: Promise.resolve({ id: "x" }) })),
    notify: async () => read(await creatorNotify.POST(req("/api/admin/creators/x/notify", "POST", {}), { params: Promise.resolve({ id: "x" }) })), batches: async () => read(await batches.GET()), saveBatch: async () => read(await batches.POST(req("/api/admin/creators/batches", "POST", {}))),
  },
  reports: { analytics: async () => read(await analytics.GET(req("/api/analytics/overview"))) },
  settings: { save: () => docs.post("settings", {}), "saved hotel": () => docs.remove("hotels", "x") },
};

test("staff are refused everything that is not switched on, and each switch opens only its own part", async () => {
  const tries = async (allowed) => {
    for (const [permission, requests] of Object.entries(GUARDED)) for (const [name, ask] of Object.entries(requests)) {
      const { http } = await ask();
      if (allowed.includes(permission)) assert.notEqual(http, 403, `${allowed}: ${name}`);
      else assert.equal(http, 403, `${allowed.join() || "plain staff"}: ${name}`);
    }
  };
  await workAs("staff", [], "plain@example.test");
  await tries([]);
  for (const resource of ["requests", "customers", "schedule", "inbox"]) assert.equal((await desk.get(resource)).http, 200, resource);
  for (const resource of ["tours", "hotel-quotes", "hotel-vouchers", "settings", "hotels", "clients"]) assert.equal((await docs.get(resource)).http, 200, resource);
  assert.equal((await read(await services.GET(req("/api/services?kind=all")))).http, 200);
  for (const extra of STAFF_EXTRAS) {
    await workAs("staff", [extra], `${extra}@example.test`);
    await tries([extra]);
  }
  await workAs("manager", [], "manager@example.test");
  await tries(["costs", "delete", "website", "marketing", "reports", "settings"]);
});

test("a cost never reaches someone who may not see costs, whatever they open or save", async () => {
  const form = tour();
  const saved = await docs.post("tours", { id: "t", savedAt: null, ...form });
  assert.equal(saved.http, 200, saved.error);
  assert.match(JSON.stringify(saved), NO_LEAK, "the owner does see them");
  const quote = { details: { ...H.blankHotelQuote(T.DEFAULT_SETTINGS), guest: "Asha", phone: "98765 43210", checkIn: "2027-01-12", checkOut: "2027-01-14", hotel: { ...H.blankHotel(), name: "Hill" }, rooms: [{ ...H.blankRoom(), id: "r1", rooms: 2 }] },
    costs: { ...H.blankHotelQuoteCosts(), rates: { r1: 71_001 }, extraBed: 71_002, meals: 71_003, guests: 71_004, taxes: 71_005, other: 71_006, service: 71_007, markup: { kind: "₹", value: 71_008 }, discount: { kind: "₹", value: 71_009 }, supplier: "SECRET-S", supplierContact: "SECRET-C", note: "SECRET-N" } };
  await docs.post("hotel-quotes", { id: "q", savedAt: null, ...quote });
  await docs.post("hotel-vouchers", { id: "v", savedAt: null, details: { ...H.blankHotelVoucher(T.DEFAULT_SETTINGS), guest: "Asha" }, costs: { supplier: "SECRET-S", supplierContact: "SECRET-C", cost: 71_001, price: 50_000, paid: 20_000, supplierPayment: "Part paid", note: "SECRET-N" } });
  const real = prices(saved);

  await workAs("staff");
  const seen = [];
  for (const [resource, id] of [["tours", "t"], ["hotel-quotes", "q"], ["hotel-vouchers", "v"]]) {
    const doc = await docs.get(resource, `?id=${id}`);
    seen.push(doc, await docs.get(resource));
    assert.equal(doc.costsHidden, true);
    await pause();
    const again = await docs.post(resource, { id, savedAt: doc.savedAt, details: { ...doc.details, guest: "Mrs. Asha K" }, costs: doc.costs });
    assert.equal(again.http, 200, again.error);
    seen.push(again, await docs.post("status", { id, status: "pending" }), await docs.post("sent", { id, savedAt: again.savedAt, how: "WhatsApp" }));
  }
  for (const id of ["t", "q"]) {
    const { savedAt } = await docs.get(id === "t" ? "tours" : "hotel-quotes", `?id=${id}`);
    seen.push(await docs.post("link", { id, savedAt, on: true }), await docs.post("email", { id, savedAt, to: "a@example.test", message: "", pdf: "JVBERi0xLjQK" }), await docs.post("book", { id, savedAt, option: 0 }));
  }
  for (const answer of seen) {
    assert.ok(answer.http < 300, answer.error);
    assert.doesNotMatch(JSON.stringify(answer), NO_LEAK);
    assert.doesNotMatch(JSON.stringify(answer), /Part paid/);
  }
  assert.deepEqual(prices(seen[0]), real, "the selling prices are the real ones");
  assert.deepEqual([seen[10].costs.price, seen[10].costs.paid], [50_000, 20_000]);
  assert.deepEqual(storedCosts("t"), form.costs, "saving without seeing them changed no cost");
  assert.deepEqual(storedCosts("q"), quote.costs);
  assert.equal(storedCosts("v").cost, 71_001);
});

test("the price someone saw is the price that is saved, and the costs behind it stay", async () => {
  const form = tour();
  await docs.post("tours", { id: "t", savedAt: null, ...form });
  await workAs("staff");
  let doc = await docs.get("tours", "?id=t");
  const [before] = prices(doc);
  const save = async (change) => { await pause(); doc = await docs.post("tours", { id: "t", savedAt: doc.savedAt, details: doc.details, costs: doc.costs, ...change }); assert.equal(doc.http, 200, doc.error); };

  await save({ details: { ...doc.details, options: doc.details.options.map((o) => ({ ...o, stays: o.stays.map((s) => ({ ...s, rooms: 3 })) })) } });
  assert.equal(prices(doc)[0], before, "another room did not quietly change the price they saw");
  await save({ costs: { ...doc.costs, options: { ...doc.costs.options, o1: { ...doc.costs.options.o1, final: 123_456 } } } });
  assert.deepEqual([prices(doc)[0], storedCosts("t").options.o1.stays, storedCosts("t").note], [123_456, form.costs.options.o1.stays, "SECRET-NOTE"]);
  assert.equal(doc.belowCost, true, "they are told, without the cost");
  await save({ costs: { ...doc.costs, options: { ...doc.costs.options, o1: { ...doc.costs.options.o1, final: null } } } });
  assert.equal(prices(doc)[0], 0, "clearing a price must not show the worked-out one");
  assert.doesNotMatch(JSON.stringify(doc), NO_LEAK);

  signIn("owner@example.test");
  const mine = await docs.get("tours", "?id=t");
  await pause();
  const kept = await docs.post("tours", { id: "t", savedAt: mine.savedAt, costsHidden: true, details: mine.details, costs: { ...T.blankCosts(), options: { o1: { ...T.blankOptionCosts(), final: 500_000 } } } });
  assert.equal(kept.http, 200, kept.error);
  assert.deepEqual([storedCosts("t").shared, prices(kept)[0]], [form.costs.shared, 500_000], "a form filled in without costs never wipes them, even once its writer may see costs");
});

test("costs carry over to a copy and to a voucher made by someone who can't see them", async () => {
  const form = tour();
  await docs.post("tours", { id: "t", savedAt: null, ...form });
  await docs.post("hotel-quotes", { id: "q", savedAt: null, details: { ...H.blankHotelQuote(T.DEFAULT_SETTINGS), guest: "Asha", hotel: { ...H.blankHotel(), name: "Hill" } }, costs: { ...H.blankHotelQuoteCosts(), lump: 71_001, supplier: "SECRET-S", final: 9_000_000, note: "SECRET-N" } });
  await workAs("staff");
  const doc = await docs.get("tours", "?id=t");
  const copy = await docs.post("tours", { id: "t2", savedAt: null, copyOf: "t", costsHidden: true, details: doc.details, costs: doc.costs });
  assert.equal(copy.http, 200, copy.error);
  assert.doesNotMatch(JSON.stringify(copy), NO_LEAK);
  assert.deepEqual(storedCosts("t2"), { ...form.costs, note: "" });

  const quote = await docs.get("hotel-quotes", "?id=q");
  const made = H.voucherFromHotelQuote(quote.details, quote.costs, quote, T.DEFAULT_SETTINGS);
  assert.deepEqual([made.costs.cost, made.costs.price, made.costs.supplier], [null, 9_000_000, ""]);
  const voucher = await docs.post("hotel-vouchers", { id: "v", savedAt: null, parentId: "q", ...made });
  assert.equal(voucher.http, 200, voucher.error);
  assert.doesNotMatch(JSON.stringify(voucher), NO_LEAK);
  assert.deepEqual([storedCosts("v").cost, storedCosts("v").supplier, storedCosts("v").price], [71_001, "SECRET-S", 9_000_000]);
});

test("only an owner can change where customers pay, in the settings or on one quotation", async () => {
  const mine = { holder: "THV", bank: "Bank", account: "111", ifsc: "I1", branch: "", upi: "thv@bank", showQr: true };
  const theirs = { ...mine, account: "999", upi: "thief@bank" };
  const { savedAt } = await docs.post("settings", { savedAt: null, settings: { ...T.DEFAULT_SETTINGS, bank: mine }, series: [] });
  const old = { ...mine, account: "000" };
  const form = tour();
  await docs.post("tours", { id: "old", savedAt: null, ...form, details: { ...form.details, bank: { ...old, show: true } } });

  await workAs("manager");
  await pause();
  assert.equal((await docs.post("settings", { savedAt, settings: { ...T.DEFAULT_SETTINGS, bank: theirs }, series: [] })).http, 403);
  const notes = await docs.post("settings", { savedAt, settings: { ...T.DEFAULT_SETTINGS, bank: { ...mine, showQr: false }, notes: ["New"] }, series: [] });
  assert.deepEqual([notes.http, notes.settings.notes, notes.settings.bank.account], [200, ["New"], "111"]);
  for (const who of ["manager", "staff"]) {
    if (who === "staff") await workAs("staff", STAFF_EXTRAS, "staff@example.test");
    const save = (id, bank, saved = null) => docs.post("tours", { id, savedAt: saved, ...form, details: { ...form.details, bank: { ...bank, show: true } } });
    const refused = await save(`${who}1`, theirs);
    assert.deepEqual([refused.http, /Only an owner/.test(refused.error)], [403, true]);
    assert.equal((await save(`${who}2`, mine)).http, 200, "the company's account");
    assert.equal((await save(`${who}3`, { holder: "", bank: "", account: "", ifsc: "", branch: "", upi: "", showQr: true })).http, 200, "none");
    assert.equal((await save(`${who}4`, old)).http, 403, "an account that is only on another quotation");
    const before = await docs.get("tours", "?id=old");
    await pause();
    assert.equal((await save("old", old, before.savedAt)).http, 200, "what was already on this quotation");
    const now = await docs.get("tours", "?id=old");
    assert.equal((await save("old", theirs, now.savedAt)).http, 403);
  }
});

test("someone without delete can take back only the private file they added", async () => {
  await docs.post("hotel-vouchers", { id: "v", savedAt: null, details: { ...H.blankHotelVoucher(T.DEFAULT_SETTINGS), guest: "Asha" }, costs: H.blankHotelVoucherCosts() });
  const add = async () => {
    const form = new FormData();
    form.append("file", new File([new TextEncoder().encode("%PDF-1.4 test")], "a.pdf"));
    form.append("document", "v");
    return (await read(await documents.POST(new Request("https://example.test/api/documents/files", { method: "POST", body: form }), at("files")))).files;
  };
  const [owners] = await add();
  await workAs("staff");
  const own = (await add()).find((f) => f.uploadedBy === "meena@example.test");
  assert.equal((await docs.remove("files", owners.id)).http, 403);
  assert.equal((await docs.remove("files", own.id)).http, 200);
  assert.equal((await docs.get("files", "?document=v")).files.length, 1);
});

test("the history says who did what, newest first, and can show one person", async () => {
  await docs.post("tours", { id: "t", savedAt: null, ...tour() });
  sqlite.prepare("INSERT INTO travel_requests (reference, request_key, kind, party_size, status, email, phone, created_at, details) VALUES ('TV-1', 'k', 'booking', 2, 'new', '', '', '2026-12-01', ?)").run(JSON.stringify({ reference: "TV-1", estimate: 50000, status: "new", lead: { name: "Asha", email: "", phone: "" } }));
  await pause();
  await workAs("staff", ["delete"]);
  await pause();
  const paid = await desk.post("payments", { reference: "TV-1", amount: 5000, method: "upi", note: "" });
  assert.equal(paid.http, 201, paid.error);
  await pause();
  assert.equal((await desk.remove("payments", paid.payment.id)).http, 200);
  await pause();
  assert.equal((await docs.remove("tours", "t")).http, 200);
  signIn("owner@example.test");
  const all = await history();
  assert.deepEqual(all.map((a) => [a.who.split("@")[0], a.what, a.about]), [
    ["meena", "Deleted a tour quotation", "TV-TOUR-0001"], ["meena", "Deleted a payment of ₹5,000", "TV-1"], ["meena", "Recorded a payment of ₹5,000", "TV-1"],
    ["owner", "Added Meena (meena@example.test), as Staff. Can also: delete things", ""],
  ].map((row) => (row[2].startsWith("TV-TOUR") ? [row[0], row[1], all[0].about] : row)));
  assert.match(all[0].about, /^TV-/);
  assert.equal((await history("meena@example.test")).length, 3);
  const text = JSON.stringify(all);
  assert.doesNotMatch(text, /Asha|98765/, "customers are not named");
});

test("the customer list marks the team, and the account page knows who can open the admin", async () => {
  await workAs("staff");
  for (const email of ["meena@example.test", "asha@example.test"]) sqlite.prepare("INSERT INTO user (id, name, email, email_verified, created_at, updated_at) VALUES (?1, ?1, ?1, 1, 1, 1)").run(email);
  assert.deepEqual((await desk.get("customers")).customers.map((c) => [c.email, c.team]).sort(), [["asha@example.test", false], ["meena@example.test", true]]);
  assert.equal((await desk.get("account")).team, true);
  assert.equal((await desk.get("cms", "?key=theme")).isAdmin, false);
  signIn("asha@example.test");
  assert.equal((await desk.get("account")).team, false);
});

test("transport costs stay hidden, while the discount and tax the customer sees stay right", async () => {
  const R = await import("../lib/documents/transport.ts");
  const details = { ...R.blankTransportQuote(T.DEFAULT_SETTINGS), guest: "Asha", phone: "98765 43210", pickup: "Puducherry", drop: "Ooty", startDate: "2027-02-05", vehicles: [{ ...R.blankVehicle(), id: "v1", type: "Innova", count: 1 }] };
  const costs = { ...R.blankTransportQuoteCosts(), vehicles: { v1: { by: "package", rate: 71_001, minKm: null } }, extraKm: 1, extraKmRate: 71_002, bata: 71_003, trip: Object.fromEntries(Object.keys(R.TRIP_COSTS).map((key, i) => [key, 71_010 + i])), service: 71_004, markup: { kind: "%", value: 12.5 }, discount: { kind: "₹", value: 1500 }, tax: { kind: "%", value: 5 }, supplier: "SECRET-S", supplierContact: "SECRET-C", note: "SECRET-N" };
  const mine = await docs.post("transport-quotes", { id: "r", savedAt: null, details, costs });
  assert.equal(mine.http, 200, mine.error);
  const ids = { thvId: "T", number: "N" };
  const shown = (doc) => R.transportQuoteContents(doc.details, doc.costs, T.DEFAULT_SETTINGS, ids);

  await workAs("staff");
  const doc = await docs.get("transport-quotes", "?id=r");
  assert.doesNotMatch(JSON.stringify(doc), NO_LEAK);
  assert.deepEqual(shown(doc), shown(mine), "staff send exactly the document an owner would");
  assert.equal(shown(doc).breakdown.length, 3);
  await pause();
  const saved = await docs.post("transport-quotes", { id: "r", savedAt: doc.savedAt, details: { ...doc.details, guest: "Mrs. Asha" }, costs: doc.costs });
  assert.equal(saved.http, 200, saved.error);
  assert.deepEqual(storedCosts("r"), costs);

  const made = R.voucherFromTransportQuote(saved.details, saved.costs, saved, T.DEFAULT_SETTINGS);
  const voucher = await docs.post("transport-vouchers", { id: "w", savedAt: null, parentId: "r", ...made });
  assert.equal(voucher.http, 200, voucher.error);
  assert.doesNotMatch(JSON.stringify(voucher), NO_LEAK);
  assert.deepEqual([storedCosts("w").supplier, storedCosts("w").cost], ["SECRET-S", R.priceTransport(details, costs).supplier]);

  await pause();
  const typed = await docs.post("transport-quotes", { id: "r", savedAt: saved.savedAt, details: saved.details, costs: { ...R.blankTransportQuoteCosts(), final: 90_000 } });
  assert.deepEqual([shown(typed).price, shown(typed).breakdown, typed.belowCost, storedCosts("r").supplier], [90_000, [], true, "SECRET-S"]);
});

test("activity costs stay hidden, and are kept when staff save or make a voucher", async () => {
  const A = await import("../lib/documents/activity.ts");
  const details = { ...A.blankActivityQuote(T.DEFAULT_SETTINGS), guest: "Asha", phone: "98765 43210", activities: [{ ...A.blankQuoteActivity(), id: "a1", name: "Dive", date: "2027-02-05" }] };
  const costs = { ...A.blankActivityQuoteCosts(), activities: { a1: Object.fromEntries(Object.keys(A.blankRates()).map((key, i) => [key, 71_001 + i])) }, service: 71_050, markup: { kind: "%", value: 12.5 }, discount: { kind: "₹", value: 1500 }, tax: { kind: "%", value: 5 }, supplier: "SECRET-S", supplierContact: "SECRET-C", note: "SECRET-N" };
  const mine = await docs.post("activity-quotes", { id: "r", savedAt: null, details, costs });
  assert.equal(mine.http, 200, mine.error);
  const shown = (doc) => A.activityQuoteContents(doc.details, doc.costs, T.DEFAULT_SETTINGS, { thvId: "T", number: "N" });

  await workAs("staff");
  const doc = await docs.get("activity-quotes", "?id=r");
  assert.doesNotMatch(JSON.stringify(doc), NO_LEAK);
  assert.deepEqual(shown(doc), shown(mine));
  await pause();
  const saved = await docs.post("activity-quotes", { id: "r", savedAt: doc.savedAt, details: { ...doc.details, guest: "Mrs. Asha" }, costs: doc.costs });
  assert.equal(saved.http, 200, saved.error);
  assert.deepEqual(storedCosts("r"), costs);
  const made = A.voucherFromActivityQuote(saved.details, saved.costs, saved.details.activities[0], saved, T.DEFAULT_SETTINGS);
  const voucher = await docs.post("activity-vouchers", { id: "w", savedAt: null, parentId: "r", ...made });
  assert.equal(voucher.http, 200, voucher.error);
  assert.doesNotMatch(JSON.stringify(voucher), NO_LEAK);
  assert.deepEqual([storedCosts("w").supplier, storedCosts("w").cost, storedCosts("w").price], ["SECRET-S", A.priceActivities(details, costs).supplier, A.priceActivities(details, costs).price]);
});

test("ticket costs stay hidden with or without the fare parts, and are kept when staff save or make a ticket", async () => {
  const K = await import("../lib/documents/ticket.ts");
  const leg = { ...K.blankLeg(), carrier: "Sample Air", from: "Chennai", to: "Dubai", date: "2027-02-05", time: "10:00", arriveDate: "2027-02-05", arriveTime: "13:00" };
  const lines = { ...K.blankTicketQuoteCosts().lines, taxes: 4000, fee: 500 };
  const costs = { ...K.blankTicketQuoteCosts(), adult: 71_001, child: 71_002, infant: 71_003, lines, lump: 71_050, markup: { kind: "%", value: 12.5 }, discount: { kind: "₹", value: 1500 }, supplier: "SECRET-S", supplierContact: "SECRET-C", note: "SECRET-N" };
  await workAs("staff");
  for (const [mode, showBreakdown] of [["flight", true], ["flight", false], ["train", true]]) {
    signIn("owner@example.test");
    const id = `${mode}${showBreakdown}`, section = `${mode}-quotes`;
    const details = { ...K.blankTicketQuote(mode, T.DEFAULT_SETTINGS), guest: "Asha", phone: "98765 43210", adults: 2, children: 1, infants: 1, journeys: [{ id: "j", legs: [leg] }], showBreakdown };
    const mine = await docs.post(section, { id, savedAt: null, details, costs });
    assert.equal(mine.http, 200, mine.error);
    const shown = (doc) => K.ticketQuoteContents(mode, doc.details, doc.costs, T.DEFAULT_SETTINGS, { thvId: "T", number: "N" });

    signIn("meena@example.test");
    const doc = await docs.get(section, `?id=${id}`);
    assert.doesNotMatch(JSON.stringify(doc), NO_LEAK);
    assert.deepEqual(shown(doc), shown(mine), "staff send exactly the document an owner would");
    if (!showBreakdown) assert.ok(!JSON.stringify(doc.costs).includes("4000"), "a part nobody is shown stays hidden");
    await pause();
    const saved = await docs.post(section, { id, savedAt: doc.savedAt, details: { ...doc.details, guest: "Mrs. Asha" }, costs: doc.costs });
    assert.equal(saved.http, 200, saved.error);
    assert.deepEqual(storedCosts(id), costs);
    const made = K.voucherFromTicketQuote(mode, saved.details, saved.costs, saved, T.DEFAULT_SETTINGS);
    const voucher = await docs.post("ticket-vouchers", { id: `w${id}`, savedAt: null, parentId: id, ...made });
    assert.equal(voucher.http, 200, voucher.error);
    assert.doesNotMatch(JSON.stringify(voucher), NO_LEAK);
    assert.deepEqual([storedCosts(`w${id}`).supplier, storedCosts(`w${id}`).cost, storedCosts(`w${id}`).price], ["SECRET-S", 71_050, K.priceTicket(mode, details, costs).price]);
  }
});
