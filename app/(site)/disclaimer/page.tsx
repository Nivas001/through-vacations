import { buildPageMetadata, breadcrumbListJsonLd, safeJsonLd, webPageJsonLd } from "@/lib/seo";
import type { Metadata } from "next";
import { PageIntro } from "@/components/layout/page-intro";
import { ArtQuestions } from "@/components/illustrations";
import { COMPANY } from "@/lib/site";

const pageTitle = 'Website Disclaimer';
const pageDescription = 'Important service disclaimers covering indicative pricing, third-party airlines & hotels, passport/visa guidance, and weather conditions.';

export const metadata: Metadata = buildPageMetadata({
  title: pageTitle,
  description: pageDescription,
  path: '/disclaimer',
});

const items = [
  { t: "Indicative Pricing & Availability", d: "Prices, itineraries, and sample packages published on this website are indicative only and are not guaranteed live offers. Final pricing, inclusions, exclusions, and availability are confirmed only through a written quotation issued by Through Vacations." },
  { t: "Third-Party Suppliers", d: "Through Vacations coordinates hotels, airlines, vehicles, sightseeing, and destination ground services through independent third-party suppliers. Airline schedules, hotel check-in/check-out policies, and supplier rules apply to all bookings." },
  { t: "Passport & Visa Assistance", d: "Passport application assistance and visa documentation guidance are advisory and coordination services only. Passport issuance, appointment availability, and visa approvals remain strictly the responsibility of the Government of India (Passport Seva) and respective embassies/consulates." },
  { t: "Weather & Operational Conditions", d: "Outdoor, mountain, beach, island, boat, and safari activities are subject to weather, road, and local authority conditions. Through Vacations is not liable for delays or cancellations caused by force majeure, weather, strikes, or carrier disruptions." },
  { t: "Photography & Illustrative Media", d: "Destination photography on the website is illustrative. Actual rooms, vehicles, and local conditions vary by category selected in your confirmed quotation." },
];

export default function DisclaimerPage() {
  const jsonLd = {
    "@context": "https://schema.org",
    "@graph": [
      webPageJsonLd({ path: '/disclaimer', name: pageTitle, description: pageDescription }),
      breadcrumbListJsonLd([
        { name: "Home", path: "" },
        { name: 'Disclaimer', path: '/disclaimer' },
      ]),
    ],
  };
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: safeJsonLd(jsonLd) }} />
      <PageIntro art={<ArtQuestions />} eyebrow="Legal" title="Website *disclaimer*">
        Clear boundaries around quotations, third-party suppliers, passport/visa guidance, and travel conditions.
      </PageIntro>
      <div className="mx-auto max-w-3xl space-y-4 px-4 sm:px-6">
        {items.map((item) => (
          <section key={item.t} className="rounded-3xl border bg-card p-6">
            <h2 className="font-display text-xl font-extrabold">{item.t}</h2>
            <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{item.d}</p>
          </section>
        ))}
        <p className="pt-2 text-xs text-muted-foreground">
          {COMPANY.brand} · {COMPANY.address} · Contact: {COMPANY.emails.general}
        </p>
      </div>
    </>
  );
}
