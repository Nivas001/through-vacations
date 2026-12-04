import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { getPackages } from "@/lib/data/packages";
import { PackageBrowser } from "@/components/packages/package-browser";
import { PageIntro } from "@/components/layout/page-intro";
import { siteUrl } from "@/lib/site";

export const metadata: Metadata = {
  title: "Domestic Tours — India Holiday Packages (Solo, Couples & Family)",
  description:
    "Explore curated domestic Indian tour packages from Through Vacations — Kashmir, Ladakh, Andaman, Kerala, Coorg, Goa, Rajasthan, Shimla-Manali, and Puducherry.",
  alternates: { canonical: `${siteUrl}/domestic` },
};

const moods = [
  { label: "Solo", style: "Solo", img: "/media/ladakh.webp" },
  { label: "Couples", style: "Couples", img: "/media/kashmir.webp" },
  { label: "Family", style: "Family", img: "/media/munnar-alleppey.webp" },
  { label: "Beaches", style: "Beach", img: "/media/andaman.webp" },
  { label: "Culture", style: "Culture", img: "/media/udaipur-jaipur.webp" },
];

export default async function DomesticPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const sp = await searchParams;
  const one = (k: string) => (Array.isArray(sp[k]) ? sp[k][0] : sp[k]) as string | undefined;
  const packages = await getPackages({ region: "India" });

  return (
    <>
      <PageIntro
        eyebrow="Domestic tours · Across India"
        title="India, planned *properly*"
        aside={
          <ul className="no-scrollbar -mx-4 flex snap-x gap-2 overflow-x-auto px-4 pb-1 sm:mx-0 sm:grid sm:grid-cols-5 sm:gap-2.5 sm:overflow-visible sm:px-0 sm:pb-0" aria-label="Browse domestic by traveller or mood">
            {moods.map((m, i) => (
              <li key={m.label} className={i % 2 ? "w-24 shrink-0 snap-start sm:w-auto sm:translate-y-2.5" : "w-24 shrink-0 snap-start sm:w-auto"}>
                <Link href={`/domestic?style=${m.style}`} className="group relative block aspect-[4/5] overflow-hidden rounded-xl sm:aspect-[3/5] sm:rounded-2xl">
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
        <PackageBrowser
          packages={packages}
          lockedRegion="India"
          initial={{
            q: one("q") ?? "",
            style: (one("style") as never) ?? "",
            maxNights: Number(one("maxNights")) || 0,
            maxPrice: Number(one("maxPrice")) || 0,
            month: Number(one("month")) || 0,
          }}
        />
      </div>
    </>
  );
}
