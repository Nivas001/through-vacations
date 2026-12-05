"use client";

import Image from "@/components/ui/loading-image";
import Link from "next/link";
import { useState } from "react";
import { ArrowUpRight, MapPin } from "lucide-react";
import { useLiveGallery } from "@/lib/data/live";
import { cn } from "@/lib/utils";

type GalleryItem = {
  slug: string;
  title: string;
  tagline: string;
  region: string;
  image: string;
  durationLabel: string;
};

const filters = ["All", "India", "International", "Moments"] as const;

export function GalleryGrid({ items }: { items: GalleryItem[] }) {
  const [region, setRegion] = useState<(typeof filters)[number]>("All");
  const d1Photos = useLiveGallery();
  const merged: GalleryItem[] = [
    ...d1Photos.map((p) => ({
      slug: "",
      title: p.title || p.location || "Through Vacations",
      tagline: p.location,
      region: p.category === "Domestic" ? "India" : p.category === "International" ? "International" : "Moments",
      image: p.src,
      durationLabel: p.category,
    })),
    ...items,
  ];
  const visible = region === "All" ? merged : merged.filter((item) => item.region === region);

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex flex-wrap gap-2" role="tablist" aria-label="Filter gallery by region">
          {filters.map((f) => (
            <button
              key={f}
              type="button"
              role="tab"
              aria-selected={region === f}
              onClick={() => setRegion(f)}
              className={cn(
                "min-h-10 rounded-full px-5 text-xs font-extrabold tracking-wide uppercase transition",
                region === f ? "bg-primary text-primary-foreground shadow-sm" : "border bg-card hover:border-primary/40",
              )}
            >
              {f}
            </button>
          ))}
        </div>
        <p className="text-xs font-semibold text-muted-foreground">{visible.length} destinations</p>
      </div>

      <div className="grid grid-cols-2 gap-2.5 sm:gap-5 lg:grid-cols-3">
        {visible.map((p, idx) => {
          const href = p.slug ? `/packages/${p.slug}` : "/upcoming";
          return (
            <Link key={`${p.slug || p.image}-${idx}`} href={href} className="group relative aspect-[4/3] overflow-hidden rounded-2xl border bg-muted transition hover:-translate-y-1 hover:shadow-lg sm:rounded-3xl">
            <Image
              src={p.image}
              alt={p.title}
              fill
              sizes="(min-width:1024px) 33vw, 50vw"
              className="object-cover transition duration-700 group-hover:scale-105"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-slate-950/85 via-slate-950/20 to-transparent" />
            <span className="absolute top-2.5 left-2.5 inline-flex items-center gap-1 rounded-md border border-white/30 bg-slate-950/75 px-2 py-0.5 text-[10px] font-bold text-white backdrop-blur-sm sm:top-4 sm:left-4 sm:px-2.5 sm:py-1 sm:text-[11px]">
              <MapPin className="size-2.5 text-sun sm:size-3" /> {p.region}
            </span>
            <div className="absolute inset-x-0 bottom-0 flex items-end justify-between gap-2 p-2.5 text-white sm:gap-3 sm:p-5">
              <div className="min-w-0">
                <p className="text-[10px] font-semibold text-white/75 sm:text-xs">{p.durationLabel}</p>
                <h2 className="mt-0.5 line-clamp-1 font-display text-sm leading-tight font-extrabold sm:line-clamp-none sm:text-2xl">{p.title}</h2>
                <p className="mt-1 hidden line-clamp-1 text-xs text-white/80 sm:block">{p.tagline}</p>
              </div>
              <span className="grid size-7 shrink-0 place-items-center rounded-full bg-white/15 backdrop-blur transition group-hover:bg-sun group-hover:text-sun-foreground sm:size-10">
                <ArrowUpRight className="size-3.5 sm:size-4" />
              </span>
            </div>
          </Link>
          );
        })}
      </div>
    </div>
  );
}
