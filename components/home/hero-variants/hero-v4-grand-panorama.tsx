"use client";
import Image from "next/image";
import Link from "next/link";
import { useEffect, useState } from "react";
import { useReducedMotion } from "motion/react";
import { ArrowUpRight, Compass, MessageCircle } from "lucide-react";
import { useContactLinks } from "@/lib/data/live";
import { cn } from "@/lib/utils";
import { InlineTripFinder } from "./inline-trip-finder";
import { formatHeroInr, type HeroVariantProps } from "./types";

/**
 * Version 4 — Grand Panorama
 * Typography-first centered luxury layout with serene breathing room, centered trip search,
 * and a wide 21:9 panoramic cinema showcase stage beneath.
 */
export function HeroV4GrandPanorama({
  slides,
  destinations,
  totalPackages,
  totalCountries,
}: HeroVariantProps) {
  const { settings, whatsapp } = useContactLinks();
  const [active, setActive] = useState(0);
  const [paused, setPaused] = useState(false);
  const reduce = useReducedMotion();

  useEffect(() => {
    if (paused || reduce || slides.length <= 1) return;
    const t = setTimeout(() => setActive((i) => (i + 1) % slides.length), 6500);
    return () => clearTimeout(t);
  }, [active, paused, reduce, slides.length]);

  const current = slides[active] ?? slides[0];
  if (!current) return null;
  const priceLabel = formatHeroInr(current.price);

  return (
    <section
      aria-label="Through Vacations — Travel Made Seamless"
      className="relative mx-auto max-w-7xl px-3.5 pt-6 pb-8 sm:px-6 sm:pt-10 lg:pt-12 lg:pb-12"
    >
      {/* Centered typographic centerpiece */}
      <div className="mx-auto max-w-3xl text-center">
        <p className="inline-flex items-center gap-2 rounded-full bg-secondary px-3.5 py-1 text-xs font-semibold text-brand">
          <Compass className="size-3.5" aria-hidden />
          {totalPackages} Domestic &amp; International Tours · {totalCountries} Countries
        </p>

        <h1 className="mt-4 font-display text-[2.45rem] leading-[1] font-extrabold tracking-[-0.038em] text-foreground sm:mt-5 sm:text-6xl lg:text-[4.85rem] lg:leading-[0.96]">
          Travel made{" "}
          <span className="font-serif font-normal text-brand italic">seamless</span>
        </h1>

        <p className="mx-auto mt-4 max-w-xl text-sm leading-relaxed text-muted-foreground sm:text-base lg:text-lg">
          {settings.intro}
        </p>

        <div className="mt-6 flex flex-wrap items-center justify-center gap-2.5">
          <Link
            href="/plan"
            className="inline-flex h-11 items-center gap-2 rounded-full bg-primary px-6 text-sm font-bold text-primary-foreground shadow-sm transition hover:bg-primary/90 sm:h-12 sm:px-7"
          >
            Start planning
            <ArrowUpRight className="size-4" aria-hidden />
          </Link>
          <a
            href={whatsapp()}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex h-11 items-center gap-2 rounded-full border border-border bg-card px-5 text-sm font-semibold text-foreground transition hover:border-primary/40 hover:bg-secondary/60 sm:h-12"
          >
            <MessageCircle className="size-4 text-brand" aria-hidden />
            WhatsApp desk
          </a>
        </div>
      </div>

      {/* Centered trip finder */}
      <div className="mx-auto mt-7 max-w-4xl lg:mt-9">
        <InlineTripFinder destinations={destinations} tone="light" />
      </div>

      {/* Wide panoramic cinema showcase */}
      <div
        className="relative mt-6 overflow-hidden rounded-[1.75rem] bg-[#070d26] shadow-[0_32px_90px_-42px_rgba(10,26,122,0.35)] sm:mt-8 sm:rounded-[2.25rem]"
        onMouseEnter={() => setPaused(true)}
        onMouseLeave={() => setPaused(false)}
      >
        <div className="relative aspect-[16/10] w-full sm:aspect-[16/8] lg:aspect-[21/9]">
          {slides.map((slide, idx) => (
            <div
              key={slide.slug}
              aria-hidden={idx !== active}
              className={cn(
                "absolute inset-0 transition-opacity duration-700 ease-out",
                idx === active ? "z-[1] opacity-100" : "z-0 opacity-0",
              )}
            >
              <Image
                src={slide.image}
                alt={slide.alt}
                fill
                priority={idx === 0}
                fetchPriority={idx === 0 ? "high" : "auto"}
                sizes="(max-width: 1280px) 100vw, 1280px"
                quality={88}
                className="object-cover"
              />
            </div>
          ))}
          <div
            aria-hidden
            className="pointer-events-none absolute inset-0 z-[2] bg-gradient-to-t from-black/80 via-black/15 to-transparent"
          />

          {/* Bottom panoramic info bar */}
          <div className="absolute inset-x-4 bottom-4 z-[3] flex flex-wrap items-end justify-between gap-4 text-white sm:inset-x-7 sm:bottom-6">
            <div>
              <p className="font-mono text-[0.7rem] font-medium tracking-wider text-sun">
                MAA → {current.code} · {current.nights} Nights · Best in {current.months}
              </p>
              <p className="mt-1 font-display text-2xl font-extrabold sm:text-3xl lg:text-4xl">
                {current.place}
              </p>
              {priceLabel && (
                <p className="mt-0.5 text-xs text-white/85 sm:text-sm">
                  Packages starting from <strong className="font-bold text-white">{priceLabel}</strong>
                </p>
              )}
            </div>

            <Link
              href={`/packages/${current.slug}`}
              className="inline-flex h-10 items-center gap-1.5 rounded-full bg-white px-5 text-xs font-bold text-[#070b24] transition hover:bg-sun sm:h-11 sm:text-sm"
            >
              Explore {current.place.split(",")[0]}
              <ArrowUpRight className="size-4" aria-hidden />
            </Link>
          </div>
        </div>

        {/* Clean destination pill bar beneath the panoramic frame */}
        <div
          role="tablist"
          aria-label="Panoramic destinations"
          className="flex items-center gap-1.5 overflow-x-auto border-t border-white/10 bg-[#080f2e] px-3 py-2.5 sm:justify-center sm:px-6"
        >
          {slides.map((slide, idx) => (
            <button
              key={slide.slug}
              type="button"
              role="tab"
              aria-selected={idx === active}
              onClick={() => setActive(idx)}
              className={cn(
                "shrink-0 rounded-full px-3.5 py-1.5 text-xs font-semibold transition",
                idx === active
                  ? "bg-white text-[#070b24]"
                  : "text-white/70 hover:bg-white/10 hover:text-white",
              )}
            >
              {slide.place.split(",")[0]}
            </button>
          ))}
        </div>
      </div>
    </section>
  );
}
