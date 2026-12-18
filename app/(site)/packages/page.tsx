import type { Metadata } from "next";
import Image from "@/components/ui/loading-image";
import Link from "next/link";
import { getPackages, slimPackageForListing } from "@/lib/data/packages";
import { PackageBrowser } from "@/components/packages/package-browser";
import { RecentlyViewed } from "@/components/packages/recently-viewed";
import { LiveDestinationRail } from "@/components/home/live-sections";
import { PageIntro } from "@/components/layout/page-intro";

import { buildPageMetadata, breadcrumbListJsonLd, itemListJsonLd, safeJsonLd, webPageJsonLd } from "@/lib/seo";

const pkgsTitle = "Holiday & Tour Packages";
const pkgsDescription =
  "Browse curated domestic India and international tour packages from Through Vacations — honeymoons, family holidays, solo getaways & group departures.";

export const metadata: Metadata = buildPageMetadata({
  title: pkgsTitle,
  description: pkgsDescription,
  path: "/packages",
});

const moods = [
  { label: "Beaches", style: "Beach", img: "/media/maldives.webp" },
  { label: "Mountains", style: "Nature", img: "/media/ladakh.webp" },
  { label: "Cities", style: "City", img: "/media/singapore.webp" },
  { label: "Honeymoon", style: "Honeymoon", img: "/media/kashmir.webp" },
  { label: "Culture", style: "Culture", img: "/media/udaipur-jaipur.webp" },
];

export default async function PackagesPage() {
  const packages = await getPackages();
  const india = packages.filter((p) => p.region === "India").length;
  const jsonLd = {
    "@context": "https://schema.org",
    "@graph": [
      webPageJsonLd({ path: "/packages", name: pkgsTitle, description: pkgsDescription, type: "CollectionPage" }),
      itemListJsonLd({
        name: "Through Vacations Holiday & Tour Packages",
        items: packages.map((pkg) => ({
          name: `${pkg.title} (${pkg.durationLabel})`,
          path: `/packages/${pkg.slug}`,
          image: pkg.image,
          description: pkg.summary,
        })),
      }),
      breadcrumbListJsonLd([
        { name: "Home", path: "" },
        { name: "Tour Packages", path: "/packages" },
      ]),
    ],
  };
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: safeJsonLd(jsonLd) }} />
      <PageIntro compactTitle="Find your trip"
        eyebrow="Holidays"
        title="Find the trip that *fits*"
        aside={
          <ul className="no-scrollbar -mr-4 flex snap-x gap-2 overflow-x-auto pr-4 pb-1 sm:mx-0 sm:grid sm:grid-cols-5 sm:gap-3 sm:overflow-visible sm:px-0 sm:pb-0" aria-label="Start with a mood">
            {moods.map((m, i) => (
              <li key={m.label} className={i % 2 ? "w-24 shrink-0 snap-start sm:w-auto sm:translate-y-3" : "w-24 shrink-0 snap-start sm:w-auto"}>
                <Link href={`/packages?style=${m.style}`} className="group relative block aspect-[4/5] overflow-hidden rounded-xl sm:aspect-square lg:aspect-[3/5] sm:rounded-2xl">
                  <Image src={m.img} alt="" fill sizes="(min-width:1024px) 10vw, 112px" className="object-cover transition duration-700 group-hover:scale-110" />
                  <span className="absolute inset-0 bg-gradient-to-t from-black/75 to-transparent" />
                  <span className="absolute inset-x-1 bottom-2 text-center text-[0.6rem] leading-tight font-bold text-white uppercase sm:text-xs sm:tracking-wide lg:text-[0.62rem] lg:tracking-normal xl:text-xs">{m.label}</span>
                </Link>
              </li>
            ))}
          </ul>
        }
      >
        {packages.length} journeys, {india} across India and {packages.length - india} beyond. Every holiday is tailored, so use these as a starting point.
      </PageIntro>
      <div className="mx-auto max-w-7xl px-4 pb-8 sm:px-6">
        <RecentlyViewed className="mb-10" />
        <PackageBrowser packages={packages.map(slimPackageForListing)} />
      </div>
      <div className="hidden pb-12 lg:block">
        <LiveDestinationRail />
      </div>
    </>
  );
}
