import type { Metadata } from "next";
import { CreatorHubClient } from "@/components/creators/creator-hub-client";
import { listCreatorBatches } from "@/lib/creators/db";
import { CREATOR_PROGRAMME_FAQS, DEFAULT_PONDICHERRY_BATCH } from "@/lib/creators/types";
import { COMPANY, siteUrl } from "@/lib/site";
import { buildPageMetadata, safeJsonLd } from "@/lib/seo";
import { travelDb } from "@/lib/travel/db";

export const dynamic = "force-dynamic";

export const metadata: Metadata = buildPageMetadata({
  title: "Become a Travel Creator — Creator Programme",
  description:
    "Join the Through Vacations Creator Programme — explore Pondicherry & curated destinations, collaborate with travel creators & apply online for creator trips.",
  path: "/creator-opportunities",
  ogTitle: "Through Vacations Creator Programme — Become a Travel Creator",
  image: "/media/creators/hero-creator.webp",
  imageAlt: "Through Vacations Travel Creator Programme",
});

export default async function CreatorOpportunitiesPage() {
  let batches = [DEFAULT_PONDICHERRY_BATCH];
  try {
    const db = await travelDb();
    batches = await listCreatorBatches(db, true);
  } catch {
    // Fallback to DEFAULT_PONDICHERRY_BATCH when D1 is unavailable at build time
  }

  const jsonLd = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "WebPage",
        "@id": `${siteUrl}/creator-opportunities#webpage`,
        url: `${siteUrl}/creator-opportunities`,
        name: "Through Vacations Creator Programme — Become a Travel Creator",
        description:
          "Apply to join the Through Vacations Creator Community for curated creator group trips starting with Pondicherry 1N/2D.",
        isPartOf: { "@id": `${siteUrl}/#website` },
        publisher: { "@type": "Organization", name: COMPANY.brand, url: siteUrl },
      },
      {
        "@type": "BreadcrumbList",
        itemListElement: [
          { "@type": "ListItem", position: 1, name: "Home", item: siteUrl },
          {
            "@type": "ListItem",
            position: 2,
            name: "Creator Programme",
            item: `${siteUrl}/creator-opportunities`,
          },
        ],
      },
      {
        "@type": "FAQPage",
        mainEntity: CREATOR_PROGRAMME_FAQS.map((f) => ({
          "@type": "Question",
          name: f.q,
          acceptedAnswer: { "@type": "Answer", text: f.a },
        })),
      },
    ],
  };

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: safeJsonLd(jsonLd) }}
      />
      <CreatorHubClient batches={batches} />
    </>
  );
}
