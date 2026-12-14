import type { Metadata } from "next";
import Link from "next/link";
import {
  ArrowUpRight, Briefcase, Building2, CalendarRange, Compass, Globe2, ShieldCheck,
} from "lucide-react";
import { getPackages, slimPackageForListing } from "@/lib/data/packages";
import { CANONICAL_SAME_AS, COMPANY, siteDefaults, siteUrl } from "@/lib/site";
import { SocialLinks } from "@/components/brand/social-icons";
import { HeroTactilePass } from "@/components/home/hero-tactile-pass";
import { SectionHeading } from "@/components/brand/section-heading";
import { LinkButton } from "@/components/brand/link-button";
import { BounceCards, type BounceCardItem } from "@/components/fx/bounce-cards";
import { MagicBentoCard, MagicBentoGrid, ServicesBento } from "@/components/fx/magic-bento";
import { Marquee } from "@/components/fx/marquee";
import { FlightSteps } from "@/components/home/flight-steps";
import { Offices } from "@/components/contact/offices";
import { RecentlyViewed } from "@/components/packages/recently-viewed";
import { ArtSuitcase } from "@/components/illustrations";
import { BlurHighlightIntro } from "@/components/home/blur-highlight-intro";
import { ToursShowcase } from "@/components/home/tours-showcase";
import { HomeTestimonials } from "@/components/home/testimonials-section";
import { UpcomingStrip } from "@/components/departures/departures";

const travellerWays: BounceCardItem[] = [
  {
    href: "/domestic?style=Solo",
    badge: "Solo",
    title: "Solo explorers",
    desc: "Safe, well-paced India & overseas routes plus upcoming stranger trips to meet fellow travellers.",
    image: "/media/ladakh.webp",
    icon: "solo",
    meta: "Solo-friendly routes",
    chroma: "rgba(30, 75, 230, 0.56)",
    shadow: "rgba(30, 75, 230, 0.55)",
  },
  {
    href: "/couples",
    badge: "Couples & Honeymoon",
    title: "Two of you, one trip",
    desc: "Romantic escapes, honeymoon matches, room decor & candlelit dinners across Maldives, Bali & Kashmir.",
    image: "/media/maldives.webp",
    icon: "couples",
    meta: "Honeymoon picks",
    chroma: "rgba(244, 63, 94, 0.50)",
    shadow: "rgba(244, 63, 94, 0.45)",
  },
  {
    href: "/domestic?style=Family",
    badge: "Family",
    title: "Family holidays",
    desc: "Comfortable stays, thoughtful pacing, and stress-free transfers built for all ages.",
    image: "/media/munnar-alleppey-2.webp",
    icon: "family",
    meta: "All-ages pacing",
    chroma: "rgba(16, 185, 129, 0.50)",
    shadow: "rgba(16, 185, 129, 0.45)",
  },
  {
    href: "/upcoming",
    badge: "Stranger & Group Trips",
    title: "Join a fixed departure",
    desc: "Fixed dates, live seat availability, full itinerary & instant seat blocking online.",
    image: "/media/kashmir.webp",
    icon: "group",
    meta: "Live seats open",
    chroma: "rgba(255, 210, 63, 0.52)",
    shadow: "rgba(217, 119, 6, 0.48)",
  },
];

const homeTitle = `${COMPANY.brand} — Book Tours in Pondicherry | Domestic & International Holidays`;
const homeDescription =
  "Official website of Through Vacations (Through Vacation) in Pondicherry (Puducherry). Book Pondicherry sightseeing tours, domestic & international holiday packages, stranger trips, flights & South India B2B DMC.";

export const metadata: Metadata = {
  title: { absolute: homeTitle },
  description: homeDescription,
  alternates: { canonical: siteUrl },
  openGraph: {
    type: "website",
    url: siteUrl,
    siteName: COMPANY.brand,
    locale: "en_IN",
    title: homeTitle,
    description: homeDescription,
    images: [{ url: "/media/maldives.webp", width: 2400, height: 1348, alt: "Through Vacations — Official Website" }],
  },
  twitter: {
    card: "summary_large_image",
    site: "@ThroughVacation",
    creator: "@ThroughVacation",
    title: homeTitle,
    description: homeDescription,
    images: ["/media/maldives.webp"],
  },
};

export default async function HomePage() {
  const all = await getPackages();
  const destinationPackages = new Map<string, string>();
  for (const pkg of all) {
    if (!destinationPackages.has(pkg.destination)) {
      destinationPackages.set(pkg.destination, pkg.slug);
    }
  }
  const marqueeItems = Array.from(destinationPackages, ([name, slug]) => ({ name, slug }));


  const jsonLd = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "WebSite",
        "@id": `${siteUrl}/#website`,
        url: siteUrl,
        name: COMPANY.brand,
        alternateName: [...COMPANY.alternateNames],
        description: homeDescription,
        inLanguage: "en-IN",
        publisher: { "@id": `${siteUrl}/#organization` },
        potentialAction: {
          "@type": "SearchAction",
          target: {
            "@type": "EntryPoint",
            urlTemplate: `${siteUrl}/packages?q={search_term_string}`,
          },
          "query-input": "required name=search_term_string",
        },
      },
      {
        "@type": "TravelAgency",
        "@id": `${siteUrl}/#organization`,
        name: COMPANY.brand,
        alternateName: [...COMPANY.alternateNames],
        legalName: COMPANY.legalName,
        slogan: COMPANY.tagline,
        description: homeDescription,
        url: siteUrl,
        logo: {
          "@type": "ImageObject",
          url: `${siteUrl}/icons/icon-512.png`,
          width: 512,
          height: 512,
        },
        image: `${siteUrl}/media/maldives.webp`,
        foundingDate: COMPANY.establishedIso,
        founder: COMPANY.founders.map((f) => ({ "@type": "Person", name: f.name })),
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
      },
      {
        "@type": "WebPage",
        "@id": `${siteUrl}/#webpage`,
        url: siteUrl,
        name: homeTitle,
        description: homeDescription,
        isPartOf: { "@id": `${siteUrl}/#website` },
        about: { "@id": `${siteUrl}/#organization` },
        inLanguage: "en-IN",
      },
    ],
  };

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }} />
      <HeroTactilePass packages={all.map(slimPackageForListing)} />
      <div className="hidden lg:contents">
        <Marquee items={marqueeItems} />
        <BlurHighlightIntro />
      </div>

      {/* Core quick-access strip — Magic Bento proximity glow */}
      <section className="hidden lg:block mx-auto mt-5 max-w-7xl px-4 sm:mt-8 sm:px-6 lg:mt-10" aria-label="Explore Through Vacations">
        <MagicBentoGrid className="grid grid-cols-2 gap-2 sm:gap-3 lg:grid-cols-4">
          {[
            { href: "/upcoming", icon: CalendarRange, title: "Upcoming Events", desc: "Stranger & group trips" },
            { href: "/domestic", icon: Compass, title: "Domestic Tours", desc: "Solo, Couples & Family" },
            { href: "/international", icon: Globe2, title: "International", desc: "Thailand, Malaysia, Bali…" },
            { href: "/services", icon: Briefcase, title: "Travel Services", desc: "B2B, Passport & Flights" },
          ].map(({ href, icon: Icon, title, desc }) => (
            <MagicBentoCard key={href}>
              <Link href={href} className="group flex h-full flex-row items-center gap-2.5 p-2.5 sm:items-start sm:gap-3 sm:p-3.5 lg:p-4">
                <span className="grid size-8 shrink-0 place-items-center rounded-xl bg-primary/10 text-brand transition group-hover:bg-primary group-hover:text-primary-foreground sm:size-10">
                  <Icon className="size-4" />
                </span>
                <span className="min-w-0">
                  <span className="block truncate font-display text-[0.82rem] leading-tight font-extrabold sm:text-base">{title}</span>
                  <span className="mt-0.5 block truncate text-[0.66rem] leading-snug text-muted-foreground sm:text-xs">{desc}</span>
                </span>
              </Link>
            </MagicBentoCard>
          ))}
        </MagicBentoGrid>
      </section>

      {/* 1. Upcoming Stranger Trips — Promoted near top */}
      <UpcomingStrip />


      {/* 2. Combined Domestic & International Tours with Glass Toggle */}
      <ToursShowcase />

      {/* 4. Travel Your Way: Bounce Cards Fan + Chroma Spotlight */}
      <section className="mx-auto max-w-7xl px-4 pt-9 sm:px-6 sm:pt-14 lg:pt-24">
        <div className="flex flex-wrap items-end justify-between gap-2.5 lg:gap-4">
          <SectionHeading compactTitle="Travel your way" eyebrow="Solo · Couples · Family · Group" title="Travel *your* way">
            Whether you are flying solo, planning a honeymoon, taking the whole family, or joining a stranger trip.
          </SectionHeading>
          <LinkButton href="/couples" variant="outline" className="max-lg:hidden h-8 border-2 border-foreground px-3.5 text-[0.72rem] sm:h-10 sm:px-5 sm:text-xs lg:h-11 lg:px-6 lg:text-sm">Couples &amp; Honeymoons <ArrowUpRight /></LinkButton>
        </div>
        <BounceCards items={travellerWays} />
      </section>

      {/* 5. Services We Provide — Magic Bento + Folder Float + Magnet */}
      <section className="mx-auto max-w-7xl px-4 pt-9 sm:px-6 sm:pt-14 lg:pt-24">
        <div className="flex flex-wrap items-end justify-between gap-2.5 lg:gap-4">
          <SectionHeading compactTitle="Travel services" eyebrow="Services we provide" title="Everything around the trip, *handled*">
            B2B South India ground handling, passport assistance, flight bookings, and corporate or college groups — arranged directly via WhatsApp &amp; email.
          </SectionHeading>
          <div className="flex items-end gap-4">
            <ArtSuitcase className="-mb-4 hidden w-44 shrink-0 lg:block" />
            <LinkButton href="/services" variant="outline" className="h-8 border-2 border-foreground px-3.5 text-[0.72rem] sm:h-10 sm:px-5 sm:text-xs lg:h-11 lg:px-6 lg:text-sm"><span className="lg:hidden">View all</span><span className="hidden lg:inline">View all services</span> <ArrowUpRight /></LinkButton>
          </div>
        </div>
        <ServicesBento />
      </section>


      <RecentlyViewed className="mx-auto max-w-7xl px-4 pt-10 sm:px-6 sm:pt-14 lg:pt-20" />

      {/* 6. How It Works (Updated 4-step Boarding Pass flow) */}
      <FlightSteps />




      {/* 8. About & Puducherry Head Office */}
      <section className="mx-auto max-w-7xl px-4 pt-9 sm:px-6 sm:pt-14 lg:pt-28">
        <div className="flex flex-wrap items-end justify-between gap-2.5 lg:gap-4">
          <SectionHeading compactTitle="Meet our team" variant="editorial" eyebrow="About & Head Office" title="Based in *Puducherry,* planning worldwide">
            {COMPANY.legalName} — established {COMPANY.established}. Plan over WhatsApp from anywhere, or visit our Puducherry head office.
          </SectionHeading>
          <div className="flex flex-wrap gap-2 lg:gap-2.5">
            <LinkButton href="/about" variant="outline" className="h-8 border-2 border-foreground px-3.5 text-[0.72rem] sm:h-10 sm:px-4 sm:text-xs lg:h-11 lg:px-5 lg:text-sm">About us <ArrowUpRight /></LinkButton>
            <LinkButton href="/contact" variant="outline" className="h-8 border-2 border-foreground px-3.5 text-[0.72rem] sm:h-10 sm:px-4 sm:text-xs lg:h-11 lg:px-5 lg:text-sm">Contact us <ArrowUpRight /></LinkButton>
          </div>
        </div>

        <div className="mt-4 grid gap-3 sm:mt-6 sm:gap-5 lg:mt-10 lg:grid-cols-[1.05fr_0.95fr] lg:gap-6">
          <Offices compact />

          <details className="rounded-2xl border bg-card p-4 text-sm lg:hidden">
            <summary className="cursor-pointer font-bold">Booking policy</summary>
            <p className="mt-3">{COMPANY.bookingPolicy.advance}</p>
            <p className="mt-2">{COMPANY.bookingPolicy.balance}</p>
          </details>
          <div className="hidden lg:flex flex-col justify-between gap-4 rounded-[1.35rem] border bg-card p-4 sm:gap-5 sm:rounded-[1.5rem] sm:p-6 lg:gap-6 lg:p-8">
            <div className="space-y-3.5 lg:space-y-5">
              <div className="flex items-start gap-2.5 lg:gap-3">
                <span className="grid size-8 shrink-0 place-items-center rounded-xl bg-secondary text-brand lg:size-10"><Building2 className="size-4 lg:size-5" /></span>
                <div>
                  <p className="text-[0.62rem] font-bold tracking-[0.18em] text-brand uppercase lg:text-xs">Company profile</p>
                  <p className="mt-0.5 font-display text-base font-extrabold sm:text-lg lg:mt-1 lg:text-xl">{COMPANY.legalName}</p>
                  <p className="mt-0.5 text-xs text-muted-foreground lg:mt-1 lg:text-sm">
                    Managed by <strong>Vijay &amp; Pagalavan</strong> (BCA · MBA Tourism) · Est. {COMPANY.established} · {COMPANY.hours}
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-2.5 border-t pt-3.5 lg:gap-3 lg:pt-5">
                <span className="grid size-8 shrink-0 place-items-center rounded-xl bg-secondary text-brand lg:size-10"><ShieldCheck className="size-4 lg:size-5" /></span>
                <div>
                  <p className="text-[0.62rem] font-bold tracking-[0.18em] text-brand uppercase lg:text-xs">Booking policy</p>
                  <ul className="mt-1.5 space-y-1 text-xs text-muted-foreground lg:mt-2 lg:space-y-1.5 lg:text-sm">
                    <li>• <strong>Advance:</strong> {COMPANY.bookingPolicy.advance}</li>
                    <li>• <strong>Balance:</strong> {COMPANY.bookingPolicy.balance}</li>
                    <li className="hidden sm:list-item">• <strong>Live Profile tracking:</strong> Confirmed itinerary, hotels, receipts &amp; vouchers appear in your Profile.</li>
                  </ul>
                </div>
              </div>
            </div>

            <div className="border-t pt-3.5 lg:pt-5">
              <p className="mb-2 text-[0.62rem] font-bold tracking-[0.18em] text-muted-foreground uppercase lg:mb-3 lg:text-xs">Follow Through Vacations</p>
              <SocialLinks itemClassName="border bg-background text-foreground hover:border-primary hover:bg-primary hover:text-primary-foreground" />
            </div>
          </div>
        </div>
      </section>

      <HomeTestimonials />

    </>
  );
}
