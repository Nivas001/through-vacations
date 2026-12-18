import type { Metadata } from "next";
import { CANONICAL_SAME_AS, COMPANY, formatINR, monthName, siteDefaults, siteUrl } from "./site";
import type { TravelPackage } from "./types";

export const DEFAULT_OG_IMAGE = {
  url: "/media/og-through-vacations.jpg",
  width: 1200,
  height: 630,
  type: "image/jpeg",
  alt: "Through Vacations — Book Pondicherry, Domestic India & International Tour Packages",
} as const;

export const TWITTER_HANDLE = "@ThroughVacation";

/** Stable content revision date for sitemap/article metadata when item-level dates are absent. */
export const SITE_CONTENT_DATE = "2026-12-19";

/** Converts a relative site path or external URL into a clean absolute URL without double-prefixing. */
export function absoluteUrl(pathOrUrl: string): string {
  const clean = (pathOrUrl || "").trim();
  if (!clean) return siteUrl;
  if (/^https?:\/\//i.test(clean)) return clean;
  return `${siteUrl}${clean.startsWith("/") ? clean : `/${clean}`}`;
}

/**
 * Cleanly trims a meta description or title at a word boundary without ugly mid-word cuts.
 * Defaults to 156 characters so Google SERPs rarely truncate.
 */
export function truncateMeta(input: string, maxLen = 156): string {
  const clean = (input || "").replace(/\s+/g, " ").trim();
  if (clean.length <= maxLen) return clean;
  const slice = clean.slice(0, maxLen - 1);
  const lastPeriod = slice.lastIndexOf(". ");
  if (lastPeriod >= Math.floor(maxLen * 0.68)) {
    return slice.slice(0, lastPeriod + 1).trim();
  }
  const lastSpace = slice.lastIndexOf(" ");
  const cut = lastSpace > 40 ? slice.slice(0, lastSpace) : slice;
  return `${cut.replace(/[,;:\-–—]+$/, "").trim()}…`;
}

/** Compact duration formatting for concise SEO titles (e.g. "4 nights / 5 days" → "4N/5D"). */
export function compactDurationLabel(label: string): string {
  return label
    .replace(/\b(\d+)\s*nights?\s*\/\s*(\d+)\s*days?\b/gi, "$1N/$2D")
    .replace(/\s*\/\s*/g, "/")
    .replace(/\s+/g, " ")
    .trim();
}

/**
 * Formats a concise, searcher-friendly package `<title>` segment (before `| Through Vacations`)
 * that stays under ~60 total characters whenever possible and avoids awkward duplication.
 */
export function formatPackageSeoTitle(pkg: Pick<TravelPackage, "slug" | "title" | "durationLabel">): string {
  const dur = compactDurationLabel(pkg.durationLabel);
  if (pkg.slug === "pondicherry") {
    return `Pondicherry Tour Packages (${dur})`;
  }
  const base = `${pkg.title} Tour Package`;
  // Brand suffix " | Through Vacations" is 20 chars → keep segment <= 40 chars ideally
  const withDur = `${base} (${dur})`;
  if (withDur.length <= 44) return withDur;
  if (base.length <= 44) return base;
  const short = `${pkg.title} Tours`;
  if (short.length <= 44) return short;
  return truncateMeta(pkg.title, 42);
}

/**
 * Formats a concise destination `<title>` segment (before `| Through Vacations`)
 * and avoids `"Tour Tour"` duplication (e.g. "Vietnam Grand Tour").
 */
export function formatDestinationSeoTitle(name: string): string {
  const hasTour = /\btours?\b/i.test(name);
  const full = hasTour ? `${name} Packages & Guide` : `${name} Tour Packages & Guide`;
  if (full.length <= 44) return full;
  const medium = hasTour ? `${name} & Guide` : `${name} Tour Packages`;
  if (medium.length <= 44) return medium;
  return hasTour ? name : `${name} Tours`;
}

/**
 * Builds a unique destination-guide meta description distinct from `/packages/[slug]`
 * to prevent duplicate descriptions and keyword cannibalization.
 */
export function formatDestinationSeoDescription(dest: {
  name: string;
  region: string;
  packages: TravelPackage[];
}): string {
  const count = dest.packages.length;
  const priced = dest.packages.map((p) => p.price).filter((n): n is number => typeof n === "number" && n > 0);
  const minPrice = priced.length ? Math.min(...priced) : null;
  const durations = Array.from(new Set(dest.packages.map((p) => compactDurationLabel(p.durationLabel)))).slice(0, 2);
  const months = Array.from(new Set(dest.packages.flatMap((p) => p.bestMonths))).sort((a, b) => a - b);
  const season =
    months.length >= 11
      ? "year-round"
      : months.length >= 2
        ? `${monthName(months[0]).slice(0, 3)}–${monthName(months[months.length - 1]).slice(0, 3)}`
        : months.length === 1
          ? monthName(months[0])
          : "";

  const parts = [
    `${dest.name} travel guide & ${count === 1 ? "curated tour package" : `${count} curated tour packages`} (${dest.region})`,
    durations.length ? `for ${durations.join(" & ")}` : "",
    minPrice ? `starting from ${formatINR(minPrice)}` : "",
    season ? `— best season: ${season}` : "",
  ].filter(Boolean);

  return truncateMeta(
    `${parts.join(" ")}. Custom stays, private transfers & WhatsApp trip planning from Through Vacations.`,
    158,
  );
}

export interface PageMetadataOptions {
  /** Page title segment (rendered as `<title> | Through Vacations`), unless `absoluteTitle` is true. */
  title: string;
  /** If true, uses `{ absolute: title }` without appending `| Through Vacations`. */
  absoluteTitle?: boolean;
  description: string;
  /** Canonical path starting with `/` (or `""` for homepage). */
  path: string;
  /** Optional custom OG/Twitter title; defaults to full title with brand. */
  ogTitle?: string;
  /** Optional custom OG/Twitter description; defaults to `description`. */
  ogDescription?: string;
  /** Relative or absolute image path; falls back to branded 1200×630 JPEG OG card. */
  image?: string;
  imageAlt?: string;
  imageWidth?: number;
  imageHeight?: number;
  type?: "website" | "article";
  publishedTime?: string;
  modifiedTime?: string;
  section?: string;
  keywords?: string[];
  noIndex?: boolean;
}

/**
 * Generates complete Next.js `Metadata` with self-canonical URL, right-sized description,
 * full OpenGraph object (never dropping `images`/`siteName`/`locale`), and Twitter Card.
 */
export function buildPageMetadata(opts: PageMetadataOptions): Metadata {
  const canonical = opts.path ? absoluteUrl(opts.path) : siteUrl;
  const description = truncateMeta(opts.description, 158);
  const fullTitle = opts.absoluteTitle ? opts.title : `${opts.title} | ${COMPANY.brand}`;
  const socialTitle = opts.ogTitle ?? fullTitle;
  const socialDescription = truncateMeta(opts.ogDescription ?? description, 158);

  const ogImage = opts.image
    ? {
        url: absoluteUrl(opts.image),
        ...(opts.imageWidth ? { width: opts.imageWidth } : {}),
        ...(opts.imageHeight ? { height: opts.imageHeight } : {}),
        alt: opts.imageAlt ?? socialTitle,
      }
    : {
        url: absoluteUrl(DEFAULT_OG_IMAGE.url),
        width: DEFAULT_OG_IMAGE.width,
        height: DEFAULT_OG_IMAGE.height,
        type: DEFAULT_OG_IMAGE.type,
        alt: opts.imageAlt ?? DEFAULT_OG_IMAGE.alt,
      };

  return {
    title: opts.absoluteTitle ? { absolute: opts.title } : opts.title,
    description,
    ...(opts.keywords?.length ? { keywords: opts.keywords } : {}),
    ...(opts.noIndex
      ? { robots: { index: false, follow: false } }
      : { alternates: { canonical } }),
    openGraph: {
      type: opts.type ?? "website",
      url: canonical,
      siteName: COMPANY.brand,
      locale: "en_IN",
      title: socialTitle,
      description: socialDescription,
      images: [ogImage],
      ...(opts.type === "article"
        ? {
            ...(opts.publishedTime ? { publishedTime: opts.publishedTime } : {}),
            ...(opts.modifiedTime ? { modifiedTime: opts.modifiedTime } : {}),
            ...(opts.section ? { section: opts.section } : {}),
          }
        : {}),
    },
    twitter: {
      card: "summary_large_image",
      site: TWITTER_HANDLE,
      creator: TWITTER_HANDLE,
      title: socialTitle,
      description: socialDescription,
      images: [ogImage.url],
    },
  };
}

/** XSS-safe JSON-LD stringifier (escapes `<` so `</script>` can never break out). */
export function safeJsonLd(data: unknown): string {
  return JSON.stringify(data).replace(/</g, "\\u003c");
}

export function organizationRef() {
  return { "@id": `${siteUrl}/#organization` };
}

export function websiteRef() {
  return { "@id": `${siteUrl}/#website` };
}

export function breadcrumbListJsonLd(items: Array<{ name: string; path: string }>) {
  return {
    "@type": "BreadcrumbList",
    itemListElement: items.map((item, idx) => ({
      "@type": "ListItem",
      position: idx + 1,
      name: item.name,
      item: item.path ? absoluteUrl(item.path) : siteUrl,
    })),
  };
}

export function webPageJsonLd(opts: {
  path: string;
  name: string;
  description: string;
  type?: "WebPage" | "AboutPage" | "ContactPage" | "CollectionPage" | "Blog" | "ImageGallery";
}) {
  const url = opts.path ? absoluteUrl(opts.path) : siteUrl;
  return {
    "@type": opts.type ?? "WebPage",
    "@id": `${url}#webpage`,
    url,
    name: opts.name,
    description: truncateMeta(opts.description, 200),
    inLanguage: "en-IN",
    isPartOf: websiteRef(),
    about: organizationRef(),
  };
}

export function itemListJsonLd(opts: {
  name: string;
  items: Array<{ name: string; path: string; image?: string; description?: string }>;
}) {
  return {
    "@type": "ItemList",
    name: opts.name,
    numberOfItems: opts.items.length,
    itemListElement: opts.items.map((item, idx) => ({
      "@type": "ListItem",
      position: idx + 1,
      name: item.name,
      url: absoluteUrl(item.path),
      ...(item.image ? { image: absoluteUrl(item.image) } : {}),
      ...(item.description ? { description: truncateMeta(item.description, 160) } : {}),
    })),
  };
}

export function travelAgencyJsonLd(description: string) {
  return {
    "@type": "TravelAgency",
    "@id": `${siteUrl}/#organization`,
    name: COMPANY.brand,
    alternateName: [...COMPANY.alternateNames],
    legalName: COMPANY.legalName,
    slogan: COMPANY.tagline,
    description,
    url: siteUrl,
    logo: {
      "@type": "ImageObject",
      url: `${siteUrl}/icons/icon-512.png`,
      width: 512,
      height: 512,
    },
    image: absoluteUrl(DEFAULT_OG_IMAGE.url),
    foundingDate: COMPANY.establishedIso,
    founder: COMPANY.founders.map((f) => ({
      "@type": "Person",
      name: f.name,
      jobTitle: f.role,
    })),
    email: COMPANY.emails.general,
    telephone: siteDefaults.phone.replace(/\s/g, ""),
    priceRange: "₹₹",
    openingHours: "Mo-Su 09:00-18:00",
    openingHoursSpecification: [
      {
        "@type": "OpeningHoursSpecification",
        dayOfWeek: ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"],
        opens: "09:00",
        closes: "18:00",
      },
    ],
    contactPoint: [
      {
        "@type": "ContactPoint",
        telephone: siteDefaults.phone.replace(/\s/g, ""),
        email: COMPANY.emails.general,
        contactType: "customer service",
        areaServed: ["IN", "Worldwide"],
        availableLanguage: ["English", "Tamil"],
      },
      {
        "@type": "ContactPoint",
        telephone: siteDefaults.phone.replace(/\s/g, ""),
        email: COMPANY.emails.b2b,
        contactType: "sales",
        areaServed: "IN",
        availableLanguage: ["English", "Tamil"],
      },
      {
        "@type": "ContactPoint",
        telephone: siteDefaults.phone.replace(/\s/g, ""),
        email: COMPANY.emails.booking,
        contactType: "reservations",
        areaServed: ["IN", "Worldwide"],
        availableLanguage: ["English", "Tamil"],
      },
    ],
    sameAs: [...CANONICAL_SAME_AS],
    areaServed: ["Pondicherry", "Puducherry", "Chennai", "Tamil Nadu", "Kerala", "South India", "India", "Worldwide"],
    hasOfferCatalog: {
      "@type": "OfferCatalog",
      name: "Through Vacations Tour Packages & Travel Services",
      itemListElement: [
        { "@type": "Offer", itemOffered: { "@type": "Service", name: "Pondicherry Sightseeing & Weekend Tour Packages" } },
        { "@type": "Offer", itemOffered: { "@type": "Service", name: "Domestic India Tour Packages" } },
        { "@type": "Offer", itemOffered: { "@type": "Service", name: "International Tour Packages" } },
        { "@type": "Offer", itemOffered: { "@type": "Service", name: "Upcoming Stranger & Group Trips" } },
        { "@type": "Offer", itemOffered: { "@type": "Service", name: "South India B2B DMC & Ground Handling" } },
        { "@type": "Offer", itemOffered: { "@type": "Service", name: "Flight Bookings & Passport Assistance" } },
      ],
    },
    address: {
      "@type": "PostalAddress",
      streetAddress: COMPANY.streetAddress,
      addressLocality: COMPANY.locality,
      addressRegion: COMPANY.region,
      postalCode: COMPANY.postalCode,
      addressCountry: COMPANY.country,
    },
    geo: {
      "@type": "GeoCoordinates",
      latitude: 11.8832,
      longitude: 79.7933,
    },
  };
}
