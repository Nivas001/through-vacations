import type { Metadata } from "next";
import { Mail, PhoneCall, Star } from "lucide-react";
import { ContactTiles } from "@/components/contact/contact-tiles";
import { PageIntro } from "@/components/layout/page-intro";
import { ArtMail } from "@/components/illustrations";
import { SectionHeading } from "@/components/brand/section-heading";
import { SocialLinks } from "@/components/brand/social-icons";
import { ContactForm } from "@/components/contact/contact-form";
import { Offices } from "@/components/contact/offices";
import { CallbackButton } from "@/components/contact/callback-dialog";
import { MagicBentoCard, MagicBentoGrid } from "@/components/fx/magic-bento";
import { Magnet } from "@/components/fx/magnet";
import { COMPANY, GOOGLE_REVIEW_URL } from "@/lib/site";

export const metadata: Metadata = {
  title: "Contact Us",
  description:
    "Reach Through Vacations Destinations LLP in Puducherry (Abishegapakkam – 605 007) by phone, WhatsApp (+91 80159 50987), or email (info@throughvacations.com). Open 9:00 AM – 6:00 PM.",
};

const directory = [
  { label: "Main & company info", email: COMPANY.emails.info },
  { label: "General enquiries", email: COMPANY.emails.hello },
  { label: "Sales & custom quotes", email: COMPANY.emails.sales },
  { label: "Reservations & vouchers", email: COMPANY.emails.booking },
  { label: "B2B agency partnerships", email: COMPANY.emails.b2b },
];

export default function ContactPage() {
  return (
    <>
      <PageIntro art={<ArtMail />} eyebrow="Contact" title="Say *hello*">
        {COMPANY.legalName} — Head Office in Puducherry ({COMPANY.hours}), serving travellers and B2B partners across South India and worldwide.
      </PageIntro>
      <div className="mx-auto max-w-7xl px-4 sm:px-6">
        <ContactTiles />

        <section className="mt-20">
          <SectionHeading eyebrow="Head office" title="Visit us in *Puducherry*" />
          <Offices className="mt-8" />
        </section>

        <section className="mt-16 rounded-3xl border bg-card p-6 sm:p-8">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <p className="text-xs font-bold tracking-[0.2em] text-brand uppercase">Official email directory &amp; socials</p>
              <h2 className="mt-1 font-display text-2xl font-extrabold sm:text-3xl">Reach the right desk directly</h2>
            </div>
            <SocialLinks itemClassName="border bg-background text-foreground hover:border-primary hover:bg-primary hover:text-primary-foreground" />
          </div>
          <MagicBentoGrid className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
            {directory.map((d) => (
              <MagicBentoCard key={d.email}>
                <a href={`mailto:${d.email}`} className="block h-full p-4">
                  <Mail className="size-4 text-brand" />
                  <p className="mt-2 text-xs font-semibold text-muted-foreground">{d.label}</p>
                  <p className="mt-0.5 break-all text-sm font-bold">{d.email}</p>
                </a>
              </MagicBentoCard>
            ))}
          </MagicBentoGrid>
        </section>

        <section className="mt-20 grid grid-cols-1 gap-10 lg:grid-cols-[1.4fr_1fr] lg:items-start">
          <ContactForm />
          <aside className="space-y-4 lg:sticky lg:top-28">
            <div className="rounded-3xl bg-primary p-6 text-white sm:p-8">
              <p className="font-display text-3xl leading-tight font-extrabold">Already have a trip in mind?</p>
              <p className="mt-2 text-sm text-white/80">Share where, when and who. A planner replies with a detailed quotation, inclusions and validity.</p>
              <Magnet className="mt-6">
                <a href="/plan" className="inline-flex h-11 items-center rounded-full bg-sun px-6 text-sm font-bold text-sun-foreground transition hover:bg-white">Get a custom quote</a>
              </Magnet>
            </div>
            <div className="rounded-3xl border bg-card p-6">
              <p className="font-semibold">Prefer a phone call?</p>
              <p className="mt-1 text-sm text-muted-foreground">Leave your number and pick a time ({COMPANY.hours}). A planner calls you back.</p>
              <CallbackButton className="mt-4 inline-flex h-11 items-center gap-2 rounded-full border-2 border-foreground px-5 text-sm font-bold transition hover:bg-foreground hover:text-background"><PhoneCall className="size-4" /> Request a call back</CallbackButton>
            </div>
            <div className="rounded-3xl border bg-card p-6">
              <p className="flex items-center gap-2 font-semibold"><Star className="size-4 fill-amber-400 text-amber-400" /> Travelled with us?</p>
              <p className="mt-1 text-sm text-muted-foreground">Your genuine feedback helps other travellers discover Through Vacations.</p>
              <a href={GOOGLE_REVIEW_URL} target="_blank" rel="noopener noreferrer" className="mt-4 inline-flex h-10 items-center gap-2 rounded-full border-2 border-foreground px-5 text-sm font-bold transition hover:bg-foreground hover:text-background">Write a Google Review</a>
            </div>
          </aside>
        </section>
      </div>
    </>
  );
}
