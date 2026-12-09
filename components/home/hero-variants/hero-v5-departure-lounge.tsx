"use client";
import Image from "next/image";
import Link from "next/link";
import { useEffect, useState } from "react";
import { useReducedMotion } from "motion/react";
import {
  ArrowLeft,
  ArrowRight,
  ArrowUpRight,
  CalendarRange,
  Compass,
  Heart,
  MessageCircle,
  Plane,
} from "lucide-react";
import { useContactLinks } from "@/lib/data/live";
import { cn } from "@/lib/utils";
import { InlineTripFinder } from "./inline-trip-finder";
import { formatHeroInr, type HeroVariantProps } from "./types";

const INTENTS = [
  {
    id: "custom",
    label: "Custom holidays",
    href: "/plan",
    cta: "Build custom itinerary",
    note: "Tailored hotels, private cabs & flights for couples, families, or friends.",
    icon: Compass,
  },
  {
    id: "stranger",
    label: "Stranger trips",
    href: "/upcoming",
    cta: "Browse live departures",
    note: "Fixed-date group trips with live seat counts and instant online seat blocking.",
    icon: CalendarRange,
  },
  {
    id: "honeymoon",
    label: "Honeymoons",
    href: "/couples",
    cta: "Explore honeymoon picks",
    note: "Maldives, Bali, Kashmir & Kerala with room decor and candlelit dinners.",
    icon: Heart,
  },
] as const;

/**
 * Version 5 — Departure Lounge
 * Upgraded signature Through Vacations aviation identity: midnight-navy architectural canvas,
 * intent-segmented quick-start selector, and a tactile boarding-pass destination card.
 */
export function HeroV5DepartureLounge({
  slides,
  destinations,
  bleedHeader = false,
}: HeroVariantProps) {
  const { settings, whatsapp } = useContactLinks();
  const [active, setActive] = useState(0);
  const [intentIdx, setIntentIdx] = useState(0);
  const [paused, setPaused] = useState(false);
  const reduce = useReducedMotion();

  useEffect(() => {
    if (paused || reduce || slides.length <= 1) return;
    const t = setTimeout(() => setActive((i) => (i + 1) % slides.length), 6500);
    return () => clearTimeout(t);
  }, [active, paused, reduce, slides.length]);

  const current = slides[active] ?? slides[0];
  const intent = INTENTS[intentIdx] ?? INTENTS[0];
  if (!current) return null;
  const priceLabel = formatHeroInr(current.price);

  const step = (delta: number) =>
    setActive((i) => (i + delta + slides.length) % slides.length);

  return (
    <section
      aria-label="Through Vacations — Departure Lounge"
      className={cn(
        "relative isolate mx-2 overflow-hidden rounded-[1.5rem] bg-[#060d2b] text-white sm:mx-4 sm:rounded-[2rem]",
        bleedHeader ? "-mt-[62px] sm:-mt-[68px] lg:-mt-[88px]" : "mt-3 sm:mt-4",
      )}
    >
      {/* Subtle architectural gradient & coordinate grid (no messy noise or muddy overlays) */}
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 -z-10 bg-[radial-gradient(circle_at_18%_18%,rgba(30,75,230,0.34),transparent_48%),radial-gradient(circle_at_88%_75%,rgba(255,210,63,0.12),transparent_42%)]"
      />
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 -z-10 opacity-[0.07]"
        style={{
          backgroundImage:
            "linear-gradient(to right, #ffffff 1px, transparent 1px), linear-gradient(to bottom, #ffffff 1px, transparent 1px)",
          backgroundSize: "56px 56px",
        }}
      />

      <div
        className={cn(
          "relative mx-auto max-w-7xl px-4 pb-6 sm:px-8 sm:pb-8 lg:px-10 lg:pb-10",
          bleedHeader ? "pt-[5.5rem] sm:pt-[7rem] lg:pt-[9.25rem]" : "pt-8 sm:pt-12 lg:pt-14",
        )}
      >
        <div className="grid items-center gap-8 lg:grid-cols-[1.1fr_0.9fr] lg:gap-12">
          {/* Left column: Headline + Intent switcher */}
          <div>
            <div className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/[0.06] px-3.5 py-1.5 text-xs font-medium text-white/90">
              <span className="size-2 rounded-full bg-[#5ee0ff]" aria-hidden />
              <span className="font-mono text-[0.7rem] text-[#a7beff]">BOARDING FROM PUDUCHERRY &amp; CHENNAI</span>
            </div>

            <h1 className="mt-4 font-display text-[2.3rem] leading-[0.99] font-extrabold tracking-[-0.036em] text-white sm:mt-5 sm:text-5xl lg:text-[4.6rem] lg:leading-[0.95]">
              {settings.headline}
            </h1>

            <p className="mt-3.5 max-w-lg text-sm leading-relaxed text-white/75 sm:text-base">
              {settings.intro}
            </p>

            {/* Intent segmented control */}
            <div className="mt-6 rounded-2xl border border-white/12 bg-white/[0.05] p-3 backdrop-blur-md">
              <div
                role="tablist"
                aria-label="How would you like to travel?"
                className="grid grid-cols-3 gap-1.5 rounded-xl bg-black/25 p-1"
              >
                {INTENTS.map((item, idx) => {
                  const Icon = item.icon;
                  const selected = idx === intentIdx;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      role="tab"
                      aria-selected={selected}
                      onClick={() => setIntentIdx(idx)}
                      className={cn(
                        "flex items-center justify-center gap-1.5 rounded-lg px-2.5 py-2 text-xs font-semibold transition",
                        selected
                          ? "bg-white text-[#060d2b] shadow-sm"
                          : "text-white/75 hover:text-white",
                      )}
                    >
                      <Icon className="hidden size-3.5 sm:block" aria-hidden />
                      <span className="truncate">{item.label}</span>
                    </button>
                  );
                })}
              </div>

              <p className="mt-3 px-1 text-xs leading-relaxed text-white/80 sm:text-sm">
                {intent.note}
              </p>

              <div className="mt-3.5 flex flex-wrap items-center gap-2.5">
                <Link
                  href={intent.href}
                  className="inline-flex h-10 items-center gap-1.5 rounded-full bg-sun px-5 text-xs font-extrabold text-sun-foreground transition hover:bg-[#ffdc66] sm:h-11 sm:px-6 sm:text-sm"
                >
                  {intent.cta}
                  <ArrowUpRight className="size-4" aria-hidden />
                </Link>
                <a
                  href={whatsapp()}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex h-10 items-center gap-1.5 rounded-full border border-white/20 bg-white/10 px-4 text-xs font-semibold text-white transition hover:bg-white/20 sm:h-11 sm:px-5 sm:text-sm"
                >
                  <MessageCircle className="size-4" aria-hidden />
                  WhatsApp
                </a>
              </div>
            </div>
          </div>

          {/* Right column: Tactile Boarding Pass Destination Card */}
          <div
            className="mx-auto w-full max-w-md lg:ml-auto lg:max-w-none"
            onMouseEnter={() => setPaused(true)}
            onMouseLeave={() => setPaused(false)}
          >
            <div className="overflow-hidden rounded-[1.75rem] border border-white/15 bg-[#0c1642] shadow-[0_32px_80px_-28px_rgba(0,0,0,0.75)]">
              {/* Photo top half */}
              <div className="relative aspect-[16/10] w-full overflow-hidden">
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
                      sizes="(max-width: 1024px) 100vw, 42vw"
                      quality={86}
                      className="object-cover"
                    />
                  </div>
                ))}
                <div
                  aria-hidden
                  className="absolute inset-0 z-[2] bg-gradient-to-t from-[#0c1642] via-transparent to-black/25"
                />
                <div className="absolute top-3.5 left-3.5 z-[3] flex items-center gap-2 rounded-full bg-black/45 px-3 py-1 text-[0.68rem] font-semibold text-white backdrop-blur-md">
                  <Plane className="size-3.5 text-sun" aria-hidden />
                  <span>{current.region}</span>
                </div>
                <div className="absolute top-3.5 right-3.5 z-[3] rounded-full bg-black/45 px-2.5 py-1 font-mono text-[0.68rem] font-bold text-white backdrop-blur-md">
                  {String(active + 1).padStart(2, "0")} / {String(slides.length).padStart(2, "0")}
                </div>
              </div>

              {/* Boarding pass perforation divider */}
              <div className="relative flex items-center px-5">
                <span className="-ml-8 size-6 rounded-full bg-[#060d2b]" aria-hidden />
                <div className="mx-2 flex-1 border-t-2 border-dashed border-white/15" aria-hidden />
                <span className="-mr-8 size-6 rounded-full bg-[#060d2b]" aria-hidden />
              </div>

              {/* Boarding pass structured flight & package details */}
              <div className="p-5 pt-3.5 sm:p-6 sm:pt-4">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="font-mono text-xs font-bold tracking-widest text-[#9cb4ff]">
                      MAA → {current.code}
                    </p>
                    <p className="mt-1 truncate font-display text-2xl font-extrabold text-white">
                      {current.place}
                    </p>
                  </div>
                  {priceLabel && (
                    <div className="shrink-0 text-right">
                      <p className="text-[0.65rem] font-medium text-white/60">Starting from</p>
                      <p className="font-display text-lg font-extrabold text-sun">{priceLabel}</p>
                    </div>
                  )}
                </div>

                <dl className="mt-4 grid grid-cols-3 gap-2 rounded-2xl bg-white/[0.06] p-3 text-left ring-1 ring-white/10">
                  <div>
                    <dt className="text-[0.62rem] font-medium text-white/55">Duration</dt>
                    <dd className="mt-0.5 text-xs font-bold text-white sm:text-sm">
                      {current.nights} Nights
                    </dd>
                  </div>
                  <div>
                    <dt className="text-[0.62rem] font-medium text-white/55">Best months</dt>
                    <dd className="mt-0.5 truncate text-xs font-bold text-white sm:text-sm">
                      {current.months}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-[0.62rem] font-medium text-white/55">From MAA</dt>
                    <dd className="mt-0.5 truncate text-xs font-bold text-white sm:text-sm">
                      {current.flight.split("·")[0]?.trim() || current.flight}
                    </dd>
                  </div>
                </dl>

                <div className="mt-4 flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => step(-1)}
                    aria-label="Previous destination"
                    className="grid size-10 shrink-0 place-items-center rounded-full border border-white/15 bg-white/[0.07] text-white transition hover:bg-white/15"
                  >
                    <ArrowLeft className="size-4" aria-hidden />
                  </button>
                  <button
                    type="button"
                    onClick={() => step(1)}
                    aria-label="Next destination"
                    className="grid size-10 shrink-0 place-items-center rounded-full border border-white/15 bg-white/[0.07] text-white transition hover:bg-white/15"
                  >
                    <ArrowRight className="size-4" aria-hidden />
                  </button>
                  <Link
                    href={`/packages/${current.slug}`}
                    className="ml-auto inline-flex h-10 items-center gap-1.5 rounded-full bg-white px-5 text-xs font-bold text-[#060d2b] transition hover:bg-sun sm:text-sm"
                  >
                    View trip
                    <ArrowUpRight className="size-3.5" aria-hidden />
                  </Link>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Full-width dark glass trip finder */}
        <div className="mt-8 lg:mt-10">
          <InlineTripFinder destinations={destinations} tone="dark" />
        </div>
      </div>
    </section>
  );
}
