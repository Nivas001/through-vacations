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
/** Every address the fake mail service was asked to send to. Nothing leaves this process. */
let sent;
const realFetch = globalThis.fetch;

// Like D1, a statement is only read when it runs, so a bad one rejects instead of throwing.
function prepare(sql) {
  const statement = (values) => ({
    bind: (...args) => statement(args),
    all: async () => ({ results: sqlite.prepare(sql).all(...values) }),
    first: async () => sqlite.prepare(sql).get(...values) ?? null,
    run: async () => ({ meta: { changes: sqlite.prepare(sql).run(...values).changes } }),
  });
  return statement([]);
}

mock.module("@opennextjs/cloudflare", { exports: { getCloudflareContext: () => ({ env: { TRAVEL_DB: { prepare }, RESEND_API_KEY: "test-key", BETTER_AUTH_SECRET: "test-secret" } }) } });
mock.module(new URL("lib/auth/server.ts", project), {
  exports: { getServerSession: async () => ({ user: { id: "staff", name: "Staff", email: "staff@example.test", emailVerified: true } }), getAuthEnv: async () => ({ TRAVEL_TEAM_EMAILS: "staff@example.test" }) },
});

const { GET, POST } = await import("../app/api/broadcasts/route.ts");
const { processScheduledBroadcasts } = await import("../lib/travel/broadcast-engine.ts");
const D = await import("../components/travel/broadcasts/draft.ts");

beforeEach(() => {
  sqlite = new DatabaseSync(":memory:");
  const dir = new URL("migrations/", project);
  for (const f of readdirSync(dir).filter((n) => n.endsWith(".sql")).sort()) sqlite.exec(readFileSync(new URL(f, dir), "utf8"));
  const add = sqlite.prepare("INSERT INTO travel_subscribers (id, email, name, group_name, source, created_at) VALUES (?, ?, ?, ?, 'csv', '2026-01-01T00:00:00Z')");
  for (const [n, group] of [["asha", "Hotels"], ["bala", "Hotels"], ["chitra", "NGOs"], ["dev", ""]]) add.run(n, `${n}@example.test`, n, group);
  sent = [];
  globalThis.fetch = async (url, init) => {
    assert.match(String(url), /^https:\/\/api\.resend\.com\//);
    if (init?.method === "POST") sent.push(...[JSON.parse(init.body)].flat().map((m) => ({ to: m.to[0], html: m.html })));
    return Response.json({ data: [] });
  };
});
afterEach(() => { sqlite.close(); globalThis.fetch = realFetch; });

const post = async (body) => {
  const res = await POST(new Request("https://example.test/api/broadcasts", { method: "POST", body: JSON.stringify(body) }));
  return { status: res.status, ...(await res.json()) };
};
const load = async () => (await GET(new Request("https://example.test/api/broadcasts"))).json();
const written = (patch = {}) => ({ ...D.blankDraft(), subject: "New dates", headline: "Kashmir is open", message: "Hi {{name}}, new dates are open.", ...patch });
const recipients = () => sent.map((m) => m.to).sort();
/** Who the editor would email after a saved draft is opened again. */
function reopened(meta, id) {
  const draft = D.draftFromCampaign(meta.campaigns.find((c) => c.id === id));
  const audience = D.audienceOf(draft, { subscribers: meta.audiences.subscribers.recipients, users: [], roster: [] });
  const out = new Set(D.excludedFrom(draft, audience));
  return { draft, emails: audience.map((r) => r.email).filter((e) => !out.has(e)).sort() };
}

test("a reopened draft still leaves out the people who were unticked", async () => {
  const { id } = await post(D.emailPayload(written({ lists: ["Hotels"] }), "draft", ["bala@example.test"]));
  sqlite.prepare("INSERT INTO travel_subscribers (id, email, name, group_name, source, created_at) VALUES ('new', 'new@example.test', 'New', 'Hotels', 'csv', '2026-01-01T00:00:00Z')").run();
  const { draft, emails } = reopened(await load(), id);
  assert.deepEqual(draft.lists, ["Hotels"]);
  assert.deepEqual(emails, ["asha@example.test", "new@example.test"]);
});

test("drafts saved before unticked people were recorded also leave them out", async () => {
  const { id } = await post(D.emailPayload(written({ lists: ["Hotels"] }), "draft", ["bala@example.test"]));
  sqlite.prepare("UPDATE travel_broadcasts SET excluded_emails_json = NULL").run();
  assert.deepEqual(reopened(await load(), id).emails, ["asha@example.test"]);
});

test("an email with nobody selected never falls back to every contact", async () => {
  for (const lists of [["Hotels"], ["Hotels", "NGOs"]]) {
    const everyone = ["asha", "bala", "chitra", "dev"].map((n) => `${n}@example.test`);
    const { id } = await post(D.emailPayload(written({ lists }), "draft", everyone));
    assert.equal((await post({ action: "send_now", id })).status, 400);
    assert.deepEqual(reopened(await load(), id).emails, []);
    sqlite.prepare("UPDATE travel_broadcasts SET status = 'scheduled', scheduled_for = '2026-01-01T00:00:00Z' WHERE id = ?").run(id);
    await processScheduledBroadcasts({ TRAVEL_DB: { prepare }, RESEND_API_KEY: "test-key" });
  }
  assert.deepEqual(sent, []);
});

test("someone who unsubscribes after scheduling is not emailed", async () => {
  const at = D.toIstInput(new Date(Date.now() + 3_600_000));
  const { id } = await post(D.emailPayload(written({ lists: ["Hotels"], when: "schedule", at }), "schedule", []));
  sqlite.prepare("DELETE FROM travel_subscribers WHERE email = 'asha@example.test'").run();
  sqlite.prepare("UPDATE travel_broadcasts SET scheduled_for = '2026-01-01T00:00:00Z' WHERE id = ?").run(id);
  const run = await processScheduledBroadcasts({ TRAVEL_DB: { prepare }, RESEND_API_KEY: "test-key", BETTER_AUTH_SECRET: "test-secret" });
  assert.equal(run.sentEmails, 1);
  assert.deepEqual(recipients(), ["bala@example.test"]);
});

test("an email is sent once, to the ticked people, and cannot be sent or changed again", async () => {
  const draft = written({ lists: ["Hotels"] });
  const { id } = await post(D.emailPayload(draft, "draft", ["bala@example.test"]));
  const send = D.emailPayload({ ...draft, id }, "send", ["bala@example.test"]);
  assert.equal((await post(send)).sentCount, 1);
  assert.equal((await post(send)).status, 409);
  assert.equal((await post({ ...send, mode: "draft" })).status, 409);
  assert.equal((await post({ action: "send_now", id })).status, 404);
  assert.deepEqual(recipients(), ["asha@example.test"]);
  const [saved] = (await load()).campaigns;
  assert.deepEqual([saved.status, saved.sentCount, saved.recipientCount], ["sent", 1, 1]);
});

test("contacts and hand-picked people can unsubscribe, and an empty label is left out", async () => {
  await post(D.emailPayload(written({ audienceKind: "custom", chosen: [{ email: "x@example.test", name: "X" }] }), "send", []));
  assert.match(sent[0].html, /broadcasts\/unsubscribe\?email=x%40example\.test/);
  assert.match(sent[0].html, /Hi X, new dates/);
  assert.doesNotMatch(sent[0].html, /ANNOUNCEMENT|NEW UPDATE/);
});

test("the schedule field is India time on any computer", () => {
  assert.equal(D.fromIstInput("2026-12-26T09:00").toISOString(), "2026-12-26T03:30:00.000Z");
  assert.equal(D.toIstInput(new Date("2026-12-26T03:30:00Z")), "2026-12-26T09:00");
  assert.equal(D.tomorrowIst(9, new Date("2026-12-25T20:00:00Z")), "2026-12-27T09:00");
  assert.equal(D.isStillToCome("2020-01-01T09:00"), false);
  assert.equal(D.fromIstInput(""), null);
});

test("a template keeps the chosen people, and its sample code is noticed", async () => {
  const { STARTER_PRESETS } = await import("../components/travel/broadcasts/types.ts");
  const draft = written({ id: "bc_1", lists: ["Hotels"], excluded: ["bala@example.test"] });
  const filled = D.applyTemplate(draft, STARTER_PRESETS.find((p) => p.highlightValue));
  assert.deepEqual([filled.id, filled.audienceKind, filled.lists, filled.excluded], ["bc_1", "subscribers", ["Hotels"], ["bala@example.test"]]);
  assert.equal(D.hasSampleOffer(filled), true);
  assert.equal(D.hasSampleOffer({ ...filled, highlightValue: "KASHMIR500" }), false);
});

test("missing text and unusable links are caught before sending", () => {
  assert.deepEqual(Object.keys(D.writeProblems({ ...D.blankDraft(), ctaUrl: "not a link" })).sort(), ["ctaUrl", "headline", "message", "subject"]);
  assert.deepEqual(D.writeProblems(written({ ctaUrl: "/upcoming" })), {});
  assert.deepEqual(D.writeProblems(written({ ctaLabel: "", ctaUrl: "" })), {});
  assert.equal(D.fullLink("/upcoming"), "https://throughvacations.com/upcoming");
  assert.equal(D.fullLink("throughvacations.com/offers"), "https://throughvacations.com/offers");
});
