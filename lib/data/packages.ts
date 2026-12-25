// Repository layer: reads live Cloudflare D1 travel_site_store ('packages') at runtime, with instant static fallback during prerender.
import { getCloudflareContext } from "@opennextjs/cloudflare";
import { packages as staticPackages } from "../mock/packages";
import { getStoredPackages, type TravelDb } from "../travel/db";
import type { Region, TravelPackage, TravelStyle } from "../types";
import { monthName } from "../site";

let catalogCache: { data: TravelPackage[]; expiresAt: number } | null = null;

/**
 * Merges a D1-stored CMS package list with the static catalogue so newly shipped
 * destinations (e.g. Chikkamagaluru, Kodaikanal) and newly upgraded tiered modes /
 * destination signatures appear automatically while preserving admin edits.
 */
export function mergeWithStaticPackages(stored: TravelPackage[]): TravelPackage[] {
  const staticIds = new Set(staticPackages.map((p) => p.id));
  const staticSlugs = new Set(staticPackages.map((p) => p.slug));
  const byId = new Map(stored.map((p) => [p.id, p]));
  const bySlug = new Map(stored.map((p) => [p.slug, p]));
  // Holidays the team created come first, then the catalogue in its own order with the team's edits.
  // Matching on the id as well keeps a holiday whose web address was changed from appearing twice.
  return [
    ...stored.filter((p) => !staticIds.has(p.id) && !staticSlugs.has(p.slug)),
    ...staticPackages.flatMap((base) => {
      const item = byId.get(base.id) ?? bySlug.get(base.slug);
      return item ? [mergePackage(item, base)] : [base];
    }),
  ];
}

function mergePackage(item: TravelPackage, base: TravelPackage): TravelPackage {
  const upgradedToTiered = !item.modes?.length && Boolean(base.modes?.length);
  return {
    ...item,
    ...(upgradedToTiered
      ? {
          price: base.price,
          priceNote: base.priceNote,
          durationLabel: base.durationLabel,
          summary: base.summary,
          tagline: base.tagline,
          highlights: base.highlights,
          inclusions: base.inclusions,
          exclusions: base.exclusions,
          featured: base.featured,
          gallery: base.gallery.length >= item.gallery.length ? base.gallery : item.gallery,
        }
      : {}),
    modes: item.modes?.length ? item.modes : base.modes,
    modeSelectorLabel: item.modeSelectorLabel ?? base.modeSelectorLabel,
    planSelectorLabel: item.planSelectorLabel ?? base.planSelectorLabel,
    // An empty list means the team cleared it.
    priceNotes: item.priceNotes ?? base.priceNotes,
    optionalSightseeing: item.optionalSightseeing ?? base.optionalSightseeing,
    destinationSignature: item.destinationSignature ?? base.destinationSignature,
    facts: item.facts ?? base.facts,
    isCombo: item.isCombo ?? base.isCombo,
  };
}

const canonical = (value: unknown): unknown => {
  if (Array.isArray(value)) return value.map(canonical);
  if (!value || typeof value !== "object") return value;
  return Object.fromEntries(
    Object.entries(value).filter(([, v]) => v !== undefined).sort(([x], [y]) => (x < y ? -1 : 1)).map(([k, v]) => [k, canonical(v)]),
  );
};

/**
 * Only what the team created or changed needs a place in the database. The full catalogue is over 1 MB,
 * so storing it whole left room for just a few new holidays before saves were refused.
 */
export function withoutUnchangedPackages(list: TravelPackage[]): TravelPackage[] {
  const shipped = new Map(staticPackages.map((p) => [p.id, p]));
  return list.filter((item) => {
    const base = shipped.get(item.id);
    return !base || JSON.stringify(canonical(item)) !== JSON.stringify(canonical(base));
  });
}

/** Lets a save show on server-rendered pages straight away instead of after the cache minute. */
export function clearCatalogCache() {
  catalogCache = null;
}

async function loadCatalog(): Promise<TravelPackage[]> {
  if (process.env.NEXT_PHASE === "phase-production-build") return staticPackages;
  const now = Date.now();
  if (catalogCache && catalogCache.expiresAt > now) return catalogCache.data;
  try {
    const { env } = getCloudflareContext();
    const db = (env as CloudflareEnv & { TRAVEL_DB?: TravelDb }).TRAVEL_DB;
    if (db) {
      const stored = await getStoredPackages(db);
      if (stored && stored.length > 0) {
        const merged = mergeWithStaticPackages(stored);
        catalogCache = { data: merged, expiresAt: now + 60_000 };
        return merged;
      }
    }
  } catch {
    // Expected during static prerender when Cloudflare runtime bindings are absent.
  }
  catalogCache = { data: staticPackages, expiresAt: now + 60_000 };
  return staticPackages;
}

export type PackageFilters = {
  q?: string;
  region?: Region;
  style?: TravelStyle;
  comboOnly?: boolean;
  maxNights?: number;
  maxPrice?: number;
  month?: number;
  sort?: "featured" | "price-asc" | "price-desc" | "duration";
};

export async function getPackages(f: PackageFilters = {}): Promise<TravelPackage[]> {
  const list = await loadCatalog();
  return filterPackages(list.filter((p) => p.published), f);
}

export async function getPackage(slug: string): Promise<TravelPackage | null> {
  const list = await loadCatalog();
  return list.find((p) => p.slug === slug && p.published) ?? null;
}

export async function getFeaturedPackages(): Promise<TravelPackage[]> {
  const list = await loadCatalog();
  return list.filter((p) => p.published && p.featured);
}

let shellCache: {
  source: TravelPackage[];
  catalog: { slug: string; title: string; destination: string; image: string; nights: number }[];
  packageSearchItems: { kind: "Holiday"; title: string; sub: string; href: string; image: string; keywords: string }[];
  destinationSearchItems: { kind: "Destination"; title: string; sub: string; href: string; image: string }[];
} | null = null;

/** Cached layout search/saved catalog derived from published packages. */
export async function getSiteShellData() {
  const raw = await loadCatalog();
  if (shellCache && shellCache.source === raw) return shellCache;
  const published = raw.filter((p) => p.published);
  const catalog = published.map((p) => ({ slug: p.slug, title: p.title, destination: p.destination, image: p.image, nights: p.nights }));
  const packageSearchItems = published.map((p) => ({
    kind: "Holiday" as const,
    title: p.title,
    sub: `${p.durationLabel} · ${p.region === "India" ? "Domestic" : "International"}`,
    href: `/packages/${p.slug}`,
    image: p.image,
    keywords: `${p.destination} ${p.tagline} ${p.styles.join(" ")} ${p.highlights.join(" ")}`,
  }));
  const destinationSearchItems = groupDestinations(published).map((d) => ({
    kind: "Destination" as const,
    title: d.name,
    sub: `${d.packages.length} holiday${d.packages.length > 1 ? "s" : ""} · ${d.region}`,
    href: `/destinations/${d.slug}`,
    image: d.image,
  }));
  shellCache = { source: raw, catalog, packageSearchItems, destinationSearchItems };
  return shellCache;
}

export type Destination = { name: string; slug: string; region: Region; image: string; packages: TravelPackage[] };

export async function getDestinations(): Promise<Destination[]> {
  const list = await loadCatalog();
  return groupDestinations(list.filter((x) => x.published));
}

/** Pure grouping of published holidays by destination, so client views can reuse it on edited data. */
export function groupDestinations(list: TravelPackage[]): Destination[] {
  const map = new Map<string, TravelPackage[]>();
  for (const p of list) map.set(p.destination, [...(map.get(p.destination) ?? []), p]);
  return [...map.entries()].map(([name, group]) => ({ name, slug: slugify(name), region: group[0].region, image: group[0].image, packages: group }));
}

export const slugify = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "");

/** Pure filter so the client-side listing can reuse it without a round trip. */
export function filterPackages(list: TravelPackage[], f: PackageFilters): TravelPackage[] {
  const q = f.q?.trim().toLowerCase();
  let out = list.filter((p) => {
    if (q && !`${p.title} ${p.destination} ${p.tagline} ${p.summary} ${p.highlights.join(" ")}`.toLowerCase().includes(q)) return false;
    if (f.region && p.region !== f.region) return false;
    if (f.comboOnly && !p.isCombo) return false;
    if (f.style && !p.styles.includes(f.style)) return false;
    if (f.maxNights && p.nights > f.maxNights) return false;
    if (f.maxPrice && (p.price === null || p.price > f.maxPrice)) return false;
    if (f.month && !p.bestMonths.includes(f.month)) return false;
    return true;
  });
  switch (f.sort) {
    case "price-asc":
      out = [...out].sort((a, b) => (a.price ?? Infinity) - (b.price ?? Infinity));
      break;
    case "price-desc":
      out = [...out].sort((a, b) => (b.price ?? -1) - (a.price ?? -1));
      break;
    case "duration":
      out = [...out].sort((a, b) => a.nights - b.nights);
      break;
    default:
      out = [...out].sort((a, b) => Number(b.featured) - Number(a.featured));
  }
  return out;
}

/** Pass `today` (ISO date) to enforce validUntil; omitted during prerender so pages stay static. */
export function shownPrice(p: TravelPackage, today?: string): number | null {
  return p.price && (!today || !p.validUntil || p.validUntil >= today) ? p.price : null;
}

/** One line of the destinations departure board. */
export type BoardRow = {
  slug: string;
  name: string;
  region: "India" | "International";
  code: string;
  months: string;
  flight: string;
  trips: number;
  image: string;
  tagline: string;
};

export function boardRow(d: Destination): BoardRow {
  const p = d.packages[0];
  return {
    slug: d.slug, name: d.name, region: d.region, code: p.facts?.code ?? d.name.slice(0, 3).toUpperCase(),
    months: p.bestMonths.slice(0, 4).map((m) => monthName(m).slice(0, 3)).join(" "), flight: p.facts?.fromChennai ?? "Confirmed in your quote",
    trips: d.packages.length, image: p.image, tagline: p.tagline,
  };
}

/**
 * Strips heavy detail-only fields (full day-by-day itineraries, exclusions, galleries,
 * destination signatures, pricing notes) before serializing packages into listing/home RSC props.
 * Preserves all fields needed by HeroTactilePass, PackageBrowser, cards, map view, and filters.
 */
export function slimPackageForListing(p: TravelPackage): TravelPackage {
  return {
    ...p,
    gallery: [],
    itinerary: p.itinerary.map(() => ({ title: "", description: "" })),
    highlights: p.highlights.slice(0, 4),
    inclusions: p.inclusions.slice(0, 3),
    exclusions: [],
    modes: p.modes?.map((m) => ({
      ...m,
      pickupDrop: "",
      subtitle: "",
      idealFor: "",
      terms: [],
      plans: m.plans.map((pl) => ({
        nights: pl.nights,
        days: pl.days,
        durationLabel: pl.durationLabel,
        pricePerPerson: pl.pricePerPerson,
        minPax: pl.minPax,
        priceBasis: "",
        summary: "",
        itinerary: [],
        inclusions: [],
        exclusions: [],
      })),
    })),
    priceNotes: undefined,
    optionalSightseeing: undefined,
    destinationSignature: undefined,
  };
}
