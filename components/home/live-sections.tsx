"use client";
// Homepage sections that follow the travel desk: featured holidays, the journal and the trip rail.
import Image from "@/components/ui/loading-image";
import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { PackageCard } from "@/components/packages/package-card";
import { DestinationRail } from "@/components/home/destination-rail";
import { GlareCard } from "@/components/fx/glare-card";
import { SwipeRail } from "@/components/ui/swipe-rail";
import { useLivePackages, useLiveStories } from "@/lib/data/live";
import { packages as catalogue } from "@/lib/mock/packages";
import { monthName } from "@/lib/site";

/** Order the published homepage picks; anything else the desk features follows. */
const preferred = [
  "pondicherry",
  "ooty",
  "andaman",
  "goa",
  "lakshadweep",
  "alleppey-houseboat",
  "manali",
  "munnar",
  "coorg",
  "chikkamagaluru",
  "kodaikanal",
  "bali",
  "dubai",
  "maldives",
  "phu-quoc",
  "sri-lanka",
  "bangkok-pattaya",
  "malaysia",
  "kashmir",
  "phuket-krabi",
  "singapore-malaysia",
  "bangkok-pattaya-phuket",
  "da-nang-hoi-an",
  "hanoi-ha-long-bay",
  "dubai-abu-dhabi",
  "kuala-lumpur-langkawi",
  "munnar-alleppey",
  "mysore-coorg",
  "shillong-cherrapunji-dawki",
  "rishikesh-mussoorie-dehradun",
  "kodaikanal-munnar",
];
const shipped = new Set(catalogue.map((p) => p.slug));
/** Holidays the team adds themselves lead the rail; otherwise twelve older ones would always hide them. */
const rank = (slug: string) => (!shipped.has(slug) ? -1 : preferred.includes(slug) ? preferred.indexOf(slug) : preferred.length);

export function FeaturedHolidays() {
  const list = useLivePackages()
    .filter((p) => p.featured)
    .sort((a, b) => rank(a.slug) - rank(b.slug))
    .slice(0, 12);
  return (
    <SwipeRail label="Featured holidays" className="mt-4 sm:mt-6 lg:mt-8" hint="Swipe holidays">
      {list.map((p, i) => (
        <div
          key={p.id}
          data-sr-skip=""
          className="w-[74vw] max-w-[265px] shrink-0 snap-start sm:w-[calc((100%_-_1rem)/2)] sm:max-w-none md:w-[calc((100%_-_2rem)/3)] lg:w-[calc((100%_-_3rem)/4)]"
        >
          <PackageCard pkg={p} priority={i < 3} />
        </div>
      ))}
    </SwipeRail>
  );
}

export function RegionTeaser({ region }: { region: "India" | "International" }) {
  const list = useLivePackages()
    .filter((p) => p.region === region)
    .sort((a, b) => Number(b.featured) - Number(a.featured) || rank(a.slug) - rank(b.slug))
    .slice(0, 12);
  return (
    <SwipeRail
      label={region === "India" ? "Domestic tour packages" : "International tour packages"}
      className="mt-4 sm:mt-6 lg:mt-8"
      hint="Swipe left or right"
    >
      {list.map((p) => (
        <div
          key={p.id}
          data-sr-skip=""
          className="w-[74vw] max-w-[265px] shrink-0 snap-start sm:w-[calc((100%_-_1rem)/2)] sm:max-w-none md:w-[calc((100%_-_2rem)/3)] lg:w-[calc((100%_-_3rem)/4)]"
        >
          <PackageCard pkg={p} />
        </div>
      ))}
    </SwipeRail>
  );
}

export function ComboTeaser() {
  const list = useLivePackages()
    .filter((p) => p.isCombo)
    .sort((a, b) => Number(b.featured) - Number(a.featured) || rank(a.slug) - rank(b.slug))
    .slice(0, 12);
  return (
    <SwipeRail
      label="Multi-destination combo packages"
      className="mt-4 sm:mt-6 lg:mt-8"
      hint="Swipe combo packages"
    >
      {list.map((p) => (
        <div
          key={p.id}
          data-sr-skip=""
          className="w-[74vw] max-w-[265px] shrink-0 snap-start sm:w-[calc((100%_-_1rem)/2)] sm:max-w-none md:w-[calc((100%_-_2rem)/3)] lg:w-[calc((100%_-_3rem)/4)]"
        >
          <PackageCard pkg={p} />
        </div>
      ))}
    </SwipeRail>
  );
}

export function JournalTeaser() {
  const stories = useLiveStories().slice(0, 4);
  return (
    <SwipeRail
      label="Journal stories"
      className="mt-4 sm:mt-6 lg:mt-8"
      hint="Swipe stories"
      desktopGridClassName="lg:grid lg:gap-5 lg:overflow-visible lg:grid-cols-4"
    >
      {stories.map((j) => (
        <GlareCard key={j.slug} radiusClass="rounded-[1.25rem]" className="w-[66vw] max-w-[245px] shrink-0 snap-start lg:w-auto lg:max-w-none">
          <Link
            href={`/journal/${j.slug}`}
            className="group card-lift block h-full rounded-[1.25rem] border bg-card p-1.5 sm:p-2"
          >
            <div className="relative aspect-[16/10] overflow-hidden rounded-[0.95rem] bg-secondary">
              <Image src={j.image} alt="" fill sizes="(min-width:1024px) 25vw, (min-width:768px) 33vw, 72vw" className="object-cover transition duration-700 group-hover:scale-105" />
            </div>
            <div className="p-3 sm:p-3.5">
              <p className="text-[0.65rem] font-bold tracking-[0.18em] text-brand uppercase">{j.kicker}</p>
              <p className="mt-1 flex items-start justify-between gap-2 font-display text-base leading-snug font-extrabold sm:text-lg">
                <span className="line-clamp-2">{j.title}</span>
                <ArrowUpRight className="mt-0.5 size-4 shrink-0 text-brand" />
              </p>
            </div>
          </Link>
        </GlareCard>
      ))}
    </SwipeRail>
  );
}

export function LiveDestinationRail() {
  const trips = useLivePackages().map((p) => ({ slug: p.slug, title: p.title, destination: p.destination, region: p.region, image: p.image, nights: p.nights, months: p.bestMonths.slice(0, 3).map((m) => monthName(m).slice(0, 3)).join(", ") }));
  return <DestinationRail trips={trips} />;
}
