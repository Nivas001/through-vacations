"use client";

import Image from "next/image";
import { isRemoteImage } from "@/lib/image-src";
import Link from "next/link";
import { useMemo, useRef, useState } from "react";
import { ArrowLeft, ArrowRight, ArrowUpRight, Heart } from "lucide-react";
import { useReducedMotion } from "motion/react";
import { cn } from "@/lib/utils";

export type RibbonItem = {
  id: string;
  title: string;
  subtitle: string;
  badge?: string;
  meta?: string;
  image: string;
  href: string;
  filterKey?: string;
};

export type RibbonVariant = "midnight" | "sunlit" | "romance";

const VARIANT_CONFIG: Record<
  RibbonVariant,
  {
    shell: string;
    bgStyle: string;
    eyebrow: string;
    title: string;
    accent: string;
    sub: string;
    cardSize: string;
    spacing: number;
    bendY: number;
    rotateY: number;
    depthZ: number;
    controlBtn: string;
    counter: string;
    cta: string;
    captionBg: string;
  }
> = {
  /** Homepage Destination Rail: deep editorial midnight matching TestimonialsHero */
  midnight: {
    shell: "bg-[#101d37] text-white",
    bgStyle:
      "radial-gradient(ellipse at 48% 60%, #213e72 0%, transparent 62%), radial-gradient(ellipse at 80% 10%, rgba(40, 71, 135, 0.55) 0%, transparent 62%), #101d37",
    eyebrow: "border border-white/15 bg-white/10 text-blue-100",
    title: "text-white",
    accent: "font-editorial-italic text-[#bad1ff]",
    sub: "text-blue-100/80",
    cardSize: "h-[245px] w-[188px] sm:h-[330px] sm:w-[260px]",
    spacing: 220,
    bendY: 11,
    rotateY: -17,
    depthZ: 105,
    controlBtn:
      "border border-white/30 bg-white/10 text-white hover:border-sun hover:bg-sun hover:text-sun-foreground",
    counter: "text-blue-100",
    cta: "bg-sun text-sun-foreground hover:bg-white",
    captionBg: "border-white/15 bg-white/10 text-white",
  },
  /** /destinations page: sunlit royal-sky editorial stage with wider panoramic cards & gentler arc */
  sunlit: {
    shell: "bg-card text-foreground border",
    bgStyle:
      "radial-gradient(ellipse at 20% 15%, rgba(30, 75, 230, 0.14) 0%, transparent 55%), radial-gradient(ellipse at 85% 85%, rgba(255, 210, 63, 0.25) 0%, transparent 55%), var(--card)",
    eyebrow: "bg-secondary text-secondary-foreground",
    title: "text-foreground",
    accent: "font-editorial-italic text-brand",
    sub: "text-muted-foreground",
    cardSize: "h-[225px] w-[215px] sm:h-[290px] sm:w-[305px]",
    spacing: 255,
    bendY: 7,
    rotateY: -13,
    depthZ: 88,
    controlBtn:
      "border-2 border-foreground/20 bg-background text-foreground hover:border-primary hover:bg-primary hover:text-primary-foreground",
    counter: "text-muted-foreground",
    cta: "bg-primary text-primary-foreground hover:bg-sun hover:text-sun-foreground",
    captionBg: "border bg-background/85 text-foreground",
  },
  /** /couples page: warm twilight velvet stage with steeper sculptural curve */
  romance: {
    shell: "bg-[#18102b] text-white",
    bgStyle:
      "radial-gradient(ellipse at 25% 20%, rgba(244, 63, 94, 0.30) 0%, transparent 58%), radial-gradient(ellipse at 78% 75%, rgba(255, 210, 63, 0.18) 0%, transparent 58%), #18102b",
    eyebrow: "border border-rose-300/25 bg-rose-400/15 text-rose-100",
    title: "text-white",
    accent: "font-editorial-italic text-sun",
    sub: "text-rose-100/80",
    cardSize: "h-[250px] w-[186px] sm:h-[345px] sm:w-[255px]",
    spacing: 210,
    bendY: 15,
    rotateY: -22,
    depthZ: 120,
    controlBtn:
      "border border-rose-200/30 bg-white/10 text-white hover:border-sun hover:bg-sun hover:text-sun-foreground",
    counter: "text-rose-100",
    cta: "bg-sun text-sun-foreground hover:bg-white",
    captionBg: "border-rose-200/20 bg-white/10 text-white",
  },
};

/**
 * React Bits Curved 3D Ribbon Gallery — supports 3 distinct visual variants (`midnight`, `sunlit`, `romance`)
 * so every ribbon on the site has its own unique shape, palette, and motion profile.
 */
export function CurvedRibbon({
  items,
  variant = "midnight",
  eyebrow,
  title,
  accentWord,
  subtitle,
  filters,
  ctaLabel = "Explore trip",
  favorites,
  onToggleFavorite,
  className,
}: {
  items: RibbonItem[];
  variant?: RibbonVariant;
  eyebrow: string;
  title: string;
  accentWord?: string;
  subtitle?: string;
  filters?: string[];
  ctaLabel?: string;
  favorites?: string[];
  onToggleFavorite?: (id: string) => void;
  className?: string;
}) {
  const cfg = VARIANT_CONFIG[variant];
  const reduce = useReducedMotion();
  const [filter, setFilter] = useState<string>("All");
  const [active, setActive] = useState(0);
  const dragStart = useRef<number | null>(null);

  const visible = useMemo(() => {
    if (!filters || filter === "All") return items;
    return items.filter((i) => i.filterKey === filter || i.badge === filter);
  }, [items, filters, filter]);

  const safeActive = visible.length ? Math.min(active, visible.length - 1) : 0;
  const current = visible[safeActive];

  if (!visible.length || !current) return null;

  const step = (delta: -1 | 1) => {
    setActive((prev) => (prev + delta + visible.length) % visible.length);
  };

  function onPointerDown(e: React.PointerEvent<HTMLDivElement>) {
    dragStart.current = e.clientX;
  }

  function onPointerUp(e: React.PointerEvent<HTMLDivElement>) {
    if (dragStart.current === null) return;
    const dx = e.clientX - dragStart.current;
    dragStart.current = null;
    if (Math.abs(dx) > 42) {
      step(dx < 0 ? 1 : -1);
    }
  }

  return (
    <section
      className={cn(
        "relative overflow-hidden rounded-[2rem] px-4 py-10 sm:px-8 sm:py-14",
        cfg.shell,
        className,
      )}
      style={{ background: cfg.bgStyle }}
      aria-label={title}
    >
      <div className="mx-auto max-w-6xl">
        {/* Header */}
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <span className={cn("inline-flex items-center gap-2 rounded-full px-3.5 py-1 text-[0.68rem] font-extrabold tracking-[0.16em] uppercase", cfg.eyebrow)}>
              {eyebrow}
            </span>
            <h2 className={cn("mt-3 font-display text-3xl leading-[1.04] font-extrabold sm:text-5xl", cfg.title)}>
              {title}{" "}
              {accentWord && <span className={cn("font-normal", cfg.accent)}>{accentWord}</span>}
            </h2>
            {subtitle && <p className={cn("mt-2 max-w-xl text-sm", cfg.sub)}>{subtitle}</p>}
          </div>

          {filters && filters.length > 0 && (
            <div className="flex flex-wrap gap-1.5" role="group" aria-label="Filter ribbon items">
              {["All", ...filters].map((f) => (
                <button
                  key={f}
                  type="button"
                  aria-pressed={filter === f}
                  onClick={() => {
                    setFilter(f);
                    setActive(0);
                  }}
                  className={cn(
                    "rounded-full px-3.5 py-1.5 text-xs font-bold transition",
                    filter === f
                      ? "bg-sun text-sun-foreground shadow-sm"
                      : variant === "sunlit"
                        ? "border bg-background text-muted-foreground hover:text-foreground"
                        : "border border-white/20 bg-white/8 text-white/85 hover:bg-white/15",
                  )}
                >
                  {f}
                </button>
              ))}
            </div>
          )}
        </div>

        {/* 3D Curved Ribbon Stage */}
        <div
          className="relative mt-6 flex h-[270px] items-center justify-center select-none sm:mt-10 sm:h-[360px]"
          style={{
            perspective: "1150px",
            touchAction: "pan-y",
            ["--rib-step" as string]: `${Math.round(cfg.spacing * 0.64)}px`,
            ["--rib-bend" as string]: `${Math.max(4, Math.round(cfg.bendY * 0.65))}px`,
          }}
          onPointerDown={onPointerDown}
          onPointerUp={onPointerUp}
        >
          <div
            className="relative flex h-full w-full items-center justify-center sm:[--rib-step:var(--rib-step-lg)] sm:[--rib-bend:var(--rib-bend-lg)]"
            style={{
              ["--rib-step-lg" as string]: `${cfg.spacing}px`,
              ["--rib-bend-lg" as string]: `${cfg.bendY}px`,
            }}
          >
            {visible.map((item, i) => {
              let diff = i - safeActive;
              if (visible.length > 3) {
                if (diff > visible.length / 2) diff -= visible.length;
                if (diff < -visible.length / 2) diff += visible.length;
              }
              const abs = Math.abs(diff);
              const hiddenCard = abs > 2;
              const isCenter = diff === 0;
              const isFav = favorites?.includes(item.id) ?? false;

              const tz = -abs * cfg.depthZ;
              const ry = diff * cfg.rotateY;
              const sc = 1 - abs * 0.085;

              return (
                <div
                  key={item.id}
                  onClick={() => {
                    if (!isCenter) setActive(i);
                  }}
                  className={cn(
                    "absolute overflow-hidden rounded-[1.35rem] border border-white/25 bg-ink shadow-[0_28px_56px_-24px_rgba(2,6,23,0.75)] sm:rounded-[1.5rem]",
                    cfg.cardSize,
                    !reduce && "transition-[transform,opacity] duration-500 ease-[cubic-bezier(0.22,1,0.36,1)]",
                    isCenter ? "cursor-default ring-2 ring-sun/80" : "cursor-pointer",
                  )}
                  style={{
                    transform: `translate3d(calc(${diff} * var(--rib-step)), calc(${abs * abs} * var(--rib-bend)), ${tz}px) rotateY(${ry}deg) scale(${sc})`,
                    opacity: hiddenCard ? 0 : 1 - abs * 0.22,
                    zIndex: 10 - abs,
                    pointerEvents: hiddenCard ? "none" : "auto",
                  }}
                >
                  <Image
                    src={item.image} unoptimized={isRemoteImage(item.image)}
                    alt={item.title}
                    fill
                    sizes="310px"
                    className="pointer-events-none object-cover"
                  />
                  <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/90 via-black/25 to-black/15" />

                  <div className="absolute inset-x-3 top-3 flex items-center justify-between gap-2">
                    {item.badge ? (
                      <span className="rounded-full bg-black/55 px-2.5 py-0.5 text-[0.58rem] font-extrabold tracking-wider text-sun uppercase backdrop-blur sm:text-[0.62rem]">
                        {item.badge}
                      </span>
                    ) : (
                      <span />
                    )}
                    {onToggleFavorite && (
                      <button
                        type="button"
                        aria-label={isFav ? `Remove ${item.title} from saved` : `Save ${item.title}`}
                        aria-pressed={isFav}
                        onClick={(e) => {
                          e.stopPropagation();
                          onToggleFavorite(item.id);
                        }}
                        className={cn(
                          "grid size-8 place-items-center rounded-full border border-white/25 bg-black/45 text-white backdrop-blur transition hover:scale-105",
                          isFav && "border-rose-400 bg-rose-500 text-white",
                        )}
                      >
                        <Heart className={cn("size-3.5", isFav && "fill-current")} />
                      </button>
                    )}
                  </div>

                  <div className="absolute inset-x-3.5 bottom-3.5 text-white sm:inset-x-4 sm:bottom-4">
                    {item.meta && (
                      <p className="font-mono text-[0.58rem] font-bold tracking-[0.14em] text-sun uppercase sm:text-[0.62rem]">
                        {item.meta}
                      </p>
                    )}
                    <h3 className="mt-0.5 font-display text-lg leading-tight font-extrabold sm:text-xl">{item.title}</h3>
                    <p className="mt-0.5 line-clamp-1 text-[0.7rem] text-white/80 sm:text-xs">{item.subtitle}</p>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Synchronized Active Bar + Controls */}
        <div className={cn("mt-6 flex flex-wrap items-center justify-between gap-4 rounded-2xl border px-4 py-3.5 backdrop-blur sm:px-5", cfg.captionBg)}>
          <div className="min-w-0">
            <p className="truncate font-display text-base font-extrabold sm:text-lg">{current.title}</p>
            <p className="truncate text-xs opacity-80">
              {current.subtitle}
              {current.meta ? ` · ${current.meta}` : ""}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <div className="flex items-center gap-2" role="group" aria-label="Browse ribbon">
              <button
                type="button"
                aria-label="Previous card"
                onClick={() => step(-1)}
                className={cn("grid size-9 place-items-center rounded-full transition", cfg.controlBtn)}
              >
                <ArrowLeft className="size-4" />
              </button>
              <span className={cn("min-w-12 text-center text-xs font-extrabold tabular-nums", cfg.counter)}>
                {String(safeActive + 1).padStart(2, "0")} / {String(visible.length).padStart(2, "0")}
              </span>
              <button
                type="button"
                aria-label="Next card"
                onClick={() => step(1)}
                className={cn("grid size-9 place-items-center rounded-full transition", cfg.controlBtn)}
              >
                <ArrowRight className="size-4" />
              </button>
            </div>

            <Link
              href={current.href}
              className={cn("inline-flex h-9 items-center gap-1.5 rounded-full px-4 text-xs font-extrabold transition", cfg.cta)}
            >
              {ctaLabel} <ArrowUpRight className="size-3.5" />
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
}
