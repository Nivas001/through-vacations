import type { Metadata } from "next";
import { CreatorHubClient } from "@/components/creators/creator-hub-client";
import { listCreatorBatches } from "@/lib/creators/db";
import { CREATOR_PROGRAMME_FAQS, DEFAULT_PONDICHERRY_BATCH } from "@/lib/creators/types";
import { COMPANY, siteUrl } from "@/lib/site";
import { travelDb } from "@/lib/travel/db";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Become a Travel Creator | Through Vacations Creator Programme",
  description:
    "Join the Through Vacations Creator Programme — explore Pondicherry and exciting destinations, collaborate with fellow creators, create travel content, and grow your storytelling journey.",
  alternates: { canonical: `${siteUrl}/creator-opportunities` },
  openGraph: {
    title: "Through Vacations Creator Programme — Become a Travel Creator",
    description:
      "Travel • Explore • Create • Connect. Apply online for the Pondicherry 1N/2D Creator Group Experience and upcoming creator trips.",
    url: `${siteUrl}/creator-opportunities`,
    images: [{ url: `${siteUrl}/media/creators/hero-creator.webp`, alt: "Through Vacations Creator Programme" }],
  },
};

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
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />
      <CreatorHubClient batches={batches} />
    </>
  );
}
