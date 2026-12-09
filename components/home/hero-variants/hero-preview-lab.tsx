"use client";
import Link from "next/link";
import { useState } from "react";
import { ArrowLeft, ArrowRight, CheckCircle2, Eye, ShieldCheck } from "lucide-react";
import { Marquee } from "@/components/fx/marquee";
import { cn } from "@/lib/utils";
import { HeroV1EditorialSplit } from "./hero-v1-editorial-split";
import { HeroV2CinematicAtlas } from "./hero-v2-cinematic-atlas";
import { HeroV3BentoMosaic } from "./hero-v3-bento-mosaic";
import { HeroV4GrandPanorama } from "./hero-v4-grand-panorama";
import { HeroV5DepartureLounge } from "./hero-v5-departure-lounge";
import { HERO_VARIANT_META, type HeroVariantId, type HeroVariantSlide } from "./types";

type Props = {
  slides: HeroVariantSlide[];
  destinations: string[];
  marqueeItems: { name: string; slug: string }[];
  totalPackages: number;
  totalCountries: number;
};

export function HeroPreviewLab({
  slides,
  destinations,
  marqueeItems,
  totalPackages,
  totalCountries,
}: Props) {
  const [selected, setSelected] = useState<HeroVariantId>("v1");
  const [showSeo, setShowSeo] = useState(false);

  const currentIdx = HERO_VARIANT_META.findIndex((m) => m.id === selected);
  const meta = HERO_VARIANT_META[currentIdx] ?? HERO_VARIANT_META[0];

  const step = (delta: number) => {
    const next = (currentIdx + delta + HERO_VARIANT_META.length) % HERO_VARIANT_META.length;
    setSelected(HERO_VARIANT_META[next].id);
  };

  const heroProps = {
    slides,
    destinations,
    totalPackages,
    totalCountries,
    bleedHeader: false,
  };

  return (
    <div className="pb-28">
      {/* Compact top preview context bar */}
      <div className="mx-auto max-w-7xl px-3.5 pt-3 sm:px-6">
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-border/80 bg-card/85 px-4 py-2.5 text-xs backdrop-blur-md">
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-primary/10 px-2.5 py-0.5 font-bold text-brand">
              <Eye className="size-3.5" aria-hidden />
              Hero Preview Lab
            </span>
            <span className="font-semibold text-foreground">
              Version {meta.number} of 5 — {meta.name}
            </span>
            <span className="hidden text-muted-foreground md:inline">· {meta.vibe}</span>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setShowSeo((s) => !s)}
              className={cn(
                "inline-flex items-center gap-1.5 rounded-full border px-3 py-1 font-semibold transition",
                showSeo
                  ? "border-emerald-500/40 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300"
                  : "border-border bg-background text-foreground hover:border-primary/40",
              )}
            >
              <ShieldCheck className="size-3.5 text-emerald-600 dark:text-emerald-400" aria-hidden />
              SEO Pass Checklist
            </button>
            <Link
              href="/"
              className="inline-flex items-center gap-1 rounded-full border border-border bg-background px-3 py-1 font-semibold text-muted-foreground transition hover:text-foreground"
            >
              Current Live Hero
            </Link>
          </div>
        </div>

        {/* Expandable SEO audit strip for the active hero */}
        {showSeo && (
          <div className="mt-2 rounded-2xl border border-emerald-500/30 bg-emerald-500/[0.06] p-4 text-xs sm:text-sm">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="font-display font-bold text-foreground">
                Version {meta.number} ({meta.name}) — SEO &amp; Core Web Vitals Readiness
              </p>
              <span className="rounded-full bg-emerald-600 px-2.5 py-0.5 text-[0.68rem] font-bold text-white">
                SEO Ready
              </span>
            </div>
            <ul className="mt-2.5 grid gap-2 sm:grid-cols-2">
              {meta.seoHighlights.map((item) => (
                <li key={item} className="flex items-start gap-2 text-muted-foreground">
                  <CheckCircle2 className="mt-0.5 size-4 shrink-0 text-emerald-600 dark:text-emerald-400" aria-hidden />
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>

      {/* Active Hero rendered at full real-world scale */}
      {selected === "v1" && <HeroV1EditorialSplit {...heroProps} />}
      {selected === "v2" && <HeroV2CinematicAtlas {...heroProps} />}
      {selected === "v3" && <HeroV3BentoMosaic {...heroProps} />}
      {selected === "v4" && <HeroV4GrandPanorama {...heroProps} />}
      {selected === "v5" && <HeroV5DepartureLounge {...heroProps} />}

      {/* Real homepage Marquee below so the transition into the page is visible */}
      <Marquee items={marqueeItems} />

      {/* Floating bottom version switcher dock */}
      <div className="pointer-events-none fixed inset-x-0 bottom-4 z-50 flex justify-center px-3">
        <div className="pointer-events-auto flex max-w-full items-center gap-1.5 overflow-x-auto rounded-full border border-border/80 bg-card/95 p-1.5 shadow-[0_20px_50px_-15px_rgba(7,11,36,0.35)] backdrop-blur-xl">
          <button
            type="button"
            onClick={() => step(-1)}
            aria-label="Previous hero version"
            className="grid size-9 shrink-0 place-items-center rounded-full border border-border/80 bg-background text-foreground transition hover:bg-secondary"
          >
            <ArrowLeft className="size-4" aria-hidden />
          </button>

          {HERO_VARIANT_META.map((item) => {
            const active = item.id === selected;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setSelected(item.id)}
                className={cn(
                  "flex shrink-0 items-center gap-1.5 rounded-full px-3.5 py-2 text-xs font-bold transition",
                  active
                    ? "bg-primary text-primary-foreground shadow-sm"
                    : "text-muted-foreground hover:bg-secondary hover:text-foreground",
                )}
              >
                <span
                  className={cn(
                    "grid size-5 place-items-center rounded-full text-[0.68rem] font-extrabold",
                    active ? "bg-white/20 text-white" : "bg-secondary text-brand",
                  )}
                >
                  {item.number}
                </span>
                <span className="hidden sm:inline">{item.name}</span>
              </button>
            );
          })}

          <button
            type="button"
            onClick={() => step(1)}
            aria-label="Next hero version"
            className="grid size-9 shrink-0 place-items-center rounded-full border border-border/80 bg-background text-foreground transition hover:bg-secondary"
          >
            <ArrowRight className="size-4" aria-hidden />
          </button>
        </div>
      </div>
    </div>
  );
}
