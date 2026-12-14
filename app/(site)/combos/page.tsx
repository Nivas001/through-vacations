import type { Metadata } from "next";
import Image from "@/components/ui/loading-image";
import Link from "next/link";
import { getPackages, slimPackageForListing } from "@/lib/data/packages";
import { PackageBrowser } from "@/components/packages/package-browser";
import { PageIntro } from "@/components/layout/page-intro";
import { COMPANY, siteUrl } from "@/lib/site";

export const metadata: Metadata = {
  title: "Combo Tour Packages — Multi-City Domestic & International Holidays",
  description:
    "Explore multi-destination combo tour packages from Through Vacations — Singapore & Malaysia, Bangkok–Pattaya–Phuket, Dubai & Abu Dhabi, Vietnam combos, Munnar & Alleppey, Mysore & Coorg, Shillong–Cherrapunji–Dawki, and Rishikesh–Mussoorie.",
  alternates: { canonical: `${siteUrl}/combos` },
  openGraph: {
    title: "Combo Tour Packages | Through Vacations",
    description:
      "Multi-city India & international combo packages with transparent Couple, Family, Group & Solo pricing and private transfers.",
    url: `${siteUrl}/combos`,
    type: "website",
  },
};

const highlights = [
  { label: "India Combos", href: "/combos?region=India", img: "/media/shillong-dawki.webp" },
  { label: "Overseas", href: "/combos?region=International", img: "/media/singapore.webp" },
  { label: "Vietnam", href: "/combos?q=Vietnam", img: "/media/da-nang-hoi-an.webp" },
  { label: "UAE Twins", href: "/combos?q=Dubai", img: "/media/dubai-abu-dhabi.webp" },
  { label: "Hills & Lakes", href: "/combos?q=Munnar", img: "/media/munnar-alleppey.webp" },
];

export default async function CombosPage() {
  const packages = await getPackages({ comboOnly: true });

  const jsonLd = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "CollectionPage",
        "@id": `${siteUrl}/combos#webpage`,
        url: `${siteUrl}/combos`,
        name: "Combo Tour Packages — Multi-City India & International Holidays",
        description:
          "Curated multi-destination combo tour packages across India and overseas with tiered Couple, Family, Group, and Solo pricing.",
        isPartOf: { "@id": `${siteUrl}/#website` },
        provider: { "@type": "TravelAgency", name: COMPANY.brand, url: siteUrl },
        numberOfItems: packages.length,
      },
      {
        "@type": "BreadcrumbList",
        itemListElement: [
          { "@type": "ListItem", position: 1, name: "Home", item: siteUrl },
          { "@type": "ListItem", position: 2, name: "Packages", item: `${siteUrl}/packages` },
          { "@type": "ListItem", position: 3, name: "Combo Packages", item: `${siteUrl}/combos` },
        ],
      },
    ],
  };

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />
      <PageIntro compactTitle="Multi-stop trips"
        eyebrow="Multi-destination combos · India & Abroad"
        title="Two worlds, *one smooth route*"
        aside={
          <ul
            className="no-scrollbar -mr-4 flex snap-x gap-2 overflow-x-auto pr-4 pb-1 sm:mx-0 sm:grid sm:grid-cols-5 sm:gap-2.5 sm:overflow-visible sm:px-0 sm:pb-0"
            aria-label="Browse combo collections"
          >
            {highlights.map((m, i) => (
              <li
                key={m.label}
                className={
                  i % 2
                    ? "w-24 shrink-0 snap-start sm:w-auto sm:translate-y-2.5"
                    : "w-24 shrink-0 snap-start sm:w-auto"
                }
              >
                <Link
                  href={m.href}
                  className="group relative block aspect-[4/5] overflow-hidden rounded-xl sm:aspect-square lg:aspect-[3/5] sm:rounded-2xl"
                >
                  <Image
                    src={m.img}
                    alt=""
                    fill
                    sizes="(min-width:1024px) 10vw, 112px"
                    className="object-cover transition duration-700 group-hover:scale-110"
                  />
                  <span className="absolute inset-0 bg-gradient-to-t from-black/75 to-transparent" />
                  <span className="absolute inset-x-1 bottom-2 text-center text-[0.6rem] leading-tight font-bold text-white uppercase sm:text-[0.68rem]">
                    {m.label}
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        }
      >
        {packages.length} multi-city combo holidays across India, Southeast Asia, and the UAE — with linked transfers, split hotel stays, and transparent Couple, Family, Group, and Solo pricing tiers.
      </PageIntro>

      <div className="mx-auto max-w-7xl px-4 pb-16 sm:px-6">
        <PackageBrowser packages={packages.map(slimPackageForListing)} lockedCombo />
      </div>
    </>
  );
}
