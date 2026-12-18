import { buildPageMetadata, breadcrumbListJsonLd, safeJsonLd, webPageJsonLd } from "@/lib/seo";
import type { Metadata } from "next";
import { PageIntro } from "@/components/layout/page-intro";
import { ArtSignpost } from "@/components/illustrations";
import { COMPANY } from "@/lib/site";

const pageTitle = 'Refund Policy';
const pageDescription = 'How Through Vacations calculates, processes, and credits eligible holiday booking refunds within 7 to 14 business days.';

export const metadata: Metadata = buildPageMetadata({
  title: pageTitle,
  description: pageDescription,
  path: '/refund-policy',
});

const points = [
  { t: "Refund eligibility", d: "Refunds are calculated strictly according to the confirmed quotation's cancellation terms and the net recoverable amount received back from hotels, airlines, transport operators, and local suppliers." },
  { t: "Non-refundable supplier charges", d: "Non-refundable airline fares, promotional hotel rates, visa/passport fees, entry permits, and service charges already remitted to suppliers cannot be refunded." },
  { t: "Processing timeline", d: "Approved refunds are processed within 7 to 14 business days after supplier settlement is confirmed." },
  { t: "Refund payment method", d: "Refunds are credited via bank transfer (NEFT/IMPS/UPI) or back to the original payment source used by the customer." },
  { t: "Rescheduling & itinerary changes", d: "Date changes or itinerary modifications requested before departure are subject to supplier availability and applicable fare/tariff differences confirmed in writing." },
];

export default function RefundPolicyPage() {
  const jsonLd = {
    "@context": "https://schema.org",
    "@graph": [
      webPageJsonLd({ path: '/refund-policy', name: pageTitle, description: pageDescription }),
      breadcrumbListJsonLd([
        { name: "Home", path: "" },
        { name: 'Refund Policy', path: '/refund-policy' },
      ]),
    ],
  };
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: safeJsonLd(jsonLd) }} />
      <PageIntro art={<ArtSignpost />} eyebrow="Policy" title="Refund *policy*">
        Transparent refund eligibility, deductions, timelines, and payment methods.
      </PageIntro>
      <div className="mx-auto max-w-3xl space-y-4 px-4 sm:px-6">
        {points.map((p) => (
          <section key={p.t} className="rounded-3xl border bg-card p-6">
            <h2 className="font-display text-xl font-extrabold">{p.t}</h2>
            <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{p.d}</p>
          </section>
        ))}
        <p className="pt-2 text-xs text-muted-foreground">
          For refund enquiries, write to <a className="font-semibold underline" href={`mailto:${COMPANY.emails.booking}`}>{COMPANY.emails.booking}</a> with your booking reference.
        </p>
      </div>
    </>
  );
}
