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

const admin = await import("../app/api/admin/creators/[id]/route.ts");
const listing = await import("../app/api/admin/creators/route.ts");
const notify = await import("../app/api/admin/creators/[id]/notify/route.ts");
const trips = await import("../app/api/admin/creators/batches/route.ts");
const apply = await import("../app/api/creators/apply/route.ts");
const { GET: travelGet } = await import("../app/api/travel/[resource]/route.ts");
const { getCreatorApplicationDetail, listCreatorBatches } = await import("../lib/creators/db.ts");
const { travelDb } = await import("../lib/travel/db.ts");
const { creatorPaymentStatus, mailProblem, tripSlug } = await import("../lib/creators/admin.ts");
const D = await import("../components/travel/creators/draft.ts");

beforeEach(() => {
  sqlite = new DatabaseSync(":memory:");
  const dir = new URL("migrations/", project);
  for (const f of readdirSync(dir).filter((n) => n.endsWith(".sql")).sort()) sqlite.exec(readFileSync(new URL(f, dir), "utf8"));
  session = { user: { id: "staff", email: "staff@example.test", emailVerified: true } };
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

const OLD = "2026-01-01T00:00:00.000Z";
function add(id, extra = {}) {
  const row = {
    id, token: `TV-CR-2026-${id}`, full_name: "Asha", dob: "2000-01-01", age_at_apply: 26, mobile_raw: "+919876543210", mobile_norm: "9876543210", whatsapp_raw: "+919876543210",
    whatsapp_norm: "9876543210", email_raw: "asha@example.test", email_norm: "asha@example.test", city: "Chennai", state: "Tamil Nadu", experience_level: "Beginner", motivation: "Travel",
    preferred_destination: "Pondicherry", preferred_month: "Flexible", emergency_name: "Bala", emergency_relation: "Brother", emergency_phone: "+919876543211",
    declarations_accepted_at: OLD, created_at: OLD, updated_at: OLD, ...extra,
  };
  sqlite.prepare(`INSERT INTO creator_applications (${Object.keys(row).join(", ")}) VALUES (${Object.keys(row).map(() => "?").join(", ")})`).run(...Object.values(row));
}
const read = async (res) => ({ status: res.status, ...(await res.json()) });
const send = (route, method, body, id) => route[method](new Request("https://example.test/api", { method, headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) }), { params: Promise.resolve({ id }) }).then(read);
const patch = (id, body) => send(admin, "PATCH", body, id);
const list = (query = "") => listing.GET(new Request(`https://example.test/api?${query}`)).then(read);
const trip = (extra = {}) => ({ title: "Explore Goa", destination: "Goa", durationLabel: "2 Nights / 3 Days", status: "open", ...extra });

test("private notes and payments neither email the applicant nor change their \"updated\" date", async () => {
  add("0001");
  await patch("0001", { internalNotes: "Good reels" });
  const paid = await patch("0001", { registration: { participationFeeInr: 2500, amountReceivedInr: 1000 } });
  assert.equal(paid.application.updatedAt, OLD);
  assert.equal(paid.application.internalNotes, "Good reels");
  assert.equal(sent.length, 0);
  const moved = await patch("0001", { status: "selected", publicMessage: "See you soon", notifyApplicant: true });
  assert.notEqual(moved.application.updatedAt, OLD);
  assert.equal(sent.length, 1);
  assert.match(decodeURIComponent(moved.waLinks.selected), /See you soon/);
});

test("the payment status always matches the amounts", async () => {
  add("0001");
  const pay = async (registration) => (await patch("0001", { registration })).registration;
  assert.equal((await pay({ participationFeeInr: 2500, amountReceivedInr: 2500, paymentStatus: "not_applicable" })).paymentStatus, "paid");
  const part = await pay({ amountReceivedInr: 1000 });
  assert.equal(part.paymentStatus, "partial");
  assert.equal(part.balanceAmountInr, 1500);
  assert.equal((await pay({ paymentStatus: "refunded" })).paymentStatus, "refunded");
  assert.equal(creatorPaymentStatus(0, 0), "not_applicable");
  assert.equal(creatorPaymentStatus(2500, 0), "pending");
});

test("vouchers and certificates are only issued when asked, and keep their first date", async () => {
  add("0001", { status: "registration_confirmed" });
  const saved = await patch("0001", { registration: { confirmedTravelDates: "18 Jan" }, deliverables: { participationCompleted: true } });
  assert.equal(saved.registration.voucherCode, "");
  assert.equal(saved.deliverables.certificateCode, "");
  assert.equal(saved.deliverables.participationCompleted, true);
  const issued = await patch("0001", { status: "completed", deliverables: { issueCertificate: true }, registration: { generateVoucher: true } });
  assert.equal(issued.application.status, "completed");
  assert.equal(issued.deliverables.certificateCode, "TV-CRC-2026-0001");
  assert.ok(issued.registration.confirmedAt);
  const again = await patch("0001", { deliverables: { issueCertificate: true } });
  assert.equal(again.deliverables.certificateIssuedAt, issued.deliverables.certificateIssuedAt);
});

test("a refused email is reported, and stops being listed once it is sent", async () => {
  add("0001");
  mailWorks = false;
  const moved = await patch("0001", { status: "selected", notifyApplicant: true });
  assert.equal(moved.application.status, "selected");
  assert.equal(moved.notificationResult.ok, false);
  assert.match(mailProblem(moved.notificationResult.error), /refused/);
  assert.equal((await list()).stats.failedNotifications, 1);
  mailWorks = true;
  assert.equal((await send(notify, "POST", { channel: "email", templateKey: "selected" }, "0001")).ok, true);
  const after = await list();
  assert.equal(after.stats.failedNotifications, 0);
  assert.equal(after.failedNotifications.length, 0);
});

test("a new trip never replaces another one, and only one is the main trip", async () => {
  const first = await send(trips, "POST", trip({ featured: true }));
  const second = await send(trips, "POST", trip({ title: "Goa again", slug: first.batch.slug }));
  assert.notEqual(second.batch.id, first.batch.id);
  const { batches } = await list();
  assert.deepEqual(batches.filter((b) => b.featured).map((b) => b.title), ["Explore Goa"]);
  assert.equal(batches.length, 3);
  const edited = await send(trips, "POST", trip({ id: first.batch.id, slug: first.batch.slug, title: "Explore North Goa" }));
  assert.equal(edited.batch.id, first.batch.id);
  assert.equal((await send(trips, "POST", trip({ title: "" }))).error, "Add a title for the trip.");
  assert.equal(tripSlug("Goa, 2 Nights / 3 Days"), "goa-2-nights-3-days");
});

test("closing every trip closes them on the website too", async () => {
  const db = await travelDb();
  assert.equal((await listCreatorBatches(db, true)).length, 1);
  sqlite.exec("UPDATE creator_batches SET status = 'closed'");
  assert.deepEqual(await listCreatorBatches(db, true), []);
  assert.equal((await listCreatorBatches(db, false)).length, 1);
  assert.deepEqual((await read(await apply.GET())).batches, []);
  sqlite.exec("DELETE FROM creator_batches");
  assert.equal((await listCreatorBatches(db, true)).length, 1);
});

test("someone applying through an old link is not put on a closed trip", async () => {
  sqlite.exec("UPDATE creator_batches SET status = 'closed'");
  const res = await send(apply, "POST", {
    batchId: "batch-pondicherry-1n2d", fullName: "Dev Kumar", dob: "2000-05-14", mobile: "+919876500000", whatsapp: "+919876500000", email: "dev@example.test", city: "Chennai", state: "Tamil Nadu", country: "India",
    socials: { instagram: { url: "https://instagram.com/dev", followers: 10 } }, categories: ["Travel"], experienceLevel: "Beginner", sampleLinks: ["https://instagram.com/reel/1"],
    motivation: "I want to show people quiet beaches.", comfortableReels: true, preferredDestination: "Pondicherry", preferredMonth: "Flexible", comfortableGroup: true, hasTwoWheelerLicence: "yes",
    interestedCommunityActivity: true, emergencyName: "Bala", emergencyRelation: "Brother", emergencyPhone: "+919876500001", declarationsAccepted: true,
  });
  assert.equal(res.status, 201);
  assert.equal((await getCreatorApplicationDetail(await travelDb(), res.token)).application.batchId, null);
});

test("customers cannot read or change applications", async () => {
  add("0001");
  session = { user: { id: "asha" } };
  assert.equal((await list()).status, 403);
  assert.equal((await patch("0001", { status: "selected" })).status, 403);
  assert.equal((await send(trips, "POST", trip())).status, 403);
});

test("a profile shows creator applications for the verified email only, never for a typed phone number", async () => {
  add("0001");
  sqlite.exec("INSERT INTO user (id, name, email, created_at, updated_at) VALUES ('asha', 'Asha', 'asha@example.test', 1, 1), ('eve', 'Eve', 'eve@example.test', 1, 1)");
  sqlite.exec("INSERT INTO travel_user_profiles (user_id, phone, city, updated_at) VALUES ('eve', '+919876543210', '', '')");
  const mine = async (user) => {
    session = { user };
    return (await read(await travelGet(new Request("https://example.test/api/travel/account"), { params: Promise.resolve({ resource: "account" }) }))).creatorApplications.length;
  };
  assert.equal(await mine({ id: "eve", email: "eve@example.test", emailVerified: true }), 0);
  assert.equal(await mine({ id: "asha", email: "Asha@example.test", emailVerified: true }), 1);
  assert.equal(await mine({ id: "asha", email: "asha@example.test", emailVerified: false }), 0);
});

test("the form shows a saved application unchanged and explains problems", async () => {
  add("0001", { media_consent_opt_in: 1 });
  await patch("0001", { registration: { participationFeeInr: 2500, amountReceivedInr: 500 } });
  const detail = await getCreatorApplicationDetail(await travelDb(), "0001");
  const draft = D.registrationDraft(detail);
  assert.equal(draft.dates, "");
  assert.deepEqual([draft.fee, draft.received], ["2500", "500"]);
  assert.equal(D.feeSummary({ ...draft, received: "₹2,500" }).status, "paid");
  assert.equal(D.feeSummary({ ...draft, received: "3000" }).over, 500);
  assert.match(D.registrationProblem({ ...draft, fee: "2500.50" }), /whole rupees/);
  const content = D.contentDraft(detail);
  assert.equal(content.consent, true);
  assert.deepEqual(D.contentPayload({ ...content, links: "instagram.com/reel/1\n\nhttps://youtu.be/2" }).reelLinks, ["https://instagram.com/reel/1", "https://youtu.be/2"]);
  assert.match(D.contentProblem({ ...content, links: "https://youtu.be/2\nnot a link" }), /link 2/);
});
