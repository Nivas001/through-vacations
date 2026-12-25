import assert from "node:assert/strict";
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { registerHooks } from "node:module";
import { DatabaseSync } from "node:sqlite";
import { afterEach, beforeEach, mock, test } from "node:test";

const project = new URL("../", import.meta.url);

// Resolve the same aliases and extensionless TypeScript imports as Next.
registerHooks({
  resolve(specifier, context, nextResolve) {
    const alias = specifier.startsWith("@/");
    if (alias || (specifier.startsWith(".") && context.parentURL?.startsWith(project.href))) {
      const source = alias ? new URL(specifier.slice(2), project) : new URL(specifier, context.parentURL);
      const typescript = new URL(`${source.href}.ts`);
      if (existsSync(typescript)) return nextResolve(typescript.href, context);
    }
    return nextResolve(specifier, context);
  },
});

let sqlite;
let session;

mock.module("@opennextjs/cloudflare", {
  exports: {
    getCloudflareContext: () => ({ env: { TRAVEL_DB: { prepare } } }),
    initOpenNextCloudflareForDev: () => {},
  },
});

mock.module(new URL("../lib/auth/server.ts", import.meta.url), {
  exports: {
    getAuthEnv: async () => ({}),
    getServerSession: async () => session,
    isTeamMember: async (user) => user?.emailVerified && user.email === "staff@example.test",
  },
});

const { GET, POST } = await import("../app/api/travel/[resource]/route.ts");
const { packages } = await import("../lib/mock/packages.ts");
const { stories } = await import("../lib/mock/stories.ts");
const { defaultFaqs } = await import("../lib/mock/faqs.ts");
const { siteDefaults, mapEmbed } = await import("../lib/site.ts");
const { cmsWriteInput, packagesWriteInput } = await import("../lib/travel/admin-schemas.ts");
const { customerReviewInput } = await import("../lib/travel/schemas.ts");
const { default: config } = await import("../next.config.ts");

function prepare(sql) {
  const stmt = sqlite.prepare(sql);
  function statement(values) {
    return {
      bind: (...args) => statement(args),
      all: async () => ({ results: stmt.all(...values) }),
      first: async () => stmt.get(...values) ?? null,
      run: async () => ({ meta: { changes: stmt.run(...values).changes } }),
    };
  }
  return statement([]);
}

const migrations = new URL("../migrations/", import.meta.url);
beforeEach(() => {
  sqlite = new DatabaseSync(":memory:");
  for (const filename of readdirSync(migrations).filter((name) => name.endsWith(".sql")).sort()) {
    sqlite.exec(readFileSync(new URL(filename, migrations), "utf8"));
  }
  session = { user: { id: "staff", email: "staff@example.test", emailVerified: true } };
});
afterEach(() => sqlite.close());

function get(resource, search = "") {
  return GET(new Request(`https://example.test/api/travel/${resource}${search}`), { params: Promise.resolve({ resource }) });
}

function post(resource, body) {
  return POST(new Request(`https://example.test/api/travel/${resource}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  }), { params: Promise.resolve({ resource }) });
}

function insertRequest(reference, { kind = "booking", status = "new", userId = null, departureId = null, details = {}, createdAt = null } = {}) {
  sqlite.prepare(`
    INSERT INTO travel_requests
      (reference, request_key, traveler_id, kind, departure_id, party_size, status, email, phone, created_at, details)
    VALUES (?, ?, ?, ?, ?, 2, ?, ?, '', COALESCE(?, datetime('now')), ?)
  `).run(reference, reference, userId, kind, departureId, status, "traveler@example.test", createdAt, JSON.stringify({ reference, ...details }));
}

test("the package editor and CMS seed records satisfy the write schemas", () => {
  assert.equal(packagesWriteInput.parse(packages).length, packages.length);
  for (const [key, data] of Object.entries({ packages, stories, faqs: defaultFaqs, settings: siteDefaults })) {
    assert.equal(cmsWriteInput.parse({ key, data }).key, key);
  }
});

test("CMS and package writes require staff and reject invalid collections before storage", async () => {
  session.user.emailVerified = false;
  assert.equal((await post("cms", { key: "offers", data: [] })).status, 403);
  assert.equal((await post("packages", packages)).status, 403);
  session.user.emailVerified = true;

  const invalidWrites = [
    ["cms", { key: "offers", data: {} }],
    ["cms", { key: "announcement" }],
    ["cms", { key: "unknown", data: [] }],
    ["cms", { key: "gallery", data: [{ id: "image", src: "/media/cover.webp", title: "Cover", location: "", category: "Other" }] }],
    ["packages", [{ ...packages[0], published: "true" }]],
    ["packages", [{ ...packages[0], price: -1 }]],
    ["packages", [{ ...packages[0], modes: [{}] }]],
    ["packages", [packages[0], { ...packages[0], id: "different-id" }]],
    ["cms", { key: "packages", data: [{ ...packages[0], itinerary: [{}] }] }],
  ];
  for (const [resource, payload] of invalidWrites) {
    assert.equal((await post(resource, payload)).status, 400);
  }
  assert.equal((await post("cms", { key: "faqs", data: "é".repeat(750_000) })).status, 413);
  assert.equal(sqlite.prepare("SELECT COUNT(*) AS count FROM travel_site_store").get().count, 0);
});

test("valid writes persist and public reads hide unpublished CMS and packages", async () => {
  const draft = { ...packages[0], published: false };
  assert.equal((await post("packages", [draft])).status, 200);
  const faqs = [{ ...defaultFaqs[0], published: true }, { ...defaultFaqs[1], published: false }];
  assert.equal((await post("cms", { key: "faqs", data: faqs })).status, 200);
  assert.equal((await (await get("cms", "?key=faqs")).json()).data.length, 2);
  assert.ok((await (await get("packages")).json()).some((pkg) => pkg.slug === draft.slug));

  session = null;
  const publicPackages = await get("packages");
  assert.equal(publicPackages.headers.get("cache-control"), "private, no-store");
  assert.ok((await publicPackages.json()).every((pkg) => pkg.published && pkg.slug !== draft.slug));
  assert.deepEqual((await (await get("cms", "?key=faqs")).json()).data, faqs.slice(0, 1));
});

test("CMS links and review photos follow the configured URL policies", () => {
  const galleryPhoto = { id: "image", src: "/media/cover.webp", title: "Cover", location: "", category: "Moments" };
  assert.equal(cmsWriteInput.safeParse({ key: "gallery", data: [galleryPhoto] }).success, true);
  assert.equal(cmsWriteInput.safeParse({ key: "gallery", data: [{ ...galleryPhoto, src: "data:text/plain,photo" }] }).success, false);
  const review = { reference: "TV-TEST", rating: 5, quote: "An excellent itinerary and guide." };
  assert.equal(customerReviewInput.safeParse({ ...review, photos: ["/media/cover.webp"] }).success, true);
  assert.equal(customerReviewInput.safeParse({ ...review, photos: ["data:image/svg+xml;base64,AAAA"] }).success, false);
});

test("both status routes enforce the stored request kind and trip details can update independently", async () => {
  insertRequest("TV-BOOK", { kind: "booking" });
  insertRequest("TV-QUOTE", { kind: "quote" });
  for (const resource of ["requests", "trip-details"]) {
    assert.equal((await post(resource, { reference: "TV-QUOTE", status: "confirmed", internalNotes: "Discard this update." })).status, 404);
    assert.equal((await post(resource, { reference: "TV-BOOK", status: "quoted" })).status, 404);
  }
  assert.deepEqual(sqlite.prepare("SELECT status FROM travel_requests ORDER BY reference").all().map((row) => row.status), ["new", "new"]);
  assert.equal(sqlite.prepare("SELECT COUNT(*) AS count FROM travel_request_meta").get().count, 0);

  const booking = await post("trip-details", { reference: "TV-BOOK", status: "contacted", internalNotes: "Guest contacted." });
  assert.equal(booking.status, 200);
  assert.equal((await booking.json()).row.status, "contacted");
  const quote = await post("trip-details", { reference: "TV-QUOTE", status: "quoted" });
  assert.equal(quote.status, 200);
  assert.equal((await quote.json()).row.status, "quoted");
  const notes = await post("trip-details", { reference: "TV-QUOTE", internalNotes: "Quote reviewed." });
  assert.equal(notes.status, 200);
  assert.equal((await notes.json()).internalNotes, "Quote reviewed.");
});

test("customer directory pages are bounded and keep per-customer totals and profiles", async () => {
  const insertUser = sqlite.prepare("INSERT INTO user (id, name, email, created_at, updated_at) VALUES (?, ?, ?, 1, 1)");
  for (let i = 0; i < 201; i++) {
    const id = `user-${String(i).padStart(3, "0")}`;
    insertUser.run(id, id, `${id}@example.test`);
  }
  const firstId = "user-200";
  const lastId = "user-000";
  sqlite.prepare("INSERT INTO travel_user_profiles (user_id, phone, city, updated_at) VALUES (?, ?, ?, '')").run(firstId, "9876543210", "Puducherry");
  sqlite.prepare("INSERT INTO travel_user_achievements (user_id, slug, awarded_at) VALUES (?, 'journey-complete', '')").run(firstId);
  insertRequest("TV-FIRST", { userId: firstId, status: "completed" });
  insertRequest("TV-SECOND", { userId: firstId, kind: "quote" });
  insertRequest("TV-LAST", { userId: lastId });
  const insertPayment = sqlite.prepare("INSERT INTO travel_payments (id, request_reference, amount, method, created_at) VALUES (?, ?, ?, 'upi', '')");
  insertPayment.run("payment-a", "TV-FIRST", 10);
  insertPayment.run("payment-b", "TV-FIRST", 20);
  insertPayment.run("payment-c", "TV-LAST", 40);

  const page = await (await get("customers")).json();
  const next = await (await get("customers", "?offset=200")).json();
  assert.equal(page.hasMore, true);
  assert.equal(page.customers.length, 200);
  assert.deepEqual(page.customers[0], {
    id: firstId, name: firstId, email: `${firstId}@example.test`, role: "traveler",
    createdAt: 1, phone: "9876543210", city: "Puducherry",
    bookingsCount: 2, completedCount: 1, totalPaid: 30, achievements: ["journey-complete"],
  });
  assert.ok(page.customers.every((customer) => customer.id !== lastId));
  assert.equal(next.hasMore, false);
  assert.equal(next.customers.length, 1);
  assert.equal(next.customers[0].id, lastId);
  assert.equal(next.customers[0].totalPaid, 40);
  assert.deepEqual(next.customers[0].achievements, []);
});

test("availability excludes expired explicit and legacy holds", () => {
  sqlite.exec(`
    INSERT INTO travel_departures (id, package_slug, start_date, published, status, seats_total, seats_booked, details)
    VALUES ('departure', 'kashmir', '2099-01-05', 1, 'open', 20, 0, '{}');
  `);
  const departureId = "departure";
  insertRequest("TV-OLD", { departureId, status: "held", details: { holdExpiresAt: "2000-01-01T00:00:00.000Z" } });
  insertRequest("TV-LEGACY-OLD", { departureId, status: "held", createdAt: "2000-01-01 00:00:00" });
  insertRequest("TV-LIVE", { departureId, status: "held", details: { holdExpiresAt: "2099-01-01T00:00:00.000Z" } });
  insertRequest("TV-LEGACY-LIVE", { departureId, status: "held" });
  insertRequest("TV-PAID", { departureId, status: "paid" });
  assert.equal(sqlite.prepare("SELECT website_seats FROM travel_departure_availability WHERE id = ?").get(departureId).website_seats, 6);
});

test("CSP allows the app's inline scripts and map sources and limits script and frame injection", async () => {
  const rules = await config.headers();
  const csp = rules.find(({ source }) => source === "/(.*)").headers
    .find(({ key }) => key === "Content-Security-Policy").value;
  const directives = new Map(csp.split("; ").map((part) => {
    const [name, ...sources] = part.split(" ");
    return [name, sources];
  }));
  const scripts = directives.get("script-src");
  assert.ok(scripts.includes("'self'") && scripts.includes("'unsafe-inline'"));
  if (process.env.NODE_ENV !== "development") assert.ok(!scripts.includes("'unsafe-eval'"));
  assert.deepEqual(directives.get("script-src-attr"), ["'none'"]);
  assert.deepEqual(directives.get("object-src"), ["'none'"]);
  assert.ok(directives.get("img-src").includes("https:"));
  assert.ok(directives.get("frame-src").includes(new URL(mapEmbed("Puducherry")).origin));
  assert.deepEqual(directives.get("frame-ancestors"), ["'self'"]);
  if (process.env.NODE_ENV !== "development") {
    const hsts = rules.find(({ source }) => source === "/(.*)").headers
      .find(({ key }) => key === "Strict-Transport-Security");
    assert.equal(hsts?.value, "max-age=31536000; includeSubDomains");
  }
});

const JPEG = Uint8Array.from([0xff, 0xd8, 0xff, 0xe0, 1, 2, 3, 4]);
const mediaApi = await import("../app/api/media/route.ts");
const mediaFile = await import("../app/api/media/[id]/route.ts");

function upload(bytes, type = "image/jpeg") {
  const body = new FormData();
  body.set("file", new File([bytes], "beach photo.jpg", { type }));
  return mediaApi.POST(new Request("https://example.test/api/media", { method: "POST", body }));
}
const removePhoto = (id) => mediaApi.DELETE(new Request(`https://example.test/api/media?id=${id}`, { method: "DELETE" }));

test("only the team can list, upload or delete website photos", async () => {
  session = null;
  assert.equal((await mediaApi.GET()).status, 401);
  assert.equal((await upload(JPEG)).status, 401);
  session = { user: { id: "customer", email: "customer@example.test", emailVerified: true } };
  assert.equal((await mediaApi.GET()).status, 403);
  assert.equal((await upload(JPEG)).status, 403);
  assert.equal((await removePhoto(`m_${"a".repeat(32)}`)).status, 403);
  assert.equal(sqlite.prepare("SELECT COUNT(*) AS n FROM travel_media").get().n, 0);
});

test("photo uploads are checked by content and size, then served back unchanged", async () => {
  assert.equal((await upload(new TextEncoder().encode("<svg onload=alert(1)>"))).status, 415);
  assert.equal((await upload(new Uint8Array(0))).status, 400);
  const large = new Uint8Array(1_400_001);
  large.set(JPEG);
  assert.equal((await upload(large)).status, 413);

  const saved = await upload(JPEG, "text/html");
  assert.equal(saved.status, 201);
  const { id, url } = await saved.json();
  assert.equal(url, `/api/media/${id}`);
  session = null;
  const served = await mediaFile.GET(new Request(`https://example.test${url}`), { params: Promise.resolve({ id }) });
  assert.equal(served.headers.get("content-type"), "image/jpeg");
  assert.deepEqual(new Uint8Array(await served.arrayBuffer()), JPEG);
  assert.equal((await mediaFile.GET(new Request("https://example.test/api/media/x"), { params: Promise.resolve({ id: "x" }) })).status, 404);
});

test("a photo still shown on the website cannot be deleted", async () => {
  const { id, url } = await (await upload(JPEG)).json();
  const added = { ...packages[0], id: "pkg-new", slug: "new-holiday", title: "New holiday", image: url, gallery: [url] };
  assert.equal((await post("packages", [added, ...packages])).status, 200);
  assert.equal((await removePhoto(id)).status, 409);
  assert.equal((await post("packages", packages)).status, 200);
  assert.equal((await removePhoto(id)).status, 200);
  assert.equal((await removePhoto(id)).status, 404);
});

test("saving packages keeps only the team's changes and leads with new holidays", async () => {
  const added = { ...packages[0], id: "pkg-new", slug: "new-holiday", title: "New holiday" };
  const edited = { ...packages[1], title: "Edited title" };
  assert.equal((await post("packages", [added, packages[0], edited, ...packages.slice(2)])).status, 200);
  const stored = JSON.parse(sqlite.prepare("SELECT value FROM travel_site_store WHERE key LIKE '%packages%'").get().value);
  assert.deepEqual(stored.map((p) => p.id).sort(), ["pkg-new", packages[1].id].sort());
  const { mergeWithStaticPackages } = await import("../lib/data/packages.ts");
  const merged = mergeWithStaticPackages(stored);
  assert.equal(merged.length, packages.length + 1);
  assert.equal(merged[0].slug, "new-holiday");
  assert.equal(merged.find((p) => p.id === packages[1].id).title, "Edited title");
});

test("signed-in customers are refused by broadcasts and analytics", async () => {
  const broadcasts = await import("../app/api/broadcasts/route.ts");
  const broadcastMedia = await import("../app/api/broadcasts/media/route.ts");
  const analytics = await import("../app/api/analytics/overview/route.ts");
  session = { user: { id: "customer", email: "customer@example.test", emailVerified: true } };
  const request = (method) => new Request("https://example.test/api", { method, ...(method === "GET" ? {} : { body: "{}" }) });
  const answers = await Promise.all([
    broadcasts.GET(request("GET")), broadcasts.POST(request("POST")),
    broadcastMedia.GET(), broadcastMedia.POST(request("POST")), broadcastMedia.DELETE(request("DELETE")),
    analytics.GET(request("GET")),
  ]);
  assert.deepEqual(answers.map((r) => r.status), [403, 403, 403, 403, 403, 403]);
});
