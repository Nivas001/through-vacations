import type { Metadata } from "next";
import Link from "next/link";
import { ArrowUpRight, Compass, Globe2, MapPin, MessageCircle, ShieldCheck, Sparkles, Users } from "lucide-react";
import { getPackage, getPackages } from "@/lib/data/packages";
import { COMPANY, siteDefaults, siteUrl, whatsappLink } from "@/lib/site";
import { PageIntro } from "@/components/layout/page-intro";
import { SectionHeading } from "@/components/brand/section-heading";
import { LinkButton, ExternalButton } from "@/components/brand/link-button";
import { PackageCard } from "@/components/packages/package-card";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import { Offices } from "@/components/contact/offices";

const pageTitle = "Book Tours in Pondicherry (Puducherry) — Local, Domestic & International Packages";
const pageDescription =
  "Book Pondicherry (Puducherry) sightseeing tours, weekend getaways, domestic India holidays, international packages, and stranger trips online with Through Vacations — Pondicherry's trusted travel agency.";

export const metadata: Metadata = {
  title: { absolute: `${pageTitle} | ${COMPANY.brand}` },
  description: pageDescription,
  keywords: [
    "website to book tours in Pondicherry",
    "book tours in Pondicherry",
    "Pondicherry tour packages",
    "Puducherry tour packages",
    "best travel agency in Pondicherry",
    "tour operator in Pondicherry",
    "Pondicherry sightseeing tours",
    "domestic tours from Pondicherry",
    "international tour packages from Pondicherry",
    "Through Vacations Pondicherry",
  ],
  alternates: { canonical: `${siteUrl}/pondicherry-tours` },
  openGraph: {
    type: "website",
    url: `${siteUrl}/pondicherry-tours`,
    siteName: COMPANY.brand,
    locale: "en_IN",
    title: `${pageTitle} | ${COMPANY.brand}`,
    description: pageDescription,
    images: [{ url: "/media/pondicherry.webp", width: 2400, height: 1348, alt: "Book tours in Pondicherry with Through Vacations" }],
  },
  twitter: {
    card: "summary_large_image",
    site: "@ThroughVacation",
    creator: "@ThroughVacation",
    title: `${pageTitle} | ${COMPANY.brand}`,
    description: pageDescription,
    images: ["/media/pondicherry.webp"],
  },
};

const pondicherryFaqs = [
  {
    q: "How do I book a tour in Pondicherry online with Through Vacations?",
    a: "Browse our Pondicherry sightseeing & weekend packages or any domestic/international itinerary, choose your preferred travel mode (scooter, private AC car, or Chennai pickup), and block your seats online or request a custom quote. Our Pondicherry travel desk confirms everything directly on WhatsApp (+91 80159 50987) with a 50% advance.",
  },
  {
    q: "What places are covered in Pondicherry sightseeing tour packages?",
    a: "Our 1N/2D, 2N/3D, and 3N/4D Pondicherry tours cover White Town French Quarter, Promenade Beach, Auroville & Matrimandir viewpoint, Paradise Beach, Serenity Beach, Chunnambar Boat House, Arikamedu, and optional day trips to Pichavaram Mangrove Forest and Mahabalipuram.",
  },
  {
    q: "Can I book domestic India and international tours from Pondicherry?",
    a: "Yes. From our Pondicherry head office, we plan and book complete domestic India tours (Kashmir, Ladakh, Kerala, Andaman, Coorg, Ooty, Goa, Rajasthan) and international holidays (Thailand, Maldives, Bali, Dubai, Singapore, Malaysia, Vietnam, Sri Lanka) with flights, hotels, visas, and transfers.",
  },
  {
    q: "Do you organize stranger trips, college trips, and corporate group tours from Pondicherry?",
    a: "Yes. Check our Upcoming Stranger & Group Trips page for fixed-date departures with live seat availability, or reach out to our Pondicherry group desk for college industrial visits, corporate retreats, and South India B2B ground arrangements.",
  },
  {
    q: "Where is the Through Vacations office in Pondicherry located?",
    a: `Our head office is located at ${COMPANY.address}. We are open daily from ${COMPANY.hours}, and you can also plan and confirm your entire trip online or on WhatsApp from anywhere.`,
  },
];

export default async function PondicherryToursPage() {
  const [pondicherryPkg, allPackages] = await Promise.all([
    getPackage("pondicherry"),
    getPackages(),
  ]);

  const domesticPicks = allPackages
    .filter((p) => p.region === "India" && p.slug !== "pondicherry")
    .slice(0, 4);
  const internationalPicks = allPackages
    .filter((p) => p.region === "International")
    .slice(0, 4);

  const jsonLd = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "WebPage",
        "@id": `${siteUrl}/pondicherry-tours#webpage`,
        url: `${siteUrl}/pondicherry-tours`,
        name: pageTitle,
        description: pageDescription,
        inLanguage: "en-IN",
        isPartOf: { "@id": `${siteUrl}/#website` },
        about: { "@id": `${siteUrl}/#organization` },
      },
      {
        "@type": "TravelAgency",
        "@id": `${siteUrl}/#organization`,
        name: COMPANY.brand,
        alternateName: [...COMPANY.alternateNames],
        url: siteUrl,
        telephone: siteDefaults.phone.replace(/\s/g, ""),
        email: COMPANY.emails.general,
        address: {
          "@type": "PostalAddress",
          streetAddress: COMPANY.streetAddress,
          addressLocality: "Pondicherry",
          addressRegion: COMPANY.region,
          postalCode: COMPANY.postalCode,
          addressCountry: COMPANY.country,
        },
        areaServed: ["Pondicherry", "Puducherry", "Chennai", "Tamil Nadu", "Kerala", "South India", "India", "Worldwide"],
        hasOfferCatalog: {
          "@type": "OfferCatalog",
          name: "Pondicherry & India Tour Booking Catalogue",
          itemListElement: [
            { "@type": "Offer", itemOffered: { "@type": "Service", name: "Pondicherry Sightseeing & Weekend Tour Packages" } },
            { "@type": "Offer", itemOffered: { "@type": "Service", name: "Domestic India Tour Packages from Pondicherry" } },
            { "@type": "Offer", itemOffered: { "@type": "Service", name: "International Holiday Packages from Pondicherry" } },
            { "@type": "Offer", itemOffered: { "@type": "Service", name: "Upcoming Stranger & Group Trips" } },
            { "@type": "Offer", itemOffered: { "@type": "Service", name: "South India B2B DMC & Ground Arrangements" } },
          ],
        },
      },
      {
        "@type": "FAQPage",
        mainEntity: pondicherryFaqs.map((item) => ({
          "@type": "Question",
          name: item.q,
          acceptedAnswer: { "@type": "Answer", text: item.a },
        })),
      },
      {
        "@type": "BreadcrumbList",
        itemListElement: [
          { "@type": "ListItem", position: 1, name: "Home", item: siteUrl },
          { "@type": "ListItem", position: 2, name: "Book Tours in Pondicherry", item: `${siteUrl}/pondicherry-tours` },
        ],
      },
    ],
  };

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }} />

      <PageIntro
        eyebrow="Pondicherry (Puducherry) · Official Tour Booking Desk"
        title="Book tours in *Pondicherry* — and everywhere beyond"
      >
        Whether you are visiting Pondicherry for White Town, Auroville &amp; coastal drives, or booking a domestic India holiday, international escape, or group trip from Puducherry — plan and block seats directly with Through Vacations.
      </PageIntro>

      {/* Quick intent cards */}
      <section className="mx-auto max-w-7xl px-4 sm:px-6" aria-label="Tour booking options in Pondicherry">
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {[
            {
              href: "/packages/pondicherry",
              icon: MapPin,
              title: "Pondicherry Sightseeing",
              desc: "1N/2D to 3N/4D plans with scooter, private AC car, or Chennai pickup.",
            },
            {
              href: "/domestic",
              icon: Compass,
              title: "Domestic India Tours",
              desc: "Kashmir, Ladakh, Kerala, Andaman, Coorg, Ooty, Goa & Rajasthan.",
            },
            {
              href: "/international",
              icon: Globe2,
              title: "International Holidays",
              desc: "Thailand, Maldives, Bali, Dubai, Singapore, Malaysia & Vietnam.",
            },
            {
              href: "/upcoming",
              icon: Users,
              title: "Stranger & Group Trips",
              desc: "Fixed-date departures with live seat counts and instant online blocking.",
            },
          ].map(({ href, icon: Icon, title, desc }) => (
            <Link
              key={href}
              href={href}
              className="group flex flex-col justify-between rounded-[1.5rem] border bg-card p-5 transition hover:border-primary/50 hover:shadow-md"
            >
              <div>
                <span className="grid size-10 place-items-center rounded-xl bg-primary/10 text-brand transition group-hover:bg-primary group-hover:text-primary-foreground">
                  <Icon className="size-5" />
                </span>
                <h2 className="mt-4 font-display text-lg font-extrabold">{title}</h2>
                <p className="mt-1.5 text-sm text-muted-foreground">{desc}</p>
              </div>
              <span className="mt-4 inline-flex items-center gap-1 text-xs font-bold text-brand">
                Explore <ArrowUpRight className="size-3.5" />
              </span>
            </Link>
          ))}
        </div>
      </section>

      {/* Featured Pondicherry Tour Package */}
      {pondicherryPkg && (
        <section className="mx-auto max-w-7xl px-4 pt-14 sm:px-6 lg:pt-20">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <SectionHeading eyebrow="Local Pondicherry Packages" title="Explore *Pondicherry* your way">
              Compare 1N/2D, 2N/3D, and 3N/4D Pondicherry itineraries across Rental Scooter, Local AC Car, and Chennai Door-to-Door Pickup.
            </SectionHeading>
            <LinkButton href="/packages/pondicherry" className="h-11 px-6">
              View full Pondicherry itinerary <ArrowUpRight />
            </LinkButton>
          </div>
          <div className="mt-8 grid gap-6 lg:grid-cols-[minmax(0,380px)_1fr]">
            <PackageCard pkg={pondicherryPkg} />
            <div className="flex flex-col justify-between rounded-[1.5rem] border bg-card p-6 sm:p-8">
              <div className="space-y-4">
                <p className="text-xs font-bold tracking-[0.18em] text-brand uppercase">Why book with our Pondicherry desk</p>
                <h3 className="font-display text-2xl font-extrabold">Local expertise, transparent pricing &amp; live WhatsApp support</h3>
                <ul className="space-y-2.5 text-sm text-muted-foreground">
                  <li className="flex items-start gap-2.5">
                    <ShieldCheck className="mt-0.5 size-4 shrink-0 text-brand" />
                    <span><strong>Based in Pondicherry:</strong> Founded by tourism graduates Vijay &amp; Pagalavan (BCA, MBA Tourism) at Abishegapakkam, Puducherry.</span>
                  </li>
                  <li className="flex items-start gap-2.5">
                    <Sparkles className="mt-0.5 size-4 shrink-0 text-brand" />
                    <span><strong>Flexible customization:</strong> Adjust hotels, vehicle type (Sedan, Innova Crysta, Tempo Traveller), or add Pichavaram &amp; Mahabalipuram excursions.</span>
                  </li>
                  <li className="flex items-start gap-2.5">
                    <MessageCircle className="mt-0.5 size-4 shrink-0 text-brand" />
                    <span><strong>Direct human support:</strong> Block seats online in seconds, confirm with 50% advance, and track your hotels, pickup times &amp; vouchers in your Profile.</span>
                  </li>
                </ul>
              </div>
              <div className="mt-6 flex flex-wrap gap-3 border-t pt-5">
                <LinkButton href="/plan?trip=pondicherry" className="h-11 px-6">
                  Get a Pondicherry quote <ArrowUpRight />
                </LinkButton>
                <ExternalButton href={whatsappLink("Hi Through Vacations! I want to book a tour in Pondicherry.")} variant="outline" className="h-11 border-2 border-foreground px-6">
                  WhatsApp Pondicherry desk <MessageCircle className="size-4" />
                </ExternalButton>
              </div>
            </div>
          </div>
        </section>
      )}

      {/* Popular Domestic Tours from Pondicherry */}
      <section className="mx-auto max-w-7xl px-4 pt-14 sm:px-6 lg:pt-20">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <SectionHeading eyebrow="Domestic India Holidays" title="Popular Indian tours *from Pondicherry*">
            Curated Solo, Couples, Family &amp; Group tour packages across India with flights, stays, and local transfers sorted.
          </SectionHeading>
          <LinkButton href="/domestic" variant="outline" className="h-11 border-2 border-foreground px-6">
            All domestic tours <ArrowUpRight />
          </LinkButton>
        </div>
        <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {domesticPicks.map((pkg) => (
            <PackageCard key={pkg.slug} pkg={pkg} />
          ))}
        </div>
      </section>

      {/* Popular International Tours from Pondicherry */}
      <section className="mx-auto max-w-7xl px-4 pt-14 sm:px-6 lg:pt-20">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <SectionHeading eyebrow="International Holidays" title="Overseas tours *planned from Puducherry*">
            Direct Chennai (MAA) &amp; Bengaluru flight routing for Thailand, Maldives, Bali, Dubai, Singapore, Malaysia, and Vietnam.
          </SectionHeading>
          <LinkButton href="/international" variant="outline" className="h-11 border-2 border-foreground px-6">
            All international tours <ArrowUpRight />
          </LinkButton>
        </div>
        <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {internationalPicks.map((pkg) => (
            <PackageCard key={pkg.slug} pkg={pkg} />
          ))}
        </div>
      </section>

      {/* FAQs */}
      <section className="mx-auto max-w-7xl px-4 pt-14 sm:px-6 lg:pt-20">
        <SectionHeading eyebrow="Pondicherry Tour Booking FAQs" title="Common questions, *answered*" />
        <Accordion className="mt-6 rounded-[1.5rem] border bg-card px-5 sm:px-7">
          {pondicherryFaqs.map((item, idx) => (
            <AccordionItem key={item.q} value={`faq-${idx}`}>
              <AccordionTrigger className="text-left font-display text-base font-bold">
                {item.q}
              </AccordionTrigger>
              <AccordionContent className="text-sm leading-relaxed text-muted-foreground">
                {item.a}
              </AccordionContent>
            </AccordionItem>
          ))}
        </Accordion>
      </section>

      {/* Pondicherry Head Office */}
      <section className="mx-auto max-w-7xl px-4 pt-14 pb-20 sm:px-6 lg:pt-20">
        <SectionHeading eyebrow="Visit or Message Us" title="Our *Pondicherry* head office">
          {COMPANY.legalName} — {COMPANY.address}. Open daily {COMPANY.hours}.
        </SectionHeading>
        <div className="mt-6">
          <Offices compact />
        </div>
      </section>
    </>
  );
}
