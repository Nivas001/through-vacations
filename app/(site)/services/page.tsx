import type { Metadata } from "next";
import Image from "@/components/ui/loading-image";
import {
  ArrowUpRight, Mail, MapPin, MessageCircle, Phone, ShieldCheck,
} from "lucide-react";
import { ServiceDetails } from "@/components/services/service-details";
import { PageIntro } from "@/components/layout/page-intro";
import { SectionHeading } from "@/components/brand/section-heading";
import { ExternalButton, LinkButton } from "@/components/brand/link-button";
import { PassportFolder } from "@/components/fx/magic-bento";
import { SwipeRail } from "@/components/ui/swipe-rail";
import { StrangerTripsGuide } from "@/components/departures/stranger-trips-guide";
import { ServiceArt, ServiceFeature } from "@/components/services/service-art";
import "@/components/services/services.css";
import { serviceStyles as styles } from "@/components/services/service-art";
import { COMPANY, siteDefaults, siteUrl, tel, whatsappLink } from "@/lib/site";
import { buildPageMetadata, breadcrumbListJsonLd, organizationRef, safeJsonLd, webPageJsonLd } from "@/lib/seo";

const servicesTitle = "Travel Services — B2B DMC, Passport & Flights";
const servicesDescription =
  "Through Vacations travel services in Pondicherry: South India B2B DMC ground handling, passport assistance, domestic & international flights & group tours.";

export const metadata: Metadata = buildPageMetadata({
  title: servicesTitle,
  description: servicesDescription,
  path: "/services",
  image: "/media/munnar-alleppey.webp",
  imageAlt: "Through Vacations Travel Services — South India B2B DMC, Passport, Flights & Groups",
});

const b2bServices = [
  { illustration: "hotel" as const, name: "Stays", description: "Budget to 5-star hotels, beach resorts, villas, homestays, and group accommodations." },
  { illustration: "transfer" as const, name: "Fleet & Transfers", description: "Sedans, SUVs, Innova Crysta, Tempo Travellers, mini buses, 35-seater coaches, plus Chennai, Puducherry, Coimbatore, Kochi, and Madurai airport/rail transfers." },
  { illustration: "guide" as const, name: "Local Tours & Guides", description: "Experienced local guides, itinerary coordination, entry tickets, jeep safaris, and boat cruises." },
  { illustration: "dining" as const, name: "Group Meals", description: "Coordinated group restaurant bookings and meal plans matched to your schedule." },
  { illustration: "desk" as const, name: "Dedicated B2B Desk", description: "Custom net quotes detailing vehicle capacity, km limits, driver allowances, tolls, parking, and on-ground partner support." },
];

const b2bRegions = [
  {
    name: "Puducherry",
    caption: "Heritage streets",
    image: "/media/b2b/region-puducherry.webp",
    places: "White Town, Auroville, Matrimandir, Paradise & Serenity beaches, Chunnambar, Arikamedu, Pichavaram, and Mahabalipuram.",
  },
  {
    name: "Tamil Nadu",
    caption: "Thanjavur & Hills",
    image: "/media/b2b/region-tamil-nadu.webp",
    places: "Chennai, Mahabalipuram, Kodaikanal, Ooty, Yelagiri, Madurai, Rameswaram, Kanyakumari, Thanjavur, Kumbakonam, Yercaud, and Chidambaram.",
  },
  {
    name: "Kerala",
    caption: "Alleppey backwaters",
    image: "/media/b2b/region-kerala.webp",
    places: "Munnar, Alleppey houseboats, Wayanad, Thekkady, Kochi, Vagamon, Varkala, Kovalam, and Kumarakom.",
  },
];

const passportSteps = [
  { illustration: "verification" as const, name: "Document verification", description: "Address, date-of-birth, and ECNR checks aligned with current Passport Seva requirements before booking a slot." },
  { illustration: "application" as const, name: "Application preparation", description: "Careful form guidance to avoid spelling, address, or annexure errors that delay PSK processing." },
  { illustration: "appointment" as const, name: "PSK / POPSK slots", description: "Assistance selecting convenient Passport Seva Kendra appointments across Puducherry, Chennai, and Tamil Nadu." },
  { illustration: "renewal" as const, name: "Renewals & reissues", description: "Fresh passports, Tatkaal guidance, expiring booklets, exhausted pages, minor passports, and damaged/lost reissues." },
];

const flightCapabilities = [
  { illustration: "domestic" as const, name: "Domestic flights", description: "All major Indian carriers for one-way, round-trip, and connecting journeys with clear fare breakdowns." },
  { illustration: "international" as const, name: "International airfares", description: "Seamless connections to Southeast Asia, the Middle East, Europe, and worldwide with transit & layover guidance." },
  { illustration: "family-fares" as const, name: "Family & group fares", description: "Coordinated ticketing for weddings, corporate offsites, and college groups so everyone travels together." },
  { illustration: "multi-city" as const, name: "Multi-city routings", description: "Multi-stop domestic or overseas flights planned carefully to minimise misconnection risk." },
  { illustration: "baggage" as const, name: "Pre-flight support", description: "Seat selection, meal preferences, extra baggage options, and clear airline reschedule/cancellation terms." },
];

const groupOfferings = [
  { illustration: "offsite" as const, name: "Corporate offsites & team trips", description: "Resort retreats, transport, conference setups, team activities, and single-point coordination." },
  { illustration: "students" as const, name: "College & student industrial visits", description: "Safe coaches, verified stays, educational stopovers, and clear teacher/coordinator supervision schedules." },
  { illustration: "reunion" as const, name: "Family reunions & club groups", description: "Multi-generation holidays with paced sightseeing, comfortable vehicles, and tailored meal arrangements." },
  { illustration: "custom" as const, name: "Custom Solo, Couples & Family trips", description: "Need a completely bespoke route? Tell us your dates and preferences and we craft it around you." },
];

const anchors = [
  { href: "#stranger-trips", label: "Stranger Trips" },
  { href: "#b2b", label: "B2B Ground Handling" },
  { href: "#passport", label: "Passport Assistance" },
  { href: "#flights", label: "Flight Bookings" },
  { href: "#groups", label: "Corporate & Groups" },
  { href: "#contact-desk", label: "Contact Desk" },
];

export default function ServicesPage() {
  const jsonLd = {
    "@context": "https://schema.org",
    "@graph": [
      webPageJsonLd({ path: "/services", name: servicesTitle, description: servicesDescription }),
      {
        "@type": "ItemList",
        name: "Through Vacations Travel Services",
        itemListElement: [
          {
            "@type": "ListItem",
            position: 1,
            item: {
              "@type": "Service",
              name: "South India B2B DMC & Ground Handling",
              description: "Hotels, fleet transfers, local guides, group meals, and net quotes across Puducherry, Tamil Nadu, and Kerala for travel agencies and DMCs.",
              provider: organizationRef(),
              areaServed: ["Puducherry", "Tamil Nadu", "Kerala", "South India"],
              url: `${siteUrl}/services#b2b`,
            },
          },
          {
            "@type": "ListItem",
            position: 2,
            item: {
              "@type": "Service",
              name: "Passport Application & Renewal Assistance",
              description: "Document verification, application preparation, PSK/POPSK slot guidance, Tatkaal & renewal assistance across Puducherry and Tamil Nadu.",
              provider: organizationRef(),
              areaServed: ["Puducherry", "Tamil Nadu", "India"],
              url: `${siteUrl}/services#passport`,
            },
          },
          {
            "@type": "ListItem",
            position: 3,
            item: {
              "@type": "Service",
              name: "Domestic & International Flight Bookings",
              description: "One-way, round-trip, multi-city, and coordinated family or group airfares with transparent fare breakdowns before ticketing.",
              provider: organizationRef(),
              areaServed: ["India", "Worldwide"],
              url: `${siteUrl}/services#flights`,
            },
          },
          {
            "@type": "ListItem",
            position: 4,
            item: {
              "@type": "Service",
              name: "Corporate Offsites, College IVs & Group Tours",
              description: "End-to-end corporate retreats, college industrial visits, family reunions, and bespoke group holiday planning.",
              provider: organizationRef(),
              areaServed: ["India", "Worldwide"],
              url: `${siteUrl}/services#groups`,
            },
          },
          {
            "@type": "ListItem",
            position: 5,
            item: {
              "@type": "Service",
              name: "Upcoming Stranger & Fixed-Date Group Trips",
              description: "Curated small-group fixed departures with public itineraries, live seat counts, and online seat blocking.",
              provider: organizationRef(),
              areaServed: ["India", "Worldwide"],
              url: `${siteUrl}/services#stranger-trips`,
            },
          },
        ],
      },
      breadcrumbListJsonLd([
        { name: "Home", path: "" },
        { name: "Services", path: "/services" },
      ]),
    ],
  };

  return (
    <div className={styles.page}>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: safeJsonLd(jsonLd) }} />
      <PageIntro compactTitle="Travel services" eyebrow="Travel, taken care of" title="Our Services" art={<div className={styles.heroArt}><ServiceArt theme="ground" /><span className={styles.heroNote}>You go. We handle the details.</span></div>}>
        From the first passport stamp to the last ride home. Explore our travel services, each with a dedicated desk to help you get going.
      </PageIntro>

      <div className="mx-auto max-w-7xl px-4 pb-16 sm:px-6">
        {/* Quick jump pills */}
        <nav aria-label="Service categories" className="no-scrollbar -mx-4 mb-8 flex flex-nowrap gap-2 overflow-x-auto px-4 pb-1 sm:mx-0 sm:mb-12 sm:flex-wrap sm:overflow-visible sm:px-0 sm:pb-0">
          {anchors.map((a) => (
            <a key={a.href} href={a.href} className="inline-flex h-9 shrink-0 items-center rounded-full border bg-card px-3.5 text-xs font-bold whitespace-nowrap transition hover:border-primary hover:bg-primary hover:text-primary-foreground sm:h-10 sm:px-4 sm:text-sm">
              {a.label}
            </a>
          ))}
        </nav>

        <section id="stranger-trips" aria-label="Stranger trip service" className="mb-8 scroll-mt-28 sm:mb-12">
          <StrangerTripsGuide variant="companion" className={`${styles.panel} ${styles.adventure}`} />
        </section>

        {/* 1. B2B Ground Handling */}
        <section id="b2b" className={`${styles.panel} ${styles.ground} scroll-mt-28 rounded-[1.5rem] border bg-card p-4 sm:rounded-[2rem] sm:p-10`}>
          <div className={styles.sectionTop}><div><div className="flex flex-wrap items-end justify-between gap-4">
            <SectionHeading compactTitle="South India B2B travel" eyebrow="B2B Partner DMC" title="South India *B2B* ground handling">
              Reliable ground arrangements across Puducherry, Tamil Nadu, and Kerala for travel agencies, tour operators, and DMCs.
            </SectionHeading>
            <div className="flex flex-wrap gap-2.5">
              <ExternalButton href={whatsappLink("Hi Through Vacations B2B Desk! I'd like to discuss South India B2B ground handling / net quotes.")} className="h-10 bg-[#25D366] px-4 text-xs text-white hover:bg-[#1fb85a] sm:h-11 sm:px-5 sm:text-sm">
                <MessageCircle className="size-4" /> WhatsApp B2B Desk
              </ExternalButton>
              <a href={`mailto:${COMPANY.emails.b2b}?subject=${encodeURIComponent("B2B Ground Handling Enquiry")}`} className="inline-flex h-10 items-center gap-2 rounded-full border-2 border-foreground px-4 text-xs font-bold transition hover:bg-foreground hover:text-background sm:h-11 sm:px-5 sm:text-sm">
                <Mail className="size-4" /> {COMPANY.emails.b2b}
              </a>
            </div>
          </div>
          </div><div className={`${styles.sectionArt} max-lg:hidden`}><ServiceArt theme="ground" /></div></div>
          <ServiceDetails label="Destinations and services">
            <div className="mt-6 grid grid-cols-1 sm:grid-cols-2 gap-2.5 sm:mt-8 sm:gap-4 lg:grid-cols-3">
              {b2bServices.map((item, index) => (
                <ServiceFeature key={item.name} {...item} theme="ground" index={index} />
              ))}
            </div>

            <SwipeRail
              label="B2B South India regions"
              className="mt-6 sm:mt-8"
              hint="Swipe regions"
              desktopGridClassName="md:grid md:grid-cols-3 md:gap-4 md:overflow-visible"
            >
              {b2bRegions.map(({ name, caption, image, places }) => (
                <article key={name} className="relative flex min-h-52 w-[72vw] max-w-[270px] shrink-0 snap-start flex-col justify-between overflow-hidden rounded-2xl bg-ink p-4 text-white sm:p-5 md:min-h-64 md:w-auto md:max-w-none">
                  <Image src={image} alt={name} fill sizes="(min-width:768px) 33vw, 75vw" className="object-cover opacity-65" />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/30 to-black/20" />
                  <span className="relative inline-flex w-fit items-center gap-1.5 rounded-full border border-white/25 bg-black/50 px-2.5 py-0.5 text-[0.68rem] font-bold backdrop-blur sm:px-3 sm:py-1 sm:text-xs">
                    <MapPin className="size-3 text-sun sm:size-3.5" /> {caption}
                  </span>
                  <div className="relative mt-auto pt-10 sm:pt-16">
                    <h3 className="font-display text-xl font-extrabold sm:text-2xl">{name}</h3>
                    <p className="mt-1 line-clamp-3 text-xs leading-relaxed text-white/85 sm:mt-1.5 sm:line-clamp-none">{places}</p>
                  </div>
                </article>
              ))}
            </SwipeRail>
          </ServiceDetails>
        </section>

        {/* 2. Passport Assistance */}
        <section id="passport" className={`${styles.panel} ${styles.passport} mt-8 scroll-mt-28 rounded-[1.5rem] border bg-card p-4 sm:mt-12 sm:rounded-[2rem] sm:p-10`}>
          <div className={styles.sectionTop}><div><div className="flex flex-wrap items-end justify-between gap-4">
            <SectionHeading compactTitle="Passport help" eyebrow="Passport Desk" title="Passport application *assistance*">
              Fresh passports, renewals, reissues, minor passports, and PSK slot guidance for travellers across Puducherry and Tamil Nadu.
            </SectionHeading>
            <div className="flex flex-wrap gap-2.5">
              <ExternalButton href={whatsappLink("Hi Through Vacations! I need assistance with a passport application / renewal.")} className="h-10 bg-[#25D366] px-4 text-xs text-white hover:bg-[#1fb85a] sm:h-11 sm:px-5 sm:text-sm">
                <MessageCircle className="size-4" /> WhatsApp Passport Desk
              </ExternalButton>
              <a href={`mailto:${COMPANY.emails.general}?subject=${encodeURIComponent("Passport Assistance Enquiry")}`} className="inline-flex h-10 items-center gap-2 rounded-full border-2 border-foreground px-4 text-xs font-bold transition hover:bg-foreground hover:text-background sm:h-11 sm:px-5 sm:text-sm">
                <Mail className="size-4" /> Email us
              </a>
            </div>
          </div>
          </div><div className={`${styles.sectionArt} max-lg:hidden`}><ServiceArt theme="passport" /></div></div>
          <ServiceDetails label="Application steps">
            <div className="mt-5 flex flex-wrap items-center justify-between gap-4 rounded-2xl border bg-secondary/40 px-4 py-3.5 sm:mt-6 sm:px-5 sm:py-4">
              <div className="flex items-center gap-4 sm:gap-5">
                <PassportFolder />
                <div>
                  <p className="font-display text-sm font-extrabold sm:text-base">Tap or hover the document folder</p>
                  <p className="text-xs text-muted-foreground">Fresh applications, renewals &amp; PSK slot checklists organized before your appointment.</p>
                </div>
              </div>
            </div>

            <div className="mt-5 grid grid-cols-1 sm:grid-cols-2 gap-2.5 sm:mt-6 sm:gap-4 lg:grid-cols-4">
              {passportSteps.map((item, index) => (
                <ServiceFeature key={item.name} {...item} theme="passport" index={index} />
              ))}
            </div>

            <div className="mt-5 flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-secondary/70 px-4 py-3 text-xs sm:mt-6 sm:px-5 sm:py-3.5 sm:text-sm">
              <p className="flex items-center gap-2 font-bold text-foreground">
                <ShieldCheck className="size-4 shrink-0 text-brand" /> Privacy-first document handling — identity proofs are never collected on web forms and are used strictly for appointment guidance.
              </p>
              <a href="/privacy" className="font-bold text-brand underline-offset-4 hover:underline">Privacy policy</a>
            </div>
          </ServiceDetails>
        </section>

        {/* 3. Flight Bookings */}
        <section id="flights" className={`${styles.panel} ${styles.flight} mt-8 scroll-mt-28 rounded-[1.5rem] border bg-card p-4 sm:mt-12 sm:rounded-[2rem] sm:p-10`}>
          <div className={styles.sectionTop}><div><div className="flex flex-wrap items-end justify-between gap-4">
            <SectionHeading compactTitle="Flight bookings" eyebrow="Air Ticketing" title="Domestic &amp; international *flights*">
              One-way, round-trip, multi-city, and coordinated family or group airfares with transparent fare breakdowns before ticketing.
            </SectionHeading>
            <div className="flex flex-wrap gap-2.5">
              <ExternalButton href={whatsappLink("Hi Through Vacations! I'd like a flight fare quote (domestic / international / group).")} className="h-10 bg-[#25D366] px-4 text-xs text-white hover:bg-[#1fb85a] sm:h-11 sm:px-5 sm:text-sm">
                <MessageCircle className="size-4" /> WhatsApp Flight Desk
              </ExternalButton>
              <a href={`mailto:${COMPANY.emails.booking}?subject=${encodeURIComponent("Flight Booking Enquiry")}`} className="inline-flex h-10 items-center gap-2 rounded-full border-2 border-foreground px-4 text-xs font-bold transition hover:bg-foreground hover:text-background sm:h-11 sm:px-5 sm:text-sm">
                <Mail className="size-4" /> {COMPANY.emails.booking}
              </a>
            </div>
          </div>
          </div><div className={`${styles.sectionArt} max-lg:hidden`}><ServiceArt theme="flight" /></div></div>
          <ServiceDetails label="Flight options">
            <div className="mt-6 grid grid-cols-1 sm:grid-cols-2 gap-2.5 sm:mt-8 sm:gap-4 lg:grid-cols-3">
              {flightCapabilities.map((item, index) => (
                <ServiceFeature key={item.name} {...item} theme="flight" index={index} />
              ))}
            </div>
          </ServiceDetails>
        </section>

        {/* 4. Groups, Corporate & Custom Planning */}
        <section id="groups" className={`${styles.panel} ${styles.group} mt-8 scroll-mt-28 rounded-[1.5rem] border bg-card p-4 sm:mt-12 sm:rounded-[2rem] sm:p-10`}>
          <div className={styles.sectionTop}><div><div className="flex flex-wrap items-end justify-between gap-4">
            <SectionHeading compactTitle="Group travel" eyebrow="Groups & Custom" title="Corporate, student &amp; *tailored* trips">
              Whether it is a 40-student industrial visit, a company retreat, or a bespoke honeymoon or family vacation, our planners coordinate everything end-to-end.
            </SectionHeading>
            <div className="flex flex-wrap gap-2.5">
              <ExternalButton href={whatsappLink("Hi Through Vacations! I'd like to enquire about a corporate / student / custom group trip.")} className="h-10 bg-[#25D366] px-4 text-xs text-white hover:bg-[#1fb85a] sm:h-11 sm:px-5 sm:text-sm">
                <MessageCircle className="size-4" /> WhatsApp Group Desk
              </ExternalButton>
              <LinkButton href="/plan" variant="outline" className="h-10 border-2 border-foreground px-4 text-xs sm:h-11 sm:px-5 sm:text-sm">
                Custom Trip Quote <ArrowUpRight />
              </LinkButton>
            </div>
          </div>
          </div><div className={`${styles.sectionArt} max-lg:hidden`}><ServiceArt theme="group" /></div></div>
          <ServiceDetails label="Group options">
            <div className="mt-6 grid grid-cols-1 sm:grid-cols-2 gap-2.5 sm:mt-8 sm:gap-4 lg:grid-cols-4">
              {groupOfferings.map((item, index) => (
                <ServiceFeature key={item.name} {...item} theme="group" index={index} />
              ))}
            </div>
          </ServiceDetails>
        </section>

        {/* Direct Contact Strip */}
        <section id="contact-desk" className="mt-14 scroll-mt-28 overflow-hidden rounded-[2rem] bg-primary p-7 text-white sm:p-12">
          <div className="grid gap-8 lg:grid-cols-[1.2fr_0.8fr] lg:items-center">
            <div>
              <p className="font-mono text-xs font-extrabold tracking-[0.2em] text-sun uppercase">Talk directly to our Puducherry desk</p>
              <h2 className="mt-3 font-display text-4xl leading-none font-extrabold sm:text-5xl">
                Prefer a quick chat or mail?
              </h2>
              <p className="mt-4 max-w-xl text-white/80">
                Tell us what service you need — B2B ground handling, passport assistance, flights, or group logistics — and Vijay &amp; Pagalavan&apos;s team will reply personally during desk hours ({COMPANY.hours}).
              </p>
              <div className="mt-7 flex flex-wrap gap-3">
                <ExternalButton href={whatsappLink("Hi Through Vacations! I'd like to enquire about your travel services.")} variant="sun" size="lg" className="h-12 px-7">
                  <MessageCircle className="size-4" /> Chat on WhatsApp
                </ExternalButton>
                <a href={tel()} className="inline-flex h-12 items-center gap-2 rounded-full border-2 border-white px-6 text-sm font-bold transition hover:bg-white hover:text-ink">
                  <Phone className="size-4" /> {siteDefaults.phone}
                </a>
              </div>
            </div>

            <dl className="grid gap-3 rounded-2xl border border-white/20 bg-white/10 p-6 text-sm backdrop-blur">
              <div>
                <dt className="text-[0.65rem] font-bold tracking-[0.18em] text-sun uppercase">General &amp; Passport</dt>
                <dd className="mt-0.5"><a href={`mailto:${COMPANY.emails.general}`} className="font-bold underline-offset-4 hover:underline">{COMPANY.emails.general}</a></dd>
              </div>
              <div>
                <dt className="text-[0.65rem] font-bold tracking-[0.18em] text-sun uppercase">B2B South India DMC</dt>
                <dd className="mt-0.5"><a href={`mailto:${COMPANY.emails.b2b}`} className="font-bold underline-offset-4 hover:underline">{COMPANY.emails.b2b}</a></dd>
              </div>
              <div>
                <dt className="text-[0.65rem] font-bold tracking-[0.18em] text-sun uppercase">Flights &amp; Bookings</dt>
                <dd className="mt-0.5"><a href={`mailto:${COMPANY.emails.booking}`} className="font-bold underline-offset-4 hover:underline">{COMPANY.emails.booking}</a></dd>
              </div>
              <div>
                <dt className="text-[0.65rem] font-bold tracking-[0.18em] text-sun uppercase">Head Office</dt>
                <dd className="mt-0.5 text-white/85">{COMPANY.address}</dd>
              </div>
            </dl>
          </div>
        </section>
      </div>
    </div>
  );
}
