import type { Metadata } from "next";
import { PageIntro } from "@/components/layout/page-intro";
import { ArtJournal } from "@/components/illustrations";
import { GalleryGrid } from "@/components/services/gallery-grid";
import { TravelAlbumRail, type TravelAlbum } from "@/components/gallery/travel-album-rail";
import { getPackages } from "@/lib/data/packages";
import { buildPageMetadata, breadcrumbListJsonLd, safeJsonLd, webPageJsonLd } from "@/lib/seo";

const galleryTitle = "Travel Gallery — Destinations & Highlights";
const galleryDescription =
  "Explore curated destination highlights from Puducherry, Kerala, Kashmir, Ladakh, Andaman, Thailand, Bali, Maldives, Singapore, Dubai & Vietnam.";

export const metadata: Metadata = buildPageMetadata({
  title: galleryTitle,
  description: galleryDescription,
  path: "/gallery",
  image: "/media/bali.webp",
  imageAlt: "Through Vacations Travel Destination Gallery",
});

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
  const albumSlugs = ["kashmir", "ladakh", "andaman", "munnar-alleppey", "bali", "maldives", "phuket-krabi", "udaipur-jaipur"];
  const albums: TravelAlbum[] = albumSlugs
    .map((slug) => packages.find((p) => p.slug === slug))
    .filter((p): p is NonNullable<typeof p> => Boolean(p))
    .map((p) => ({ slug: p.slug, destination: p.destination, title: p.title, region: p.region, image: p.image, href: `/packages/${p.slug}` }));

  const jsonLd = {
    "@context": "https://schema.org",
    "@graph": [
      webPageJsonLd({ path: "/gallery", name: galleryTitle, description: galleryDescription, type: "ImageGallery" }),
      breadcrumbListJsonLd([
        { name: "Home", path: "" },
        { name: "Gallery", path: "/gallery" },
      ]),
    ],
  };

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: safeJsonLd(jsonLd) }} />
      <PageIntro art={<ArtJournal />} eyebrow="Gallery" title="Places we *take you*">
        From Puducherry&apos;s French Quarter and South India&apos;s hill stations to Southeast Asia, Dubai, and island escapes.
      </PageIntro>

      <div className="mx-auto max-w-7xl px-4 pb-12 sm:px-6">
        <TravelAlbumRail albums={albums} />
        <GalleryGrid items={items} />
      </div>
    </>
  );
}
