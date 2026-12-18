import type { Metadata } from "next";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import { PageIntro } from "@/components/layout/page-intro";
import { ArtSignpost } from "@/components/illustrations";
import { LinkButton } from "@/components/brand/link-button";

import { buildPageMetadata, breadcrumbListJsonLd, safeJsonLd, webPageJsonLd } from "@/lib/seo";

const hiwTitle = "How Booking Works — 4-Step Travel Flow";
const hiwDescription =
  "How Through Vacations works: explore tours or stranger trips, block seats online, finalize with 50% advance on WhatsApp & track vouchers in your Profile.";

export const metadata: Metadata = buildPageMetadata({
  title: hiwTitle,
  description: hiwDescription,
  path: "/how-it-works",
});

const steps = [
  ["Explore tours or upcoming events", "Browse Domestic & International tours, or open any Upcoming Stranger Trip to view the full day-by-day itinerary, live seats, and trip rules."],
  ["Login & block your seats", "Choose how many seats you need (Solo, Couples, Family or Group) and login when ready to block seats — instant email + WhatsApp handoff, no online payment yet."],
  ["Finalize & pay on WhatsApp", "Our Puducherry travel desk chats with you on WhatsApp, call, or email to personalize stays, flights, and transfers, then confirms payment (50% advance)."],
  ["Track live in your Profile", "Once confirmed, we upload your final itinerary, hotels, pickup times, trip coordinator, payment receipts & vouchers directly to your Profile."],
];

const faqs = [
  ["Do I need to login just to view itineraries?", "No! Every Domestic tour, International tour, and Upcoming Stranger Trip shows its full itinerary, available seats, and rules publicly. You only login when you're ready to block seats or book."],
  ["Do I pay online when blocking seats?", "No. Blocking seats holds them temporarily while our team connects with you over WhatsApp, email, or call. A 50% advance payment confirms the seat."],
  ["Where do I see my confirmed hotels, pickup times, and payment receipts?", "Everything appears live inside your Profile (click the yellow boarding pass button at the top right once signed in). You also unlock holographic Travel Achievements as you travel!"],
  ["Are Solo, Couples, and Family travellers welcome?", "Yes! Every tour and upcoming event clearly shows Solo, Couples, Family, and Group options — including room sharing preferences on stranger trips."],
  ["Do you handle B2B ground handling, passports, and flights?", "Yes — visit our Services We Provide page for full details and direct WhatsApp & email contacts for our B2B South India DMC, Passport Desk, and Flight Desk."],
  ["Where is your office?", "Our head office is in Puducherry (No. 30, Gangaiamman Koil Street, Abishegapakkam – 605 007). We coordinate trips across India and abroad over WhatsApp, phone, and email."],
];

export default function HowItWorksPage() {
  const jsonLd = {
    "@context": "https://schema.org",
    "@graph": [
      webPageJsonLd({ path: "/how-it-works", name: hiwTitle, description: hiwDescription }),
      {
        "@type": "HowTo",
        name: "How to Book a Tour or Stranger Trip with Through Vacations",
        description: hiwDescription,
        step: steps.map(([name, text], idx) => ({
          "@type": "HowToStep",
          position: idx + 1,
          name,
          text,
        })),
      },
      {
        "@type": "FAQPage",
        mainEntity: faqs.map(([q, a]) => ({
          "@type": "Question",
          name: q,
          acceptedAnswer: { "@type": "Answer", text: a },
        })),
      },
      breadcrumbListJsonLd([
        { name: "Home", path: "" },
        { name: "How It Works", path: "/how-it-works" },
      ]),
    ],
  };

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: safeJsonLd(jsonLd) }} />
      <PageIntro art={<ArtSignpost />} eyebrow="How it works" title="Simple from the first *click*">
        From inspecting live seats and itineraries to tracking your confirmed hotels, pickup times, and receipts in your Profile.
      </PageIntro>
      <ol className="mx-auto grid max-w-7xl grid-cols-2 gap-2.5 px-4 sm:gap-5 sm:px-6 lg:grid-cols-4">
        {steps.map(([t, b], i) => (
          <li key={t} className="rounded-2xl border bg-card p-3.5 sm:p-6">
            <span className="font-display text-3xl font-extrabold text-brand sm:text-5xl">{String(i + 1).padStart(2, "0")}</span>
            <h2 className="mt-2 text-base leading-tight font-extrabold sm:mt-3 sm:text-2xl">{t}</h2>
            <p className="mt-1.5 text-xs leading-relaxed text-muted-foreground sm:mt-2 sm:text-sm">{b}</p>
          </li>
        ))}
      </ol>
      <section id="faq" className="mx-auto mt-24 max-w-3xl scroll-mt-28 px-4 pb-16 sm:px-6">
        <h2 className="text-4xl font-extrabold sm:text-5xl">Questions, answered</h2>
        <Accordion className="mt-8 rounded-2xl border bg-card px-5">
          {faqs.map(([q, a]) => (
            <AccordionItem key={q} value={q}>
              <AccordionTrigger className="py-5 text-base">{q}</AccordionTrigger>
              <AccordionContent className="text-muted-foreground">{a}</AccordionContent>
            </AccordionItem>
          ))}
        </Accordion>
        <div className="mt-10 flex flex-wrap gap-3">
          <LinkButton href="/upcoming" className="h-11 rounded-full px-6">Upcoming events</LinkButton>
          <LinkButton href="/services" variant="outline" className="h-11 rounded-full border-2 border-foreground px-6">Services we provide</LinkButton>
          <LinkButton href="/faq" variant="outline" className="h-11 rounded-full border-2 border-foreground px-6">All FAQs</LinkButton>
        </div>
      </section>
    </>
  );
}
