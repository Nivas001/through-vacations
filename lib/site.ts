import type { Branch, BranchId, SiteSettings } from "./types";

export const IG = "https://instagram.com/throughvacations?igsh=MnhtZm96NDhkMmx3";
export const GOOGLE_REVIEW_URL = "https://share.google/OvcZg48E1gv0AzY3q";

/** Official social profiles supplied by the company (03 Dec 2026). */
export const SOCIALS = [
  { id: "instagram", label: "Instagram", href: IG },
  { id: "facebook", label: "Facebook", href: "https://facebook.com/share/1AqUfYrl_x5" },
  { id: "x", label: "X (Twitter)", href: "https://x.com/ThroughVacation" },
  { id: "whatsapp", label: "WhatsApp Channel", href: "https://whatsapp.com/channel/0029VbAWSPT5q08YDNKzce1Q" },
  { id: "threads", label: "Threads", href: "https://threads.com/@throughvacations" },
  { id: "linkedin", label: "LinkedIn", href: "https://www.linkedin.com/company/throughvacations/" },
  { id: "youtube", label: "YouTube", href: "https://www.youtube.com/@ThroughVacations/videos" },
] as const;

export const COMPANY = {
  brand: "Through Vacations",
  alternateNames: [
    "Through Vacation",
    "ThroughVacations",
    "Through Vacations Destinations LLP",
    "throughvacations.com",
  ] as const,
  legalName: "Through Vacations Destinations LLP",
  tagline: "Travel Made Seamless",
  motto: "Explore. Experience. Enjoy.",
  website: "throughvacations.com",
  established: "19 April 2025",
  establishedIso: "2025-04-19",
  address: "No. 30, Gangaiamman Koil Street, Abishegapakkam, Puducherry – 605 007, India",
  streetAddress: "No. 30, Gangaiamman Koil Street, Abishegapakkam",
  locality: "Puducherry",
  region: "Puducherry",
  postalCode: "605007",
  country: "IN",
  hours: "9:00 AM – 6:00 PM",
  gstStatus: "Not currently registered; GST registration planned for January 2027",
  bookingPolicy: {
    advancePercent: 50,
    advance: "50% of the total package amount is payable at the time of booking.",
    balance: "The remaining 50% is paid as per the payment schedule confirmed during booking.",
    cancellation: "Our final cancellation policy is awaiting approval. Cancellation terms are confirmed in writing in your quotation before you pay.",
  },
  founders: [
    { name: "Vijay", role: "Co-Founder & Managing Partner", education: "BCA · MBA (Tourism)" },
    { name: "Pagalavan", role: "Co-Founder & Managing Partner", education: "BCA · MBA (Tourism)" },
  ],
  emails: {
    general: "info@throughvacations.com",
    info: "info@throughvacations.com",
    hello: "hello@throughvacations.com",
    sales: "sales@throughvacations.com",
    booking: "booking@throughvacations.com",
    b2b: "b2b@throughvacations.com",
  },
} as const;

export const siteDefaults: SiteSettings = {
  headline: "Travel Made Seamless.",
  intro: "Domestic & international tour packages, upcoming stranger & group trips, and full travel services — from Puducherry.",
  email: "info@throughvacations.com",
  phone: "+91 80159 50987",
  whatsapp: "918015950987",
  instagram: IG,
  location: "Puducherry, India",
};

/** One head office in Puducherry. */
export const branches: Branch[] = [
  {
    id: "pondicherry",
    name: "Puducherry (Head Office)",
    city: "Puducherry",
    address: "No. 30, Gangaiamman Koil Street, Abishegapakkam, Puducherry – 605 007",
    phone: siteDefaults.phone,
    whatsapp: siteDefaults.whatsapp,
    email: COMPANY.emails.general,
    hours: COMPANY.hours,
    manager: "Vijay & Pagalavan",
    mapQuery: "No. 30, Gangaiamman Koil Street, Abishegapakkam, Puducherry 605007, India",
  },
];

export const branchName = (id?: BranchId) => branches.find((b) => b.id === id)?.name ?? "Puducherry (Head Office)";

/** There is a single office, so every lead belongs to Puducherry. */
export const branchForCity = (city: string): BranchId => {
  void city;
  return "pondicherry";
};

export const mapEmbed = (query: string) => `https://www.google.com/maps?q=${encodeURIComponent(query)}&output=embed`;
export const mapLink = (query: string, placeId?: string) =>
  `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(query)}${placeId ? `&query_place_id=${encodeURIComponent(placeId)}` : ""}`;

export const tel = (phone = siteDefaults.phone) => `tel:${phone.replace(/\s/g, "")}`;

export const whatsappLink = (message = "Hi Through Vacations! I'd like to plan a trip.") =>
  `https://wa.me/${siteDefaults.whatsapp}?text=${encodeURIComponent(message)}`;

export const nav = [
  { href: "/", label: "Home", sub: "Start here", img: "/media/thailand.webp" },
  { href: "/domestic", label: "Domestic", sub: "Tours across India", img: "/media/kashmir.webp" },
  { href: "/international", label: "International", sub: "Overseas holidays", img: "/media/maldives.webp" },
  { href: "/combos", label: "Combos", sub: "Multi-city combo tours", img: "/media/da-nang-hoi-an.webp" },
  { href: "/upcoming", label: "Upcoming", sub: "Stranger & group trips", img: "/media/ladakh.webp" },
  { href: "/creator-opportunities", label: "Creators", sub: "Become a Travel Creator", img: "/media/pondicherry-2.webp" },
  { href: "/about", label: "About", sub: "Our founders & story", img: "/media/pondicherry.webp" },
  { href: "/contact", label: "Contact", sub: "Puducherry head office", img: "/media/pondicherry-2.webp" },
  { href: "/services", label: "Services", sub: "B2B, passport, flights & groups", img: "/media/munnar-alleppey.webp" },
  { href: "/couples", label: "Couples", sub: "Honeymoons and getaways", img: "/media/bali.webp" },
  { href: "/destinations", label: "Destinations", sub: "India & international", img: "/media/andaman.webp" },
  { href: "/offers", label: "Offers", sub: "Deals and seasonal picks", img: "/media/andaman-2.webp" },
  { href: "/testimonials", label: "Reviews", sub: "Verified traveller feedback", img: "/media/pondicherry.webp" },
  { href: "/gallery", label: "Gallery", sub: "Places & trip moments", img: "/media/bali.webp" },
  { href: "/journal", label: "Journal", sub: "Stories and routes", img: "/media/munnar-alleppey.webp" },
] as const;

export const footerLinks = [
  { href: "/pondicherry-tours", label: "Pondicherry tours" },
  { href: "/domestic", label: "Domestic tours" },
  { href: "/international", label: "International tours" },
  { href: "/combos", label: "Combo packages" },
  { href: "/upcoming", label: "Upcoming trips" },
  { href: "/creator-opportunities", label: "Creator Programme" },
  { href: "/services", label: "Services we provide" },
  { href: "/couples", label: "Couples & honeymoons" },
  { href: "/plan", label: "Custom quote" },
  { href: "/profile", label: "My profile" },
  { href: "/testimonials", label: "Testimonials" },
  { href: "/gallery", label: "Gallery" },
  { href: "/how-it-works", label: "How it works" },
  { href: "/faq", label: "FAQs" },
  { href: "/contact", label: "Contact us" },
  { href: "/about", label: "About us" },
] as const;

export const legalLinks = [
  { href: "/terms", label: "Terms & conditions" },
  { href: "/privacy", label: "Privacy policy" },
  { href: "/cancellation-policy", label: "Cancellation policy" },
  { href: "/refund-policy", label: "Refund policy" },
  { href: "/disclaimer", label: "Disclaimer" },
  { href: "/credits", label: "Image credits" },
] as const;

export const about = {
  founder: "Vijay & Pagalavan",
  founderStory:
    "Founded on 19 April 2025 in Puducherry by partners Vijay and Pagalavan — both holding BCA and MBA (Tourism) degrees — Through Vacations combines tourism domain expertise with organised, transparent travel coordination across B2C holidays and South India B2B ground arrangements.",
  founded: "19 April 2025",
  address: COMPANY.address,
};

export const formatINR = (n: number) =>
  new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 0 }).format(n);

export const monthName = (m: number) =>
  new Date(2000, m - 1, 1).toLocaleString("en-IN", { month: "long" });

/** Clean canonical profile URLs (no tracking query params) for Schema.org sameAs. */
export const CANONICAL_SAME_AS = [
  "https://www.instagram.com/throughvacations/",
  "https://facebook.com/share/1AqUfYrl_x5",
  "https://x.com/ThroughVacation",
  "https://whatsapp.com/channel/0029VbAWSPT5q08YDNKzce1Q",
  "https://www.threads.com/@throughvacations",
  "https://www.linkedin.com/company/throughvacations/",
  "https://www.youtube.com/@ThroughVacations",
  GOOGLE_REVIEW_URL,
] as const;

/** Public origin for absolute URLs (sitemap, Open Graph). Set NEXT_PUBLIC_SITE_URL once the domain is live. */
export const siteUrl = (
  process.env.NEXT_PUBLIC_SITE_URL ??
  (process.env.VERCEL_PROJECT_PRODUCTION_URL ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}` : "https://throughvacations.com")
).replace(/\/+$/, "");
