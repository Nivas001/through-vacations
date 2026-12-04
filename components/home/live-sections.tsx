"use client";
// Homepage sections that follow the travel desk: featured holidays, the journal and the trip rail.
import Image from "next/image";
import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { Reveal } from "@/components/fx/reveal";
import { PackageCard } from "@/components/packages/package-card";
import { DestinationRail } from "@/components/home/destination-rail";
import { useLivePackages, useLiveStories } from "@/lib/data/live";
import { monthName } from "@/lib/site";

/** Order the published homepage picks; anything else the desk features follows. */
const preferred = ["kashmir", "phuket-krabi", "maldives", "andaman", "munnar-alleppey", "bali"];
const rank = (slug: string) => (preferred.includes(slug) ? preferred.indexOf(slug) : preferred.length);

export function FeaturedHolidays() {
  const list = useLivePackages()
    .filter((p) => p.featured)
    .sort((a, b) => rank(a.slug) - rank(b.slug))
    .slice(0, 6);
  return (
    <div className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
      {list.map((p, i) => (
        <Reveal key={p.id} delay={(i % 3) * 90}><PackageCard pkg={p} priority={i < 3} /></Reveal>
      ))}
    </div>
  );
}

export function RegionTeaser({ region }: { region: "India" | "International" }) {
  const list = useLivePackages()
    .filter((p) => p.region === region)
    .sort((a, b) => Number(b.featured) - Number(a.featured) || rank(a.slug) - rank(b.slug))
    .slice(0, 3);
  return (
    <div className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
      {list.map((p, i) => (
        <Reveal key={p.id} delay={i * 90}><PackageCard pkg={p} /></Reveal>
      ))}
    </div>
  );
}

export function JournalTeaser() {
  const stories = useLiveStories().slice(0, 3);
  return (
    <div className="mt-10 grid gap-5 md:grid-cols-3">
      {stories.map((j) => (
        <Link key={j.slug} href={`/journal/${j.slug}`} className="group card-lift block rounded-[1.5rem] border bg-card p-2">
          <div className="relative aspect-[4/5] overflow-hidden rounded-[1.1rem] bg-secondary">
            <Image src={j.image} alt="" fill sizes="(min-width:768px) 33vw, 100vw" className="object-cover transition duration-700 group-hover:scale-105" />
          </div>
          <div className="p-4">
            <p className="text-xs font-bold tracking-[0.2em] text-brand uppercase">{j.kicker}</p>
            <p className="mt-1 flex items-start justify-between gap-2 font-display text-2xl leading-tight font-extrabold">{j.title}<ArrowUpRight className="mt-1 size-5 shrink-0 text-brand" /></p>
          </div>
        </Link>
      ))}
    </div>
  );
}

export function LiveDestinationRail() {
  const trips = useLivePackages().map((p) => ({ slug: p.slug, title: p.title, destination: p.destination, region: p.region, image: p.image, nights: p.nights, months: p.bestMonths.slice(0, 3).map((m) => monthName(m).slice(0, 3)).join(", ") }));
  return <DestinationRail trips={trips} />;
}
