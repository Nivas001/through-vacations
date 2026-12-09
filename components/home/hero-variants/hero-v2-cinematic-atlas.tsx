"use client";
import Image from "next/image";
import Link from "next/link";
import { useEffect, useState } from "react";
import { useReducedMotion } from "motion/react";
import { ArrowUpRight, Heart, MessageCircle, Plane } from "lucide-react";
import { HeroSearch } from "@/components/home/hero-search";
import { useContactLinks } from "@/lib/data/live";
import { cn } from "@/lib/utils";
import { formatHeroInr, type HeroVariantProps } from "./types";

/**
 * Version 2 — Cinematic Widescreen Atlas
 * Full-bleed true-color photography (no muddy blue tint) with a clean bottom-left reading scrim,
 * interactive thumbnail filmstrip dock, and Liquid Glass trip search bar.
 */
export function HeroV2CinematicAtlas({
  slides,
  destinations,
  bleedHeader = false,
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
      aria-label="Through Vacations — True-Color Destination Showcase"
      className={cn(
        "relative isolate mx-2 overflow-hidden rounded-[1.5rem] bg-[#060c24] text-white sm:mx-4 sm:rounded-[2rem]",
        bleedHeader ? "-mt-[62px] sm:-mt-[68px] lg:-mt-[88px]" : "mt-3 sm:mt-4",
      )}
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
    >
      {/* True-color full-bleed background photography */}
      <div className="absolute inset-0 -z-10">
        {slides.map((slide, idx) => (
          <div
            key={slide.slug}
            aria-hidden={idx !== active}
            className={cn(
              "absolute inset-0 transition-opacity duration-1000 ease-out",
              idx === active ? "z-[1] opacity-100" : "z-0 opacity-0",
            )}
          >
            <Image
              src={slide.image}
              alt={slide.alt}
              fill
              priority={idx === 0}
              fetchPriority={idx === 0 ? "high" : "auto"}
              sizes="100vw"
              quality={88}
              className="object-cover"
            />
          </div>
        ))}
        {/* Clean neutral charcoal scrims only for contrast — preserves natural ocean, sky & mountain colors */}
        <div
          aria-hidden
          className="absolute inset-0 z-[2] bg-gradient-to-r from-[#050a1e]/85 via-[#050a1e]/45 to-transparent"
        />
        <div
          aria-hidden
          className="absolute inset-0 z-[2] bg-gradient-to-t from-[#050a1e]/92 via-transparent to-[#050a1e]/45"
        />
      </div>

      <div
        className={cn(
          "relative mx-auto flex max-w-7xl flex-col justify-between px-4 pb-5 sm:px-8 sm:pb-7 lg:min-h-[43rem] lg:px-10 lg:pb-9",
          bleedHeader ? "pt-[5.5rem] sm:pt-[7rem] lg:pt-[9.5rem]" : "pt-8 sm:pt-12 lg:pt-16",
        )}
      >
        {/* Main content row */}
        <div className="grid items-end gap-8 lg:grid-cols-[1.15fr_0.85fr]">
          <div>
            <Link
              href={`/packages/${current.slug}`}
              className="inline-flex items-center gap-2 rounded-full border border-white/20 bg-black/30 px-3.5 py-1.5 text-xs font-semibold text-white backdrop-blur-md transition hover:bg-black/50"
            >
              <Plane className="size-3.5 text-sun" aria-hidden />
              <span>
                Featured: {current.place} ({current.nights}N{priceLabel ? ` · From ${priceLabel}` : ""})
              </span>
              <ArrowUpRight className="size-3.5 text-white/75" aria-hidden />
            </Link>

            <h1 className="mt-4 font-display text-[2.35rem] leading-[0.98] font-extrabold tracking-[-0.035em] text-white sm:mt-5 sm:text-5xl lg:text-[5.25rem] lg:leading-[0.95]">
              {settings.headline}
            </h1>

            <p className="mt-3.5 max-w-xl text-sm leading-relaxed text-white/85 sm:text-base lg:mt-5 lg:text-lg">
              {settings.intro}
            </p>

            <div className="mt-6 flex flex-wrap items-center gap-2.5 lg:mt-8">
              <Link
                href="/plan"
                className="inline-flex h-11 items-center gap-2 rounded-full bg-white px-6 text-sm font-bold text-[#050a1e] shadow-lg transition hover:bg-sun sm:h-12 sm:px-7"
              >
                Plan a trip
                <ArrowUpRight className="size-4" aria-hidden />
              </Link>
              <a
                href={whatsapp()}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex h-11 items-center gap-2 rounded-full border border-white/25 bg-white/10 px-5 text-sm font-semibold text-white backdrop-blur-md transition hover:bg-white/20 sm:h-12"
              >
                <MessageCircle className="size-4" aria-hidden />
                WhatsApp
              </a>
              <Link
                href="/couples"
                className="inline-flex h-11 items-center gap-1.5 rounded-full px-3 text-sm font-semibold text-white/90 transition hover:text-sun sm:h-12"
              >
                <Heart className="size-4 fill-rose-400 text-rose-400" aria-hidden />
                Honeymoons
              </Link>
            </div>
          </div>

          {/* Interactive thumbnail filmstrip dock */}
          <div className="lg:justify-self-end">
            <div className="flex items-center justify-between text-xs text-white/75">
              <span className="font-mono">
                MAA → {current.code} · {current.flight}
              </span>
              <Link
                href={`/packages/${current.slug}`}
                className="font-semibold text-sun underline-offset-4 hover:underline"
              >
                View package
              </Link>
            </div>

            <div
              role="tablist"
              aria-label="Choose featured destination"
              className="mt-2.5 grid grid-cols-5 gap-2 sm:gap-2.5"
            >
              {slides.slice(0, 5).map((slide, idx) => {
                const isSelected = idx === active;
                return (
                  <button
                    key={slide.slug}
                    type="button"
                    role="tab"
                    aria-selected={isSelected}
                    aria-label={`Show ${slide.place}`}
                    onClick={() => setActive(idx)}
                    className={cn(
                      "group relative aspect-[4/5] w-full overflow-hidden rounded-xl border text-left transition sm:w-20 lg:w-[5.25rem]",
                      isSelected
                        ? "border-sun ring-2 ring-sun/60"
                        : "border-white/20 opacity-75 hover:opacity-100",
                    )}
                  >
                    <Image
                      src={slide.image}
                      alt=""
                      fill
                      sizes="100px"
                      className="object-cover transition duration-500 group-hover:scale-105"
                    />
                    <span className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/85 to-transparent px-1.5 pt-4 pb-1.5 text-[0.65rem] leading-tight font-bold text-white">
                      {slide.place.split(",")[0]}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* Integrated Liquid Glass trip finder */}
        <div className="mt-8 lg:mt-10">
          <HeroSearch destinations={destinations} />
        </div>
      </div>
    </section>
  );
}
