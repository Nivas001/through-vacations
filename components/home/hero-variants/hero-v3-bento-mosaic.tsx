"use client";
import Image from "next/image";
import Link from "next/link";
import { ArrowUpRight, CheckCircle2, MessageCircle, Star } from "lucide-react";
import { useContactLinks } from "@/lib/data/live";
import { InlineTripFinder } from "./inline-trip-finder";
import { formatHeroInr, type HeroVariantProps } from "./types";

/**
 * Version 3 — Destination Mosaic
 * Shows India & International breadth immediately via an asymmetric 3-photo clickable bento
 * alongside a razor-sharp headline, trust signals, and inline trip finder.
 */
export function HeroV3BentoMosaic({
  slides,
  destinations,
  totalPackages,
  totalCountries,
}: HeroVariantProps) {
  const { settings, whatsapp } = useContactLinks();
  // Pick 3 visually diverse slides (e.g., Maldives/Phi Phi, Kashmir, Ladakh)
  const primary = slides.find((s) => s.slug === "maldives") ?? slides[0];
  const secondaryTop = slides.find((s) => s.slug === "kashmir") ?? slides[1] ?? slides[0];
  const secondaryBottom = slides.find((s) => s.slug === "phuket-krabi") ?? slides[2] ?? slides[0];

  if (!primary) return null;

  return (
    <section
      aria-label="Through Vacations — India & International Holiday Packages"
      className="relative mx-auto max-w-7xl px-3.5 pt-4 pb-8 sm:px-6 sm:pt-6 lg:pt-8 lg:pb-12"
    >
      <div className="grid items-center gap-6 lg:grid-cols-[0.95fr_1.05fr] lg:gap-10">
        {/* Left column: Value prop, CTAs, Trust strip */}
        <div>
          <div className="inline-flex items-center gap-2 rounded-full border border-border bg-card px-3.5 py-1.5 text-xs font-semibold text-foreground shadow-xs">
            <Star className="size-3.5 fill-sun text-sun" aria-hidden />
            <span>Puducherry’s bespoke holiday &amp; stranger-trip planners</span>
          </div>

          <h1 className="mt-4 font-display text-[2.25rem] leading-[1.02] font-extrabold tracking-[-0.035em] text-foreground sm:mt-5 sm:text-5xl lg:text-[3.85rem] lg:leading-[0.99]">
            One desk for India, overseas &amp; group escapes
          </h1>

          <p className="mt-4 max-w-lg text-sm leading-relaxed text-muted-foreground sm:text-base">
            {settings.intro}
          </p>

          <div className="mt-6 flex flex-wrap items-center gap-2.5">
            <Link
              href="/plan"
              className="inline-flex h-11 items-center gap-2 rounded-full bg-primary px-6 text-sm font-bold text-primary-foreground shadow-sm transition hover:bg-primary/90 sm:h-12"
            >
              Get a free quote
              <ArrowUpRight className="size-4" aria-hidden />
            </Link>
            <a
              href={whatsapp()}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex h-11 items-center gap-2 rounded-full border border-border bg-card px-5 text-sm font-semibold text-foreground transition hover:border-primary/40 hover:bg-secondary/60 sm:h-12"
            >
              <MessageCircle className="size-4 text-brand" aria-hidden />
              Chat on WhatsApp
            </a>
          </div>

          {/* Crisp trust points */}
          <ul className="mt-6 grid grid-cols-1 gap-2 text-xs font-medium text-muted-foreground sm:grid-cols-2 sm:text-sm">
            <li className="flex items-center gap-2">
              <CheckCircle2 className="size-4 shrink-0 text-brand" aria-hidden />
              <span>{totalPackages}+ curated itineraries ({totalCountries} countries)</span>
            </li>
            <li className="flex items-center gap-2">
              <CheckCircle2 className="size-4 shrink-0 text-brand" aria-hidden />
              <span>50% advance · Live profile receipts</span>
            </li>
            <li className="flex items-center gap-2">
              <CheckCircle2 className="size-4 shrink-0 text-brand" aria-hidden />
              <span>Fixed-date stranger &amp; solo trips</span>
            </li>
            <li className="flex items-center gap-2">
              <CheckCircle2 className="size-4 shrink-0 text-brand" aria-hidden />
              <span>Flights, visa &amp; B2B ground desk</span>
            </li>
          </ul>
        </div>

        {/* Right column: Asymmetric 3-Photo Clickable Mosaic */}
        <div className="grid grid-cols-2 gap-3 sm:gap-4">
          {/* Tall flagship tile */}
          <Link
            href={`/packages/${primary.slug}`}
            className="group relative col-span-2 aspect-[16/10] overflow-hidden rounded-[1.5rem] bg-[#081238] sm:col-span-1 sm:row-span-2 sm:aspect-auto sm:min-h-[26rem] lg:min-h-[29rem]"
          >
            <Image
              src={primary.image}
              alt={primary.alt}
              fill
              priority
              fetchPriority="high"
              sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 28vw"
              quality={86}
              className="object-cover transition duration-700 group-hover:scale-105"
            />
            <div
              aria-hidden
              className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/15 to-transparent"
            />
            <div className="absolute top-3.5 left-3.5 rounded-full bg-black/45 px-3 py-1 text-[0.68rem] font-semibold text-white backdrop-blur-md">
              {primary.region} · {primary.nights}N
            </div>
            <div className="absolute inset-x-4 bottom-4 text-white">
              <p className="font-display text-xl font-extrabold sm:text-2xl">{primary.place}</p>
              <div className="mt-1 flex items-center justify-between gap-2 text-xs text-white/85">
                <span>{formatHeroInr(primary.price) ? `From ${formatHeroInr(primary.price)}` : primary.flight}</span>
                <span className="inline-flex items-center gap-1 font-bold text-sun">
                  View <ArrowUpRight className="size-3.5" aria-hidden />
                </span>
              </div>
            </div>
          </Link>

          {/* Top-right accent tile */}
          {secondaryTop && (
            <Link
              href={`/packages/${secondaryTop.slug}`}
              className="group relative aspect-[4/3] overflow-hidden rounded-[1.5rem] bg-[#081238] sm:min-h-[12.5rem] lg:min-h-[14rem]"
            >
              <Image
                src={secondaryTop.image}
                alt={secondaryTop.alt}
                fill
                priority
                sizes="(max-width: 640px) 50vw, 26vw"
                quality={84}
                className="object-cover transition duration-700 group-hover:scale-105"
              />
              <div
                aria-hidden
                className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/15 to-transparent"
              />
              <div className="absolute top-3 left-3 rounded-full bg-black/45 px-2.5 py-0.5 text-[0.65rem] font-semibold text-white backdrop-blur-md">
                {secondaryTop.region} · {secondaryTop.nights}N
              </div>
              <div className="absolute inset-x-3.5 bottom-3.5 text-white">
                <p className="truncate font-display text-base font-extrabold sm:text-lg">
                  {secondaryTop.place}
                </p>
                <p className="text-[0.72rem] text-white/85">
                  {formatHeroInr(secondaryTop.price) ? `From ${formatHeroInr(secondaryTop.price)}` : secondaryTop.months}
                </p>
              </div>
            </Link>
          )}

          {/* Bottom-right accent tile */}
          {secondaryBottom && (
            <Link
              href={`/packages/${secondaryBottom.slug}`}
              className="group relative aspect-[4/3] overflow-hidden rounded-[1.5rem] bg-[#081238] sm:min-h-[12.5rem] lg:min-h-[14rem]"
            >
              <Image
                src={secondaryBottom.image}
                alt={secondaryBottom.alt}
                fill
                sizes="(max-width: 640px) 50vw, 26vw"
                quality={84}
                className="object-cover transition duration-700 group-hover:scale-105"
              />
              <div
                aria-hidden
                className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/15 to-transparent"
              />
              <div className="absolute top-3 left-3 rounded-full bg-black/45 px-2.5 py-0.5 text-[0.65rem] font-semibold text-white backdrop-blur-md">
                {secondaryBottom.region} · {secondaryBottom.nights}N
              </div>
              <div className="absolute inset-x-3.5 bottom-3.5 text-white">
                <p className="truncate font-display text-base font-extrabold sm:text-lg">
                  {secondaryBottom.place}
                </p>
                <p className="text-[0.72rem] text-white/85">
                  {formatHeroInr(secondaryBottom.price) ? `From ${formatHeroInr(secondaryBottom.price)}` : secondaryBottom.months}
                </p>
              </div>
            </Link>
          )}
        </div>
      </div>

      {/* Full-width inline trip finder below */}
      <div className="mt-6 lg:mt-8">
        <InlineTripFinder destinations={destinations} tone="light" />
      </div>
    </section>
  );
}
