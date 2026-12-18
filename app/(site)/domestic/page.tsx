import type { Metadata } from "next";
import Image from "@/components/ui/loading-image";
import Link from "next/link";
import { getPackages, slimPackageForListing } from "@/lib/data/packages";
import { PackageBrowser } from "@/components/packages/package-browser";
import { PageIntro } from "@/components/layout/page-intro";
import { buildPageMetadata, breadcrumbListJsonLd, itemListJsonLd, safeJsonLd, webPageJsonLd } from "@/lib/seo";

const domTitle = "Domestic India & Pondicherry Tours";
const domDescription =
  "Book curated domestic India tour packages — Pondicherry, Kashmir, Ladakh, Andaman, Kerala, Coorg, Goa, Rajasthan & Shimla-Manali with Through Vacations.";

export const metadata: Metadata = buildPageMetadata({
  title: domTitle,
  description: domDescription,
  path: "/domestic",
  image: "/media/kashmir.webp",
  imageAlt: "Domestic India Tour Packages by Through Vacations",
});

const moods = [
  { label: "Solo", style: "Solo", img: "/media/ladakh.webp" },
  { label: "Couples", style: "Couples", img: "/media/kashmir.webp" },
  { label: "Family", style: "Family", img: "/media/munnar-alleppey.webp" },
  { label: "Beaches", style: "Beach", img: "/media/andaman.webp" },
  { label: "Culture", style: "Culture", img: "/media/udaipur-jaipur.webp" },
];

export default async function DomesticPage() {
  const packages = await getPackages({ region: "India" });
  const jsonLd = {
    "@context": "https://schema.org",
    "@graph": [
      webPageJsonLd({ path: "/domestic", name: domTitle, description: domDescription, type: "CollectionPage" }),
      itemListJsonLd({
        name: "Domestic India Tour Packages",
        items: packages.map((pkg) => ({
          name: `${pkg.title} (${pkg.durationLabel})`,
          path: `/packages/${pkg.slug}`,
          image: pkg.image,
          description: pkg.summary,
        })),
      }),
      breadcrumbListJsonLd([
        { name: "Home", path: "" },
        { name: "Domestic Tours", path: "/domestic" },
      ]),
    ],
  };

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: safeJsonLd(jsonLd) }} />
      <PageIntro compactTitle="Explore India"
        eyebrow="Domestic tours · Across India"
        title="India, planned *properly*"
        aside={
          <ul className="no-scrollbar -mr-4 flex snap-x gap-2 overflow-x-auto pr-4 pb-1 sm:mx-0 sm:grid sm:grid-cols-5 sm:gap-2.5 sm:overflow-visible sm:px-0 sm:pb-0" aria-label="Browse domestic by traveller or mood">
            {moods.map((m, i) => (
              <li key={m.label} className={i % 2 ? "w-24 shrink-0 snap-start sm:w-auto sm:translate-y-2.5" : "w-24 shrink-0 snap-start sm:w-auto"}>
                <Link href={`/domestic?style=${m.style}`} className="group relative block aspect-[4/5] overflow-hidden rounded-xl sm:aspect-square lg:aspect-[3/5] sm:rounded-2xl">
                  <Image src={m.img} alt="" fill sizes="(min-width:1024px) 10vw, 112px" className="object-cover transition duration-700 group-hover:scale-110" />
                  <span className="absolute inset-0 bg-gradient-to-t from-black/75 to-transparent" />
                  <span className="absolute inset-x-1 bottom-2 text-center text-[0.6rem] leading-tight font-bold text-white uppercase sm:text-[0.68rem]">{m.label}</span>
                </Link>
              </li>
            ))}
          </ul>
        }
      >
        {packages.length} Indian tour packages crafted for Solo travellers, Couples, Families, and Groups. Explore full itineraries, inclusions, and book your seats — then finalize everything with us on WhatsApp and track it live in your Profile.
      </PageIntro>

      <div className="mx-auto max-w-7xl px-4 pb-16 sm:px-6">
        <PackageBrowser packages={packages.map(slimPackageForListing)} lockedRegion="India" />
      </div>
    </>
  );
}
