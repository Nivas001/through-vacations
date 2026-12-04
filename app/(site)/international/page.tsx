import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { getPackages } from "@/lib/data/packages";
import { PackageBrowser } from "@/components/packages/package-browser";
import { PageIntro } from "@/components/layout/page-intro";
import { siteUrl } from "@/lib/site";

export const metadata: Metadata = {
  title: "International Tours — Overseas Holiday Packages (Solo, Couples & Family)",
  description:
    "Explore curated international tour packages from Through Vacations — Thailand, Maldives, Bali, Dubai, Singapore, Malaysia, Sri Lanka, and Vietnam.",
  alternates: { canonical: `${siteUrl}/international` },
};

const moods = [
  { label: "Solo", style: "Solo", img: "/media/malaysia.webp" },
  { label: "Couples", style: "Couples", img: "/media/maldives.webp" },
  { label: "Honeymoon", style: "Honeymoon", img: "/media/bali.webp" },
  { label: "Family", style: "Family", img: "/media/singapore.webp" },
  { label: "Beaches", style: "Beach", img: "/media/thailand.webp" },
];

export default async function InternationalPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const sp = await searchParams;
  const one = (k: string) => (Array.isArray(sp[k]) ? sp[k][0] : sp[k]) as string | undefined;
  const packages = await getPackages({ region: "International" });

  return (
    <>
      <PageIntro
        eyebrow="International tours · Overseas holidays"
        title="Beyond borders, *sorted*"
        aside={
          <ul className="no-scrollbar -mx-4 flex snap-x gap-2 overflow-x-auto px-4 pb-1 sm:mx-0 sm:grid sm:grid-cols-5 sm:gap-2.5 sm:overflow-visible sm:px-0 sm:pb-0" aria-label="Browse international by traveller or mood">
            {moods.map((m, i) => (
              <li key={m.label} className={i % 2 ? "w-24 shrink-0 snap-start sm:w-auto sm:translate-y-2.5" : "w-24 shrink-0 snap-start sm:w-auto"}>
                <Link href={`/international?style=${m.style}`} className="group relative block aspect-[4/5] overflow-hidden rounded-xl sm:aspect-[3/5] sm:rounded-2xl">
                  <Image src={m.img} alt="" fill sizes="(min-width:1024px) 10vw, 112px" className="object-cover transition duration-700 group-hover:scale-110" />
                  <span className="absolute inset-0 bg-gradient-to-t from-black/75 to-transparent" />
                  <span className="absolute inset-x-1 bottom-2 text-center text-[0.6rem] leading-tight font-bold text-white uppercase sm:text-[0.68rem]">{m.label}</span>
                </Link>
              </li>
            ))}
          </ul>
        }
      >
        {packages.length} international tour packages designed for Solo travellers, Couples, Honeymoons, Families, and Groups. Browse complete itineraries and inclusions, book your seats, and let our desk handle the rest over WhatsApp &amp; your Profile.
      </PageIntro>

      <div className="mx-auto max-w-7xl px-4 pb-16 sm:px-6">
        <PackageBrowser
          packages={packages}
          lockedRegion="International"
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
