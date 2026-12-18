"use client";

import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useRef, useState } from "react";
import {
  AnimatePresence,
  motion,
  useMotionValue,
  useReducedMotion,
  useSpring,
  useTransform,
  type PanInfo,
} from "motion/react";
import { Select as SelectPrimitive } from "@base-ui/react/select";
import {
  ArrowUpRight,
  Briefcase,
  Check,
  ChevronDown,
  Heart,
  MessageCircle,
  Plane,
  SlidersHorizontal,
  Sparkles,
} from "lucide-react";
import { filterPackages, shownPrice } from "@/lib/data/packages";
import { useContactLinks, useLiveDepartures, useLivePackages } from "@/lib/data/live";
import type { Region, TravelPackage, TravelStyle } from "@/lib/types";
import { cn } from "@/lib/utils";
import { CipherReveal, GlyphLottery } from "./hero-text-fx";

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
const ACCENT_WORDS = ["effortless", "seamless", "memorable"] as const;
const PANO_INTERVAL_MS = 4500;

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

/** Hand-picked vibrant magazine-cover photography for outer fanned cards + Live Panorama Window. */
const DECKS: Record<
  ScopeMode,
  {
    outer: [PassCardSpec, PassCardSpec, PassCardSpec];
    panoramas: PassCardSpec[];
  }
> = {
  all: {
    outer: [
      { slug: "dubai", label: "Dubai", code: "DXB", image: "/media/dubai-2.webp", alt: "Golden desert sunset in Dubai", accentRing: "ring-amber-300/90", fallbackNights: 4 },
      { slug: "ladakh", label: "Ladakh", code: "IXL", image: "/media/ladakh.webp", alt: "Nubra Valley dunes and Himalayan snow peaks in Ladakh", fallbackNights: 5 },
      { slug: "singapore", label: "Singapore", code: "SIN", image: "/media/singapore.webp", alt: "Marina Bay waterfront at twilight in Singapore", fallbackNights: 4 },
    ],
    panoramas: [
      { slug: "maldives", label: "Maldives", code: "MLE", image: "/media/maldives-5.webp", alt: "Beach hammock over crystal turquoise lagoon in the Maldives", fallbackNights: 4 },
      { slug: "phuket-krabi", label: "Phi Phi Islands", code: "HKT", image: "/media/thailand-2.webp", alt: "Maya Bay limestone cliffs and turquoise water in Thailand", fallbackNights: 4 },
      { slug: "munnar-alleppey", label: "Munnar Hills", code: "COK", image: "/media/munnar-alleppey-3.webp", alt: "Emerald tea hills and tranquil lake in Munnar, Kerala", fallbackNights: 3 },
      { slug: "lakshadweep", label: "Lakshadweep", code: "AGX", image: "/media/lakshadweep.webp", alt: "Palm trees and azure coral lagoon in Lakshadweep", fallbackNights: 4 },
    ],
  },
  India: {
    outer: [
      { slug: "ladakh", label: "Ladakh", code: "IXL", image: "/media/ladakh.webp", alt: "Nubra Valley dunes and snow peaks in Ladakh", accentRing: "ring-sky-300/90", fallbackNights: 5 },
      { slug: "kashmir", label: "Kashmir", code: "SXR", image: "/media/kashmir.webp", alt: "Shikaras on Dal Lake below snow-capped mountains", fallbackNights: 4 },
      { slug: "udaipur-jaipur", label: "Udaipur", code: "UDR", image: "/media/udaipur-jaipur.webp", alt: "City Palace overlooking Lake Pichola in Udaipur", fallbackNights: 4 },
    ],
    panoramas: [
      { slug: "lakshadweep", label: "Lakshadweep", code: "AGX", image: "/media/lakshadweep.webp", alt: "Palm trees and turquoise reef lagoon in Lakshadweep", fallbackNights: 4 },
      { slug: "munnar-alleppey", label: "Munnar Hills", code: "COK", image: "/media/munnar-alleppey-3.webp", alt: "Lush green tea gardens and lake in Munnar", fallbackNights: 3 },
      { slug: "andaman", label: "Andaman Islands", code: "IXZ", image: "/media/andaman.webp", alt: "Radhanagar Beach white sands on Havelock Island", fallbackNights: 4 },
      { slug: "kashmir", label: "Dal Lake, Kashmir", code: "SXR", image: "/media/kashmir.webp", alt: "Snowy Himalayan peaks above Dal Lake in Kashmir", fallbackNights: 4 },
    ],
  },
  International: {
    outer: [
      { slug: "dubai", label: "Dubai", code: "DXB", image: "/media/dubai-2.webp", alt: "Glowing sun setting over Dubai desert dunes", accentRing: "ring-amber-300/90", fallbackNights: 4 },
      { slug: "singapore", label: "Singapore", code: "SIN", image: "/media/singapore.webp", alt: "Marina Bay Sands and waterfront at dusk", fallbackNights: 4 },
      { slug: "bali", label: "Bali", code: "DPS", image: "/media/bali.webp", alt: "Lush emerald rice terraces in Ubud, Bali", fallbackNights: 5 },
    ],
    panoramas: [
      { slug: "maldives", label: "Maldives", code: "MLE", image: "/media/maldives-5.webp", alt: "Hammock over crystal turquoise water in the Maldives", fallbackNights: 4 },
      { slug: "phuket-krabi", label: "Phi Phi Islands", code: "HKT", image: "/media/thailand-2.webp", alt: "Limestone cliffs at Maya Bay, Phi Phi Islands", fallbackNights: 4 },
      { slug: "phuket-krabi", label: "Railay, Krabi", code: "KBV", image: "/media/thailand.webp", alt: "Railay Beach karst cliffs and clear water in Krabi", fallbackNights: 4 },
      { slug: "dubai", label: "Dubai Dunes", code: "DXB", image: "/media/dubai-2.webp", alt: "Sunset over golden desert dunes in Dubai", fallbackNights: 4 },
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

  // Interactive sync state: outer fan hover/tap -> Live Panorama Window
  const [syncedCard, setSyncedCard] = useState<PassCardSpec | null>(null);
  const [panoIdx, setPanoIdx] = useState(0);
  const [panoPaused, setPanoPaused] = useState(false);

  // Rotating Glyph Lottery accent word
  const [wordIdx, setWordIdx] = useState(0);

  // Mobile collapsible filter drawer
  const [filtersOpen, setFiltersOpen] = useState(false);

  // Subtle magnetic pointer parallax across the hero stage (desktop/mouse only)
  const mx = useMotionValue(0);
  const my = useMotionValue(0);
  const sx = useSpring(mx, { stiffness: 120, damping: 22, mass: 0.6 });
  const sy = useSpring(my, { stiffness: 120, damping: 22, mass: 0.6 });
  const outerX = useTransform(sx, [-0.5, 0.5], reduce ? [0, 0] : [-10, 10]);
  const outerY = useTransform(sy, [-0.5, 0.5], reduce ? [0, 0] : [-8, 8]);
  const tokensX = useTransform(sx, [-0.5, 0.5], reduce ? [0, 0] : [9, -9]);
  const tokensY = useTransform(sy, [-0.5, 0.5], reduce ? [0, 0] : [6, -6]);

  // Mobile panorama swipe tilt
  const mobileDragX = useMotionValue(0);
  const mobileDragRotate = useTransform(mobileDragX, [-120, 0, 120], reduce ? [0, 0, 0] : [-3.5, 0, 3.5]);

  const deck = DECKS[scope];
  const scopeMeta = SCOPE_META[scope];

  // Auto-cycle panoramic window every 4.5s across all viewports unless hovered/synced/reduced-motion
  useEffect(() => {
    if (reduce || panoPaused || syncedCard) return;
    const t = setInterval(() => {
      setPanoIdx((i) => (i + 1) % deck.panoramas.length);
    }, PANO_INTERVAL_MS);
    return () => clearInterval(t);
  }, [reduce, panoPaused, syncedCard, deck.panoramas.length]);

  // Auto-cycle Glyph Lottery word every 5.2s across all viewports
  useEffect(() => {
    if (reduce) return;
    const t = setInterval(() => {
      setWordIdx((i) => (i + 1) % ACCENT_WORDS.length);
    }, 5200);
    return () => clearInterval(t);
  }, [reduce]);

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
    setPanoIdx(0);
    setSyncedCard(null);
    setWordIdx((i) => (i + 1) % ACCENT_WORDS.length);
  };

  const stepPanorama = (delta: number) => {
    setSyncedCard(null);
    setPanoIdx((curr) => (curr + delta + deck.panoramas.length) % deck.panoramas.length);
  };

  const handleMobilePanoDragEnd = (_: MouseEvent | TouchEvent | PointerEvent, info: PanInfo) => {
    const threshold = 42;
    const velocity = info.velocity.x;
    if (info.offset.x < -threshold || velocity < -350) {
      stepPanorama(1);
    } else if (info.offset.x > threshold || velocity > 350) {
      stepPanorama(-1);
    }
  };

  const handleMobileFanTap = (card: PassCardSpec) => {
    const isAlreadySynced = syncedCard?.slug === card.slug && syncedCard?.label === card.label;
    if (isAlreadySynced) {
      router.push(`/packages/${card.slug}`);
      return;
    }
    setSyncedCard(card);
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

  const nextDeparture = useMemo(() => {
    const open = departures.filter((d) => d.seatsLeft > 0);
    return open[0] ?? departures[0] ?? null;
  }, [departures]);

  const liveGroupCount = departures.filter((d) => d.seatsLeft > 0).length || 3;

  // Active panorama in the rounded capsule window (synced card takes instant priority!)
  const activePanorama = syncedCard ?? deck.panoramas[panoIdx % deck.panoramas.length];
  const activePanoPkg = pkgBySlug.get(activePanorama.slug);
  const activePanoPrice = activePanoPkg ? shownPrice(activePanoPkg) : null;
  const activePanoNights = activePanoPkg?.nights ?? activePanorama.fallbackNights;

  const activeFilterCount = Number(Boolean(style)) + Number(Boolean(maxPrice)) + Number(Boolean(maxNights));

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

  // 1-Tap Quick-Filter preset toggles
  const toggleHoneymoon = () => setStyle((s) => (s === "Honeymoon" ? "" : "Honeymoon"));
  const toggleUnder15k = () => setMaxPrice((p) => (p === "15000" ? "" : "15000"));
  const toggleWeekend = () => setMaxNights((n) => (n === "3" ? "" : "3"));

  const outerPositions = [
    { cls: "-left-[162px] bottom-[80px] z-[1] lg:-left-[174px] lg:bottom-[86px]", restRotate: -22 },
    { cls: "-left-[34px] bottom-[48px] z-[2] md:-left-[48px] lg:-left-[88px] lg:bottom-[54px]", restRotate: -16 },
    { cls: "left-[20px] bottom-[18px] z-[2] md:left-[14px] lg:-left-[4px]", restRotate: -11 },
  ] as const;

  // Two fanned cards peeking behind the mobile panorama stage
  const mobileFanCards = [
    { card: deck.outer[1], restRotate: -9, posCls: "left-1.5 -top-4" },
    { card: deck.outer[0], restRotate: 9, posCls: "right-1.5 -top-4" },
  ] as const;

  const progressKey = `${scope}-${activePanorama.slug}-${panoIdx}`;

  return (
    <section
      ref={sectionRef}
      onPointerMove={handlePointerMove}
      onPointerLeave={handlePointerLeave}
      aria-label="Through Vacations — Find your next holiday"
      className="relative isolate mx-2 overflow-hidden rounded-[1.5rem] border border-border/70 bg-[radial-gradient(ellipse_at_50%_0%,#ffffff_0%,#f4f6fc_58%,#eaeff9_100%)] text-foreground shadow-[0_20px_48px_-28px_rgba(10,20,60,0.22)] sm:mx-4 sm:rounded-[2rem] dark:border-white/10 dark:bg-[radial-gradient(ellipse_at_50%_0%,#121a3d_0%,#080d22_58%,#050816_100%)] dark:shadow-[0_24px_70px_-30px_rgba(0,0,0,0.85)]"
    >
      {/* Subtle architectural ambient light orbs (GPU-composited gentle drift across all breakpoints) */}
      <motion.div
        aria-hidden
        animate={reduce ? undefined : { scale: [1, 1.08, 1], opacity: [0.82, 1, 0.82] }}
        transition={{ duration: 9, repeat: Infinity, ease: "easeInOut" }}
        className="pointer-events-none absolute -top-24 left-1/2 -z-10 h-[260px] w-[420px] -translate-x-1/2 rounded-full bg-[radial-gradient(circle,rgba(30,75,230,0.11)_0%,transparent_70%)] sm:-top-32 sm:h-[420px] sm:w-[780px] dark:bg-[radial-gradient(circle,rgba(79,115,255,0.22)_0%,transparent_70%)]"
      />
      <motion.div
        aria-hidden
        animate={reduce ? undefined : { scale: [1, 1.1, 1], opacity: [0.75, 1, 0.75] }}
        transition={{ duration: 11, repeat: Infinity, ease: "easeInOut", delay: 1.5 }}
        className="pointer-events-none absolute -bottom-20 right-[-12%] -z-10 h-[220px] w-[260px] rounded-full bg-[radial-gradient(circle,rgba(255,210,63,0.18)_0%,transparent_70%)] sm:-bottom-28 sm:right-[-8%] sm:h-[340px] sm:w-[420px] dark:bg-[radial-gradient(circle,rgba(255,210,63,0.1)_0%,transparent_70%)]"
      />

      <div className="mx-auto flex max-w-7xl flex-col items-center px-3.5 pt-4 pb-5 text-center sm:px-8 sm:pt-9 sm:pb-10 lg:min-h-[39rem] lg:justify-center lg:px-10 lg:pt-12 lg:pb-12">
        {/* ============================================================
            KINETIC 3-LINE DISPLAY LOCKUP (Tactile Pass v2 — Adaptive)
           ============================================================ */}
        <h1 className="sr-only">Through Vacations — Book Pondicherry, Domestic India &amp; International Tour Packages</h1>

        <div className="relative flex w-full max-w-[1080px] flex-col items-center">
          {/* ROW 1: "Holidays" + Interactive Tactile Scope Toggle */}
          <div className="flex flex-wrap items-center justify-center gap-2 sm:gap-5">
            <motion.span
              aria-hidden
              initial={reduce ? false : { opacity: 0, y: 24 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
              className="font-condensed text-[clamp(3.15rem,14.5vw,4.35rem)] leading-[0.88] font-extrabold tracking-[-0.025em] text-[#131724] select-none sm:text-[6.1rem] lg:text-[9.1rem] dark:text-white"
            >
              Holidays
            </motion.span>

            {/* Interactive 3-state tactile toggle switch (All -> Domestic -> International) */}
            <motion.button
              type="button"
              onClick={cycleScope}
              aria-label={`Switch destination scope. ${scopeMeta.hint}. Tap to change.`}
              title="Tap to switch between India & Abroad, Domestic, and International"
              initial={reduce ? false : { opacity: 0, scale: 0.72, rotate: -6 }}
              animate={{ opacity: 1, scale: 1, rotate: reduce ? 0 : 10 }}
              whileHover={reduce ? undefined : { scale: 1.07, rotate: 6 }}
              whileTap={{ scale: 0.92, rotate: 4 }}
              transition={{ type: "spring", stiffness: 360, damping: 22, delay: 0.08 }}
              className={cn(
                "group relative inline-flex cursor-pointer items-center gap-1.5 rounded-full bg-gradient-to-br p-1 pr-2.5 text-white ring-[2.5px] ring-white/90 transition-colors duration-300 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-brand sm:gap-2.5 sm:p-2 sm:pr-4 sm:ring-4 dark:ring-white/15",
                scopeMeta.gradient,
                scopeMeta.glow,
              )}
            >
              <motion.span
                layout
                transition={{ type: "spring", stiffness: 500, damping: 28 }}
                className={cn(
                  "grid size-6 place-items-center rounded-full bg-white text-[#131724] shadow-[0_4px_12px_rgba(0,0,0,0.2)] sm:size-9 lg:size-11",
                  scope === "International" && "order-2",
                )}
              >
                <motion.span
                  key={scope}
                  initial={reduce ? false : { rotate: -40, scale: 0.7 }}
                  animate={{ rotate: 0, scale: 1 }}
                  transition={{ type: "spring", stiffness: 420, damping: 20 }}
                >
                  <Plane className="size-3 sm:size-4 lg:size-5" />
                </motion.span>
              </motion.span>
              <AnimatePresence mode="wait">
                <motion.span
                  key={scope}
                  initial={reduce ? false : { opacity: 0, y: 5 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={reduce ? undefined : { opacity: 0, y: -5 }}
                  transition={{ duration: 0.16 }}
                  className="text-left font-mono text-[8px] leading-[1.12] font-bold tracking-[0.08em] uppercase sm:text-[10px] lg:text-[11px]"
                >
                  {scopeMeta.line1}
                  <br />
                  {scopeMeta.line2}
                </motion.span>
              </AnimatePresence>
            </motion.button>
          </div>

          {/* ROW 2: Tablet & Desktop Fanned Outer Cards + Live Panorama Window + "that feel" */}
          <div className="mt-0.5 flex items-center justify-center gap-3 sm:mt-2 sm:gap-5 lg:gap-6">
            {/* Tablet & Desktop Card Fan + Live Panorama Capsule */}
            <div className="relative hidden h-[86px] w-[264px] shrink-0 items-end justify-center sm:flex md:w-[290px] lg:h-[116px] lg:w-[392px]">
              {/* 3 Outer Fanned Photo Pass Cards (Hover/Focus syncs the Live Panorama Window) */}
              <motion.div style={{ x: outerX, y: outerY }} className="pointer-events-none absolute inset-0">
                <AnimatePresence mode="popLayout">
                  {deck.outer.map((card, idx) => {
                    const pos = outerPositions[idx];
                    const pkg = pkgBySlug.get(card.slug);
                    const price = pkg ? shownPrice(pkg) : null;
                    const nights = pkg?.nights ?? card.fallbackNights;
                    const isSynced = syncedCard?.slug === card.slug && syncedCard?.label === card.label;
                    return (
                      <motion.div
                        key={`${scope}-outer-${card.slug}-${idx}`}
                        initial={reduce ? false : { opacity: 0, y: 38, x: 24, rotate: -4, scale: 0.86 }}
                        animate={{
                          opacity: 1,
                          y: isSynced ? -22 : 0,
                          x: 0,
                          rotate: isSynced ? pos.restRotate + 9 : pos.restRotate,
                          scale: isSynced ? 1.09 : 1,
                        }}
                        exit={reduce ? undefined : { opacity: 0, y: 24, scale: 0.85 }}
                        transition={{ type: "spring", stiffness: 320, damping: 24, delay: reduce ? 0 : 0.12 + idx * 0.06 }}
                        style={{ zIndex: isSynced ? 30 : idx + 1 }}
                        className={cn("pointer-events-auto absolute", pos.cls, idx === 0 && "hidden lg:block")}
                      >
                        <Link
                          href={`/packages/${card.slug}`}
                          onMouseEnter={() => setSyncedCard(card)}
                          onMouseLeave={() => setSyncedCard(null)}
                          onFocus={() => setSyncedCard(card)}
                          onBlur={() => setSyncedCard(null)}
                          className={cn(
                            "group relative flex h-[112px] w-[86px] flex-col justify-between overflow-hidden rounded-[15px] p-2.5 text-left text-white shadow-[0_18px_36px_rgba(10,16,40,0.22)] ring-2 ring-white/90 transition-shadow hover:shadow-[0_24px_46px_rgba(30,75,230,0.38)] lg:h-[154px] lg:w-[120px] lg:rounded-[18px] lg:p-3 dark:ring-white/25",
                            isSynced && "ring-sun",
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

              {/* Sleek Live Panorama Window (Full-Bleed + Card-to-Window Sync + Cipher Reveal) */}
              <motion.div
                initial={reduce ? false : { opacity: 0, scaleX: 0.88 }}
                animate={{ opacity: 1, scaleX: 1 }}
                transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1], delay: 0.08 }}
                onMouseEnter={() => setPanoPaused(true)}
                onMouseLeave={() => setPanoPaused(false)}
                className="group/pano relative z-[6] h-[84px] w-[260px] overflow-hidden rounded-[20px] border-[3.5px] border-[#131724] bg-[#0c1328] shadow-[0_22px_44px_rgba(10,16,40,0.2)] md:w-[284px] lg:h-[112px] lg:w-[388px] lg:rounded-[24px] lg:border-[4px] dark:border-white/85 dark:shadow-[0_24px_54px_rgba(0,0,0,0.7)]"
              >
                <AnimatePresence initial={false}>
                  <motion.div
                    key={`${scope}-${activePanorama.slug}-${activePanorama.image}`}
                    initial={reduce ? false : { opacity: 0, scale: 1.1 }}
                    animate={{ opacity: 1, scale: 1.02 }}
                    exit={reduce ? undefined : { opacity: 0, scale: 0.98 }}
                    transition={{ duration: 0.55, ease: [0.22, 1, 0.36, 1] }}
                    className="absolute inset-0"
                  >
                    <Image
                      src={activePanorama.image}
                      alt={activePanorama.alt}
                      fill
                      priority
                      sizes="(min-width: 1024px) 390px, 285px"
                      className="object-cover transition-transform duration-700 group-hover/pano:scale-105"
                    />
                    <span
                      aria-hidden
                      className="absolute inset-0 bg-gradient-to-r from-[#060c1f]/80 via-[#060c1f]/25 to-[#060c1f]/45"
                    />
                  </motion.div>
                </AnimatePresence>

                {/* Live Auto-Advance Progress Line */}
                {!reduce && !panoPaused && !syncedCard && (
                  <motion.span
                    key={progressKey}
                    aria-hidden
                    initial={{ scaleX: 0 }}
                    animate={{ scaleX: 1 }}
                    transition={{ duration: PANO_INTERVAL_MS / 1000, ease: "linear" }}
                    className="pointer-events-none absolute top-0 left-0 z-20 h-[2.5px] w-full origin-left bg-gradient-to-r from-sun via-amber-300 to-white/90"
                  />
                )}

                {/* Clickable Full-Window Link */}
                <Link
                  href={`/packages/${activePanorama.slug}`}
                  className="relative z-10 flex h-full w-full items-end justify-between p-3 text-left text-white lg:p-3.5"
                >
                  <div className="min-w-0">
                    <span className="inline-flex items-center gap-1.5 rounded-full bg-white/18 px-2 py-0.5 font-mono text-[8.5px] font-bold tracking-[0.1em] text-white backdrop-blur-md lg:text-[9.5px]">
                      <span className="size-1.5 rounded-full bg-sun" />
                      <CipherReveal text={`${activePanorama.code} · ${activePanoNights}N`} />
                    </span>
                    <div className="mt-1 flex items-baseline gap-2">
                      <span className="truncate font-display text-[15px] leading-none font-extrabold lg:text-[20px]">
                        <CipherReveal text={activePanorama.label} durationMs={300} />
                      </span>
                      {activePanoPrice ? (
                        <span className="shrink-0 font-mono text-[10px] font-bold text-sun lg:text-[11.5px]">
                          {formatInr(activePanoPrice)}
                        </span>
                      ) : null}
                    </div>
                  </div>

                  <span className="grid size-7 shrink-0 place-items-center rounded-full bg-white/20 text-white backdrop-blur-md transition group-hover/pano:bg-white group-hover/pano:text-[#131724] lg:size-8">
                    <ArrowUpRight className="size-3.5 lg:size-4" />
                  </span>
                </Link>

                {/* Subtle Interactive Stepper Dots (top-right inside panorama window) */}
                {!syncedCard && (
                  <div className="absolute top-2.5 right-3 z-20 flex items-center gap-1">
                    {deck.panoramas.map((p, idx) => (
                      <button
                        key={p.slug + idx}
                        type="button"
                        aria-label={`Preview ${p.label}`}
                        onClick={(e) => {
                          e.preventDefault();
                          e.stopPropagation();
                          setPanoIdx(idx);
                        }}
                        className={cn(
                          "h-1.5 cursor-pointer rounded-full transition-all",
                          idx === panoIdx % deck.panoramas.length
                            ? "w-4 bg-white"
                            : "w-1.5 bg-white/45 hover:bg-white/80",
                        )}
                      />
                    ))}
                  </div>
                )}
              </motion.div>
            </div>

            <motion.span
              aria-hidden
              initial={reduce ? false : { opacity: 0, y: 22 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1], delay: 0.12 }}
              className="font-condensed text-[clamp(3.15rem,14.5vw,4.35rem)] leading-[0.88] font-extrabold tracking-[-0.025em] text-[#131724] select-none sm:text-[6.1rem] lg:text-[9.1rem] dark:text-white"
            >
              that feel
            </motion.span>
          </div>

          {/* ROW 3: Glyph Lottery Rotating Word + 3 Clickable Floating Action Badges (Desktop Right) */}
          <div className="relative mt-0.5 flex items-center justify-center sm:mt-1">
            <div className="font-condensed text-[clamp(3.25rem,15vw,4.45rem)] leading-[0.94] font-extrabold tracking-[-0.025em] select-none sm:text-[6.4rem] lg:text-[9.25rem]">
              <GlyphLottery word={ACCENT_WORDS[wordIdx]} />
            </div>

            {/* 3 Clickable Floating Action Badges on Desktop Right */}
            <motion.div
              style={{ x: tokensX, y: tokensY }}
              className="pointer-events-none absolute -right-[266px] top-1 hidden h-[152px] w-[238px] lg:block xl:-right-[282px]"
            >
              {/* Badge 1: Our Services (/services) */}
              <motion.div
                initial={reduce ? false : { opacity: 0, scale: 0.65, rotate: 22 }}
                animate={
                  reduce
                    ? { opacity: 1, scale: 1, rotate: 8 }
                    : { opacity: 1, scale: 1, rotate: 8, y: [0, -5, 0] }
                }
                transition={{
                  opacity: { duration: 0.45, delay: 0.32 },
                  scale: { type: "spring", stiffness: 320, damping: 20, delay: 0.32 },
                  y: { duration: 5.2, repeat: Infinity, ease: "easeInOut", delay: 0.4 },
                }}
                className="pointer-events-auto absolute -left-2 top-0 z-[1]"
              >
                <Link
                  href="/services"
                  className="group flex size-[86px] flex-col items-center justify-center rounded-[20px] bg-[#161a26] px-1.5 text-center text-white shadow-[0_18px_34px_rgba(14,19,36,0.22)] ring-1 ring-white/12 transition-transform hover:scale-110"
                >
                  <Briefcase className="size-5 text-sun transition-transform group-hover:-rotate-6" />
                  <span className="mt-1.5 font-display text-[11.5px] leading-tight font-extrabold">
                    Our Services
                  </span>
                  <span className="mt-0.5 font-mono text-[7.5px] font-semibold tracking-wider text-white/65 uppercase">
                    Flights · Visa
                  </span>
                </Link>
              </motion.div>

              {/* Badge 2: Customize Trip (/plan) */}
              <motion.div
                initial={reduce ? false : { opacity: 0, scale: 0.65, rotate: -18 }}
                animate={
                  reduce
                    ? { opacity: 1, scale: 1, rotate: -7 }
                    : { opacity: 1, scale: 1, rotate: -7, y: [0, 5, 0] }
                }
                transition={{
                  opacity: { duration: 0.45, delay: 0.4 },
                  scale: { type: "spring", stiffness: 320, damping: 20, delay: 0.4 },
                  y: { duration: 6, repeat: Infinity, ease: "easeInOut", delay: 0.8 },
                }}
                className="pointer-events-auto absolute left-[72px] top-[30px] z-[2]"
              >
                <Link
                  href="/plan"
                  className="group flex size-[88px] flex-col items-center justify-center rounded-[20px] border border-white/95 bg-white/85 px-1.5 text-center text-foreground shadow-[0_18px_34px_rgba(14,19,36,0.14)] backdrop-blur-md transition-transform hover:scale-110 dark:border-white/20 dark:bg-white/12 dark:text-white"
                >
                  <SlidersHorizontal className="size-5 text-[#ea580c] transition-transform group-hover:rotate-12 dark:text-amber-300" />
                  <span className="mt-1.5 font-display text-[11.5px] leading-tight font-extrabold">
                    Customize Trip
                  </span>
                  <span className="mt-0.5 font-mono text-[7.5px] font-semibold tracking-wider text-muted-foreground uppercase">
                    Tailor-made
                  </span>
                </Link>
              </motion.div>

              {/* Badge 3: Live Group Trips (/upcoming) */}
              <motion.div
                initial={reduce ? false : { opacity: 0, scale: 0.65, rotate: 8 }}
                animate={
                  reduce
                    ? { opacity: 1, scale: 1, rotate: -4 }
                    : { opacity: 1, scale: 1, rotate: -4, y: [0, -6, 0] }
                }
                transition={{
                  opacity: { duration: 0.45, delay: 0.48 },
                  scale: { type: "spring", stiffness: 320, damping: 20, delay: 0.48 },
                  y: { duration: 5.6, repeat: Infinity, ease: "easeInOut", delay: 1.2 },
                }}
                className="pointer-events-auto absolute left-[150px] top-[54px] z-[3]"
              >
                <Link
                  href="/upcoming"
                  className="flex size-[86px] flex-col items-center justify-center rounded-[20px] bg-gradient-to-br from-[#2b62ff] to-[#1e4be6] px-1.5 text-center text-white shadow-[0_18px_34px_rgba(30,75,230,0.38)] ring-1 ring-white/25 transition-transform hover:scale-110"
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

          {/* ============================================================
              MOBILE INTERACTIVE STAGE: Fanned Pass Cards + Swipeable Live Panorama (< 640px)
             ============================================================ */}
          <div className="relative mt-7 w-full max-w-[364px] pt-8 sm:hidden">
            {/* 2 Angled Fanned Photo Pass Cards peeking behind the Panorama Window (Tap to sync!) */}
            <AnimatePresence mode="popLayout">
              {mobileFanCards.map(({ card, restRotate, posCls }, idx) => {
                const pkg = pkgBySlug.get(card.slug);
                const price = pkg ? shownPrice(pkg) : null;
                const nights = pkg?.nights ?? card.fallbackNights;
                const isSynced = syncedCard?.slug === card.slug && syncedCard?.label === card.label;

                return (
                  <motion.button
                    key={`${scope}-mob-fan-${card.slug}-${idx}`}
                    type="button"
                    onClick={() => handleMobileFanTap(card)}
                    aria-label={isSynced ? `Open ${card.label} package` : `Preview ${card.label} in panorama window`}
                    aria-pressed={isSynced}
                    initial={reduce ? false : { opacity: 0, y: 24, scale: 0.85, rotate: 0 }}
                    animate={{
                      opacity: 1,
                      y: isSynced ? -14 : 0,
                      scale: isSynced ? 1.07 : 1,
                      rotate: isSynced ? (idx === 0 ? -2 : 2) : restRotate,
                    }}
                    exit={reduce ? undefined : { opacity: 0, y: 18, scale: 0.85 }}
                    whileTap={{ scale: 0.96 }}
                    transition={{ type: "spring", stiffness: 320, damping: 24, delay: reduce ? 0 : 0.14 + idx * 0.06 }}
                    style={{ zIndex: isSynced ? 20 : 2 + idx }}
                    className={cn(
                      "absolute flex h-[96px] w-[132px] cursor-pointer flex-col justify-between overflow-hidden rounded-[16px] p-2.5 text-left text-white shadow-[0_16px_32px_rgba(10,16,40,0.22)] ring-2 ring-white/95 dark:ring-white/25",
                      posCls,
                      isSynced && "ring-sun shadow-[0_20px_38px_rgba(30,75,230,0.36)]",
                      card.accentRing,
                    )}
                  >
                    <Image
                      src={card.image}
                      alt={card.alt}
                      fill
                      sizes="140px"
                      className="object-cover"
                    />
                    <span aria-hidden className="absolute inset-0 bg-gradient-to-b from-black/45 via-black/15 to-black/80" />
                    <span className="relative z-10 flex items-center justify-between gap-1">
                      <span className="rounded-md bg-white/22 px-1.5 py-0.5 font-mono text-[8.5px] font-bold tracking-[0.08em] backdrop-blur-md">
                        {card.code} · {nights}N
                      </span>
                      {isSynced && (
                        <span className="rounded-full bg-sun px-1.5 py-0.5 font-mono text-[7.5px] font-extrabold text-sun-foreground uppercase">
                          Live
                        </span>
                      )}
                    </span>
                    <span className="relative z-10">
                      <span className="block font-display text-[13px] leading-tight font-extrabold">
                        {card.label}
                      </span>
                      {price ? (
                        <span className="block font-mono text-[9.5px] font-semibold text-white/90">
                          {formatInr(price)}
                        </span>
                      ) : null}
                    </span>
                  </motion.button>
                );
              })}
            </AnimatePresence>

            {/* Swipeable Live Panorama Window */}
            <motion.div
              drag={reduce ? false : "x"}
              dragConstraints={{ left: 0, right: 0 }}
              dragElastic={0.22}
              onDragStart={() => setPanoPaused(true)}
              onDragEnd={(e, info) => {
                setPanoPaused(false);
                handleMobilePanoDragEnd(e, info);
              }}
              style={{ x: mobileDragX, rotate: mobileDragRotate }}
              initial={reduce ? false : { opacity: 0, y: 18, scale: 0.94 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              transition={{ type: "spring", stiffness: 280, damping: 24, delay: 0.1 }}
              className="relative z-10 h-[176px] w-full touch-pan-y overflow-hidden rounded-[22px] border-[3.5px] border-[#131724] bg-[#0c1328] shadow-[0_24px_48px_-14px_rgba(10,16,40,0.34)] dark:border-white/85 dark:shadow-[0_24px_54px_rgba(0,0,0,0.75)]"
            >
              <AnimatePresence initial={false}>
                <motion.div
                  key={`mob-${scope}-${activePanorama.slug}-${activePanorama.image}`}
                  initial={reduce ? false : { opacity: 0, scale: 1.12 }}
                  animate={reduce ? { opacity: 1, scale: 1 } : { opacity: 1, scale: 1.02 }}
                  exit={reduce ? undefined : { opacity: 0, scale: 0.97 }}
                  transition={{
                    opacity: { duration: 0.45, ease: [0.22, 1, 0.36, 1] },
                    scale: { duration: 4.6, ease: "easeOut" },
                  }}
                  className="pointer-events-none absolute inset-0"
                >
                  <Image
                    src={activePanorama.image}
                    alt={activePanorama.alt}
                    fill
                    priority
                    sizes="(min-width: 640px) 1px, 92vw"
                    className="object-cover"
                  />
                  <span
                    aria-hidden
                    className="absolute inset-0 bg-gradient-to-t from-[#060c1f]/88 via-[#060c1f]/25 to-[#060c1f]/35"
                  />
                </motion.div>
              </AnimatePresence>

              {/* Live Auto-Advance Progress Line */}
              {!reduce && !panoPaused && !syncedCard && (
                <motion.span
                  key={`mob-prog-${progressKey}`}
                  aria-hidden
                  initial={{ scaleX: 0 }}
                  animate={{ scaleX: 1 }}
                  transition={{ duration: PANO_INTERVAL_MS / 1000, ease: "linear" }}
                  className="pointer-events-none absolute top-0 left-0 z-20 h-[3px] w-full origin-left bg-gradient-to-r from-sun via-amber-300 to-white/90"
                />
              )}

              {/* Clickable Panorama Content */}
              <Link
                href={`/packages/${activePanorama.slug}`}
                className="relative z-10 flex h-full w-full flex-col justify-between p-3.5 text-left text-white"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-white/20 px-2.5 py-1 font-mono text-[9.5px] font-bold tracking-[0.1em] text-white backdrop-blur-md">
                    <span className="size-1.5 rounded-full bg-sun" />
                    <CipherReveal text={`${activePanorama.code} · ${activePanoNights}N`} />
                  </span>
                </div>

                <div className="flex items-end justify-between gap-3">
                  <div className="min-w-0">
                    <span className="block truncate font-display text-[22px] leading-tight font-extrabold tracking-tight">
                      <CipherReveal text={activePanorama.label} durationMs={280} />
                    </span>
                    <span className="mt-0.5 block font-mono text-[11px] font-bold text-sun">
                      {activePanoPrice ? `From ${formatInr(activePanoPrice)}` : "Custom quote"}
                    </span>
                  </div>
                  <span className="grid size-9 shrink-0 place-items-center rounded-full bg-sun text-sun-foreground shadow-md">
                    <ArrowUpRight className="size-4" />
                  </span>
                </div>
              </Link>

              {/* Interactive Stepper Dots (top-right inside mobile panorama window) */}
              <div className="absolute top-3 right-3 z-20 flex items-center gap-1.5">
                {deck.panoramas.map((p, idx) => {
                  const activeDot = !syncedCard && idx === panoIdx % deck.panoramas.length;
                  return (
                    <button
                      key={`mob-dot-${p.slug}-${idx}`}
                      type="button"
                      aria-label={`Preview ${p.label}`}
                      onClick={(e) => {
                        e.preventDefault();
                        e.stopPropagation();
                        setSyncedCard(null);
                        setPanoIdx(idx);
                      }}
                      className={cn(
                        "h-1.5 cursor-pointer rounded-full transition-all",
                        activeDot ? "w-5 bg-sun" : "w-1.5 bg-white/50",
                      )}
                    />
                  );
                })}
              </div>
            </motion.div>

            <p className="mt-2 font-mono text-[9.5px] font-semibold tracking-[0.1em] text-muted-foreground/80 uppercase">
              Swipe window or tap cards above
            </p>
          </div>
        </div>

        {/* ============================================================
            MOBILE & TABLET FLOATING ACTION DOCK (< 1024px)
           ============================================================ */}
        <div className="mt-4 grid w-full max-w-[364px] grid-cols-3 gap-2 sm:mt-5 sm:max-w-[460px] sm:gap-3 lg:hidden">
          <motion.div
            initial={reduce ? false : { opacity: 0, y: 14, rotate: -4 }}
            animate={
              reduce
                ? { opacity: 1, y: 0, rotate: 0 }
                : { opacity: 1, y: [0, -3.5, 0], rotate: -2 }
            }
            whileTap={{ scale: 0.94, rotate: 0 }}
            transition={{
              opacity: { duration: 0.4, delay: 0.2 },
              rotate: { duration: 0.4, delay: 0.2 },
              y: { duration: 4.8, repeat: Infinity, ease: "easeInOut", delay: 0.3 },
            }}
          >
            <Link
              href="/services"
              className="flex h-full flex-col items-center justify-center rounded-[16px] bg-[#161a26] px-2 py-2.5 text-center text-white shadow-[0_12px_24px_rgba(14,19,36,0.18)] ring-1 ring-white/12 sm:rounded-[18px] sm:py-3"
            >
              <Briefcase className="size-4 text-sun sm:size-5" />
              <span className="mt-1 font-display text-[11px] leading-tight font-extrabold sm:text-xs">
                Our Services
              </span>
              <span className="mt-0.5 font-mono text-[7.5px] font-semibold tracking-wider text-white/65 uppercase sm:text-[8px]">
                Flights · Visa
              </span>
            </Link>
          </motion.div>

          <motion.div
            initial={reduce ? false : { opacity: 0, y: 14 }}
            animate={
              reduce
                ? { opacity: 1, y: 0 }
                : { opacity: 1, y: [0, 3.5, 0] }
            }
            whileTap={{ scale: 0.94 }}
            transition={{
              opacity: { duration: 0.4, delay: 0.26 },
              y: { duration: 5.4, repeat: Infinity, ease: "easeInOut", delay: 0.7 },
            }}
          >
            <Link
              href="/plan"
              className="flex h-full flex-col items-center justify-center rounded-[16px] border border-border/80 bg-white/90 px-2 py-2.5 text-center text-foreground shadow-[0_12px_24px_rgba(14,19,36,0.1)] backdrop-blur-md sm:rounded-[18px] sm:py-3 dark:border-white/15 dark:bg-white/10 dark:text-white"
            >
              <SlidersHorizontal className="size-4 text-[#ea580c] sm:size-5 dark:text-amber-300" />
              <span className="mt-1 font-display text-[11px] leading-tight font-extrabold sm:text-xs">
                Customize
              </span>
              <span className="mt-0.5 font-mono text-[7.5px] font-semibold tracking-wider text-muted-foreground uppercase sm:text-[8px]">
                Tailor-made
              </span>
            </Link>
          </motion.div>

          <motion.div
            initial={reduce ? false : { opacity: 0, y: 14, rotate: 4 }}
            animate={
              reduce
                ? { opacity: 1, y: 0, rotate: 0 }
                : { opacity: 1, y: [0, -3.5, 0], rotate: 2 }
            }
            whileTap={{ scale: 0.94, rotate: 0 }}
            transition={{
              opacity: { duration: 0.4, delay: 0.32 },
              rotate: { duration: 0.4, delay: 0.32 },
              y: { duration: 5.1, repeat: Infinity, ease: "easeInOut", delay: 1.1 },
            }}
          >
            <Link
              href="/upcoming"
              className="flex h-full flex-col items-center justify-center rounded-[16px] bg-gradient-to-br from-[#2b62ff] to-[#1e4be6] px-2 py-2.5 text-center text-white shadow-[0_12px_26px_rgba(30,75,230,0.34)] ring-1 ring-white/25 sm:rounded-[18px] sm:py-3"
            >
              <span className="font-display text-[17px] leading-none font-extrabold sm:text-[19px]">
                {liveGroupCount} Live
              </span>
              <span className="mt-1 font-mono text-[8px] font-bold tracking-[0.06em] text-white/90 uppercase sm:text-[8.5px]">
                Group Trips
              </span>
            </Link>
          </motion.div>
        </div>

        {/* Concise Editorial Subtitle */}
        <motion.p
          initial={reduce ? false : { opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.45, delay: 0.28 }}
          className="mt-3.5 max-w-[330px] text-[0.8rem] leading-relaxed font-medium text-muted-foreground sm:mt-5 sm:max-w-[520px] sm:text-[0.95rem] lg:mt-6 lg:text-base"
        >
          <span className="sm:hidden">India &amp; international tours, honeymoons &amp; stranger trips — planned from Puducherry.</span>
          <span className="hidden sm:inline">
            Tailored domestic &amp; international tours, honeymoon escapes, and fixed stranger trips — planned directly from Puducherry with zero guesswork.
          </span>
        </motion.p>

        {/* ============================================================
            SMART DARK FILTER CAPSULE (Wired Live to /packages)
           ============================================================ */}
        <div className="mt-3.5 w-full max-w-[364px] md:hidden">
          <motion.button
            type="button"
            aria-expanded={filtersOpen}
            aria-controls="trip-filters-mobile"
            onClick={() => setFiltersOpen((o) => !o)}
            whileTap={{ scale: 0.98 }}
            className="flex min-h-12 w-full cursor-pointer items-center gap-2.5 rounded-2xl bg-[#131724] px-4 text-sm font-bold text-white shadow-[0_14px_30px_rgba(10,16,40,0.2)] dark:bg-[#0e1530] dark:ring-1 dark:ring-white/14"
          >
            <SlidersHorizontal className="size-4 text-sun" />
            <span>Filter trips</span>
            <span className="ml-1 rounded-full bg-brand px-2 py-0.5 font-mono text-[10px] font-bold tabular-nums text-white">
              {matchingPackages.length}
              {activeFilterCount > 0 ? " matched" : ""}
            </span>
            <ChevronDown className={cn("ml-auto size-4 text-white/70 transition-transform duration-200", filtersOpen && "rotate-180")} />
          </motion.button>

          <AnimatePresence initial={false}>
            {filtersOpen && (
              <motion.div
                id="trip-filters-mobile"
                initial={reduce ? false : { opacity: 0, height: 0, y: -6 }}
                animate={{ opacity: 1, height: "auto", y: 0 }}
                exit={reduce ? undefined : { opacity: 0, height: 0, y: -6 }}
                transition={{ duration: 0.26, ease: [0.22, 1, 0.36, 1] }}
                className="overflow-hidden"
              >
                <form
                  onSubmit={handleSearchSubmit}
                  className="mt-2 grid w-full grid-cols-2 gap-1.5 rounded-[20px] bg-[#131724] p-2 text-left text-white shadow-[0_20px_44px_rgba(10,16,40,0.24)] dark:bg-[#0e1530] dark:ring-1 dark:ring-white/14"
                >
                  <div className="col-span-2">
                    <HeroSelectField
                      label="Who's going"
                      value={style}
                      onChange={setStyle}
                      items={TRAVELLER_ITEMS}
                    />
                  </div>
                  <div>
                    <HeroSelectField
                      label="Budget / person"
                      value={maxPrice}
                      onChange={setMaxPrice}
                      items={BUDGET_ITEMS}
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
                    className="group relative col-span-2 inline-flex h-11 cursor-pointer items-center justify-center gap-2 overflow-hidden rounded-[13px] bg-brand px-5 font-display text-[0.92rem] font-extrabold text-white shadow-[0_12px_26px_rgba(30,75,230,0.45)] transition hover:brightness-110 active:scale-[0.98]"
                  >
                    <Sparkles className="size-4 text-sun" />
                    <span className="tabular-nums">
                      {matchingPackages.length > 0
                        ? `Find ${matchingPackages.length} ${matchingPackages.length === 1 ? "trip" : "trips"}`
                        : "Explore all trips"}
                    </span>
                    <ArrowUpRight className="size-4" />
                    <span
                      aria-hidden
                      className="pointer-events-none absolute top-0 right-0 size-0 border-t-0 border-r-[20px] border-b-[20px] border-l-0 border-r-sun border-b-transparent"
                    />
                  </button>
                </form>
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        {/* Tablet & Desktop Inline Filter Capsule */}
        <motion.form
          id="trip-filters"
          onSubmit={handleSearchSubmit}
          initial={reduce ? false : { opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.55, ease: [0.22, 1, 0.36, 1], delay: 0.36 }}
          className="mt-6 hidden w-full max-w-[840px] grid-cols-3 gap-2 rounded-[22px] bg-[#131724] p-2.5 text-left text-white shadow-[0_24px_54px_rgba(10,16,40,0.22),0_0_0_4px_rgba(255,255,255,0.92)] md:grid lg:mt-7 lg:grid-cols-[1.15fr_1fr_1fr_auto] lg:items-center lg:gap-1.5 lg:p-2 dark:bg-[#0e1530] dark:shadow-[0_24px_60px_rgba(0,0,0,0.65),0_0_0_1px_rgba(255,255,255,0.14)]"
        >
          <div>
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
            className="group relative col-span-3 inline-flex h-12 cursor-pointer items-center justify-center gap-2 overflow-hidden rounded-[15px] bg-brand px-6 font-display text-[0.95rem] font-extrabold text-white shadow-[0_12px_26px_rgba(30,75,230,0.45)] transition hover:brightness-110 active:scale-[0.98] lg:col-span-1 lg:h-[58px] lg:px-7 lg:text-[1rem]"
          >
            <Sparkles className="size-4 text-sun transition-transform duration-300 group-hover:rotate-12" />
            <span className="tabular-nums">
              {matchingPackages.length > 0
                ? `Find ${matchingPackages.length} ${matchingPackages.length === 1 ? "trip" : "trips"}`
                : "Explore all trips"}
            </span>
            <ArrowUpRight className="size-4 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
            <span
              aria-hidden
              className="pointer-events-none absolute top-0 right-0 size-0 border-t-0 border-r-[22px] border-b-[22px] border-l-0 border-r-sun border-b-transparent"
            />
          </button>
        </motion.form>

        {/* 1-Tap Quick-Filter Chips + Live Stranger Trip + WhatsApp (All Breakpoints) */}
        <motion.div
          initial={reduce ? false : { opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.45, delay: 0.4 }}
          className="mt-3.5 flex flex-wrap items-center justify-center gap-1.5 text-[0.7rem] font-semibold text-muted-foreground sm:mt-5 sm:gap-2 sm:text-xs"
        >
          {/* 1-Tap Filter Presets */}
          <motion.button
            type="button"
            whileTap={{ scale: 0.94 }}
            onClick={() => {
              toggleHoneymoon();
              if (!filtersOpen) setFiltersOpen(true);
            }}
            aria-pressed={style === "Honeymoon"}
            className={cn(
              "inline-flex cursor-pointer items-center gap-1.5 rounded-full border px-2.5 py-1.5 transition sm:px-3",
              style === "Honeymoon"
                ? "border-brand bg-brand text-white shadow-sm"
                : "border-border/80 bg-card/90 text-foreground/85 hover:border-brand/50 hover:text-brand dark:bg-white/5",
            )}
          >
            <Heart className={cn("size-3", style === "Honeymoon" ? "fill-white text-white" : "fill-rose-500 text-rose-500")} />
            Honeymoon
          </motion.button>

          <motion.button
            type="button"
            whileTap={{ scale: 0.94 }}
            onClick={() => {
              toggleUnder15k();
              if (!filtersOpen) setFiltersOpen(true);
            }}
            aria-pressed={maxPrice === "15000"}
            className={cn(
              "inline-flex cursor-pointer items-center gap-1 rounded-full border px-2.5 py-1.5 transition sm:px-3",
              maxPrice === "15000"
                ? "border-brand bg-brand text-white shadow-sm"
                : "border-border/80 bg-card/90 text-foreground/85 hover:border-brand/50 hover:text-brand dark:bg-white/5",
            )}
          >
            Under ₹15k
          </motion.button>

          <motion.button
            type="button"
            whileTap={{ scale: 0.94 }}
            onClick={() => {
              toggleWeekend();
              if (!filtersOpen) setFiltersOpen(true);
            }}
            aria-pressed={maxNights === "3"}
            className={cn(
              "inline-flex cursor-pointer items-center gap-1 rounded-full border px-2.5 py-1.5 transition sm:px-3",
              maxNights === "3"
                ? "border-brand bg-brand text-white shadow-sm"
                : "border-border/80 bg-card/90 text-foreground/85 hover:border-brand/50 hover:text-brand dark:bg-white/5",
            )}
          >
            Weekend 2–3N
          </motion.button>

          {/* Live Stranger Trip Pill */}
          <Link
            href={nextDeparture ? `/upcoming/${nextDeparture.id}` : "/upcoming"}
            className="inline-flex items-center gap-1.5 rounded-full border border-border/80 bg-card/90 px-2.5 py-1.5 text-foreground shadow-xs transition hover:border-brand/50 hover:text-brand sm:px-3 dark:bg-white/5"
          >
            <span className="relative flex size-2">
              <span className="absolute inset-0 animate-ping rounded-full bg-emerald-400 opacity-75" />
              <span className="relative size-2 rounded-full bg-emerald-500" />
            </span>
            <span className="max-w-[190px] truncate sm:max-w-none">
              {nextDeparture
                ? `${nextDeparture.title} · ${nextDeparture.seatsLeft} seats left`
                : `${liveGroupCount} Stranger Trips open`}
            </span>
            <ArrowUpRight className="size-3 shrink-0 text-muted-foreground" />
          </Link>

          {/* WhatsApp Human Planner */}
          <a
            href={whatsapp()}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 rounded-full border border-border/80 bg-card/90 px-2.5 py-1.5 text-foreground/85 transition hover:border-emerald-500/60 hover:text-emerald-600 sm:px-3 dark:bg-white/5 dark:hover:text-emerald-400"
          >
            <MessageCircle className="size-3.5 text-emerald-500" />
            WhatsApp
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
