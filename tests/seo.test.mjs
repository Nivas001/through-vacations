import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import { registerHooks } from "node:module";
import test from "node:test";

const project = new URL("../", import.meta.url);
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

const {
  absoluteUrl,
  buildPageMetadata,
  compactDurationLabel,
  DEFAULT_OG_IMAGE,
  formatDestinationSeoDescription,
  formatDestinationSeoTitle,
  formatPackageSeoTitle,
  safeJsonLd,
  truncateMeta,
} = await import("../lib/seo.ts");

test("absoluteUrl avoids double-prefixing external URLs and normalizes paths", () => {
  assert.equal(absoluteUrl("https://cdn.example.com/a.jpg"), "https://cdn.example.com/a.jpg");
  assert.equal(absoluteUrl("/packages/pondicherry"), "https://throughvacations.com/packages/pondicherry");
  assert.equal(absoluteUrl("media/bali.webp"), "https://throughvacations.com/media/bali.webp");
});

test("truncateMeta trims cleanly within 158 chars without mid-word breaks", () => {
  const long =
    "Explore curated holiday packages across Pondicherry, Kerala, Kashmir, Ladakh, Andaman, Bali, Maldives, Dubai, Singapore, Malaysia, Thailand, and Vietnam with custom private transfers and dedicated human planners.";
  const out = truncateMeta(long, 158);
  assert.ok(out.length <= 158, `expected <= 158, got ${out.length}`);
  assert.ok(!out.endsWith(" …"));
});

test("formatDestinationSeoTitle avoids 'Tour Tour' duplication and respects length", () => {
  const title = formatDestinationSeoTitle("Vietnam Grand Tour");
  assert.ok(!/tour\s+tour/i.test(title), `unexpected duplication in ${title}`);
  assert.ok(title.length <= 44, `expected <= 44, got ${title.length} (${title})`);
});

test("formatPackageSeoTitle formats compact durations and respects SERP length", () => {
  assert.equal(compactDurationLabel("4 nights / 5 days"), "4N/5D");
  const pondy = formatPackageSeoTitle({ slug: "pondicherry", title: "Pondicherry", durationLabel: "1N/2D – 3N/4D" });
  assert.equal(pondy, "Pondicherry Tour Packages (1N/2D – 3N/4D)");
  const longPkg = formatPackageSeoTitle({
    slug: "hanoi-da-nang-ho-chi-minh",
    title: "Hanoi, Da Nang & Ho Chi Minh",
    durationLabel: "5N/6D – 7N/8D",
  });
  assert.ok(longPkg.length <= 44, `expected <= 44, got ${longPkg.length} (${longPkg})`);
});

test("buildPageMetadata always preserves full OpenGraph and Twitter cards", () => {
  const meta = buildPageMetadata({
    title: "Domestic Tours",
    description: "Curated domestic India holiday packages from Through Vacations.",
    path: "/domestic",
  });
  assert.equal(meta.alternates?.canonical, "https://throughvacations.com/domestic");
  assert.equal(meta.openGraph?.siteName, "Through Vacations");
  assert.equal(meta.openGraph?.locale, "en_IN");
  assert.equal(meta.twitter?.card, "summary_large_image");
  assert.equal(meta.twitter?.site, "@ThroughVacation");
  const images = meta.openGraph?.images;
  assert.ok(Array.isArray(images) && images.length === 1);
  assert.equal(images[0].url, `https://throughvacations.com${DEFAULT_OG_IMAGE.url}`);
});

test("formatDestinationSeoDescription generates distinct guide descriptions under 158 chars", () => {
  const desc = formatDestinationSeoDescription({
    name: "Pondicherry",
    region: "India",
    packages: [
      {
        slug: "pondicherry",
        title: "Pondicherry",
        durationLabel: "1N/2D – 3N/4D",
        price: 4999,
        bestMonths: [10, 11, 12, 1, 2, 3],
      },
    ],
  });
  assert.ok(desc.length >= 80 && desc.length <= 158, `got length ${desc.length}: ${desc}`);
  assert.ok(desc.includes("Pondicherry travel guide"));
});

test("safeJsonLd escapes '<' to prevent script tag breakout", () => {
  const raw = safeJsonLd({ name: "</script><script>alert(1)</script>" });
  assert.ok(!raw.includes("</script>"));
  assert.deepEqual(JSON.parse(raw), { name: "</script><script>alert(1)</script>" });
});
