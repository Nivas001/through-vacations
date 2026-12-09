export type HeroVariantSlide = {
  slug: string;
  place: string;
  title: string;
  image: string;
  alt: string;
  code: string;
  nights: number;
  durationLabel?: string;
  flight: string;
  months: string;
  region: "India" | "International";
  price: number | null;
  tagline: string;
};

export type HeroVariantProps = {
  slides: HeroVariantSlide[];
  destinations: string[];
  totalPackages: number;
  totalCountries: number;
  /** When rendered on the homepage (under transparent header), bleeds under the header spacer. */
  bleedHeader?: boolean;
};

export function formatHeroInr(amount: number | null): string | null {
  if (!amount || amount <= 0) return null;
  return `₹${amount.toLocaleString("en-IN")}`;
}

export const HERO_VARIANT_META = [
  {
    id: "v1",
    number: 1,
    name: "Editorial Split",
    subtitle: "Architectural Ivory & Curved Destination Frame",
    vibe: "Condé Nast luxury · Light & crisp · True-color photography",
    seoHighlights: [
      "Text-first semantic <h1> above the fold",
      "LCP hero image with priority & descriptive alt",
      "Direct crawlable links to Domestic, International & Upcoming",
      "Zero layout shift (fixed aspect & grid tracks)",
    ],
  },
  {
    id: "v2",
    number: 2,
    name: "Cinematic Atlas",
    subtitle: "Full-Bleed True-Color Cinema & Interactive Filmstrip",
    vibe: "Vibrant true-color vistas · No blue wash · Bottom filmstrip dock",
    seoHighlights: [
      "Full-bleed LCP image with fetchPriority='high'",
      "High-contrast scrim (WCAG AA+ readability)",
      "Accessible tablist filmstrip + Liquid Glass trip search",
      "Semantic route metadata & direct package links",
    ],
  },
  {
    id: "v3",
    number: 3,
    name: "Destination Mosaic",
    subtitle: "Asymmetric 3-Photo Editorial Bento & Instant Finder",
    vibe: "Shows Beach + Mountains + Overseas in one glance",
    seoHighlights: [
      "3 crawlable flagship package cards visible immediately",
      "Descriptive alt text on all 3 above-the-fold images",
      "Compact trust strip + inline search form",
      "No carousel dependency for core content discovery",
    ],
  },
  {
    id: "v4",
    number: 4,
    name: "Grand Panorama",
    subtitle: "Centered Sculptural Typography & 21:9 Cinema Stage",
    vibe: "Calm, refined luxury · Centered focus · Wide cinema window",
    seoHighlights: [
      "Centered display <h1> + concise value proposition",
      "Clean role='search' trip finder directly under H1",
      "Wide panoramic showcase with instant destination tabs",
      "Minimal DOM weight for top Core Web Vitals",
    ],
  },
  {
    id: "v5",
    number: 5,
    name: "Departure Lounge",
    subtitle: "Swiss-Precision Boarding Pass & Live Route Studio",
    vibe: "Upgraded signature Through Vacations aviation DNA",
    seoHighlights: [
      "Intent-segmented CTAs (Custom / Stranger Trips / Honeymoon)",
      "Structured <dl> flight & pricing facts on boarding pass",
      "Accessible prev/next controls + live route indicator",
      "Full-contrast dark navy canvas with crisp typography",
    ],
  },
] as const;

export type HeroVariantId = (typeof HERO_VARIANT_META)[number]["id"];
