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

const { GET, POST, PATCH } = await import("../app/api/services/route.ts");
const E = await import("../lib/travel/enquiries.ts");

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
const call = (handler, method, body) => handler(new Request("https://example.test/api/services", { method, headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) })).then(read);
const list = () => GET(new Request("https://example.test/api/services?kind=all")).then(read);
const update = (id, change) => call(PATCH, "PATCH", { action: "update_enquiry", id, ...change });
const add = (id, details = "{}") => sqlite.prepare("INSERT INTO travel_service_enquiries (id, reference, kind, name, details, created_at) VALUES (?, ?, 'contact', 'Asha', ?, '2026-12-01T00:00:00.000Z')").run(id, id, details);

test("the team's email has the whole message, and the sender's copy does not repeat it", async () => {
  const res = await call(POST, "POST", { kind: "contact", name: "Asha", email: "asha@example.test", subject: "Family trip", message: "We are nine people <b>with</b> a wheelchair." });
  assert.equal(res.status, 201);
  await new Promise((done) => setTimeout(done, 20));
  const desk = sent.find((m) => m.to[0] !== "asha@example.test");
  const copy = sent.find((m) => m.to[0] === "asha@example.test");
  assert.match(desk.html, /nine people &lt;b&gt;with/);
  assert.doesNotMatch(copy.html, /nine people/);
});

test("a change saves only what was changed", async () => {
  add("one");
  await update("one", { internalNotes: "Called", followUp: "2026-12-28" });
  const moved = await update("one", { status: "contacted" });
  assert.deepEqual([moved.enquiry.status, moved.enquiry.internal_notes, moved.enquiry.follow_up], ["contacted", "Called", "2026-12-28"]);
  const cleared = await update("one", { followUp: "" });
  assert.deepEqual([cleared.enquiry.status, cleared.enquiry.internal_notes, cleared.enquiry.follow_up], ["contacted", "Called", null]);
});

test("problems are explained and nothing is pretended", async () => {
  add("one");
  assert.equal((await update("missing", { status: "closed" })).status, 404);
  assert.match((await update("one", { followUp: "soon" })).error, /follow-up date/);
  assert.match((await update("one", { internalNotes: "x".repeat(2001) })).error, /2,000/);
  session = { user: { id: "asha", emailVerified: true } };
  assert.equal((await update("one", { status: "closed" })).status, 403);
  assert.equal((await list()).status, 403);
});

test("one damaged record does not hide the others", async () => {
  add("one", "{broken");
  add("two", '{"message":"Hello there"}');
  const { enquiries } = await list();
  assert.equal(enquiries.length, 2);
  assert.deepEqual(enquiries.find((e) => e.id === "one").details, {});
});

test("enquiries read as plain sentences", () => {
  const e = (kind, details, extra) => ({ kind, details, summary: "fallback", branch: "pondicherry", reference: "R-1", ...extra });
  assert.equal(E.enquiryHeadline(e("flight", { fromCity: "Chennai", toCity: "Delhi", passengers: 1, departDate: "2026-12-30" })), "Flight from Chennai to Delhi, 1 person, leaving 30 Dec 2026");
  assert.equal(E.enquiryHeadline(e("passport", { serviceType: "Renewal", urgency: "Tatkaal", city: "Chennai" })), "Renewal, urgent (Tatkaal), Chennai");
  assert.equal(E.enquiryHeadline(e("callback", { topic: "Goa", when: "Morning" })), "Goa, best time: morning");
  assert.equal(E.enquiryHeadline(e("contact", {})), "fallback");
  assert.equal(E.enquiryMessage(e("contact", { message: " Two\nlines " })), "Two\nlines");
  assert.deepEqual(E.enquiryAnswers(e("callback", { topic: "Goa" })), [["About", "Goa"], ["Office", "Puducherry"], ["Reference", "R-1"]]);
});

test("a follow-up is due only while the enquiry is still open", () => {
  const due = (status, follow_up) => E.isFollowUpDue({ status, follow_up }, "2026-12-25");
  assert.deepEqual([due("contacted", "2026-12-25"), due("new", "2026-12-26"), due("closed", "2026-12-01"), due("new", null)], [true, false, false, false]);
});
