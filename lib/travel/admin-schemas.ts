import { z } from "zod";
import type { Story } from "@/lib/mock/stories";
import type { Announcement, FaqItem, Offer, PackageMode, SiteSettings, TravelPackage } from "@/lib/types";
import { isSafeHttpUrl } from "@/lib/url-safety";
import type { FloatingBannerConfig, GalleryPhoto } from "./types";

const text = z.string();
const label = text.max(200);
const description = text.max(4000);
const date = z.string().date();
const slug = text.regex(/^[a-z0-9-]{1,100}$/);
const id = text.regex(/^[a-zA-Z0-9_-]{1,80}$/);
const price = z.number().finite().min(0).max(100_000_000);
const days = z.number().int().min(1).max(60);
const nights = z.number().int().min(0).max(60);
const lines = z.array(text.max(1000)).max(60);
const stops = z.array(label).max(30);

const webUrl = text.trim().max(1500).refine((value) => /^https?:\/\//i.test(value) && isSafeHttpUrl(value), "Use an HTTP or HTTPS URL.");
const localUrl = text.trim().max(1500).refine((value) =>
  value.startsWith("/") && isSafeHttpUrl(value, true) &&
  !new URL(value, "https://site.invalid").pathname.startsWith("//"),
"Use a same-site path beginning with /.");
const link = z.union([localUrl, webUrl]);
// The site serves its own media and accepts externally hosted HTTPS images.
const image = z.union([localUrl, webUrl.refine((value) => /^https:\/\//i.test(value), "Use HTTPS for external images.")]);

const travellerPreset = z.object({
  type: z.enum(["Solo", "Couples", "Family", "Group"]),
  adults: z.number().int().min(1).max(30),
  children: z.number().int().min(0).max(20),
});

const itineraryDay = z.object({
  title: label.min(1),
  description,
  stops: stops.optional(),
  tip: description.optional(),
  pace: z.enum(["Easy", "Active", "Adventure", "Travel day", "Free"]).optional(),
  overnight: label.optional(),
});

const durationDay = z.object({
  day: days,
  title: label,
  subtitle: label.optional(),
  badge: label.optional(),
  bullets: lines,
  stops: stops.optional(),
  overnight: label.optional(),
  options: z.array(z.object({
    id,
    label,
    badge: label.optional(),
    bullets: lines,
    stops: stops.optional(),
  })).max(20).optional(),
});

const durationPlan = z.object({
  nights,
  days,
  durationLabel: label,
  tabLabel: label.optional(),
  pricePerPerson: price,
  minPax: z.number().int().min(1).max(50),
  priceBasis: label,
  summary: description,
  stayBreakdown: description.optional(),
  mealsSummary: description.optional(),
  upgradeBadge: label.optional(),
  highlights: lines.optional(),
  travellerPreset: travellerPreset.optional(),
  itinerary: z.array(durationDay).max(60),
  inclusions: lines,
  exclusions: lines,
});

const packageMode: z.ZodType<PackageMode> = z.object({
  id,
  label,
  shortLabel: label,
  vehicleKind: z.enum(["scooter", "car", "transfer-car", "bus", "boat", "resort", "solo", "couple", "family", "friends", "group"]),
  transportLabel: label.optional(),
  pickupDrop: label,
  subtitle: label,
  idealFor: description,
  travellerPreset: travellerPreset.optional(),
  plans: z.array(durationPlan).max(30),
  terms: lines,
});

const visualHeading = z.object({ title: label, subtitle: label });
const signatureVisual = z.discriminatedUnion("kind", [
  visualHeading.extend({
    kind: z.literal("elevation"),
    stops: z.array(z.object({ name: label, elevationM: z.number().finite(), tag: label })).max(60),
  }),
  visualHeading.extend({
    kind: z.literal("coastal-zones"),
    zones: z.array(z.object({ name: label, vibe: label, timing: label, highlight: label })).max(60),
  }),
  visualHeading.extend({
    kind: z.literal("twin-city"),
    hubs: z.array(z.object({ name: label, role: label, tag: label, highlights: lines })).max(60),
  }),
  visualHeading.extend({
    kind: z.literal("wildlife-heritage"),
    pillars: z.array(z.object({ name: label, area: label, note: description, tag: label })).max(60),
  }),
]);

const travelPackage: z.ZodType<TravelPackage> = z.object({
  id,
  slug,
  title: label.trim().min(1),
  tagline: label,
  destination: label.trim().min(1),
  region: z.enum(["India", "International"]),
  nights,
  days,
  durationLabel: label,
  summary: description,
  image,
  imageAlt: label,
  poster: image.optional(),
  gallery: z.array(image).max(60),
  price: price.nullable(),
  currency: z.literal("INR"),
  priceNote: description,
  validUntil: date.nullable(),
  styles: z.array(z.enum(["Solo", "Couples", "Honeymoon", "Family", "Friends", "Group", "Corporate", "Student", "Beach", "Nature", "City", "Culture"])).max(12),
  bestMonths: z.array(z.number().int().min(1).max(12)).max(12),
  highlights: lines,
  inclusions: lines,
  exclusions: lines,
  itinerary: z.array(itineraryDay).max(60),
  modes: z.array(packageMode).max(20).optional(),
  modeSelectorLabel: label.optional(),
  planSelectorLabel: label.optional(),
  priceNotes: lines.optional(),
  optionalSightseeing: z.array(z.object({ title: label, note: description })).max(60).optional(),
  destinationSignature: z.object({
    epithet: label,
    telemetry: label,
    lead: description,
    accent: z.enum(["emerald", "amber", "sky", "rose", "indigo", "teal"]),
    visual: signatureVisual,
    localFlavours: z.array(z.object({ name: label, detail: description })).max(60),
    insiderTip: z.object({ title: label, body: description }),
  }).optional(),
  extraDetailsTitle: label.optional(),
  extraDetailsBody: description.optional(),
  sourceUrl: link.or(z.literal("")),
  facts: z.object({
    gateway: label,
    code: label,
    fromChennai: label,
    international: z.boolean(),
    paperwork: description,
    nights: z.tuple([nights, nights]),
    transfer: z.union([z.literal(1), z.literal(2), z.literal(3), z.literal(4), z.literal(5)]),
    bases: stops,
  }).optional(),
  isCombo: z.boolean().optional(),
  featured: z.boolean(),
  published: z.boolean(),
});

export const packagesWriteInput = z.array(travelPackage).max(400)
  .refine((list) => new Set(list.map((pkg) => pkg.id)).size === list.length, "Package IDs must be unique.")
  .refine((list) => new Set(list.map((pkg) => pkg.slug)).size === list.length, "Package slugs must be unique.");

const offer = z.object({
  id, title: label, packageSlug: slug, price: price.nullable(), was: price.nullable(),
  badge: label, description, validUntil: date.nullable(), active: z.boolean(),
}) satisfies z.ZodType<Offer>;

const announcement = z.object({
  enabled: z.boolean(),
  notices: z.array(z.object({
    id, active: z.boolean(), date: date.or(z.literal("")), title: label, detail: label, cta: label, href: link,
  })).max(60),
}) satisfies z.ZodType<Announcement>;

const floatingBanner = z.object({
  id, enabled: z.boolean(), departureId: id.or(z.literal("")).optional(), badge: label.optional(),
  title: label, description, image, ctaLabel: label, href: localUrl, updatedAt: z.string().datetime(),
}) satisfies z.ZodType<FloatingBannerConfig>;

const faq = z.object({
  id, topic: label, q: label, a: description, published: z.boolean(),
}) satisfies z.ZodType<FaqItem>;

const story = z.object({
  category: z.enum(["Islands & beaches", "Mountains & hills", "Cities & culture"]),
  slug, packageSlug: slug, title: label, kicker: label, image, read: label,
  captions: lines.optional(), body: z.array(description).max(120), sourceUrl: link.or(z.literal("")),
}) satisfies z.ZodType<Story>;

const galleryPhoto = z.object({
  id, src: image, title: label, location: label, category: z.enum(["Domestic", "International", "Upcoming", "Moments"]),
}) satisfies z.ZodType<GalleryPhoto>;

const settings = z.object({
  headline: label, intro: description, email: text.email().max(254).or(z.literal("")),
  phone: text.max(40).regex(/^[+0-9 ()-]*$/), whatsapp: text.max(20).regex(/^\d*$/),
  instagram: webUrl.or(z.literal("")), location: label,
}) satisfies z.ZodType<SiteSettings>;

const publicTheme = z.object({
  christmasEnabledForPublic: z.boolean(),
  christmasDefaultForPublic: z.boolean(),
  christmasAdminPreview: z.boolean(),
  eventLabel: text.max(80),
  updatedAt: text.max(64),
});

export const cmsWriteInput = z.discriminatedUnion("key", [
  z.object({ key: z.literal("packages"), data: packagesWriteInput }),
  z.object({ key: z.literal("offers"), data: z.array(offer).max(200) }),
  z.object({ key: z.literal("announcement"), data: announcement }),
  z.object({ key: z.literal("floating_banner"), data: floatingBanner }),
  z.object({ key: z.literal("faqs"), data: z.array(faq).max(400) }),
  z.object({ key: z.literal("stories"), data: z.array(story).max(400) }),
  z.object({ key: z.literal("gallery"), data: z.array(galleryPhoto).max(400) }),
  z.object({ key: z.literal("settings"), data: settings }),
  z.object({ key: z.literal("theme"), data: publicTheme }),
  z.object({
    key: z.literal("quote_itineraries"),
    data: z.array(z.object({
      id: text.min(1).max(100),
      title: text.min(1).max(160),
      destination: text.max(200),
      travelDates: text.max(160),
      passengers: text.max(160),
      hotelDetails: text.max(600),
      roomConfig: text.max(200),
      transportation: text.max(400),
      mealPlan: text.max(160),
      sightseeing: text.max(8000),
      inclusions: text.max(4000),
      exclusions: text.max(4000),
      totalPrice: text.max(160),
      paymentTerms: text.max(1500),
      cancellationPolicy: text.max(1500),
      updatedAt: text.max(64),
    })).max(200),
  }),
]);
