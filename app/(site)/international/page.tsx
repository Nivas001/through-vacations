import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { getPackages, slimPackageForListing } from "@/lib/data/packages";
import { PackageBrowser } from "@/components/packages/package-browser";
import { PageIntro } from "@/components/layout/page-intro";
import { buildPageMetadata, breadcrumbListJsonLd, itemListJsonLd, safeJsonLd, webPageJsonLd } from "@/lib/seo";

const intTitle = "International Tour Packages from India";
const intDescription =
  "Book curated international holiday packages from Pondicherry & Chennai — Thailand, Maldives, Bali, Dubai, Singapore, Malaysia, Sri Lanka & Vietnam.";

export const metadata: Metadata = buildPageMetadata({
  title: intTitle,
  description: intDescription,
  path: "/international",
  image: "/media/bali.webp",
  imageAlt: "International Holiday Packages by Through Vacations",
});

export default async function InternationalPage() {
  const packages = await getPackages({ region: "International" });
  const hasBaliPackage = packages.some((pkg) => pkg.slug === "bali");
  const jsonLd = {
    "@context": "https://schema.org",
    "@graph": [
      webPageJsonLd({ path: "/international", name: intTitle, description: intDescription, type: "CollectionPage" }),
      itemListJsonLd({
        name: "International Tour Packages",
        items: packages.map((pkg) => ({
          name: `${pkg.title} (${pkg.durationLabel})`,
          path: `/packages/${pkg.slug}`,
          image: pkg.image,
          description: pkg.summary,
        })),
      }),
      breadcrumbListJsonLd([
        { name: "Home", path: "" },
        { name: "International Tours", path: "/international" },
      ]),
    ],
  };

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: safeJsonLd(jsonLd) }} />
      <PageIntro compactTitle="International trips"
        eyebrow="International tours · Overseas holidays"
        title="Beyond borders, *sorted*"
        aside={hasBaliPackage && (
          <Link
            href="/packages/bali"
            className="group mx-auto block w-full max-w-md rounded-[1.25rem] border border-[#e6dcc5] bg-[#fffbef] p-2 text-[#252b44] shadow-[0_16px_28px_-19px_#19254b70] outline-offset-4 focus-visible:outline-2 focus-visible:outline-brand motion-safe:transition-transform motion-safe:duration-300 motion-safe:hover:-translate-y-1 sm:p-2.5 lg:mr-2 lg:ml-auto lg:rotate-1"
          >
            <div className="relative aspect-[2.1] overflow-hidden rounded-xl bg-[#344a2d]">
              <Image
                src="/media/bali.webp"
                alt="Green rice terraces and palms in Bali"
                fill
                sizes="(max-width: 480px) calc(100vw - 50px), (min-width: 1024px) and (max-width: 1150px) 37vw, 428px"
                className="object-cover object-[50%_44%] motion-safe:transition-transform motion-safe:duration-500 motion-safe:group-hover:scale-[1.03]"
              />
            </div>
            <div className="flex min-h-11 items-center justify-between gap-2 px-1 pt-1.5 sm:px-1.5">
              <span className="text-xs font-semibold sm:text-sm">Ubud, Indonesia</span>
              <span className="inline-flex shrink-0 items-center gap-1.5 bg-sun py-1.5 pr-2.5 pl-2 text-xs font-bold text-sun-foreground [clip-path:polygon(0.5rem_0,100%_0,100%_100%,0.5rem_100%,0_50%)] sm:text-sm">
                <span className="ml-1 size-1.5 rounded-full bg-[#fffbef]" aria-hidden="true" />
                Explore Bali <ArrowUpRight className="size-3.5" aria-hidden="true" />
              </span>
            </div>
          </Link>
        )}
      >
        {packages.length} international tour packages designed for Solo travellers, Couples, Honeymoons, Families, and Groups. Browse complete itineraries and inclusions, book your seats, and let our desk handle the rest over WhatsApp &amp; your Profile.
      </PageIntro>

      <div className="mx-auto max-w-7xl px-4 pb-16 sm:px-6">
        <PackageBrowser packages={packages.map(slimPackageForListing)} lockedRegion="International" />
      </div>
    </>
  );
}
