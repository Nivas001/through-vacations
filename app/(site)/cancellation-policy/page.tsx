import { buildPageMetadata, breadcrumbListJsonLd, safeJsonLd, webPageJsonLd } from "@/lib/seo";
import type { Metadata } from "next";
import { PageIntro } from "@/components/layout/page-intro";
import { ArtSignpost } from "@/components/illustrations";
import { COMPANY } from "@/lib/site";

const pageTitle = 'Cancellation Policy';
const pageDescription = 'Through Vacations tour booking cancellation timelines, supplier conditions, and applicable cancellation charge slabs.';

export const metadata: Metadata = buildPageMetadata({
  title: pageTitle,
  description: pageDescription,
  path: '/cancellation-policy',
});

const slabs = [
  { period: "30 days or more before departure", charge: "30% of package cost (or actual non-refundable supplier charges, whichever is higher)" },
  { period: "15 – 29 days before departure", charge: "50% of package cost" },
  { period: "7 – 14 days before departure", charge: "75% of package cost" },
  { period: "Less than 7 days before departure", charge: "100% of package cost (no refund)" },
  { period: "No-show", charge: "100% of package cost (no refund)" },
];

export default function CancellationPolicyPage() {
  const jsonLd = {
    "@context": "https://schema.org",
    "@graph": [
      webPageJsonLd({ path: '/cancellation-policy', name: pageTitle, description: pageDescription }),
      breadcrumbListJsonLd([
        { name: "Home", path: "" },
        { name: 'Cancellation Policy', path: '/cancellation-policy' },
      ]),
    ],
  };
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: safeJsonLd(jsonLd) }} />
      <PageIntro art={<ArtSignpost />} eyebrow="Policy" title="Cancellation *policy*">
        Clear cancellation guidelines communicated in writing with every confirmed Through Vacations quotation.
      </PageIntro>
      <div className="mx-auto max-w-3xl space-y-6 px-4 sm:px-6">
        <div className="rounded-3xl border bg-card p-6 sm:p-8">
          <p className="text-sm leading-relaxed text-muted-foreground">
            <strong>Status:</strong> Our standardised cancellation policy is currently awaiting final approval. Until published in final form, the exact cancellation schedule for your booking is confirmed in writing in your quotation before you pay the 50% booking advance.
          </p>
          <div className="mt-6 overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b text-xs tracking-wider text-muted-foreground uppercase">
                  <th className="py-3 pr-4">Cancellation Window</th>
                  <th className="py-3">Indicative Cancellation Charge</th>
                </tr>
              </thead>
              <tbody className="divide-y">
                {slabs.map((s) => (
                  <tr key={s.period}>
                    <td className="py-3.5 pr-4 font-semibold">{s.period}</td>
                    <td className="py-3.5 text-muted-foreground">{s.charge}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p className="mt-6 rounded-2xl bg-muted/60 p-4 text-xs leading-relaxed text-muted-foreground">
            <strong>Important:</strong> Airline tickets, ferry tickets, peak-season hotels, and special permits carry their own strict supplier cancellation rules. All cancellation requests must be sent in writing to <strong>{COMPANY.emails.booking}</strong> or <strong>{COMPANY.emails.general}</strong>.
          </p>
        </div>
      </div>
    </>
  );
}
