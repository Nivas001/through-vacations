import type { Metadata } from "next";
import { PageIntro } from "@/components/layout/page-intro";
import { ArtJournal } from "@/components/illustrations";
import { GalleryGrid } from "@/components/services/gallery-grid";
import { getPackages } from "@/lib/data/packages";
import { siteUrl } from "@/lib/site";

export const metadata: Metadata = {
  title: "Travel Gallery — Destinations & Holiday Highlights",
  description: "Explore photos from Puducherry, Tamil Nadu, Kerala, Kashmir, Andaman, Thailand, Malaysia, Singapore, Dubai, Vietnam, and more.",
  alternates: { canonical: `${siteUrl}/gallery` },
};

export default async function GalleryPage() {
  const packages = await getPackages();
  const items = packages.map((p) => ({
    slug: p.slug,
    title: p.title,
    tagline: p.tagline,
    region: p.region,
    image: p.image,
    durationLabel: p.durationLabel,
  }));

  return (
    <>
      <PageIntro art={<ArtJournal />} eyebrow="Gallery" title="Places we *take you*">
        From Puducherry&apos;s French Quarter and South India&apos;s hill stations to Southeast Asia, Dubai, and island escapes.
      </PageIntro>

      <div className="mx-auto max-w-7xl px-4 pb-12 sm:px-6">
        <GalleryGrid items={items} />
      </div>
    </>
  );
}
