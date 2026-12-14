import type { Metadata } from "next";
import { CreatorApplyPageClient } from "@/components/creators/creator-apply-page-client";
import { listCreatorBatches } from "@/lib/creators/db";
import { DEFAULT_PONDICHERRY_BATCH } from "@/lib/creators/types";
import { siteUrl } from "@/lib/site";
import { travelDb } from "@/lib/travel/db";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Sign Up for Content Creation | Through Vacations Creator Studio",
  description:
    "Apply online to join the Through Vacations Creator Programme. Complete the 5-step Creator Studio application and receive your unique Application Token instantly.",
  alternates: { canonical: `${siteUrl}/creator-opportunities/apply` },
};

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

  return (
    <CreatorApplyPageClient
      batches={batches}
      initialBatchId={params.batch}
      initialDestination={params.destination}
    />
  );
}
