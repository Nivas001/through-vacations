import type { Metadata } from "next";
import Link from "next/link";
import {
  ArrowUpRight,
  Clock,
  Mail,
  MessageCircle,
  Phone,
  PhoneCall,
  Star,
} from "lucide-react";
import { ArtConciergeDesk } from "@/components/illustrations";
import { SocialLinks } from "@/components/brand/social-icons";
import { ContactForm } from "@/components/contact/contact-form";
import { Offices } from "@/components/contact/offices";
import { CallbackButton } from "@/components/contact/callback-dialog";
import { COMPANY, GOOGLE_REVIEW_URL, siteDefaults, tel, whatsappLink } from "@/lib/site";
import { buildPageMetadata, breadcrumbListJsonLd, safeJsonLd, travelAgencyJsonLd, webPageJsonLd } from "@/lib/seo";

const contactTitle = "Contact Us — Puducherry Head Office";
const contactDescription =
  "Reach Through Vacations in Puducherry (Abishegapakkam – 605 007) via WhatsApp, phone (+91 80159 50987) or info@throughvacations.com. Open daily 9 AM – 6 PM.";

export const metadata: Metadata = buildPageMetadata({
  title: contactTitle,
  description: contactDescription,
  path: "/contact",
  ogTitle: `Contact ${COMPANY.brand} — Puducherry Head Office`,
  image: "/media/pondicherry.webp",
  imageAlt: "Through Vacations Head Office in Puducherry",
});

const DIRECTORY = [
  { label: "Main & Company Desk", note: "General enquiries & company info", email: COMPANY.emails.info },
  { label: "Holiday Planners", note: "Custom trips & family itineraries", email: COMPANY.emails.hello },
  { label: "Sales & Quotations", note: "Pricing, group quotes & offers", email: COMPANY.emails.sales },
  { label: "Reservations & Vouchers", note: "Existing bookings & confirmations", email: COMPANY.emails.booking },
  { label: "B2B Agency Partnerships", note: "Travel agent & corporate rates", email: COMPANY.emails.b2b },
];

export default function ContactPage() {
  const jsonLd = {
    "@context": "https://schema.org",
    "@graph": [
      webPageJsonLd({ path: "/contact", name: contactTitle, description: contactDescription, type: "ContactPage" }),
      travelAgencyJsonLd(contactDescription),
      breadcrumbListJsonLd([
        { name: "Home", path: "" },
        { name: "Contact Us", path: "/contact" },
      ]),
    ],
  };

  return (
    <div className="mx-auto max-w-7xl max-lg:[overflow-wrap:anywhere] max-lg:[&_input]:text-base max-lg:[&_textarea]:text-base px-4 pt-5 pb-24 sm:px-6 lg:pt-14">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: safeJsonLd(jsonLd) }} />
      {/* 1. ABOVE-THE-FOLD EDITORIAL CONCIERGE SPLIT */}
      <section className="grid grid-cols-1 gap-6 lg:gap-12 lg:grid-cols-[0.92fr_1.08fr] lg:items-start">
        <div className="space-y-5 lg:space-y-8">
          <div>
            <p className="inline-flex items-center gap-2 font-mono text-xs font-bold tracking-[0.18em] text-brand uppercase">
              <Clock className="size-3.5" /> Puducherry Desk · {COMPANY.hours}
            </p>
            <h1 className="mt-3 font-display text-4xl leading-[1.06] font-extrabold tracking-tight text-foreground sm:text-5xl">
              <span className="lg:hidden">Talk to a planner</span>
              <span className="hidden lg:inline">Talk to a real planner,{" "}
              <span className="font-serif font-normal text-brand italic">not a bot.</span></span>
            </h1>
            <p className="max-lg:hidden mt-4 max-w-lg text-base leading-relaxed text-muted-foreground">
              {COMPANY.legalName} — our Puducherry head office plans custom domestic and international holidays, group departures, and B2B itineraries across India and worldwide.
            </p>
          </div>

          {/* Direct Instant Channels — calm, scannable, zero generic icon-box clutter */}
          <div className="divide-y divide-border rounded-[1.5rem] border border-border bg-card">
            <a
              data-no-sync
              href={whatsappLink("Hi Through Vacations! I'd like to speak with a travel planner.")}
              target="_blank"
              rel="noopener noreferrer"
              className="group flex cursor-pointer items-center justify-between max-sm:gap-2 max-sm:px-3 gap-4 px-5 py-4 transition hover:bg-muted/40"
            >
              <div className="flex items-center gap-3.5">
                <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-[#25D366]/15 text-[#1a9e4b] dark:text-[#4ade80]">
                  <MessageCircle className="size-5" />
                </span>
                <div>
                  <div className="text-sm font-bold text-foreground">WhatsApp Concierge</div>
                  <div className="text-xs text-muted-foreground">Fastest reply · Share dates or screenshots</div>
                </div>
              </div>
              <ArrowUpRight className="size-4 text-muted-foreground transition group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-brand" />
            </a>

            <a
              data-no-sync
              href={tel(siteDefaults.phone)}
              className="group flex cursor-pointer items-center justify-between max-sm:gap-2 max-sm:px-3 gap-4 px-5 py-4 transition hover:bg-muted/40"
            >
              <div className="flex items-center gap-3.5">
                <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-brand/10 text-brand">
                  <Phone className="size-5" />
                </span>
                <div>
                  <div className="text-sm font-bold text-foreground">{siteDefaults.phone}</div>
                  <div className="text-xs text-muted-foreground">Direct phone desk · {COMPANY.hours}</div>
                </div>
              </div>
              <ArrowUpRight className="size-4 text-muted-foreground transition group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-brand" />
            </a>

            <a
              data-no-sync
              href={`mailto:${COMPANY.emails.info}`}
              className="group flex cursor-pointer items-center justify-between max-sm:gap-2 max-sm:px-3 gap-4 px-5 py-4 transition hover:bg-muted/40"
            >
              <div className="flex items-center gap-3.5">
                <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-brand/10 text-brand">
                  <Mail className="size-5" />
                </span>
                <div>
                  <div className="text-sm font-bold text-foreground">{COMPANY.emails.info}</div>
                  <div className="text-xs text-muted-foreground">Written itineraries, quotes &amp; paperwork</div>
                </div>
              </div>
              <ArrowUpRight className="size-4 text-muted-foreground transition group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-brand" />
            </a>
          </div>

          {/* Handcrafted Editorial Postcard Illustration */}
          <div className="hidden rounded-[1.75rem] border border-border/70 bg-muted/25 p-5 lg:block">
            <ArtConciergeDesk className="mx-auto max-w-[320px]" />
          </div>
        </div>

        {/* Right: Immediate Contact Form */}
        <div className="space-y-5">
          <ContactForm />

          {/* Calm secondary actions bar (replaces 3 stacked sidebar cards) */}
          <div className="flex flex-wrap items-center justify-between gap-4 rounded-[1.5rem] border border-border bg-muted/30 px-5 py-4">
            <div>
              <p className="text-sm font-bold text-foreground">Prefer a scheduled callback?</p>
              <p className="text-xs text-muted-foreground">
                Leave your number and pick a time slot ({COMPANY.hours}).
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2.5">
              <CallbackButton className="inline-flex h-10 cursor-pointer items-center gap-2 rounded-full border border-foreground/25 bg-card px-4 text-xs font-bold text-foreground transition hover:border-foreground hover:bg-foreground hover:text-background">
                <PhoneCall className="size-3.5" /> Request callback
              </CallbackButton>
              <Link
                href="/plan"
                className="inline-flex h-10 cursor-pointer items-center gap-1.5 rounded-full bg-sun px-4 text-xs font-extrabold text-sun-foreground transition hover:brightness-95"
              >
                Custom trip quote <ArrowUpRight className="size-3.5" />
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* 2. PUDUCHERRY HEAD OFFICE & MAP */}
      <section className="mt-10 border-t border-border pt-8 lg:mt-20 lg:pt-16">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="font-mono text-xs font-bold tracking-[0.18em] text-brand uppercase">
              Visit Our Office
            </p>
            <h2 className="mt-1.5 font-display text-3xl font-extrabold tracking-tight sm:text-4xl">
              Puducherry Head Office
            </h2>
          </div>
          <SocialLinks itemClassName="border bg-card text-foreground hover:border-primary hover:bg-primary hover:text-primary-foreground" />
        </div>

        <Offices className="mt-8" />
      </section>

      {/* 3. CLEAN DEPARTMENT DIRECTORY & REVIEW STRIP */}
      <section className="mt-16 grid grid-cols-1 gap-8 lg:grid-cols-[1.35fr_0.65fr] lg:items-start">
        <div className="rounded-[1.75rem] border border-border bg-card p-6 sm:p-8">
          <p className="font-mono text-xs font-bold tracking-[0.18em] text-brand uppercase">
            Direct Email Directory
          </p>
          <h2 className="mt-1 font-display text-2xl font-extrabold tracking-tight">
            Reach the right desk directly
          </h2>

          <ul className="mt-5 divide-y divide-border">
            {DIRECTORY.map((item) => (
              <li key={item.email}>
                <a
                  href={`mailto:${item.email}`}
                  className="group flex cursor-pointer flex-col justify-between gap-1 py-3.5 transition sm:flex-row sm:items-center sm:gap-4"
                >
                  <div>
                    <div className="text-sm font-bold text-foreground group-hover:text-brand">
                      {item.label}
                    </div>
                    <div className="text-xs text-muted-foreground">{item.note}</div>
                  </div>
                  <span className="inline-flex items-center gap-1.5 font-mono text-xs font-semibold text-brand">
                    {item.email}
                    <ArrowUpRight className="size-3.5 opacity-60 transition group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:opacity-100" />
                  </span>
                </a>
              </li>
            ))}
          </ul>
        </div>

        <aside className="rounded-[1.75rem] border border-border bg-card p-6 sm:p-7">
          <div className="inline-flex items-center gap-1.5 rounded-full bg-amber-400/15 px-3 py-1 text-xs font-bold text-amber-700 dark:text-amber-300">
            <Star className="size-3.5 fill-amber-400 text-amber-400" /> Traveller Feedback
          </div>
          <h3 className="mt-3 font-display text-xl font-extrabold tracking-tight">
            Travelled with us recently?
          </h3>
          <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
            Your honest review on Google helps fellow travellers discover Through Vacations and helps our Puducherry team keep raising the bar.
          </p>
          <a
            href={GOOGLE_REVIEW_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="mt-5 inline-flex h-11 cursor-pointer items-center gap-2 rounded-full border-2 border-foreground px-5 text-xs font-bold text-foreground transition hover:bg-foreground hover:text-background"
          >
            Write a Google Review <ArrowUpRight className="size-3.5" />
          </a>
        </aside>
      </section>
    </div>
  );
}
