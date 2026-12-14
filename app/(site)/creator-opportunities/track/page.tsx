import type { Metadata } from "next";
import { CreatorTrackerClient } from "@/components/creators/creator-tracker-client";
import { siteUrl } from "@/lib/site";

export const metadata: Metadata = {
  title: "Track Your Application | Through Vacations Creator Programme",
  description:
    "Check the live status of your Through Vacations Creator Programme application using your unique Application Token Number and registered contact details.",
  alternates: { canonical: `${siteUrl}/creator-opportunities/track` },
};

export default async function TrackCreatorApplicationPage({
  searchParams,
}: {
  searchParams: Promise<{ token?: string }>;
}) {
  const params = await searchParams;
  const initialToken = typeof params?.token === "string" ? params.token.trim().toUpperCase() : "";
  return <CreatorTrackerClient initialToken={initialToken} />;
}
