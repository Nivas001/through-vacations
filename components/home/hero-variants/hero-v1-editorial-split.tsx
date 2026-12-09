"use client";
import Image from "next/image";
import Link from "next/link";
import { useEffect, useState } from "react";
import { useReducedMotion } from "motion/react";
import { ArrowUpRight, CalendarRange, MapPin, MessageCircle, ShieldCheck } from "lucide-react";
import { useContactLinks } from "@/lib/data/live";
import { cn } from "@/lib/utils";
import { InlineTripFinder } from "./inline-trip-finder";
import { formatHeroInr, type HeroVariantProps } from "./types";

/**
 * Version 1 — Editorial Split
 * Clean architectural light/dark paper canvas with editorial serif+display headline on the left,
 * true-color curved destination portrait on the right, and an anchored trip-finder bar.
 */
export function HeroV1EditorialSplit({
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
      aria-label="Through Vacations — Custom Domestic & International Holidays"
      className="relative mx-auto max-w-7xl px-3.5 pt-4 pb-6 sm:px-6 sm:pt-6 lg:pt-8 lg:pb-10"
    >
      <div className="relative overflow-hidden rounded-[1.75rem] border border-border/80 bg-card shadow-[0_28px_80px_-40px_rgba(10,26,122,0.22)] sm:rounded-[2.25rem]">
        <div className="grid items-stretch lg:grid-cols-[1.08fr_0.92fr]">
          {/* Left editorial column */}
          <div className="flex flex-col justify-between p-5 sm:p-8 lg:p-12">
            <div>
              <div className="flex flex-wrap items-center gap-2 text-xs font-medium text-muted-foreground">
                <span className="inline-flex items-center gap-1.5 rounded-full bg-secondary px-3 py-1 font-semibold text-brand">
                  <MapPin className="size-3.5" aria-hidden />
                  Puducherry, India
                </span>
                <span>{totalPackages}+ curated tours across {totalCountries} countries</span>
              </div>

              <h1 className="mt-5 font-display text-[2.25rem] leading-[1.02] font-extrabold tracking-[-0.035em] text-foreground sm:text-5xl lg:mt-7 lg:text-[4.15rem] lg:leading-[0.98]">
                Holidays crafted around{" "}
                <span className="font-serif font-normal italic">how you travel</span>
              </h1>

              <p className="mt-4 max-w-lg text-sm leading-relaxed text-muted-foreground sm:text-base lg:mt-5 lg:text-[1.05rem]">
                {settings.intro}
              </p>

              <div className="mt-6 flex flex-wrap items-center gap-2.5 lg:mt-8">
                <Link
                  href="/plan"
                  className="inline-flex h-11 items-center gap-2 rounded-full bg-primary px-6 text-sm font-bold text-primary-foreground shadow-sm transition hover:bg-primary/90 sm:h-12 sm:px-7"
                >
                  Plan a custom trip
                  <ArrowUpRight className="size-4" aria-hidden />
                </Link>
                <a
                  href={whatsapp()}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex h-11 items-center gap-2 rounded-full border border-border bg-background px-5 text-sm font-semibold text-foreground transition hover:border-primary/40 hover:bg-secondary/60 sm:h-12"
                >
                  <MessageCircle className="size-4 text-brand" aria-hidden />
                  WhatsApp desk
                </a>
                <Link
                  href="/upcoming"
                  className="inline-flex h-11 items-center gap-1.5 rounded-full px-3.5 text-sm font-semibold text-brand transition hover:bg-secondary/70 sm:h-12"
                >
                  <CalendarRange className="size-4" aria-hidden />
                  Stranger trips
                </Link>
              </div>
            </div>

            {/* Bottom editorial credentials & direct pillar links */}
            <div className="mt-8 border-t border-border/70 pt-5">
              <div className="flex flex-wrap items-center justify-between gap-3 text-xs text-muted-foreground">
                <span className="inline-flex items-center gap-1.5 font-medium text-foreground">
                  <ShieldCheck className="size-4 text-brand" aria-hidden />
                  50% advance to confirm · Verified Puducherry LLP
                </span>
                <nav aria-label="Popular holiday categories" className="flex flex-wrap items-center gap-x-4 gap-y-1 font-semibold">
                  <Link href="/domestic" className="text-foreground transition hover:text-brand">
                    India Tours
                  </Link>
                  <Link href="/international" className="text-foreground transition hover:text-brand">
                    International
                  </Link>
                  <Link href="/couples" className="text-foreground transition hover:text-brand">
                    Honeymoons
                  </Link>
                </nav>
              </div>
            </div>
          </div>

          {/* Right full-bleed destination frame */}
          <div
            className="relative min-h-[21rem] overflow-hidden bg-[#081238] sm:min-h-[26rem] lg:min-h-[34rem]"
            onMouseEnter={() => setPaused(true)}
            onMouseLeave={() => setPaused(false)}
          >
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
                  sizes="(max-width: 1024px) 100vw, 46vw"
                  quality={86}
                  className="object-cover"
                />
              </div>
            ))}

            {/* Subtle bottom legibility gradient only — keeps sky & water in true vibrant color */}
            <div
              aria-hidden
              className="pointer-events-none absolute inset-x-0 bottom-0 z-[2] h-3/5 bg-gradient-to-t from-black/80 via-black/30 to-transparent"
            />

            {/* Top-right destination switcher pills */}
            <div
              role="tablist"
              aria-label="Featured destinations"
              className="absolute top-4 right-4 left-4 z-[3] flex flex-wrap justify-end gap-1.5"
            >
              {slides.slice(0, 5).map((slide, idx) => (
                <button
                  key={slide.slug}
                  type="button"
                  role="tab"
                  aria-selected={idx === active}
                  onClick={() => setActive(idx)}
                  className={cn(
                    "rounded-full px-3 py-1 text-xs font-semibold backdrop-blur-md transition",
                    idx === active
                      ? "bg-white text-[#070b24] shadow-sm"
                      : "bg-black/35 text-white/90 hover:bg-black/55",
                  )}
                >
                  {slide.place.split(",")[0]}
                </button>
              ))}
            </div>

            {/* Bottom destination info card */}
            <div className="absolute inset-x-4 bottom-4 z-[3] flex items-end justify-between gap-3 rounded-2xl border border-white/15 bg-black/35 p-4 text-white backdrop-blur-md sm:inset-x-6 sm:bottom-6">
              <div className="min-w-0">
                <p className="font-mono text-[0.68rem] font-medium tracking-wider text-sun">
                  MAA → {current.code} · {current.nights} Nights · Best {current.months}
                </p>
                <p className="mt-1 truncate font-display text-xl font-extrabold sm:text-2xl">
                  {current.place}
                </p>
                {priceLabel && (
                  <p className="mt-0.5 text-xs text-white/85">
                    Starting from <strong className="font-bold text-white">{priceLabel}</strong> / person
                  </p>
                )}
              </div>
              <Link
                href={`/packages/${current.slug}`}
                className="inline-flex h-10 shrink-0 items-center gap-1.5 rounded-full bg-white px-4 text-xs font-bold text-[#070b24] transition hover:bg-sun"
              >
                Explore
                <ArrowUpRight className="size-3.5" aria-hidden />
              </Link>
            </div>
          </div>
        </div>
      </div>

      {/* Anchored Search Bar */}
      <div className="relative z-10 mx-auto -mt-5 max-w-5xl px-2 sm:-mt-6 sm:px-6">
        <InlineTripFinder destinations={destinations} tone="light" />
      </div>
    </section>
  );
}
