"use client";

import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useMemo, useRef, useState } from "react";
import {
  AnimatePresence,
  motion,
  useMotionValue,
  useReducedMotion,
  useSpring,
  useTransform,
} from "motion/react";
import { Select as SelectPrimitive } from "@base-ui/react/select";
import {
  ArrowUpRight,
  Check,
  ChevronDown,
  MessageCircle,
  Plane,
  Sparkles,
} from "lucide-react";
import { filterPackages, shownPrice } from "@/lib/data/packages";
import { useContactLinks, useLiveDepartures, useLivePackages } from "@/lib/data/live";
import type { Region, TravelPackage, TravelStyle } from "@/lib/types";
import { cn } from "@/lib/utils";

type ScopeMode = "all" | Region;

type PassCardSpec = {
  slug: string;
  label: string;
  code: string;
  image: string;
  alt: string;
  accentRing?: string;
  fallbackNights: number;
};

const SCOPE_ORDER: ScopeMode[] = ["all", "India", "International"];

const SCOPE_META: Record<
  ScopeMode,
  { line1: string; line2: string; gradient: string; glow: string; hint: string }
> = {
  all: {
    line1: "India &",
    line2: "Abroad",
    gradient: "from-emerald-500 via-emerald-500 to-emerald-700",
    glow: "shadow-[0_18px_36px_rgba(22,163,74,0.32),inset_0_2px_3px_rgba(255,255,255,0.45)]",
    hint: "Showing India & International",
  },
  India: {
    line1: "Domestic",
    line2: "India",
    gradient: "from-[#2d5bff] via-[#1e4be6] to-[#1333b3]",
    glow: "shadow-[0_18px_36px_rgba(30,75,230,0.34),inset_0_2px_3px_rgba(255,255,255,0.45)]",
    hint: "Showing Domestic India",
  },
  International: {
    line1: "Overseas",
    line2: "Abroad",
    gradient: "from-amber-500 via-orange-500 to-rose-600",
    glow: "shadow-[0_18px_36px_rgba(234,88,12,0.34),inset_0_2px_3px_rgba(255,255,255,0.45)]",
    hint: "Showing International escapes",
  },
};

/** Hand-picked vibrant magazine-cover photography for all 3 interactive decks. */
const DECKS: Record<ScopeMode, { outer: [PassCardSpec, PassCardSpec, PassCardSpec]; pocket: [PassCardSpec, PassCardSpec, PassCardSpec] }> = {
  all: {
    outer: [
      { slug: "dubai", label: "Dubai", code: "DXB", image: "/media/dubai-2.webp", alt: "Golden desert sunset in Dubai", accentRing: "ring-amber-300/90", fallbackNights: 4 },
      { slug: "ladakh", label: "Ladakh", code: "IXL", image: "/media/ladakh.webp", alt: "Nubra Valley dunes and Himalayan snow peaks in Ladakh", fallbackNights: 5 },
      { slug: "singapore", label: "Singapore", code: "SIN", image: "/media/singapore.webp", alt: "Marina Bay waterfront at twilight in Singapore", fallbackNights: 4 },
    ],
    pocket: [
      { slug: "munnar-alleppey", label: "Munnar", code: "COK", image: "/media/munnar-alleppey-3.webp", alt: "Emerald tea estates and lake in Munnar, Kerala", fallbackNights: 3 },
      { slug: "maldives", label: "Maldives", code: "MLE", image: "/media/maldives-5.webp", alt: "Beach hammock over turquoise lagoon in the Maldives", fallbackNights: 4 },
      { slug: "phuket-krabi", label: "Phi Phi", code: "HKT", image: "/media/thailand-2.webp", alt: "Maya Bay limestone cliffs and emerald lagoon in Thailand", fallbackNights: 4 },
    ],
  },
  India: {
    outer: [
      { slug: "ladakh", label: "Ladakh", code: "IXL", image: "/media/ladakh.webp", alt: "Nubra Valley dunes and snow peaks in Ladakh", accentRing: "ring-sky-300/90", fallbackNights: 5 },
      { slug: "kashmir", label: "Kashmir", code: "SXR", image: "/media/kashmir.webp", alt: "Shikaras on Dal Lake below snow-capped mountains", fallbackNights: 4 },
      { slug: "udaipur-jaipur", label: "Udaipur", code: "UDR", image: "/media/udaipur-jaipur.webp", alt: "City Palace overlooking Lake Pichola in Udaipur", fallbackNights: 4 },
    ],
    pocket: [
      { slug: "munnar-alleppey", label: "Munnar", code: "COK", image: "/media/munnar-alleppey-3.webp", alt: "Lush green tea gardens in Munnar", fallbackNights: 3 },
      { slug: "lakshadweep", label: "Lakshadweep", code: "AGX", image: "/media/lakshadweep.webp", alt: "Palm trees and turquoise reef lagoon in Lakshadweep", fallbackNights: 4 },
      { slug: "andaman", label: "Andaman", code: "IXZ", image: "/media/andaman.webp", alt: "Radhanagar Beach white sands on Havelock Island", fallbackNights: 4 },
    ],
  },
  International: {
    outer: [
      { slug: "dubai", label: "Dubai", code: "DXB", image: "/media/dubai-2.webp", alt: "Glowing sun setting over Dubai desert dunes", accentRing: "ring-amber-300/90", fallbackNights: 4 },
      { slug: "singapore", label: "Singapore", code: "SIN", image: "/media/singapore.webp", alt: "Marina Bay Sands and waterfront at dusk", fallbackNights: 4 },
      { slug: "bali", label: "Bali", code: "DPS", image: "/media/bali.webp", alt: "Lush emerald rice terraces in Ubud, Bali", fallbackNights: 5 },
    ],
    pocket: [
      { slug: "maldives", label: "Maldives", code: "MLE", image: "/media/maldives-5.webp", alt: "Hammock over crystal turquoise water in the Maldives", fallbackNights: 4 },
      { slug: "phuket-krabi", label: "Phi Phi", code: "HKT", image: "/media/thailand-2.webp", alt: "Limestone cliffs at Maya Bay, Phi Phi Islands", fallbackNights: 4 },
      { slug: "phuket-krabi", label: "Krabi", code: "KBV", image: "/media/thailand.webp", alt: "Railay Beach karst cliffs and clear water in Krabi", fallbackNights: 4 },
    ],
  },
};

type SelectOption = { value: string; label: string };

const TRAVELLER_ITEMS: SelectOption[] = [
  { value: "", label: "Anyone · All styles" },
  { value: "Couples", label: "Couples" },
  { value: "Honeymoon", label: "Honeymoon" },
  { value: "Solo", label: "Solo Explorer" },
  { value: "Family", label: "Family Holiday" },
  { value: "Friends", label: "Friends & Group" },
  { value: "Beach", label: "Beach Escapes" },
  { value: "Nature", label: "Hills & Nature" },
];

const BUDGET_ITEMS: SelectOption[] = [
  { value: "", label: "Any budget" },
  { value: "15000", label: "Under ₹15,000" },
  { value: "25000", label: "Under ₹25,000" },
  { value: "35000", label: "Under ₹35,000" },
  { value: "50000", label: "Under ₹50,000" },
  { value: "75000", label: "Under ₹75,000" },
];

const DURATION_ITEMS: SelectOption[] = [
  { value: "", label: "Any duration" },
  { value: "3", label: "2–3 Nights (Weekend)" },
  { value: "5", label: "Up to 5 Nights" },
  { value: "7", label: "Up to 7 Nights" },
];

function formatInr(amount: number): string {
  return `₹${amount.toLocaleString("en-IN")}`;
}

export function HeroTactilePass({ packages: initialPackages }: { packages: TravelPackage[] }) {
  const router = useRouter();
  const reduce = useReducedMotion();
  const sectionRef = useRef<HTMLElement>(null);

  const livePackages = useLivePackages(initialPackages);
  const { departures } = useLiveDepartures();
  const { whatsapp } = useContactLinks();

  const [scope, setScope] = useState<ScopeMode>("all");
  const [style, setStyle] = useState<string>("");
  const [maxPrice, setMaxPrice] = useState<string>("");
  const [maxNights, setMaxNights] = useState<string>("");
  const [hoveredCard, setHoveredCard] = useState<string | null>(null);

  // Subtle magnetic pointer parallax across the hero stage
  const mx = useMotionValue(0);
  const my = useMotionValue(0);
  const sx = useSpring(mx, { stiffness: 120, damping: 22, mass: 0.6 });
  const sy = useSpring(my, { stiffness: 120, damping: 22, mass: 0.6 });
  const outerX = useTransform(sx, [-0.5, 0.5], reduce ? [0, 0] : [-12, 12]);
  const outerY = useTransform(sy, [-0.5, 0.5], reduce ? [0, 0] : [-9, 9]);
  const tokensX = useTransform(sx, [-0.5, 0.5], reduce ? [0, 0] : [10, -10]);
  const tokensY = useTransform(sy, [-0.5, 0.5], reduce ? [0, 0] : [7, -7]);
  const cursorX = useTransform(sx, [-0.5, 0.5], reduce ? [0, 0] : [14, -10]);
  const cursorY = useTransform(sy, [-0.5, 0.5], reduce ? [0, 0] : [8, -8]);

  const handlePointerMove = (e: React.PointerEvent<HTMLElement>) => {
    if (reduce || e.pointerType === "touch") return;
    const rect = sectionRef.current?.getBoundingClientRect();
    if (!rect) return;
    mx.set((e.clientX - rect.left) / rect.width - 0.5);
    my.set((e.clientY - rect.top) / rect.height - 0.5);
  };

  const handlePointerLeave = () => {
    mx.set(0);
    my.set(0);
  };

  const cycleScope = () => {
    setScope((curr) => SCOPE_ORDER[(SCOPE_ORDER.indexOf(curr) + 1) % SCOPE_ORDER.length]);
  };

  const pkgBySlug = useMemo(() => {
    const map = new Map<string, TravelPackage>();
    for (const p of livePackages) map.set(p.slug, p);
    return map;
  }, [livePackages]);

  const matchingPackages = useMemo(
    () =>
      filterPackages(livePackages, {
        region: scope === "all" ? undefined : scope,
        style: (style || undefined) as TravelStyle | undefined,
        maxPrice: maxPrice ? Number(maxPrice) : undefined,
        maxNights: maxNights ? Number(maxNights) : undefined,
      }),
    [livePackages, scope, style, maxPrice, maxNights],
  );

  const minDomesticPrice = useMemo(() => {
    const prices = livePackages
      .filter((p) => p.region === "India")
      .map((p) => shownPrice(p))
      .filter((n): n is number => typeof n === "number" && n > 0);
    return prices.length ? Math.min(...prices) : 7500;
  }, [livePackages]);

  const nextDeparture = useMemo(() => {
    const open = departures.filter((d) => d.seatsLeft > 0);
    return open[0] ?? departures[0] ?? null;
  }, [departures]);

  const liveGroupCount = departures.filter((d) => d.seatsLeft > 0).length || 3;

  const deck = DECKS[scope];
  const scopeMeta = SCOPE_META[scope];

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const params = new URLSearchParams();
    if (style) params.set("style", style);
    if (maxPrice) params.set("maxPrice", maxPrice);
    if (maxNights) params.set("maxNights", maxNights);

    if (scope === "India" && !maxPrice && !maxNights) {
      router.push(`/domestic${params.size ? `?${params}` : ""}`);
      return;
    }
    if (scope === "International" && !maxPrice && !maxNights) {
      router.push(`/international${params.size ? `?${params}` : ""}`);
      return;
    }
    if (scope !== "all") params.set("region", scope);
    router.push(`/packages${params.size ? `?${params}` : ""}`);
  };

  // Mobile 4-card curated fan derived from active scope deck
  const mobileCards: PassCardSpec[] = [
    deck.outer[0],
    deck.pocket[2],
    deck.pocket[1],
    deck.outer[1],
  ];

  const outerPositions = [
    { cls: "-left-[162px] bottom-[80px] z-[1] lg:-left-[174px] lg:bottom-[86px]", restRotate: -22 },
    { cls: "-left-[42px] bottom-[50px] z-[2] lg:-left-[88px] lg:bottom-[54px]", restRotate: -16 },
    { cls: "left-[16px] bottom-[20px] z-[2] lg:-left-[4px]", restRotate: -11 },
  ] as const;

  const pocketPositions = [
    { cls: "left-[6px] -bottom-[32px] z-[1] lg:left-[8px] lg:-bottom-[36px]", restRotate: -15 },
    { cls: "left-[96px] -bottom-[24px] z-[2] lg:left-[114px] lg:-bottom-[28px]", restRotate: -21 },
    { cls: "left-[194px] -bottom-[30px] z-[3] lg:left-[232px] lg:-bottom-[34px]", restRotate: -17 },
  ] as const;

  return (
    <section
      ref={sectionRef}
      onPointerMove={handlePointerMove}
      onPointerLeave={handlePointerLeave}
      aria-label="Through Vacations — Find your next holiday"
      className="relative isolate mx-2 overflow-hidden rounded-[1.5rem] border border-border/70 bg-[radial-gradient(ellipse_at_50%_0%,#ffffff_0%,#f4f6fc_58%,#eaeff9_100%)] text-foreground shadow-[0_24px_60px_-34px_rgba(10,20,60,0.22)] sm:mx-4 sm:rounded-[2rem] dark:border-white/10 dark:bg-[radial-gradient(ellipse_at_50%_0%,#121a3d_0%,#080d22_58%,#050816_100%)] dark:shadow-[0_24px_70px_-30px_rgba(0,0,0,0.85)]"
    >
      {/* Subtle architectural ambient light orbs */}
      <div aria-hidden className="pointer-events-none absolute -top-32 left-1/2 -z-10 h-[420px] w-[780px] -translate-x-1/2 rounded-full bg-[radial-gradient(circle,rgba(30,75,230,0.09)_0%,transparent_70%)] dark:bg-[radial-gradient(circle,rgba(79,115,255,0.2)_0%,transparent_70%)]" />
      <div aria-hidden className="pointer-events-none absolute -bottom-28 right-[-8%] -z-10 h-[340px] w-[420px] rounded-full bg-[radial-gradient(circle,rgba(255,210,63,0.14)_0%,transparent_70%)] dark:bg-[radial-gradient(circle,rgba(255,210,63,0.08)_0%,transparent_70%)]" />

      <div className="mx-auto flex max-w-7xl flex-col items-center px-3.5 pt-6 pb-6 text-center sm:px-8 sm:pt-10 sm:pb-10 lg:min-h-[39rem] lg:justify-center lg:px-10 lg:pt-12 lg:pb-12">
        {/* Mobile-only interactive fanned card showcase above the headline */}
        <div className="mb-4 flex h-[116px] w-full items-end justify-center sm:hidden" aria-label="Featured destinations">
          <AnimatePresence mode="popLayout">
            {mobileCards.map((card, idx) => {
              const angles = [-14, -5, 5, 14];
              const yOffsets = [8, -2, -4, 8];
              const pkg = pkgBySlug.get(card.slug);
              const price = pkg ? shownPrice(pkg) : null;
              return (
                <motion.div
                  key={`${scope}-m-${card.slug}-${idx}`}
                  initial={reduce ? false : { opacity: 0, y: 24, scale: 0.86, rotate: 0 }}
                  animate={{ opacity: 1, y: yOffsets[idx], scale: 1, rotate: angles[idx] }}
                  exit={reduce ? undefined : { opacity: 0, y: -16, scale: 0.88 }}
                  transition={{ type: "spring", stiffness: 320, damping: 24, delay: idx * 0.04 }}
                  whileTap={{ scale: 0.96 }}
                  style={{ zIndex: idx === 2 ? 4 : idx === 1 ? 3 : idx === 0 ? 2 : 1 }}
                  className="-mx-2"
                >
                  <Link
                    href={`/packages/${card.slug}`}
                    className="group relative flex h-[106px] w-[86px] flex-col justify-between overflow-hidden rounded-2xl p-2 text-left text-white shadow-[0_14px_28px_rgba(10,16,40,0.22)] ring-2 ring-white dark:ring-white/25"
                  >
                    <Image
                      src={card.image}
                      alt={card.alt}
                      fill
                      priority={idx < 2}
                      sizes="96px"
                      className="object-cover transition-transform duration-500 group-hover:scale-110"
                    />
                    <span aria-hidden className="absolute inset-0 bg-gradient-to-b from-black/35 via-transparent to-black/75" />
                    <span className="relative z-10 w-fit rounded-md bg-white/20 px-1.5 py-0.5 font-mono text-[8px] font-bold tracking-wider backdrop-blur-md">
                      {card.code}
                    </span>
                    <span className={cn("relative z-10", idx === 3 && "text-right")}>
                      <span className="block font-display text-[11px] leading-tight font-extrabold">{card.label}</span>
                      {price ? (
                        <span className="block text-[8.5px] font-semibold text-white/85">{formatInr(price)}</span>
                      ) : null}
                    </span>
                  </Link>
                </motion.div>
              );
            })}
          </AnimatePresence>
        </div>

        {/* ============================================================
            KINETIC 3-LINE DISPLAY LOCKUP (Payway-Inspired Tactile Pass)
           ============================================================ */}
        <h1 className="sr-only">Holidays that feel effortless — Through Vacations</h1>

        <div className="relative flex w-full max-w-[1080px] flex-col items-center">
          {/* ROW 1: "Holidays" + Interactive Tactile Scope Toggle */}
          <div className="flex flex-wrap items-center justify-center gap-2.5 sm:gap-5">
            <motion.span
              aria-hidden
              initial={reduce ? false : { opacity: 0, y: 28 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.55, ease: [0.22, 1, 0.36, 1] }}
              className="font-condensed text-[4.15rem] leading-[0.88] font-extrabold tracking-[-0.025em] text-[#131724] select-none sm:text-[6.2rem] lg:text-[9.1rem] dark:text-white"
            >
              Holidays
            </motion.span>

            {/* Interactive 3-state tactile toggle switch (All -> Domestic -> International) */}
            <motion.button
              type="button"
              onClick={cycleScope}
              aria-label={`Switch destination scope. ${scopeMeta.hint}. Click to change.`}
              title="Click to switch between India & Abroad, Domestic, and International"
              initial={reduce ? false : { opacity: 0, scale: 0.72, rotate: -6 }}
              animate={{ opacity: 1, scale: 1, rotate: reduce ? 0 : 12 }}
              whileHover={reduce ? undefined : { scale: 1.07, rotate: 7 }}
              whileTap={{ scale: 0.94 }}
              transition={{ type: "spring", stiffness: 360, damping: 22, delay: 0.1 }}
              className={cn(
                "group relative inline-flex cursor-pointer items-center gap-2 rounded-full bg-gradient-to-br p-1.5 pr-3.5 text-white ring-[3px] ring-white/90 transition-colors duration-300 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-brand sm:gap-2.5 sm:p-2 sm:pr-4 sm:ring-4 dark:ring-white/15",
                scopeMeta.gradient,
                scopeMeta.glow,
              )}
            >
              <motion.span
                layout
                transition={{ type: "spring", stiffness: 500, damping: 28 }}
                className={cn(
                  "grid size-7 place-items-center rounded-full bg-white text-[#131724] shadow-[0_4px_12px_rgba(0,0,0,0.2)] sm:size-9 lg:size-11",
                  scope === "International" && "order-2",
                )}
              >
                <motion.span
                  key={scope}
                  initial={reduce ? false : { rotate: -35, scale: 0.75 }}
                  animate={{ rotate: 0, scale: 1 }}
                  transition={{ type: "spring", stiffness: 420, damping: 20 }}
                >
                  <Plane className="size-3.5 sm:size-4 lg:size-5" />
                </motion.span>
              </motion.span>
              <AnimatePresence mode="wait">
                <motion.span
                  key={scope}
                  initial={reduce ? false : { opacity: 0, y: 6 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={reduce ? undefined : { opacity: 0, y: -6 }}
                  transition={{ duration: 0.18 }}
                  className="text-left font-mono text-[8.5px] leading-[1.15] font-bold tracking-[0.09em] uppercase sm:text-[10px] lg:text-[11px]"
                >
                  {scopeMeta.line1}
                  <br />
                  {scopeMeta.line2}
                </motion.span>
              </AnimatePresence>
            </motion.button>
          </div>

          {/* ROW 2: Recessed Card Pocket + Fanned Cards + "that feel" */}
          <div className="mt-0.5 flex items-center justify-center gap-4 sm:mt-2 sm:gap-6">
            {/* Tablet & Desktop Tactile Card Pocket */}
            <div className="relative hidden h-[86px] w-[285px] shrink-0 items-end justify-center sm:flex lg:h-[116px] lg:w-[392px]">
              {/* 3 Outer Fanned Photo Pass Cards peeking out from behind the pocket */}
              <motion.div style={{ x: outerX, y: outerY }} className="pointer-events-none absolute inset-0">
                <AnimatePresence mode="popLayout">
                  {deck.outer.map((card, idx) => {
                    const pos = outerPositions[idx];
                    const pkg = pkgBySlug.get(card.slug);
                    const price = pkg ? shownPrice(pkg) : null;
                    const nights = pkg?.nights ?? card.fallbackNights;
                    const isHot = hoveredCard === `outer-${idx}`;
                    return (
                      <motion.div
                        key={`${scope}-outer-${card.slug}-${idx}`}
                        initial={reduce ? false : { opacity: 0, y: 38, x: 24, rotate: -4, scale: 0.86 }}
                        animate={{
                          opacity: 1,
                          y: isHot ? -20 : 0,
                          x: 0,
                          rotate: isHot ? pos.restRotate + 8 : pos.restRotate,
                          scale: isHot ? 1.08 : 1,
                        }}
                        exit={reduce ? undefined : { opacity: 0, y: 24, scale: 0.85 }}
                        transition={{ type: "spring", stiffness: 320, damping: 24, delay: reduce ? 0 : 0.12 + idx * 0.06 }}
                        style={{ zIndex: isHot ? 30 : idx + 1 }}
                        className={cn("pointer-events-auto absolute", pos.cls, idx === 0 && "hidden lg:block")}
                      >
                        <Link
                          href={`/packages/${card.slug}`}
                          onMouseEnter={() => setHoveredCard(`outer-${idx}`)}
                          onMouseLeave={() => setHoveredCard(null)}
                          className={cn(
                            "group relative flex h-[116px] w-[90px] flex-col justify-between overflow-hidden rounded-[15px] p-2.5 text-left text-white shadow-[0_18px_36px_rgba(10,16,40,0.22)] ring-2 ring-white/90 transition-shadow hover:shadow-[0_24px_46px_rgba(30,75,230,0.34)] lg:h-[154px] lg:w-[120px] lg:rounded-[18px] lg:p-3 dark:ring-white/25",
                            card.accentRing,
                          )}
                        >
                          <Image
                            src={card.image}
                            alt={card.alt}
                            fill
                            priority={idx >= 1}
                            sizes="130px"
                            className="object-cover transition-transform duration-500 group-hover:scale-110"
                          />
                          <span aria-hidden className="absolute inset-0 bg-gradient-to-b from-black/40 via-transparent to-black/80" />
                          <span className="relative z-10 w-fit rounded-md bg-white/20 px-1.5 py-0.5 font-mono text-[8.5px] font-bold tracking-[0.08em] backdrop-blur-md lg:text-[9.5px]">
                            {card.code} · {nights}N
                          </span>
                          <span className="relative z-10">
                            <span className="block font-display text-[13px] leading-tight font-extrabold lg:text-[15.5px]">
                              {card.label}
                            </span>
                            {price ? (
                              <span className="mt-0.5 block text-[9.5px] font-semibold text-white/90 lg:text-[10.5px]">
                                {formatInr(price)}
                              </span>
                            ) : null}
                          </span>
                        </Link>
                      </motion.div>
                    );
                  })}
                </AnimatePresence>
              </motion.div>

              {/* Dark-Bordered Sleek Capsule Pocket holding 3 Interactive Cards */}
              <motion.div
                initial={reduce ? false : { opacity: 0, scaleX: 0.86 }}
                animate={{ opacity: 1, scaleX: 1 }}
                transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1], delay: 0.08 }}
                className="relative z-[5] h-[82px] w-[280px] overflow-hidden rounded-[18px] border-[3.5px] border-[#131724] bg-white shadow-[0_20px_40px_rgba(10,16,40,0.14)] lg:h-[110px] lg:w-[384px] lg:rounded-[22px] lg:border-[4px] dark:border-white/80 dark:bg-[#0d1430] dark:shadow-[0_22px_48px_rgba(0,0,0,0.65)]"
              >
                <AnimatePresence mode="popLayout">
                  {deck.pocket.map((card, idx) => {
                    const pos = pocketPositions[idx];
                    const pkg = pkgBySlug.get(card.slug);
                    const price = pkg ? shownPrice(pkg) : null;
                    const isHot = hoveredCard === `pocket-${idx}`;
                    return (
                      <motion.div
                        key={`${scope}-pocket-${card.slug}-${idx}`}
                        initial={reduce ? false : { opacity: 0, y: 44, rotate: pos.restRotate - 8 }}
                        animate={{
                          opacity: 1,
                          y: isHot ? -14 : 0,
                          rotate: isHot ? pos.restRotate + 7 : pos.restRotate,
                          scale: isHot ? 1.07 : 1,
                        }}
                        exit={reduce ? undefined : { opacity: 0, y: 36 }}
                        transition={{ type: "spring", stiffness: 320, damping: 24, delay: reduce ? 0 : 0.16 + idx * 0.06 }}
                        style={{ zIndex: isHot ? 20 : idx + 1 }}
                        className={cn("absolute", pos.cls)}
                      >
                        <Link
                          href={`/packages/${card.slug}`}
                          onMouseEnter={() => setHoveredCard(`pocket-${idx}`)}
                          onMouseLeave={() => setHoveredCard(null)}
                          className="group relative flex h-[112px] w-[112px] flex-col justify-start overflow-hidden rounded-[15px] p-2.5 text-left text-white shadow-[0_12px_26px_rgba(0,0,0,0.28)] ring-1 ring-white/40 lg:h-[144px] lg:w-[144px] lg:rounded-[17px] lg:p-3"
                        >
                          <Image
                            src={card.image}
                            alt={card.alt}
                            fill
                            priority
                            sizes="150px"
                            className="object-cover transition-transform duration-500 group-hover:scale-110"
                          />
                          <span aria-hidden className="absolute inset-0 bg-gradient-to-br from-black/55 via-black/15 to-transparent" />
                          <span className="relative z-10 w-fit rounded-md bg-white/22 px-1.5 py-0.5 font-mono text-[8.5px] font-bold tracking-[0.08em] backdrop-blur-md lg:text-[9.5px]">
                            {card.code}
                          </span>
                          <span className="relative z-10 mt-1.5 block font-display text-[13.5px] leading-tight font-extrabold lg:text-[16px]">
                            {card.label}
                          </span>
                          {price ? (
                            <span className="relative z-10 mt-0.5 block text-[9.5px] font-semibold text-white/90 lg:text-[10.5px]">
                              {formatInr(price)}
                            </span>
                          ) : null}
                        </Link>
                      </motion.div>
                    );
                  })}
                </AnimatePresence>
              </motion.div>

              {/* Playful animated pointer cursor overlapping pocket rim (Payway homage) */}
              <motion.div
                aria-hidden
                style={{ x: cursorX, y: cursorY }}
                animate={
                  reduce
                    ? undefined
                    : {
                        x: [0, 8, 2, 0],
                        y: [0, -6, 2, 0],
                      }
                }
                transition={{ duration: 4.8, repeat: Infinity, ease: "easeInOut" }}
                className="pointer-events-none absolute -bottom-7 left-5 z-20 drop-shadow-[0_10px_14px_rgba(14,19,36,0.26)] lg:-bottom-8 lg:left-7"
              >
                <svg width="42" height="42" viewBox="0 0 44 44" fill="none">
                  <path
                    d="M10 6L34 22L22 25L17 37L10 6Z"
                    className="fill-[#131724] stroke-white dark:fill-white dark:stroke-[#131724]"
                    strokeWidth="4"
                    strokeLinejoin="round"
                  />
                </svg>
              </motion.div>
            </div>

            <motion.span
              aria-hidden
              initial={reduce ? false : { opacity: 0, y: 26 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.55, ease: [0.22, 1, 0.36, 1], delay: 0.14 }}
              className="font-condensed text-[4.15rem] leading-[0.88] font-extrabold tracking-[-0.025em] text-[#131724] select-none sm:text-[6.2rem] lg:text-[9.1rem] dark:text-white"
            >
              that feel
            </motion.span>
          </div>

          {/* ROW 3: "effortless" + 3 Floating Tactile Trust Badges (desktop) */}
          <div className="relative mt-0.5 flex items-center justify-center sm:mt-1">
            <motion.span
              aria-hidden
              initial={reduce ? false : { opacity: 0, y: 26 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.58, ease: [0.22, 1, 0.36, 1], delay: 0.22 }}
              className="bg-gradient-to-r from-[#1e4be6] via-[#2b62ff] to-[#1e4be6] bg-clip-text font-condensed text-[4.35rem] leading-[0.9] font-extrabold tracking-[-0.025em] text-transparent select-none sm:text-[6.4rem] lg:text-[9.25rem] dark:from-[#5c84ff] dark:via-[#85a5ff] dark:to-[#5c84ff]"
            >
              effortless
            </motion.span>

            {/* 3 Tactile Floating Trust Badges on Desktop Right */}
            <motion.div
              style={{ x: tokensX, y: tokensY }}
              className="pointer-events-none absolute -right-[252px] top-1 hidden h-[148px] w-[224px] lg:block xl:-right-[268px]"
            >
              {/* Token 1: 50% Advance */}
              <motion.div
                initial={reduce ? false : { opacity: 0, scale: 0.65, rotate: 22 }}
                animate={
                  reduce
                    ? { opacity: 1, scale: 1, rotate: 9 }
                    : { opacity: 1, scale: 1, rotate: 9, y: [0, -5, 0] }
                }
                transition={{
                  opacity: { duration: 0.45, delay: 0.32 },
                  scale: { type: "spring", stiffness: 320, damping: 20, delay: 0.32 },
                  y: { duration: 5.2, repeat: Infinity, ease: "easeInOut", delay: 0.4 },
                }}
                className="pointer-events-auto absolute left-0 top-0 z-[1] flex size-[82px] flex-col items-center justify-center rounded-[20px] bg-[#161a26] text-sun shadow-[0_18px_34px_rgba(14,19,36,0.2)] ring-1 ring-white/10 transition-transform hover:scale-110"
              >
                <span className="font-display text-[25px] leading-none font-extrabold">50%</span>
                <span className="mt-1 font-mono text-[8.5px] font-bold tracking-[0.09em] text-white/85 uppercase">
                  Advance
                </span>
              </motion.div>

              {/* Token 2: MAA Direct Hub (Frosted Glass) */}
              <motion.div
                initial={reduce ? false : { opacity: 0, scale: 0.65, rotate: -18 }}
                animate={
                  reduce
                    ? { opacity: 1, scale: 1, rotate: -8 }
                    : { opacity: 1, scale: 1, rotate: -8, y: [0, 5, 0] }
                }
                transition={{
                  opacity: { duration: 0.45, delay: 0.4 },
                  scale: { type: "spring", stiffness: 320, damping: 20, delay: 0.4 },
                  y: { duration: 6, repeat: Infinity, ease: "easeInOut", delay: 0.8 },
                }}
                className="pointer-events-auto absolute left-[60px] top-[28px] z-[2] flex size-[82px] flex-col items-center justify-center rounded-[20px] border border-white/90 bg-white/75 text-[#ea580c] shadow-[0_18px_34px_rgba(14,19,36,0.14)] backdrop-blur-md transition-transform hover:scale-110 dark:border-white/20 dark:bg-white/10 dark:text-amber-300"
              >
                <span className="font-mono text-[19px] leading-none font-extrabold">MAA</span>
                <span className="mt-1 text-[9px] font-bold text-foreground">Direct Hub</span>
              </motion.div>

              {/* Token 3: Live Group Trips (Clickable -> /upcoming) */}
              <motion.div
                initial={reduce ? false : { opacity: 0, scale: 0.65, rotate: 8 }}
                animate={
                  reduce
                    ? { opacity: 1, scale: 1, rotate: -5 }
                    : { opacity: 1, scale: 1, rotate: -5, y: [0, -6, 0] }
                }
                transition={{
                  opacity: { duration: 0.45, delay: 0.48 },
                  scale: { type: "spring", stiffness: 320, damping: 20, delay: 0.48 },
                  y: { duration: 5.6, repeat: Infinity, ease: "easeInOut", delay: 1.2 },
                }}
                className="pointer-events-auto absolute left-[134px] top-[52px] z-[3]"
              >
                <Link
                  href="/upcoming"
                  className="flex size-[84px] flex-col items-center justify-center rounded-[20px] bg-gradient-to-br from-[#2b62ff] to-[#1e4be6] text-white shadow-[0_18px_34px_rgba(30,75,230,0.38)] ring-1 ring-white/25 transition-transform hover:scale-110"
                >
                  <span className="font-display text-[21px] leading-none font-extrabold">
                    {liveGroupCount} Live
                  </span>
                  <span className="mt-1 font-mono text-[8.5px] font-bold tracking-[0.06em] text-white/90 uppercase">
                    Group Trips
                  </span>
                </Link>
              </motion.div>
            </motion.div>
          </div>
        </div>

        {/* Concise Editorial Subtitle */}
        <motion.p
          initial={reduce ? false : { opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, delay: 0.3 }}
          className="mt-4 max-w-[520px] text-[0.86rem] leading-relaxed font-medium text-muted-foreground sm:mt-5 sm:text-[0.98rem] lg:mt-6 lg:text-base"
        >
          Tailored domestic &amp; international tours, honeymoon escapes, and fixed stranger trips — planned directly from Puducherry with zero guesswork.
        </motion.p>

        {/* ============================================================
            SMART DARK FILTER CAPSULE (Wired Live to /packages)
           ============================================================ */}
        <motion.form
          onSubmit={handleSearchSubmit}
          initial={reduce ? false : { opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.55, ease: [0.22, 1, 0.36, 1], delay: 0.36 }}
          className="mt-5 grid w-full max-w-[840px] grid-cols-2 gap-1.5 rounded-[20px] bg-[#131724] p-2 text-left text-white shadow-[0_24px_54px_rgba(10,16,40,0.22),0_0_0_4px_rgba(255,255,255,0.92)] sm:mt-6 sm:grid-cols-3 sm:gap-2 sm:rounded-[22px] sm:p-2.5 lg:mt-7 lg:grid-cols-[1.15fr_1fr_1fr_auto] lg:items-center lg:gap-1.5 lg:p-2 dark:bg-[#0e1530] dark:shadow-[0_24px_60px_rgba(0,0,0,0.65),0_0_0_1px_rgba(255,255,255,0.14)]"
        >
          <div className="col-span-2 sm:col-span-1">
            <HeroSelectField
              label="Who's going"
              value={style}
              onChange={setStyle}
              items={TRAVELLER_ITEMS}
              withDivider
            />
          </div>
          <div>
            <HeroSelectField
              label="Budget / person"
              value={maxPrice}
              onChange={setMaxPrice}
              items={BUDGET_ITEMS}
              withDivider
            />
          </div>
          <div>
            <HeroSelectField
              label="Duration"
              value={maxNights}
              onChange={setMaxNights}
              items={DURATION_ITEMS}
            />
          </div>

          <button
            type="submit"
            className="group relative col-span-2 inline-flex h-12 cursor-pointer items-center justify-center gap-2 overflow-hidden rounded-[13px] bg-brand px-6 font-display text-[0.95rem] font-extrabold text-white shadow-[0_12px_26px_rgba(30,75,230,0.45)] transition hover:brightness-110 active:scale-[0.98] sm:col-span-3 sm:h-12 sm:rounded-[15px] lg:col-span-1 lg:h-[58px] lg:px-7 lg:text-[1rem]"
          >
            <Sparkles className="size-4 text-sun transition-transform duration-300 group-hover:rotate-12" />
            <span className="tabular-nums">
              {matchingPackages.length > 0
                ? `Find ${matchingPackages.length} ${matchingPackages.length === 1 ? "trip" : "trips"}`
                : "Explore all trips"}
            </span>
            <ArrowUpRight className="size-4 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
            {/* Signature Payway-inspired angled sun corner */}
            <span
              aria-hidden
              className="pointer-events-none absolute top-0 right-0 size-0 border-t-0 border-r-[22px] border-b-[22px] border-l-0 border-r-sun border-b-transparent"
            />
          </button>
        </motion.form>

        {/* Live Quick-Action & Trust Chips */}
        <motion.div
          initial={reduce ? false : { opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.45, delay: 0.45 }}
          className="mt-4 flex flex-wrap items-center justify-center gap-2 text-[0.72rem] font-semibold text-muted-foreground sm:mt-5 sm:gap-2.5 sm:text-xs"
        >
          <Link
            href={nextDeparture ? `/upcoming/${nextDeparture.id}` : "/upcoming"}
            className="inline-flex items-center gap-1.5 rounded-full border border-border/80 bg-card/90 px-3 py-1.5 text-foreground shadow-xs transition hover:border-brand/50 hover:text-brand dark:bg-white/5"
          >
            <span className="relative flex size-2">
              <span className="absolute inset-0 animate-ping rounded-full bg-emerald-400 opacity-75" />
              <span className="relative size-2 rounded-full bg-emerald-500" />
            </span>
            <span>
              {nextDeparture
                ? `${nextDeparture.title} · ${nextDeparture.seatsLeft} seats left`
                : `${liveGroupCount} Stranger Trips open`}
            </span>
            <ArrowUpRight className="size-3 text-muted-foreground" />
          </Link>

          <Link
            href="/domestic"
            className="inline-flex items-center gap-1 rounded-full border border-border/80 bg-card/90 px-3 py-1.5 text-foreground/85 transition hover:border-brand/50 hover:text-brand dark:bg-white/5"
          >
            Domestic from {formatInr(minDomesticPrice)}
          </Link>

          <a
            href={whatsapp()}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 rounded-full border border-border/80 bg-card/90 px-3 py-1.5 text-foreground/85 transition hover:border-emerald-500/60 hover:text-emerald-600 dark:bg-white/5 dark:hover:text-emerald-400"
          >
            <MessageCircle className="size-3.5 text-emerald-500" />
            Plan on WhatsApp
          </a>
        </motion.div>
      </div>
    </section>
  );
}

function HeroSelectField({
  label,
  value,
  onChange,
  items,
  withDivider = false,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  items: SelectOption[];
  withDivider?: boolean;
}) {
  return (
    <SelectPrimitive.Root value={value} onValueChange={(v) => onChange(v ?? "")} items={items} modal={false}>
      <SelectPrimitive.Trigger
        aria-label={label}
        className={cn(
          "group flex w-full cursor-pointer flex-col justify-center rounded-xl bg-white/[0.06] px-3.5 py-2.5 text-left transition hover:bg-white/[0.11] focus-visible:outline-2 focus-visible:outline-brand lg:rounded-xl lg:bg-transparent lg:px-4 lg:py-2",
          withDivider && "lg:rounded-r-none lg:border-r lg:border-white/12",
        )}
      >
        <span className="font-mono text-[9.5px] font-semibold tracking-[0.12em] text-white/55 uppercase sm:text-[10px]">
          {label}
        </span>
        <span className="mt-0.5 flex items-center justify-between gap-2 text-[0.84rem] font-semibold text-white sm:text-[0.9rem]">
          <SelectPrimitive.Value className="truncate" />
          <ChevronDown className="size-3.5 shrink-0 text-white/55 transition-transform duration-200 group-data-[popup-open]:rotate-180" />
        </span>
      </SelectPrimitive.Trigger>

      <SelectPrimitive.Portal>
        <SelectPrimitive.Positioner alignItemWithTrigger={false} align="start" sideOffset={10} className="z-50">
          <SelectPrimitive.Popup
            data-lenis-prevent
            className="min-w-(--anchor-width) overflow-hidden rounded-2xl border border-white/15 bg-[#121728]/96 p-1.5 text-white shadow-[0_24px_50px_rgba(0,0,0,0.55)] backdrop-blur-xl outline-none"
          >
            {items.map((item) => (
              <SelectPrimitive.Item
                key={item.value}
                value={item.value}
                className="flex cursor-pointer items-center justify-between gap-5 rounded-xl px-3 py-2 text-sm font-medium text-white/90 outline-none select-none data-[highlighted]:bg-white/14 data-[highlighted]:text-white data-[selected]:font-bold data-[selected]:text-sun"
              >
                <SelectPrimitive.ItemText>{item.label}</SelectPrimitive.ItemText>
                <SelectPrimitive.ItemIndicator>
                  <Check className="size-3.5 text-sun" />
                </SelectPrimitive.ItemIndicator>
              </SelectPrimitive.Item>
            ))}
          </SelectPrimitive.Popup>
        </SelectPrimitive.Positioner>
      </SelectPrimitive.Portal>
    </SelectPrimitive.Root>
  );
}
