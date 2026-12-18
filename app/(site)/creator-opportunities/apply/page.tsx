import type { Metadata } from "next";
import { CreatorApplyPageClient } from "@/components/creators/creator-apply-page-client";
import { listCreatorBatches } from "@/lib/creators/db";
import { DEFAULT_PONDICHERRY_BATCH } from "@/lib/creators/types";
import { buildPageMetadata, breadcrumbListJsonLd, safeJsonLd, webPageJsonLd } from "@/lib/seo";
import { travelDb } from "@/lib/travel/db";

export const dynamic = "force-dynamic";

const applyTitle = "Apply — Travel Creator Programme";
const applyDescription =
  "Apply online for the Through Vacations Travel Creator Programme. Complete the 5-step application and receive your unique Application Token instantly.";

export const metadata: Metadata = buildPageMetadata({
  title: applyTitle,
  description: applyDescription,
  path: "/creator-opportunities/apply",
  image: "/media/creators/hero-creator.webp",
  imageAlt: "Apply to Through Vacations Travel Creator Programme",
});

export default async function CreatorApplyPage({
  searchParams,
}: {
  searchParams: Promise<{ batch?: string; destination?: string }>;
}) {
  const params = await searchParams;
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
      webPageJsonLd({ path: "/creator-opportunities/apply", name: applyTitle, description: applyDescription }),
      breadcrumbListJsonLd([
        { name: "Home", path: "" },
        { name: "Creator Programme", path: "/creator-opportunities" },
        { name: "Apply", path: "/creator-opportunities/apply" },
      ]),
    ],
  };

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: safeJsonLd(jsonLd) }} />
      <CreatorApplyPageClient
        batches={batches}
        initialBatchId={params.batch}
        initialDestination={params.destination}
      />
    </>
  );
}
