export type TestimonialItem = {
  id: string;
  customerName: string;
  destination: string;
  packageSlug?: string;
  tripDuration: string;
  travelDate: string;
  rating: number;
  quote: string;
  source: string;
  photos: string[];
  featured: boolean;
  sortOrder: number;
  published: boolean;
  createdAt: string;
  travelerId?: string | null;
  bookingReference?: string | null;
};

export type PackageReviewTarget = {
  slug: string;
  title: string;
  destination: string;
  region?: string;
};

const DESTINATION_ALIASES: Array<[RegExp, string]> = [
  [/\b(puducherry|pondichery|pondy)\b/g, "pondicherry"],
  [/\bchikmagalur\b/g, "chikkamagaluru"],
  [/\bdanang\b/g, "da nang"],
  [/\bphuquoc\b/g, "phu quoc"],
  [/\bhalong\b/g, "ha long"],
  [/\bhoian\b/g, "hoi an"],
  [/\b(alleppy|alappuzha)\b/g, "alleppey"],
  [/\bsrilanka\b/g, "sri lanka"],
  [/\bkualalumpur\b/g, "kuala lumpur"],
  [/\babudhabi\b/g, "abu dhabi"],
];

const BROAD_COUNTRIES = new Set([
  "vietnam",
  "thailand",
  "malaysia",
  "indonesia",
  "uae",
  "united arab emirates",
  "sri lanka",
  "maldives",
  "singapore",
]);

function normalizeDestinationText(raw: string): string {
  let text = raw
    .toLowerCase()
    .replaceAll(/[&,/|·–—-]+/g, " ")
    .replaceAll(/[^a-z0-9\s]/g, " ")
    .replaceAll(/\s+/g, " ")
    .trim();
  for (const [pattern, replacement] of DESTINATION_ALIASES) {
    text = text.replace(pattern, replacement);
  }
  return text.replaceAll(/\s+/g, " ").trim();
}

function containsPhrase(haystack: string, phrase: string): boolean {
  if (!haystack || !phrase) return false;
  return ` ${haystack} `.includes(` ${phrase} `);
}

/**
 * Match published testimonials to a specific package:
 * 1. If a review has an explicit `packageSlug`, it matches ONLY that exact package.
 * 2. Otherwise, auto-match by destination name (handling aliases like Pondicherry/Puducherry
 *    and avoiding false positives between cities in the same country).
 */
export function matchTestimonialsForPackage(
  reviews: TestimonialItem[],
  pkg: PackageReviewTarget,
): TestimonialItem[] {
  const targetSlug = pkg.slug.trim().toLowerCase();
  const slugPhrase = normalizeDestinationText(pkg.slug);
  const titlePhrase = normalizeDestinationText(pkg.title);
  const destPhrase = normalizeDestinationText(pkg.destination);
  const regionPhrase = normalizeDestinationText(pkg.region ?? "");
  const primaryHaystack = `${slugPhrase} ${titlePhrase} ${destPhrase}`.trim();
  const fullHaystack = `${primaryHaystack} ${regionPhrase !== "india" ? regionPhrase : ""}`.trim();

  return reviews.filter((review) => {
    if (!review.published) return false;

    const explicitSlug = review.packageSlug?.trim().toLowerCase();
    if (explicitSlug) {
      return explicitSlug === targetSlug;
    }

    const segments = review.destination
      .split(/[,&/|·–—]+/)
      .map((s) => normalizeDestinationText(s))
      .filter((s) => s.length >= 3 && s !== "india");

    if (segments.length === 0) return false;

    const specificSegments = segments.filter((s) => !BROAD_COUNTRIES.has(s));
    const countrySegments = segments.filter((s) => BROAD_COUNTRIES.has(s));

    if (specificSegments.length > 0) {
      if (specificSegments.some((seg) => containsPhrase(primaryHaystack, seg))) {
        return true;
      }
      // Also allow a country-wide package (e.g., slug "vietnam") to show city reviews from that country
      if (countrySegments.some((c) => slugPhrase === c || titlePhrase === c)) {
        return true;
      }
      return false;
    }

    return countrySegments.some((c) => containsPhrase(fullHaystack, c));
  });
}

/** Verified Google Reviews & real customer trip photos supplied by Through Vacations. */
export const DEFAULT_TESTIMONIALS: TestimonialItem[] = [
  {
    id: "rev-bhuvaneswar-phuquoc",
    customerName: "Bhuvaneswar",
    destination: "Phu Quoc, Vietnam",
    tripDuration: "5 Nights / 6 Days",
    travelDate: "",
    rating: 5,
    quote:
      "Our 5N6D Phu Quoc trip planned through Through Vacations was a wonderful experience. Everything was well organized from the beginning, and the whole trip went smoothly without any stress. We really enjoyed exploring Phu Quoc, especially the beautiful beaches, Grand World, VinWonders, the cable car ride, and the island sightseeing. Every place was amazing, and we had enough time to enjoy everything without feeling rushed. The hotel arrangements, airport transfers, sightseeing, and activity timings were all properly managed. The team was always available whenever we needed any help. Thank you for making our Phu Quoc trip so comfortable and memorable!",
    source: "Google Reviews",
    photos: ["/media/testimonials/image1.png", "/media/testimonials/image2.png", "/media/testimonials/image3.png"],
    featured: true,
    sortOrder: 10,
    published: true,
    createdAt: "2026-12-01T10:00:00.000Z",
  },
  {
    id: "rev-vijayaprathap-malaysia",
    customerName: "Vijaya Prathap",
    destination: "Malaysia",
    tripDuration: "",
    travelDate: "",
    rating: 5,
    quote:
      "Recently went on a Malaysia trip and my friend Vijay took care of everything. From flight tickets, currency exchange, hotels, sightseeing to MDAC, he handled the entire process. Everything went smoothly and he was always there to help whenever needed. Really happy with his coordination and support. Thanks to Vijay and Through Vacations!",
    source: "Google Reviews",
    photos: ["/media/testimonials/image13.png", "/media/testimonials/image14.png", "/media/testimonials/image15.png", "/media/testimonials/image16.png"],
    featured: true,
    sortOrder: 20,
    published: true,
    createdAt: "2026-11-28T10:00:00.000Z",
  },
  {
    id: "rev-senthamizh-manali",
    customerName: "Senthamizh Selvan",
    destination: "Manali & Shimla, India",
    tripDuration: "",
    travelDate: "",
    rating: 5,
    quote: "We experienced amazing fun with Through Vacations package. We felt safe and visited all the places in Manali and Shimla.",
    source: "Google Reviews",
    photos: ["/media/testimonials/image7.png", "/media/testimonials/image8.png", "/media/testimonials/image9.png"],
    featured: true,
    sortOrder: 30,
    published: true,
    createdAt: "2026-11-25T10:00:00.000Z",
  },
  {
    id: "rev-ashin-thailand",
    customerName: "Ashin Rohith",
    destination: "Thailand",
    tripDuration: "",
    travelDate: "",
    rating: 5,
    quote: "Had a really good time in Thailand with my friends. We enjoyed the whole trip and made some great memories. Thanks to Through Vacations!",
    source: "Google Reviews",
    photos: ["/media/testimonials/image4.png", "/media/testimonials/image5.png", "/media/testimonials/image6.png"],
    featured: true,
    sortOrder: 40,
    published: true,
    createdAt: "2026-11-22T10:00:00.000Z",
  },
  {
    id: "rev-livin-singapore",
    customerName: "LiViN oP",
    destination: "Singapore",
    tripDuration: "",
    travelDate: "",
    rating: 5,
    quote: "Our Singapore trip was well arranged by Through Vacations. Special thanks to Mr. Pagalavan for his excellent visa support and tour guidance.",
    source: "Google Reviews",
    photos: ["/media/testimonials/image10.png", "/media/testimonials/image11.png", "/media/testimonials/image12.png"],
    featured: true,
    sortOrder: 50,
    published: true,
    createdAt: "2026-11-20T10:00:00.000Z",
  },
  {
    id: "rev-yazhini-danang",
    customerName: "Yazhini",
    destination: "Da Nang, Vietnam",
    tripDuration: "",
    travelDate: "",
    rating: 5,
    quote: "Our Da Nang trip was really nice and we enjoyed a lot. Thanks to Through Vacations.",
    source: "Google Reviews",
    photos: [],
    featured: true,
    sortOrder: 60,
    published: true,
    createdAt: "2026-11-18T10:00:00.000Z",
  },
];
