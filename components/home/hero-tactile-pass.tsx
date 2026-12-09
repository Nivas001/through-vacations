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

  // Interactive sync state: outer fan hover -> Live Panorama Window
  const [syncedCard, setSyncedCard] = useState<PassCardSpec | null>(null);
  const [panoIdx, setPanoIdx] = useState(0);
  const [panoPaused, setPanoPaused] = useState(false);

  // Rotating Glyph Lottery accent word
  const [wordIdx, setWordIdx] = useState(0);

  // Mobile click-to-swap featured card index
  const [mobileActiveIdx, setMobileActiveIdx] = useState(2);

  // Subtle magnetic pointer parallax across the hero stage
  const mx = useMotionValue(0);
  const my = useMotionValue(0);
  const sx = useSpring(mx, { stiffness: 120, damping: 22, mass: 0.6 });
  const sy = useSpring(my, { stiffness: 120, damping: 22, mass: 0.6 });
  const outerX = useTransform(sx, [-0.5, 0.5], reduce ? [0, 0] : [-10, 10]);
  const outerY = useTransform(sy, [-0.5, 0.5], reduce ? [0, 0] : [-8, 8]);
  const tokensX = useTransform(sx, [-0.5, 0.5], reduce ? [0, 0] : [9, -9]);
  const tokensY = useTransform(sy, [-0.5, 0.5], reduce ? [0, 0] : [6, -6]);

  const deck = DECKS[scope];
  const scopeMeta = SCOPE_META[scope];

  // Auto-cycle panoramic window every 4.5s unless hovered or reduced-motion
  useEffect(() => {
    if (reduce || panoPaused || syncedCard) return;
    const t = setInterval(() => {
      setPanoIdx((i) => (i + 1) % deck.panoramas.length);
    }, 4500);
    return () => clearInterval(t);
  }, [reduce, panoPaused, syncedCard, deck.panoramas.length]);

  // Auto-cycle Glyph Lottery word every 5.2s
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

  // Mobile 4-card interactive click-to-swap deck
  const mobileCards: PassCardSpec[] = [
    deck.outer[0],
    deck.panoramas[1] ?? deck.panoramas[0],
    deck.panoramas[0],
    deck.outer[1],
  ];
  const activeMobileCard = mobileCards[mobileActiveIdx] ?? mobileCards[0];
  const activeMobilePkg = pkgBySlug.get(activeMobileCard.slug);
  const activeMobilePrice = activeMobilePkg ? shownPrice(activeMobilePkg) : null;

  const outerPositions = [
    { cls: "-left-[162px] bottom-[80px] z-[1] lg:-left-[174px] lg:bottom-[86px]", restRotate: -22 },
    { cls: "-left-[42px] bottom-[50px] z-[2] lg:-left-[88px] lg:bottom-[54px]", restRotate: -16 },
    { cls: "left-[16px] bottom-[20px] z-[2] lg:-left-[4px]", restRotate: -11 },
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

      <div className="mx-auto flex max-w-7xl flex-col items-center px-3.5 pt-5 pb-6 text-center sm:px-8 sm:pt-10 sm:pb-10 lg:min-h-[39rem] lg:justify-center lg:px-10 lg:pt-12 lg:pb-12">
        {/* ============================================================
            MOBILE: Click-to-Swap Fanned Card Showcase + Live Preview Pill
           ============================================================ */}
        <div className="mb-3.5 flex w-full flex-col items-center sm:hidden" aria-label="Featured destinations">
          <div className="flex h-[116px] w-full items-end justify-center">
            <AnimatePresence mode="popLayout">
              {mobileCards.map((card, idx) => {
                const angles = [-14, -5, 5, 14];
                const yOffsets = [8, -2, -4, 8];
                const isSelected = mobileActiveIdx === idx;
                return (
                  <motion.button
                    key={`${scope}-m-${card.slug}-${idx}`}
                    type="button"
                    onClick={() => {
                      if (isSelected) {
                        router.push(`/packages/${card.slug}`);
                      } else {
                        setMobileActiveIdx(idx);
                      }
                    }}
                    aria-pressed={isSelected}
                    aria-label={isSelected ? `Open ${card.label} itinerary` : `Preview ${card.label}`}
                    initial={reduce ? false : { opacity: 0, y: 24, scale: 0.86, rotate: 0 }}
                    animate={{
                      opacity: 1,
                      y: isSelected ? -12 : yOffsets[idx],
                      scale: isSelected ? 1.09 : 0.96,
                      rotate: isSelected ? 0 : angles[idx],
                    }}
                    exit={reduce ? undefined : { opacity: 0, y: -16, scale: 0.88 }}
                    transition={{ type: "spring", stiffness: 340, damping: 24 }}
                    whileTap={{ scale: 0.95 }}
                    style={{ zIndex: isSelected ? 10 : idx === 2 ? 4 : idx === 1 ? 3 : idx === 0 ? 2 : 1 }}
                    className={cn(
                      "group relative -mx-2 flex h-[104px] w-[86px] cursor-pointer flex-col justify-between overflow-hidden rounded-2xl p-2 text-left text-white shadow-[0_14px_28px_rgba(10,16,40,0.22)] ring-2 transition-shadow",
                      isSelected ? "ring-brand shadow-[0_18px_36px_rgba(30,75,230,0.36)]" : "ring-white dark:ring-white/25",
                    )}
                  >
                    <Image
                      src={card.image}
                      alt={card.alt}
                      fill
                      priority={idx < 2}
                      sizes="96px"
                      className="object-cover"
                    />
                    <span aria-hidden className="absolute inset-0 bg-gradient-to-b from-black/35 via-transparent to-black/75" />
                    <span className="relative z-10 w-fit rounded-md bg-white/20 px-1.5 py-0.5 font-mono text-[8px] font-bold tracking-wider backdrop-blur-md">
                      {card.code}
                    </span>
                    <span className={cn("relative z-10", idx === 3 && !isSelected && "text-right")}>
                      <span className="block font-display text-[11px] leading-tight font-extrabold">{card.label}</span>
                    </span>
                  </motion.button>
                );
              })}
            </AnimatePresence>
          </div>

          {/* Mobile Click-to-Swap Live Cipher Preview Bar */}
          <Link
            href={`/packages/${activeMobileCard.slug}`}
            className="mt-2 inline-flex items-center gap-2 rounded-full border border-border/80 bg-card/90 px-3 py-1 text-[11px] font-semibold text-foreground shadow-xs backdrop-blur-md dark:bg-white/10"
          >
            <span className="font-mono text-[10px] font-bold text-brand">
              <CipherReveal text={`${activeMobileCard.code} · ${activeMobileCard.label}`} />
            </span>
            {activeMobilePrice ? (
              <span className="text-muted-foreground">· {formatInr(activeMobilePrice)}</span>
            ) : null}
            <span className="inline-flex items-center gap-0.5 font-bold text-brand">
              View <ArrowUpRight className="size-3" />
            </span>
          </Link>
        </div>

        {/* ============================================================
            KINETIC 3-LINE DISPLAY LOCKUP (Tactile Pass v2)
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

          {/* ROW 2: Fanned Outer Cards + Option A Live Panorama Window + "that feel" */}
          <div className="mt-0.5 flex items-center justify-center gap-4 sm:mt-2 sm:gap-6">
            {/* Tablet & Desktop Card Fan + Live Panorama Capsule */}
            <div className="relative hidden h-[86px] w-[285px] shrink-0 items-end justify-center sm:flex lg:h-[116px] lg:w-[392px]">
              {/* 3 Outer Fanned Photo Pass Cards (Hover syncs the Live Panorama Window!) */}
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
                            "group relative flex h-[116px] w-[90px] flex-col justify-between overflow-hidden rounded-[15px] p-2.5 text-left text-white shadow-[0_18px_36px_rgba(10,16,40,0.22)] ring-2 ring-white/90 transition-shadow hover:shadow-[0_24px_46px_rgba(30,75,230,0.38)] lg:h-[154px] lg:w-[120px] lg:rounded-[18px] lg:p-3 dark:ring-white/25",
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

              {/* OPTION A: Sleek Live Panorama Window (Full-Bleed + Card-to-Window Sync + Cipher Reveal) */}
              <motion.div
                initial={reduce ? false : { opacity: 0, scaleX: 0.88 }}
                animate={{ opacity: 1, scaleX: 1 }}
                transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1], delay: 0.08 }}
                onMouseEnter={() => setPanoPaused(true)}
                onMouseLeave={() => setPanoPaused(false)}
                className="group/pano relative z-[6] h-[84px] w-[280px] overflow-hidden rounded-[20px] border-[3.5px] border-[#131724] bg-[#0c1328] shadow-[0_22px_44px_rgba(10,16,40,0.2)] lg:h-[112px] lg:w-[388px] lg:rounded-[24px] lg:border-[4px] dark:border-white/85 dark:shadow-[0_24px_54px_rgba(0,0,0,0.7)]"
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
              initial={reduce ? false : { opacity: 0, y: 26 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.55, ease: [0.22, 1, 0.36, 1], delay: 0.14 }}
              className="font-condensed text-[4.15rem] leading-[0.88] font-extrabold tracking-[-0.025em] text-[#131724] select-none sm:text-[6.2rem] lg:text-[9.1rem] dark:text-white"
            >
              that feel
            </motion.span>
          </div>

          {/* ROW 3: Glyph Lottery Rotating Word + 3 Clickable Floating Action Badges */}
          <div className="relative mt-0.5 flex items-center justify-center sm:mt-1">
            <div className="font-condensed text-[4.35rem] leading-[0.94] font-extrabold tracking-[-0.025em] select-none sm:text-[6.4rem] lg:text-[9.25rem]">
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
            <span
              aria-hidden
              className="pointer-events-none absolute top-0 right-0 size-0 border-t-0 border-r-[22px] border-b-[22px] border-l-0 border-r-sun border-b-transparent"
            />
          </button>
        </motion.form>

        {/* 1-Tap Quick-Filter Chips + Live Stranger Trip + WhatsApp */}
        <motion.div
          initial={reduce ? false : { opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.45, delay: 0.45 }}
          className="mt-4 flex flex-wrap items-center justify-center gap-1.5 text-[0.72rem] font-semibold text-muted-foreground sm:mt-5 sm:gap-2 sm:text-xs"
        >
          {/* 1-Tap Filter Presets */}
          <button
            type="button"
            onClick={toggleHoneymoon}
            aria-pressed={style === "Honeymoon"}
            className={cn(
              "inline-flex cursor-pointer items-center gap-1.5 rounded-full border px-3 py-1.5 transition",
              style === "Honeymoon"
                ? "border-brand bg-brand text-white shadow-sm"
                : "border-border/80 bg-card/90 text-foreground/85 hover:border-brand/50 hover:text-brand dark:bg-white/5",
            )}
          >
            <Heart className={cn("size-3", style === "Honeymoon" ? "fill-white text-white" : "fill-rose-500 text-rose-500")} />
            Honeymoon
          </button>

          <button
            type="button"
            onClick={toggleUnder15k}
            aria-pressed={maxPrice === "15000"}
            className={cn(
              "inline-flex cursor-pointer items-center gap-1 rounded-full border px-3 py-1.5 transition",
              maxPrice === "15000"
                ? "border-brand bg-brand text-white shadow-sm"
                : "border-border/80 bg-card/90 text-foreground/85 hover:border-brand/50 hover:text-brand dark:bg-white/5",
            )}
          >
            Under ₹15k
          </button>

          <button
            type="button"
            onClick={toggleWeekend}
            aria-pressed={maxNights === "3"}
            className={cn(
              "inline-flex cursor-pointer items-center gap-1 rounded-full border px-3 py-1.5 transition",
              maxNights === "3"
                ? "border-brand bg-brand text-white shadow-sm"
                : "border-border/80 bg-card/90 text-foreground/85 hover:border-brand/50 hover:text-brand dark:bg-white/5",
            )}
          >
            Weekend 2–3N
          </button>

          {/* Live Stranger Trip Pill */}
          <Link
            href={nextDeparture ? `/upcoming/${nextDeparture.id}` : "/upcoming"}
            className="inline-flex items-center gap-1.5 rounded-full border border-border/80 bg-card/90 px-3 py-1.5 text-foreground shadow-xs transition hover:border-brand/50 hover:text-brand dark:bg-white/5"
          >
            <span className="relative flex size-2">
              <span className="absolute inset-0 animate-ping rounded-full bg-emerald-400 opacity-75" />
              <span className="relative size-2 rounded-full bg-emerald-500" />
            </span>
            <span className="max-w-[210px] truncate sm:max-w-none">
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
            className="inline-flex items-center gap-1.5 rounded-full border border-border/80 bg-card/90 px-3 py-1.5 text-foreground/85 transition hover:border-emerald-500/60 hover:text-emerald-600 dark:bg-white/5 dark:hover:text-emerald-400"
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
