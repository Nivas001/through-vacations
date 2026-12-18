import type { Metadata } from "next";
import { CreatorTrackerClient } from "@/components/creators/creator-tracker-client";
import { buildPageMetadata, breadcrumbListJsonLd, safeJsonLd, webPageJsonLd } from "@/lib/seo";

const trackTitle = "Track Creator Application";
const trackDescription =
  "Check the live review status of your Through Vacations Creator Programme application using your unique Application Token Number and registered contact details.";

export const metadata: Metadata = buildPageMetadata({
  title: trackTitle,
  description: trackDescription,
  path: "/creator-opportunities/track",
  image: "/media/creators/hero-creator.webp",
  imageAlt: "Track Through Vacations Creator Programme Application",
});

export default async function TrackCreatorApplicationPage({
  searchParams,
}: {
  searchParams: Promise<{ token?: string }>;
}) {
  const params = await searchParams;
  const initialToken = typeof params?.token === "string" ? params.token.trim().toUpperCase() : "";
  const jsonLd = {
    "@context": "https://schema.org",
    "@graph": [
      webPageJsonLd({ path: "/creator-opportunities/track", name: trackTitle, description: trackDescription }),
      breadcrumbListJsonLd([
        { name: "Home", path: "" },
        { name: "Creator Programme", path: "/creator-opportunities" },
        { name: "Track Application", path: "/creator-opportunities/track" },
      ]),
    ],
  };

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: safeJsonLd(jsonLd) }} />
      <CreatorTrackerClient initialToken={initialToken} />
    </>
  );
}
