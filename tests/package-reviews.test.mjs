import test from "node:test";
import assert from "node:assert/strict";
import { DEFAULT_TESTIMONIALS, matchTestimonialsForPackage } from "../lib/data/testimonials.ts";

const makeReview = (overrides) => ({
  id: "rev-test",
  customerName: "Test Traveller",
  destination: "Pondicherry",
  packageSlug: "",
  tripDuration: "2 Nights / 3 Days",
  travelDate: "",
  rating: 5,
  quote: "Wonderful experience with Through Vacations.",
  source: "Google Reviews",
  photos: [],
  featured: false,
  sortOrder: 100,
  published: true,
  createdAt: "2026-12-11T10:00:00.000Z",
  ...overrides,
});

test("explicit packageSlug takes precedence over destination text", () => {
  const reviews = [
    makeReview({ id: "r1", destination: "Phu Quoc, Vietnam", packageSlug: "pondicherry" }),
  ];
  assert.deepEqual(
    matchTestimonialsForPackage(reviews, { slug: "pondicherry", title: "Pondicherry", destination: "Pondicherry", region: "India" }).map((r) => r.id),
    ["r1"],
  );
  assert.deepEqual(
    matchTestimonialsForPackage(reviews, { slug: "phu-quoc", title: "Phu Quoc", destination: "Phu Quoc, Vietnam", region: "Vietnam" }).map((r) => r.id),
    [],
  );
});

test("city-specific international reviews match that city and country package without bleeding into other cities", () => {
  assert.deepEqual(
    matchTestimonialsForPackage(DEFAULT_TESTIMONIALS, { slug: "phu-quoc", title: "Phu Quoc", destination: "Phu Quoc", region: "Vietnam" }).map((r) => r.id),
    ["rev-bhuvaneswar-phuquoc"],
  );
  assert.deepEqual(
    matchTestimonialsForPackage(DEFAULT_TESTIMONIALS, { slug: "da-nang-hoi-an", title: "Da Nang & Hoi An", destination: "Da Nang & Hoi An", region: "Vietnam" }).map((r) => r.id),
    ["rev-yazhini-danang"],
  );
  assert.deepEqual(
    matchTestimonialsForPackage(DEFAULT_TESTIMONIALS, { slug: "vietnam", title: "Vietnam", destination: "Vietnam", region: "Vietnam" }).map((r) => r.id),
    ["rev-bhuvaneswar-phuquoc", "rev-yazhini-danang"],
  );
  assert.deepEqual(
    matchTestimonialsForPackage(DEFAULT_TESTIMONIALS, { slug: "hanoi-ha-long-bay", title: "Hanoi & Ha Long Bay", destination: "Hanoi & Ha Long Bay", region: "Vietnam" }).map((r) => r.id),
    [],
  );
});

test("domestic reviews do not match unrelated Indian packages via 'India'", () => {
  assert.deepEqual(
    matchTestimonialsForPackage(DEFAULT_TESTIMONIALS, { slug: "manali", title: "Manali", destination: "Manali", region: "India" }).map((r) => r.id),
    ["rev-senthamizh-manali"],
  );
  assert.deepEqual(
    matchTestimonialsForPackage(DEFAULT_TESTIMONIALS, { slug: "shimla-manali-amritsar", title: "Shimla, Manali & Amritsar", destination: "Shimla · Manali · Amritsar", region: "India" }).map((r) => r.id),
    ["rev-senthamizh-manali"],
  );
  assert.deepEqual(
    matchTestimonialsForPackage(DEFAULT_TESTIMONIALS, { slug: "pondicherry", title: "Pondicherry", destination: "Pondicherry", region: "India" }).map((r) => r.id),
    [],
  );
});

test("Pondicherry / Puducherry aliases auto-match pondicherry package", () => {
  const reviews = [
    makeReview({ id: "r-pudu", destination: "Puducherry, India" }),
    makeReview({ id: "r-pondy", destination: "Pondy" }),
  ];
  assert.deepEqual(
    matchTestimonialsForPackage(reviews, { slug: "pondicherry", title: "Pondicherry", destination: "Pondicherry", region: "India" }).map((r) => r.id),
    ["r-pudu", "r-pondy"],
  );
});

test("country-level reviews match single and combo packages for that country", () => {
  assert.deepEqual(
    matchTestimonialsForPackage(DEFAULT_TESTIMONIALS, { slug: "singapore-malaysia", title: "Singapore & Malaysia", destination: "Singapore & Malaysia", region: "Singapore" }).map((r) => r.id),
    ["rev-vijayaprathap-malaysia", "rev-livin-singapore"],
  );
  assert.deepEqual(
    matchTestimonialsForPackage(DEFAULT_TESTIMONIALS, { slug: "bangkok-pattaya", title: "Bangkok & Pattaya", destination: "Bangkok & Pattaya", region: "Thailand" }).map((r) => r.id),
    ["rev-ashin-thailand"],
  );
});

test("unpublished reviews are excluded", () => {
  const reviews = [makeReview({ id: "r-hidden", destination: "Pondicherry", published: false })];
  assert.deepEqual(
    matchTestimonialsForPackage(reviews, { slug: "pondicherry", title: "Pondicherry", destination: "Pondicherry", region: "India" }),
    [],
  );
});
