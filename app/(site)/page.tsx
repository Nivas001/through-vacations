import Image from "next/image";
import Link from "next/link";
import {
  ArrowUpRight, Briefcase, Building2, CalendarRange, Compass, Globe2, GraduationCap,
  Heart, Plane, ShieldCheck, Stamp, User, Users,
} from "lucide-react";
import { getPackage, getPackages } from "@/lib/data/packages";
import { COMPANY, GOOGLE_REVIEW_URL, SOCIALS, monthName, siteDefaults, siteUrl } from "@/lib/site";
import { SocialLinks } from "@/components/brand/social-icons";
import { HeroShowcase, type HeroSlide } from "@/components/home/hero-showcase";
import { SectionHeading } from "@/components/brand/section-heading";
import { LinkButton } from "@/components/brand/link-button";
import { Reveal } from "@/components/fx/reveal";
import { PhotoMarquee } from "@/components/home/photo-marquee";
import { RouteGlobe, type GlobeStop } from "@/components/home/route-globe";
import { FlightSteps } from "@/components/home/flight-steps";
import { StatsWaves } from "@/components/home/stats-waves";
import { BoardingPassCta } from "@/components/home/boarding-pass-cta";
import { geo } from "@/lib/mock/geo";
import { Offices } from "@/components/contact/offices";
import { RecentlyViewed } from "@/components/packages/recently-viewed";
import { OffersStrip } from "@/components/offers/offers";
import { ArtSuitcase } from "@/components/illustrations";
import { ScrollWords } from "@/components/home/scroll-words";
import { JournalTeaser, LiveDestinationRail, RegionTeaser } from "@/components/home/live-sections";
import { HomeTestimonials } from "@/components/home/testimonials-section";
import { UpcomingStrip } from "@/components/departures/departures";

const servicesTeaser = [
  { href: "/services#b2b", icon: Briefcase, label: "B2B ground handling", desc: "South India DMC partner support across Puducherry, TN & Kerala." },
  { href: "/services#passport", icon: Stamp, label: "Passport assistance", desc: "Fresh, renewal, reissue & PSK appointment guidance." },
  { href: "/services#flights", icon: Plane, label: "Flight bookings", desc: "Domestic, international, multi-city & group airfares." },
  { href: "/services#groups", icon: GraduationCap, label: "Corporate & student groups", desc: "Offsites, industrial visits & large group logistics." },
];

const travellerWays = [
  {
    href: "/domestic?style=Solo",
    badge: "Solo",
    title: "Solo explorers",
    desc: "Safe, well-paced India & overseas routes plus upcoming stranger trips to meet fellow travellers.",
    image: "/media/ladakh.webp",
    icon: User,
  },
  {
    href: "/couples",
    badge: "Couples & Honeymoon",
    title: "Two of you, one trip",
    desc: "Romantic escapes, honeymoon matches, room decor & candlelit dinners across Maldives, Bali & Kashmir.",
    image: "/media/maldives.webp",
    icon: Heart,
  },
  {
    href: "/domestic?style=Family",
    badge: "Family",
    title: "Family holidays",
    desc: "Comfortable stays, thoughtful pacing, and stress-free transfers built for all ages.",
    image: "/media/munnar-alleppey-2.webp",
    icon: Users,
  },
  {
    href: "/upcoming",
    badge: "Stranger & Group Trips",
    title: "Join a fixed departure",
    desc: "Fixed dates, live seat availability, full itinerary & instant seat blocking online.",
    image: "/media/kashmir.webp",
    icon: CalendarRange,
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
  const destinations = [...new Set(all.map((p) => p.destination))];
  const stops: GlobeStop[] = all
    .filter((p) => p.facts && geo[p.slug])
    .map((p) => ({ slug: p.slug, title: p.title, code: p.facts!.code, region: p.region, flight: p.facts!.fromChennai, months: p.bestMonths.slice(0, 4).map((m) => monthName(m).slice(0, 3)).join(", "), location: geo[p.slug] }));
  const countries = new Set(all.filter((p) => p.region === "International").map((p) => (p.slug === "phuket-krabi" || p.slug === "bangkok-pattaya" ? "Thailand" : p.destination))).size + 1;
  const stats = [
    { value: all.length, label: "Domestic & international tours" },
    { value: countries, label: "Countries, India included" },
    { value: all.filter((p) => p.region === "India").length, label: "Indian getaways" },
    { value: 50, label: "% advance to confirm a trip" },
  ];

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

      <ScrollWords
        className="pt-24 sm:pt-32"
        eyebrow="Through Vacations · Travel Made Seamless"
        text="Upcoming *stranger trips,* curated *Domestic & International* tours, and personal travel services — all tracked live in your *Profile.*"
      />

      {/* Core quick-access strip */}
      <section className="mx-auto mt-10 max-w-7xl px-4 sm:px-6" aria-label="Explore Through Vacations">
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {[
            { href: "/upcoming", icon: CalendarRange, title: "Upcoming Events", desc: "Stranger & group trips · Block seats" },
            { href: "/domestic", icon: Compass, title: "Domestic Tours", desc: "Solo, Couples & Family across India" },
            { href: "/international", icon: Globe2, title: "International Tours", desc: "Maldives, Bali, Thailand, Dubai & more" },
            { href: "/services", icon: Briefcase, title: "Services We Provide", desc: "B2B DMC, Passport, Flights & Groups" },
          ].map(({ href, icon: Icon, title, desc }) => (
            <Link key={href} href={href} className="group flex items-start gap-3 rounded-2xl border bg-card p-4 transition hover:-translate-y-0.5 hover:border-brand">
              <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-primary/10 text-brand transition group-hover:bg-primary group-hover:text-primary-foreground">
                <Icon className="size-4" />
              </span>
              <span className="min-w-0">
                <span className="block font-display text-base leading-tight font-extrabold">{title}</span>
                <span className="mt-0.5 block text-xs text-muted-foreground">{desc}</span>
              </span>
            </Link>
          ))}
        </div>
      </section>

      {/* 1. Upcoming Stranger Trips — Promoted near top */}
      <UpcomingStrip />

      {/* 2. Domestic Tours Short Section + View All */}
      <section className="mx-auto max-w-7xl px-4 pt-24 sm:px-6">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <SectionHeading eyebrow="Domestic tours · India" title="Across India, *done right*">
            Kashmir, Ladakh, Andaman, Kerala, Goa, Rajasthan &amp; more — tailored for Solo, Couples, Family &amp; Groups.
          </SectionHeading>
          <LinkButton href="/domestic" variant="outline" className="h-11 border-2 border-foreground px-6">View all Domestic <ArrowUpRight /></LinkButton>
        </div>
        <RegionTeaser region="India" />
      </section>

      {/* 3. International Tours Short Section + View All */}
      <section className="mx-auto max-w-7xl px-4 pt-24 sm:px-6">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <SectionHeading eyebrow="International tours · Overseas" title="Abroad, *without the stress*">
            Thailand, Bali, Maldives, Dubai, Singapore, Malaysia, Sri Lanka &amp; Vietnam — complete itineraries &amp; WhatsApp support.
          </SectionHeading>
          <LinkButton href="/international" variant="outline" className="h-11 border-2 border-foreground px-6">View all International <ArrowUpRight /></LinkButton>
        </div>
        <RegionTeaser region="International" />
      </section>

      {/* 4. Travel Your Way: Solo · Couples · Family · Group */}
      <section className="mx-auto max-w-7xl px-4 pt-28 sm:px-6">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <SectionHeading eyebrow="Solo · Couples · Family · Group" title="Travel *your* way">
            Whether you are flying solo, planning a honeymoon, taking the whole family, or joining a stranger trip.
          </SectionHeading>
          <LinkButton href="/couples" variant="outline" className="h-11 border-2 border-foreground px-6">Couples &amp; Honeymoons <ArrowUpRight /></LinkButton>
        </div>
        <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {travellerWays.map(({ href, badge, title, desc, image, icon: Icon }) => (
            <Reveal key={badge}>
              <Link href={href} className="group card-lift relative flex min-h-[340px] flex-col justify-between overflow-hidden rounded-[1.5rem] bg-ink p-5 text-white">
                <Image src={image} alt={title} fill sizes="(min-width:1024px) 25vw, (min-width:640px) 50vw, 100vw" className="object-cover transition duration-700 group-hover:scale-105" />
                <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/30 to-black/20" />
                <span className="relative inline-flex w-fit items-center gap-1.5 rounded-full bg-sun px-3 py-1 text-[0.65rem] font-extrabold tracking-wider text-sun-foreground uppercase">
                  <Icon className="size-3.5" /> {badge}
                </span>
                <div className="relative mt-auto">
                  <h3 className="font-display text-2xl leading-tight font-extrabold">{title}</h3>
                  <p className="mt-1.5 text-xs leading-relaxed text-white/80">{desc}</p>
                  <span className="mt-4 inline-flex items-center gap-1 text-xs font-extrabold text-sun">Explore <ArrowUpRight className="size-3.5" /></span>
                </div>
              </Link>
            </Reveal>
          ))}
        </div>
      </section>

      {/* 5. Services We Provide Short Section + View All */}
      <section className="mx-auto max-w-7xl px-4 pt-28 sm:px-6">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <SectionHeading eyebrow="Services we provide" title="Everything around the trip, *handled*">
            B2B South India ground handling, passport assistance, flight bookings, and corporate or college groups — arranged directly via WhatsApp &amp; email.
          </SectionHeading>
          <div className="flex items-end gap-4">
            <ArtSuitcase className="-mb-4 hidden w-44 shrink-0 lg:block" />
            <LinkButton href="/services" variant="outline" className="h-11 border-2 border-foreground px-6">View all services <ArrowUpRight /></LinkButton>
          </div>
        </div>
        <div className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {servicesTeaser.map(({ href, icon: Icon, label, desc }) => (
            <Link key={label} href={href} className="group card-lift flex flex-col items-start rounded-2xl border bg-card p-6 transition hover:-translate-y-1 hover:border-primary hover:bg-primary hover:text-white">
              <span className="grid size-12 place-items-center rounded-xl bg-secondary text-brand transition group-hover:bg-sun group-hover:text-sun-foreground"><Icon className="size-6" /></span>
              <h3 className="mt-5 font-display text-xl font-extrabold">{label}</h3>
              <p className="mt-1.5 text-sm text-muted-foreground transition group-hover:text-white/80">{desc}</p>
              <span className="mt-auto pt-4 inline-flex items-center gap-1 text-xs font-extrabold text-brand transition group-hover:text-sun">Read details <ArrowUpRight className="size-3.5" /></span>
            </Link>
          ))}
        </div>
      </section>

      <OffersStrip />

      <RecentlyViewed className="mx-auto max-w-7xl px-4 pt-20 sm:px-6" />

      {/* 6. How It Works (Updated 4-step Boarding Pass flow) */}
      <FlightSteps />

      <LiveDestinationRail />

      <PhotoMarquee packages={all} />

      <RouteGlobe stops={stops} />

      <StatsWaves stats={stats} />

      {/* 7. Journal Short Section + View All */}
      <section className="mx-auto max-w-7xl px-4 pt-28 sm:px-6">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <SectionHeading variant="editorial" eyebrow="Journal & Guides" title="The journey starts *before* you go" />
          <LinkButton href="/journal" variant="outline" className="h-11 border-2 border-foreground px-6">View all stories <ArrowUpRight /></LinkButton>
        </div>
        <JournalTeaser />
      </section>

      {/* 8. About & Puducherry Head Office */}
      <section className="mx-auto max-w-7xl px-4 pt-28 sm:px-6">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <SectionHeading variant="editorial" eyebrow="About & Head Office" title="Based in *Puducherry,* planning worldwide">
            {COMPANY.legalName} — established {COMPANY.established}. Plan over WhatsApp from anywhere, or visit our Puducherry head office.
          </SectionHeading>
          <div className="flex flex-wrap gap-2.5">
            <LinkButton href="/about" variant="outline" className="h-11 border-2 border-foreground px-5">About us <ArrowUpRight /></LinkButton>
            <LinkButton href="/contact" variant="outline" className="h-11 border-2 border-foreground px-5">Contact us <ArrowUpRight /></LinkButton>
          </div>
        </div>

        <div className="mt-10 grid gap-6 lg:grid-cols-[1.05fr_0.95fr]">
          <Offices compact />

          <div className="flex flex-col justify-between gap-6 rounded-[1.5rem] border bg-card p-6 sm:p-8">
            <div className="space-y-5">
              <div className="flex items-start gap-3">
                <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-secondary text-brand"><Building2 className="size-5" /></span>
                <div>
                  <p className="text-xs font-bold tracking-[0.18em] text-brand uppercase">Company profile</p>
                  <p className="mt-1 font-display text-xl font-extrabold">{COMPANY.legalName}</p>
                  <p className="mt-1 text-sm text-muted-foreground">
                    Managed by <strong>Vijay &amp; Pagalavan</strong> (BCA · MBA Tourism) · Est. {COMPANY.established} · {COMPANY.hours}
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-3 border-t pt-5">
                <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-secondary text-brand"><ShieldCheck className="size-5" /></span>
                <div>
                  <p className="text-xs font-bold tracking-[0.18em] text-brand uppercase">Booking policy</p>
                  <ul className="mt-2 space-y-1.5 text-sm text-muted-foreground">
                    <li>• <strong>Advance payment:</strong> {COMPANY.bookingPolicy.advance}</li>
                    <li>• <strong>Remaining 50%:</strong> {COMPANY.bookingPolicy.balance}</li>
                    <li>• <strong>Live Profile tracking:</strong> Confirmed itinerary, hotels, receipts &amp; vouchers appear in your Profile.</li>
                  </ul>
                </div>
              </div>
            </div>

            <div className="border-t pt-5">
              <p className="mb-3 text-xs font-bold tracking-[0.18em] text-muted-foreground uppercase">Follow Through Vacations</p>
              <SocialLinks itemClassName="border bg-background text-foreground hover:border-primary hover:bg-primary hover:text-primary-foreground" />
            </div>
          </div>
        </div>
      </section>

      <HomeTestimonials />

      <BoardingPassCta />
    </>
  );
}
