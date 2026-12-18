import type { Metadata } from "next";
import Image from "@/components/ui/loading-image";
import { ArrowUpRight, Briefcase, CalendarRange, Heart, MapPin, User, Users } from "lucide-react";
import { COMPANY, GOOGLE_REVIEW_URL, IG, about, whatsappLink } from "@/lib/site";
import { absoluteUrl, buildPageMetadata, breadcrumbListJsonLd, organizationRef, safeJsonLd, travelAgencyJsonLd, webPageJsonLd } from "@/lib/seo";
import { getPackage } from "@/lib/data/packages";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import { ExternalButton, LinkButton } from "@/components/brand/link-button";
import { SectionHeading } from "@/components/brand/section-heading";
import { Reveal } from "@/components/fx/reveal";
import { GlareCard } from "@/components/fx/glare-card";
import { MagicBentoCard, MagicBentoGrid } from "@/components/fx/magic-bento";
import { AboutHero } from "@/components/about/about-hero";
import { Carousel } from "@/components/fx/carousel";
import { Wave } from "@/components/brand/wave";
import { JourneyStepper } from "@/components/about/journey-stepper";
import { Offices } from "@/components/contact/offices";
import { BrandFilm } from "@/components/about/brand-film";
import { AboutPageReveal } from "@/components/about/about-page-reveal";
import { SwipeRail } from "@/components/ui/swipe-rail";

const aboutTitle = "About Us — Founders & Puducherry Story";
const aboutDescription =
  "Founded in Puducherry on 19 April 2025 by Vijay & Pagalavan (MBA Tourism). Through Vacations plans India & overseas tours, stranger trips & South India B2B DMC.";

export const metadata: Metadata = buildPageMetadata({
  title: aboutTitle,
  description: aboutDescription,
  path: "/about",
  ogTitle: `About ${COMPANY.brand} — Our Founders & Story`,
  image: "/media/about/founders-portrait.webp",
  imageAlt: "Vijay and Pagalavan, co-founders of Through Vacations in Puducherry",
});

const beliefs = [
  { t: "Slow beats packed", d: "A good trip leaves gaps. We would rather give you a long dinner than a fourth viewpoint." },
  { t: "Honest about weather", d: "Seas, snow and roads decide a lot. We tell you which months suit what, and we rewrite a day rather than push through it." },
  { t: "Planned by people", d: "A planner you can message, from your first idea until you are home. Not a form that disappears." },
  { t: "Your trip, not a template", d: "The packages are starting points. We change the pace, the stays and the order to fit the people going." },
];

const forWho = [
  { icon: User, t: "Solo explorers", d: "Safe, well-paced India & overseas trips plus upcoming stranger departures.", img: "/media/ladakh.webp", href: "/domestic?style=Solo" },
  { icon: Heart, t: "Couples & honeymoons", d: "Quiet, romantic trips with the little touches you want.", img: "/media/maldives.webp", href: "/couples" },
  { icon: Users, t: "Family holidays", d: "Easy plans that every age enjoys, paced thoughtfully.", img: "/media/singapore.webp", href: "/domestic?style=Family" },
  { icon: CalendarRange, t: "Stranger & group trips", d: "Fixed dates, public itineraries & instant seat blocking online.", img: "/media/kashmir.webp", href: "/upcoming" },
  { icon: Briefcase, t: "B2B, flights & groups", d: "South India DMC, passport guidance, airfares & corporate/student groups.", img: "/media/udaipur-jaipur.webp", href: "/services" },
];

const choose = [
  { t: "Season", d: "Is the month actually good for this place?" },
  { t: "Pace", d: "How many early starts, hotel changes and long drives are we asking for?" },
  { t: "Getting there", d: "Flights, ferries, passes and road conditions, and how forgiving they are." },
  { t: "Paperwork", d: "Passport, permits and entry rules, checked for your dates." },
  { t: "Fit", d: "Who is travelling, and what do they actually enjoy?" },
];

const faqs = [
  { q: "Where are you based?", a: "Our head office is in Puducherry (Abishegapakkam – 605 007). We plan trips for travellers across Tamil Nadu, South India, nationwide, and abroad over WhatsApp, phone, and email." },
  { q: "Do you only sell fixed packages?", a: "No. The holidays on the site are starting points. We tailor the stays, pace and activities, and we also plan trips that are not listed." },
  { q: "Do you handle flights and hotels?", a: "Yes. We arrange stays, transfers, sightseeing, domestic & international flight bookings, and B2B South India ground handling. Inclusions are confirmed in your quote." },
  { q: "What is your booking payment policy?", a: "50% of the total package amount is payable at the time of booking, with the remaining 50% paid as per the schedule confirmed in your quote." },
  { q: "Can I change my plan after I get the quote?", a: "Yes. Quotes are a conversation. Tell your planner what to change and they will revise it." },
  { q: "Do you plan student and corporate trips?", a: "Yes. We support student industrial visits and corporate travel. Share group size, dates and goals through the plan form." },
];

export default async function AboutPage() {
  const pondy = await getPackage("pondicherry");
  const pondySlides = [pondy?.image ?? "/media/pondicherry.webp", ...(pondy?.gallery ?? [])].map((src) => ({ src }));
  const jsonLd = {
    "@context": "https://schema.org",
    "@graph": [
      webPageJsonLd({ path: "/about", name: aboutTitle, description: aboutDescription, type: "AboutPage" }),
      travelAgencyJsonLd(aboutDescription),
      {
        "@type": "VideoObject",
        name: "Through Vacations Brand Film — Break the Loop",
        description:
          "Official brand film introducing Through Vacations in Puducherry — domestic India & international holidays, stranger trips, flights, passport desk, corporate & college groups, South India B2B DMC, and the Travel Creator Programme.",
        thumbnailUrl: [absoluteUrl("/media/film/through-vacations-film-landscape.webp")],
        contentUrl: absoluteUrl("/media/film/through-vacations-film-landscape.mp4"),
        uploadDate: "2026-12-19",
        duration: "PT1M23S",
        publisher: organizationRef(),
      },
      {
        "@type": "FAQPage",
        mainEntity: faqs.map((f) => ({
          "@type": "Question",
          name: f.q,
          acceptedAnswer: { "@type": "Answer", text: f.a },
        })),
      },
      breadcrumbListJsonLd([
        { name: "Home", path: "" },
        { name: "About Us", path: "/about" },
      ]),
    ],
  };

  return (
    <AboutPageReveal>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: safeJsonLd(jsonLd) }} />
      <AboutHero />
      {/* JourneyScroll is parked for a future revision. See components/about/FUTURE.md. */}

      <div className="mx-auto max-w-7xl px-4 sm:px-6">
        <BrandFilm />

        {/* beliefs — Magic Bento */}
        <section className="mt-16 sm:mt-28">
          <SectionHeading variant="editorial" eyebrow="What we believe" title="Four ideas behind *every trip*" />
          <MagicBentoGrid className="mt-6 grid grid-cols-2 gap-2.5 sm:mt-10 sm:gap-4">
            {beliefs.map((b, i) => (
              <Reveal key={b.t} delay={i * 70} className="h-full">
                <MagicBentoCard className="h-full">
                  <div className="p-3.5 sm:p-7">
                    <span className="font-display text-3xl leading-none font-extrabold text-brand sm:text-6xl">{String(i + 1).padStart(2, "0")}</span>
                    <h3 className="mt-2.5 text-base leading-tight font-extrabold sm:mt-5 sm:text-3xl sm:leading-none">{b.t}</h3>
                    <p className="mt-1.5 text-xs leading-relaxed text-muted-foreground sm:mt-3 sm:text-base">{b.d}</p>
                  </div>
                </MagicBentoCard>
              </Reveal>
            ))}
          </MagicBentoGrid>
        </section>

        {/* stepper */}
        <section className="mt-28">
          <SectionHeading eyebrow="How we work" title="From first message to *back home*" />
          <div className="mt-10"><JourneyStepper /></div>
        </section>

        {/* choose */}
        <section className="mt-28 grid items-center gap-10 lg:grid-cols-[0.9fr_1.1fr]">
          <SectionHeading eyebrow="How we choose" title="Five questions before *any* itinerary">The same checks sit behind our Trip Shaper tool. Try it, and you will see what we see.</SectionHeading>
          <ol className="grid gap-3">
            {choose.map((c, i) => (
              <li key={c.t} className="card-lift flex items-center gap-4 rounded-2xl border bg-card p-4">
                <span className="grid size-11 shrink-0 place-items-center rounded-xl bg-sun font-display text-xl font-extrabold text-sun-foreground">{i + 1}</span>
                <span><span className="font-bold">{c.t}</span><span className="block text-sm text-muted-foreground">{c.d}</span></span>
              </li>
            ))}
            <li><LinkButton href="/trip-shaper" variant="outline" className="mt-2 h-11 border-2 border-foreground px-6">Try the Trip Shaper <ArrowUpRight /></LinkButton></li>
          </ol>
        </section>
      </div>

      {/* pondicherry */}
      <section className="grain relative mt-28 overflow-hidden bg-primary py-20 text-white">
        <Wave className="opacity-[0.08]" />
        <div className="relative mx-auto grid max-w-7xl items-center gap-12 px-4 sm:px-6 lg:grid-cols-[0.9fr_1.1fr]">
          <div>
            <p className="mb-4 inline-flex items-center gap-2 rounded-full bg-sun px-3.5 py-1.5 text-[0.7rem] font-bold tracking-[0.18em] text-sun-foreground uppercase"><MapPin className="size-3.5" /> Our home</p>
            <h2 className="text-4xl leading-[0.96] font-extrabold sm:text-6xl">Why <span className="accent-word text-sun">Pondicherry?</span></h2>
            <div className="mt-6 space-y-4 text-lg text-white/85">
              <p>It is a town that teaches you how to travel: walk instead of drive, linger at the table, ask the way and enjoy the detour. French-quarter streets, a long seafront promenade and the quiet of nearby Auroville.</p>
              <p>It is also a great base for South India and international travel. From our Puducherry head office, we plan holidays for travellers across Tamil Nadu, India, and abroad — mostly over WhatsApp and phone, or in person by appointment.</p>
            </div>
            <ul className="mt-6 flex flex-wrap gap-2 text-sm font-bold">
              {["French Quarter", "Promenade", "Auroville", "Bike days"].map((t) => <li key={t} className="rounded-full border border-white/35 bg-white/10 px-4 py-1.5">{t}</li>)}
            </ul>
          </div>
          <Carousel slides={pondySlides} className="overflow-hidden rounded-[1.75rem]" aspect="aspect-[4/3]" />
        </div>
      </section>

      <div className="mx-auto max-w-7xl px-4 sm:px-6">
        {/* who for */}
        <section className="mt-16 sm:mt-28">
          <SectionHeading eyebrow="Who we plan for" title="A trip for *everyone*" />
          <SwipeRail
            label="Who we plan for"
            className="mt-6 sm:mt-10"
            hint="Swipe styles"
            desktopGridClassName="lg:grid lg:grid-cols-5 lg:gap-4 lg:overflow-visible"
          >
            {forWho.map(({ icon: Icon, t, d, img, href }, i) => (
              <div key={t} className="w-[56vw] max-w-[215px] shrink-0 snap-start lg:w-auto lg:max-w-none">
                <Reveal delay={i * 60} className="h-full">
                  <GlareCard radiusClass="rounded-[1.35rem] sm:rounded-[1.5rem]">
                    <a href={href} className="group relative flex aspect-[3/4] flex-col justify-end overflow-hidden rounded-[1.35rem] text-white sm:rounded-[1.5rem]">
                      <Image src={img} alt="" fill sizes="(min-width:1024px) 20vw, 58vw" quality={85} className="parallax object-cover transition duration-700 group-hover:scale-110" />
                      <span className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/15 to-transparent" />
                      <span className="relative p-3.5 sm:p-4">
                        <span className="grid size-8 place-items-center rounded-full bg-sun text-sun-foreground sm:size-9"><Icon className="size-4" /></span>
                        <span className="mt-2.5 block font-display text-lg leading-none font-extrabold sm:mt-3 sm:text-xl">{t}</span>
                        <span className="mt-1 line-clamp-2 block text-[0.7rem] text-white/80 sm:line-clamp-none sm:text-xs">{d}</span>
                      </span>
                    </a>
                  </GlareCard>
                </Reveal>
              </div>
            ))}
          </SwipeRail>
        </section>


        {/* people */}
        <section id="meet-the-founders" className="mt-28 scroll-mt-32">
          <div className="card-lift grid overflow-hidden rounded-[1.75rem] border bg-card lg:grid-cols-[0.8fr_1.2fr]">
            <div className="founder-portrait-panel">
              <div className="founder-portrait-image">
                <Image src="/media/about/founders-portrait.webp" alt="Vijay and Pagalavan, co-founders of Through Vacations" fill sizes="(min-width: 1024px) 40vw, 100vw" className="object-cover object-top" />
              </div>
              <div className="founder-portrait-copy">
              <p className="text-xs font-bold tracking-[0.2em] text-sun uppercase">Est. {COMPANY.established} · Puducherry</p>
              <p className="mt-2 font-display text-4xl leading-[1] font-extrabold">{about.founder}</p>
              <p className="mt-2 text-sm text-white/75">Managing Partners · BCA &amp; MBA (Tourism)</p>
              </div>
            </div>
            <div className="p-8 sm:p-12">
              <p className="text-xl leading-snug">{about.founderStory}</p>
              <div className="mt-6 grid gap-3 sm:grid-cols-2">
                {COMPANY.founders.map((f) => (
                  <div key={f.name} className="rounded-2xl border bg-background/60 p-4">
                    <p className="font-display text-lg font-extrabold">{f.name}</p>
                    <p className="text-xs font-semibold text-brand">{f.role}</p>
                    <p className="mt-1 text-xs text-muted-foreground">{f.education}</p>
                  </div>
                ))}
              </div>
              <div className="mt-6 flex flex-wrap gap-3">
                <ExternalButton href={whatsappLink("Hi Through Vacations! I'd like to talk to a planner.")} className="h-12 px-6">Talk to a planner <ArrowUpRight /></ExternalButton>
                <ExternalButton href={GOOGLE_REVIEW_URL} variant="outline" className="h-12 border-2 border-foreground px-6">Google Reviews <ArrowUpRight /></ExternalButton>
              </div>
            </div>
          </div>
        </section>

        {/* faq */}
        <section className="mt-28 grid grid-cols-1 gap-10 lg:grid-cols-[0.7fr_1.3fr]">
          <SectionHeading eyebrow="Questions" title="Things people *ask*" />
          <Accordion className="card-lift rounded-[1.5rem] border bg-card px-5">
            {faqs.map((f, i) => (
              <AccordionItem key={f.q} value={`f${i}`}>
                <AccordionTrigger className="py-5 text-left text-base font-bold">{f.q}</AccordionTrigger>
                <AccordionContent className="text-muted-foreground">{f.a}</AccordionContent>
              </AccordionItem>
            ))}
          </Accordion>
        </section>

        {/* find us */}
        <section className="mt-28">
          <div className="flex flex-wrap items-end justify-between gap-6">
            <SectionHeading eyebrow="Find us" title="Say *hello*">Based in Puducherry. Message us any time, or visit our head office by appointment.</SectionHeading>
            <div className="flex flex-wrap gap-3">
              <ExternalButton href={whatsappLink()} size="lg" className="h-12 px-6">Chat on WhatsApp <ArrowUpRight /></ExternalButton>
              <ExternalButton href={IG} variant="outline" size="lg" className="h-12 border-2 border-foreground px-6">Instagram</ExternalButton>
            </div>
          </div>
          <Offices className="mt-10" />
        </section>
      </div>
    </AboutPageReveal>
  );
}
