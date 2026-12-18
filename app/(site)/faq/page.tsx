import type { Metadata } from "next";
import Link from "next/link";
import { MessageCircle, PhoneCall } from "lucide-react";
import { PageIntro } from "@/components/layout/page-intro";
import { ArtQuestions } from "@/components/illustrations";
import { FaqBrowser } from "@/components/faq/faq-browser";
import { defaultFaqs, faqTopics } from "@/lib/mock/faqs";
import { CallbackButton } from "@/components/contact/callback-dialog";
import { whatsappLink } from "@/lib/site";
import { buildPageMetadata, breadcrumbListJsonLd, safeJsonLd, webPageJsonLd } from "@/lib/seo";

const faqTitle = "Travel FAQs — Booking, Visas & Payments";
const faqDescription =
  "Answers on booking tours, 50% advance payments, cancellations, visas, passports, flights & stranger trips with Through Vacations, Puducherry.";

export const metadata: Metadata = buildPageMetadata({
  title: faqTitle,
  description: faqDescription,
  path: "/faq",
});

export default function FaqPage() {
  const jsonLd = {
    "@context": "https://schema.org",
    "@graph": [
      webPageJsonLd({ path: "/faq", name: faqTitle, description: faqDescription }),
      {
        "@type": "FAQPage",
        mainEntity: defaultFaqs
          .filter((f) => f.published)
          .map((f) => ({
            "@type": "Question",
            name: f.q,
            acceptedAnswer: { "@type": "Answer", text: f.a },
          })),
      },
      breadcrumbListJsonLd([
        { name: "Home", path: "" },
        { name: "FAQs", path: "/faq" },
      ]),
    ],
  };
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: safeJsonLd(jsonLd) }} />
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
              {[["/terms", "Terms & conditions"], ["/travel-information", "Travel information"], ["/profile", "My profile & trips"], ["/how-it-works", "How it works"]].map(([h, l]) => <li key={h}><Link href={h} className="hover:text-brand">{l} →</Link></li>)}
            </ul>
          </div>
        </aside>
      </div>
    </>
  );
}
