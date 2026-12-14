import type { Metadata } from "next";
import Link from "next/link";
import { MessageCircle, PhoneCall } from "lucide-react";
import { PageIntro } from "@/components/layout/page-intro";
import { ArtQuestions } from "@/components/illustrations";
import { FaqBrowser } from "@/components/faq/faq-browser";
import { defaultFaqs, faqTopics } from "@/lib/mock/faqs";
import { CallbackButton } from "@/components/contact/callback-dialog";
import { COMPANY, siteUrl, whatsappLink } from "@/lib/site";

export const metadata: Metadata = {
  title: "FAQs",
  description: "Answers about booking, payments, changes, visas and travelling with Through Vacations.",
  alternates: { canonical: `${siteUrl}/faq` },
  openGraph: {
    title: `Frequently Asked Questions | ${COMPANY.brand}`,
    description: "Answers about bookings, 50% advance payments, visas, cancellations, and stranger trips with Through Vacations.",
    url: `${siteUrl}/faq`,
  },
};

export default function FaqPage() {
  const jsonLd = { "@context": "https://schema.org", "@type": "FAQPage", mainEntity: defaultFaqs.filter((f) => f.published).map((f) => ({ "@type": "Question", name: f.q, acceptedAnswer: { "@type": "Answer", text: f.a } })) };
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }} />
      <PageIntro art={<ArtQuestions />} eyebrow="FAQs" title="Questions, *answered*">Everything people usually ask before booking. Can&apos;t find yours? We reply quickly on WhatsApp.</PageIntro>
      <div className="mx-auto grid max-w-7xl grid-cols-1 gap-10 px-4 sm:px-6 lg:grid-cols-[minmax(0,1fr)_320px]">
        <FaqBrowser topics={faqTopics} />
        <aside className="space-y-4 lg:sticky lg:top-28 lg:self-start">
          <div className="rounded-[1.5rem] bg-primary p-6 text-white">
            <p className="font-display text-2xl leading-tight font-extrabold">Still have a question?</p>
            <p className="mt-2 text-sm text-white/80">Talk to a planner. No obligation.</p>
            <div className="mt-5 grid gap-2">
              <a href={whatsappLink("Hi! I have a question.")} target="_blank" rel="noreferrer" className="inline-flex h-11 items-center justify-center gap-2 rounded-full bg-sun text-sm font-bold text-sun-foreground transition hover:bg-white"><MessageCircle className="size-4" /> WhatsApp us</a>
              <CallbackButton className="inline-flex h-11 items-center justify-center gap-2 rounded-full border-2 border-white text-sm font-bold transition hover:bg-white hover:text-ink"><PhoneCall className="size-4" /> Request a call back</CallbackButton>
            </div>
          </div>
          <div className="rounded-[1.5rem] border bg-card p-6 text-sm">
            <p className="font-semibold">Helpful pages</p>
            <ul className="mt-3 space-y-2 text-muted-foreground">
              {[["/terms", "Terms & conditions"], ["/travel-information", "Travel information"], ["/my-trip", "Manage my trip"], ["/how-it-works", "How it works"]].map(([h, l]) => <li key={h}><Link href={h} className="hover:text-brand">{l} →</Link></li>)}
            </ul>
          </div>
        </aside>
      </div>
    </>
  );
}
