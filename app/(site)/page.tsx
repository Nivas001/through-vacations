import Link from "next/link";
import {
  ArrowUpRight, Briefcase, Building2, CalendarRange, Compass, Globe2, ShieldCheck,
} from "lucide-react";
import { getPackage, getPackages, shownPrice } from "@/lib/data/packages";
import { COMPANY, GOOGLE_REVIEW_URL, SOCIALS, monthName, siteDefaults, siteUrl } from "@/lib/site";
import { SocialLinks } from "@/components/brand/social-icons";
import { HeroShowcase, type HeroSlide } from "@/components/home/hero-showcase";
import { SectionHeading } from "@/components/brand/section-heading";
import { LinkButton } from "@/components/brand/link-button";
import { BounceCards, type BounceCardItem } from "@/components/fx/bounce-cards";
import { CardSwapShowcase, type SwapTrip } from "@/components/fx/card-swap-showcase";
import { MagicBentoCard, MagicBentoGrid, ServicesBento } from "@/components/fx/magic-bento";
import { Marquee } from "@/components/fx/marquee";
import { PhotoMarquee } from "@/components/home/photo-marquee";
import { FlightSteps } from "@/components/home/flight-steps";
import { StatsWaves } from "@/components/home/stats-waves";
import { BoardingPassCta } from "@/components/home/boarding-pass-cta";
import { Offices } from "@/components/contact/offices";
import { RecentlyViewed } from "@/components/packages/recently-viewed";
import { OffersStrip } from "@/components/offers/offers";
import { ArtSuitcase } from "@/components/illustrations";
import { BlurHighlightIntro } from "@/components/home/blur-highlight-intro";
import { JournalTeaser, LiveDestinationRail } from "@/components/home/live-sections";
import { ToursShowcase } from "@/components/home/tours-showcase";
import { HomeTestimonials } from "@/components/home/testimonials-section";
import { UpcomingStrip } from "@/components/departures/departures";

/**
 * Toggle homepage sections on or off without deleting their code.
 * Flip any flag back to `true` to restore that section on the homepage.
 */
const HOME_SECTIONS: Record<
  "signatureEscapes" | "offers" | "whereToNext" | "boardingPass",
  boolean
> = {
  signatureEscapes: false, // CardSwapShowcase 3D stack
  offers: false,           // OffersStrip (dedicated page lives at /offers)
  whereToNext: false,      // LiveDestinationRail 3D Curved Ribbon (moved to /packages)
  boardingPass: false,     // BoardingPassCta split-flap ticket (moved to /plan)
};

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

/** Hero slides: specific places, each backed by a published trip. */
const gate: { slug: string; place: string; image: string; alt: string }[] = [
  { slug: "phuket-krabi", place: "Phi Phi Islands", image: "/media/thailand-2.webp", alt: "Turquoise water between limestone cliffs at Maya Bay, Phi Phi" },
  { slug: "kashmir", place: "Dal Lake, Kashmir", image: "/media/kashmir.webp", alt: "Fishermen in boats on Dal Lake below snow-capped mountains" },
  { slug: "andaman", place: "Havelock Island", image: "/media/andaman.webp", alt: "Radhanagar Beach on Havelock Island" },
  { slug: "ladakh", place: "Nubra Valley", image: "/media/ladakh.webp", alt: "Camels crossing the Nubra Valley dunes" },
  { slug: "munnar-alleppey", place: "Alleppey backwaters", image: "/media/munnar-alleppey-2.webp", alt: "A Kerala houseboat on the backwaters" },
  { slug: "udaipur-jaipur", place: "Udaipur", image: "/media/udaipur-jaipur.webp", alt: "City Palace and Lake Pichola in Udaipur" },
  { slug: "maldives", place: "Maldives", image: "/media/maldives.webp", alt: "Water villas along a jetty in the Maldives" },
];

export default async function HomePage() {
  const all = await getPackages();
  const destinationPackages = new Map<string, string>();
  for (const pkg of all) {
    if (!destinationPackages.has(pkg.destination)) {
      destinationPackages.set(pkg.destination, pkg.slug);
    }
  }
  const destinations = [...destinationPackages.keys()];
  const marqueeItems = Array.from(destinationPackages, ([name, slug]) => ({ name, slug }));
  const countries = new Set(all.filter((p) => p.region === "International").map((p) => (p.slug === "phuket-krabi" || p.slug === "bangkok-pattaya" ? "Thailand" : p.destination))).size + 1;
  const stats = [
    { value: all.length, label: "Domestic & international tours" },
    { value: countries, label: "Countries, India included" },
    { value: all.filter((p) => p.region === "India").length, label: "Indian getaways" },
    { value: 50, label: "% advance to confirm a trip" },
  ];

  const swapSlugs = ["phuket-krabi", "kashmir", "maldives", "ladakh", "bali", "andaman", "munnar-alleppey", "udaipur-jaipur"];
  const swapTrips: SwapTrip[] = swapSlugs
    .map((slug) => all.find((p) => p.slug === slug))
    .filter((p): p is NonNullable<typeof p> => Boolean(p))
    .map((p) => {
      const totalPlans = p.modes?.reduce((sum, m) => sum + m.plans.length, 0) ?? 0;
      return {
        slug: p.slug,
        title: p.title,
        destination: p.destination,
        region: p.region,
        image: p.image,
        nights: p.nights,
        durationLabel: p.durationLabel,
        tagline: p.tagline,
        price: shownPrice(p) ?? null,
        code: p.facts?.code,
        flight: p.facts?.fromChennai,
        plansLabel: totalPlans > 0 ? `${totalPlans} Plans · Slide Days` : null,
      };
    });

  const slides: HeroSlide[] = (
    await Promise.all(
      gate.map(async (g) => {
        const p = await getPackage(g.slug);
        if (!p || !p.facts) return null;
        return {
          slug: g.slug,
          place: g.place,
          title: p.title,
          image: g.image,
          alt: g.alt,
          code: p.facts.code,
          nights: p.nights,
          flight: p.facts.fromChennai,
          months: p.bestMonths.slice(0, 3).map((m) => monthName(m).slice(0, 3)).join(", "),
        } satisfies HeroSlide;
      }),
    )
  ).filter((x): x is HeroSlide => x !== null);

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "TravelAgency",
    name: COMPANY.brand,
    legalName: COMPANY.legalName,
    slogan: COMPANY.tagline,
    description: siteDefaults.intro,
    url: siteUrl,
    logo: `${siteUrl}/icons/icon-512.png`,
    image: `${siteUrl}/media/maldives.webp`,
    foundingDate: COMPANY.establishedIso,
    founder: COMPANY.founders.map((f) => ({ "@type": "Person", name: f.name })),
    email: COMPANY.emails.general,
    telephone: siteDefaults.phone.replace(/\s/g, ""),
    openingHours: "Mo-Su 09:00-18:00",
    sameAs: [...SOCIALS.map((s) => s.href), GOOGLE_REVIEW_URL],
    areaServed: ["Puducherry", "Tamil Nadu", "Kerala", "South India", "India", "Worldwide"],
    address: {
      "@type": "PostalAddress",
      streetAddress: COMPANY.streetAddress,
      addressLocality: COMPANY.locality,
      addressRegion: COMPANY.region,
      postalCode: COMPANY.postalCode,
      addressCountry: COMPANY.country,
    },
  };

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }} />
      <HeroShowcase slides={slides} destinations={destinations} />
      <Marquee items={marqueeItems} />

      <BlurHighlightIntro />

      {/* Core quick-access strip — Magic Bento proximity glow */}
      <section className="mx-auto mt-5 max-w-7xl px-3.5 sm:mt-8 sm:px-6 lg:mt-10" aria-label="Explore Through Vacations">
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

      {/* 1b. Signature Escapes Dark Stage — Card Swap 3D Stack (hidden for now; flip HOME_SECTIONS.signatureEscapes to restore) */}
      {HOME_SECTIONS.signatureEscapes && (
        <div className="hidden lg:block">
          <CardSwapShowcase trips={swapTrips} />
        </div>
      )}

      {/* 2. Combined Domestic & International Tours with Glass Toggle */}
      <ToursShowcase />

      {/* 4. Travel Your Way: Bounce Cards Fan + Chroma Spotlight */}
      <section className="mx-auto max-w-7xl px-3.5 pt-9 sm:px-6 sm:pt-14 lg:pt-24">
        <div className="flex flex-wrap items-end justify-between gap-2.5 lg:gap-4">
          <SectionHeading eyebrow="Solo · Couples · Family · Group" title="Travel *your* way">
            Whether you are flying solo, planning a honeymoon, taking the whole family, or joining a stranger trip.
          </SectionHeading>
          <LinkButton href="/couples" variant="outline" className="h-8 border-2 border-foreground px-3.5 text-[0.72rem] sm:h-10 sm:px-5 sm:text-xs lg:h-11 lg:px-6 lg:text-sm">Couples &amp; Honeymoons <ArrowUpRight /></LinkButton>
        </div>
        <BounceCards items={travellerWays} />
      </section>

      {/* 5. Services We Provide — Magic Bento + Folder Float + Magnet */}
      <section className="mx-auto max-w-7xl px-3.5 pt-9 sm:px-6 sm:pt-14 lg:pt-24">
        <div className="flex flex-wrap items-end justify-between gap-2.5 lg:gap-4">
          <SectionHeading eyebrow="Services we provide" title="Everything around the trip, *handled*">
            B2B South India ground handling, passport assistance, flight bookings, and corporate or college groups — arranged directly via WhatsApp &amp; email.
          </SectionHeading>
          <div className="flex items-end gap-4">
            <ArtSuitcase className="-mb-4 hidden w-44 shrink-0 lg:block" />
            <LinkButton href="/services" variant="outline" className="h-8 border-2 border-foreground px-3.5 text-[0.72rem] sm:h-10 sm:px-5 sm:text-xs lg:h-11 lg:px-6 lg:text-sm">View all services <ArrowUpRight /></LinkButton>
          </div>
        </div>
        <ServicesBento />
      </section>

      {/* Offers Strip (hidden for now; flip HOME_SECTIONS.offers to restore — dedicated page at /offers) */}
      {HOME_SECTIONS.offers && <OffersStrip />}

      <RecentlyViewed className="mx-auto max-w-7xl px-3.5 pt-10 sm:px-6 sm:pt-14 lg:pt-20" />

      {/* 6. How It Works (Updated 4-step Boarding Pass flow) */}
      <FlightSteps />

      {/* Heavy 3D ribbon ("Where to next?") — hidden on homepage for now (moved to /packages) */}
      {HOME_SECTIONS.whereToNext && (
        <div className="hidden lg:block">
          <LiveDestinationRail />
        </div>
      )}

      <div className="hidden lg:block">
        <PhotoMarquee packages={all} />
      </div>

      <StatsWaves stats={stats} />

      {/* 7. Journal Short Section + View All */}
      <section className="mx-auto max-w-7xl px-3.5 pt-9 sm:px-6 sm:pt-14 lg:pt-28">
        <div className="flex flex-wrap items-end justify-between gap-2.5 lg:gap-4">
          <SectionHeading variant="editorial" eyebrow="Journal & Guides" title="The journey starts *before* you go" />
          <LinkButton href="/journal" variant="outline" className="h-8 border-2 border-foreground px-3.5 text-[0.72rem] sm:h-10 sm:px-5 sm:text-xs lg:h-11 lg:px-6 lg:text-sm">View all stories <ArrowUpRight /></LinkButton>
        </div>
        <JournalTeaser />
      </section>

      {/* 8. About & Puducherry Head Office */}
      <section className="mx-auto max-w-7xl px-3.5 pt-9 sm:px-6 sm:pt-14 lg:pt-28">
        <div className="flex flex-wrap items-end justify-between gap-2.5 lg:gap-4">
          <SectionHeading variant="editorial" eyebrow="About & Head Office" title="Based in *Puducherry,* planning worldwide">
            {COMPANY.legalName} — established {COMPANY.established}. Plan over WhatsApp from anywhere, or visit our Puducherry head office.
          </SectionHeading>
          <div className="flex flex-wrap gap-2 lg:gap-2.5">
            <LinkButton href="/about" variant="outline" className="h-8 border-2 border-foreground px-3.5 text-[0.72rem] sm:h-10 sm:px-4 sm:text-xs lg:h-11 lg:px-5 lg:text-sm">About us <ArrowUpRight /></LinkButton>
            <LinkButton href="/contact" variant="outline" className="h-8 border-2 border-foreground px-3.5 text-[0.72rem] sm:h-10 sm:px-4 sm:text-xs lg:h-11 lg:px-5 lg:text-sm">Contact us <ArrowUpRight /></LinkButton>
          </div>
        </div>

        <div className="mt-4 grid gap-3 sm:mt-6 sm:gap-5 lg:mt-10 lg:grid-cols-[1.05fr_0.95fr] lg:gap-6">
          <Offices compact />

          <div className="flex flex-col justify-between gap-4 rounded-[1.35rem] border bg-card p-4 sm:gap-5 sm:rounded-[1.5rem] sm:p-6 lg:gap-6 lg:p-8">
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

      {/* Boarding Pass CTA — hidden on homepage for now (moved to /plan) */}
      {HOME_SECTIONS.boardingPass && <BoardingPassCta />}
    </>
  );
}
