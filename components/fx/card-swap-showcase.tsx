"use client";

import Image from "next/image";
import { isRemoteImage } from "@/lib/image-src";
import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import { ArrowLeft, ArrowRight, ArrowUpRight, Pause, Play } from "lucide-react";
import { useReducedMotion } from "motion/react";
import { Magnet } from "@/components/fx/magnet";
import { formatINR } from "@/lib/site";
import { cn } from "@/lib/utils";

export type SwapTrip = {
  slug: string;
  title: string;
  destination: string;
  region: "India" | "International";
  image: string;
  nights: number;
  durationLabel: string;
  tagline: string;
  price: number | null;
  code?: string;
  flight?: string;
  plansLabel?: string | null;
};

/**
 * React Bits Card Swap 3D Stack + Tilted Glare on a signature #101d37 editorial stage
 * matching TestimonialsHero. Drag, fling, click, or use arrows to cycle holidays.
 */
export function CardSwapShowcase({ trips, className }: { trips: SwapTrip[]; className?: string }) {
  const reduce = useReducedMotion();
  const [region, setRegion] = useState<"All" | "India" | "International">("All");
  const [active, setActive] = useState(0);
  const [autoPlay, setAutoPlay] = useState(false);

  const visible = useMemo(
    () => (region === "All" ? trips : trips.filter((t) => t.region === region)),
    [trips, region],
  );

  const safeActive = visible.length ? active % visible.length : 0;
  const current = visible[safeActive];

  useEffect(() => {
    if (!autoPlay || reduce || visible.length < 2) return;
    const id = setInterval(() => {
      setActive((prev) => (prev + 1) % visible.length);
    }, 3200);
    return () => clearInterval(id);
  }, [autoPlay, reduce, visible.length]);

  if (!visible.length || !current) return null;

  const step = (delta: -1 | 1) => {
    setActive((prev) => (prev + delta + visible.length) % visible.length);
  };

  return (
    <section
      className={cn("relative mt-14 overflow-hidden bg-[#101d37] py-10 text-white sm:mt-24 sm:py-24", className)}
      style={{
        background:
          "radial-gradient(ellipse at 49% 63%, #213e72 0%, transparent 62%), radial-gradient(ellipse at 78% 8%, rgba(40, 71, 135, 0.55) 0%, transparent 64%), #101d37",
      }}
      aria-label="Signature holidays deck"
    >
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 opacity-25"
        style={{
          backgroundImage: "radial-gradient(rgba(255,255,255,0.14) 1px, transparent 1px)",
          backgroundSize: "28px 28px",
        }}
      />

      <div className="relative z-10 mx-auto grid max-w-7xl items-center gap-6 px-4 sm:gap-10 sm:px-6 lg:grid-cols-[1.05fr_0.95fr] lg:gap-14">
        {/* Left: Editorial Intro + Synced Active Trip Specs */}
        <div>
          <span className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/10 px-3 py-1 text-[0.62rem] font-extrabold tracking-[0.16em] text-blue-100 uppercase sm:px-3.5 sm:text-[0.68rem]">
            Signature escapes
          </span>
          <h2 className="mt-3 font-display text-3xl leading-[1.02] font-extrabold tracking-[-0.025em] sm:mt-4 sm:text-5xl lg:text-[3.4rem]">
            Handpicked escapes,{" "}
            <span className="font-editorial-italic font-normal text-[#bad1ff]">ready to depart.</span>
          </h2>
          <p className="mt-2 max-w-xl text-xs leading-relaxed text-blue-100/80 sm:mt-3 sm:text-base">
            Drag, fling, or tap the front card to shuffle through our flagship India and overseas holidays — live duration, flights, and pricing sync instantly.
          </p>

          {/* Region filter */}
          <div className="mt-4 inline-flex flex-wrap gap-1 rounded-full border border-white/15 bg-white/8 p-1 sm:mt-6 sm:gap-1.5" role="group" aria-label="Filter signature holidays">
            {(["All", "India", "International"] as const).map((r) => (
              <button
                key={r}
                type="button"
                aria-pressed={region === r}
                onClick={() => {
                  setRegion(r);
                  setActive(0);
                }}
                className={cn(
                  "rounded-full px-3 py-1 text-xs font-bold transition sm:px-3.5 sm:py-1.5",
                  region === r ? "bg-sun text-sun-foreground" : "text-blue-100/85 hover:bg-white/10",
                )}
              >
                {r === "All" ? "All Trips" : r === "India" ? "Domestic · India" : "International"}
              </button>
            ))}
          </div>

          {/* Synced active trip panel (compact on mobile since SwapDeckCard shows core details) */}
          <div className="mt-4 hidden rounded-2xl border border-white/15 bg-white/8 p-5 backdrop-blur-md lg:block" aria-live="polite">
            <div className="flex flex-wrap items-center gap-2 font-mono text-[0.68rem] font-bold tracking-[0.14em] text-sun uppercase">
              <span>{current.region}</span>
              {current.code && (
                <>
                  <span>·</span>
                  <span>{current.code}</span>
                </>
              )}
              {current.plansLabel && (
                <>
                  <span>·</span>
                  <span>{current.plansLabel}</span>
                </>
              )}
            </div>
            <h3 className="mt-2 font-display text-2xl leading-tight font-extrabold sm:text-3xl">{current.title}</h3>
            <p className="mt-1 text-sm text-blue-100/80">{current.tagline}</p>

            <dl className="mt-4 grid grid-cols-3 gap-3 border-t border-white/15 pt-4">
              <div>
                <dt className="text-[0.62rem] font-bold tracking-[0.14em] text-blue-100/60 uppercase">Duration</dt>
                <dd className="mt-1 text-sm font-extrabold">{current.durationLabel}</dd>
              </div>
              <div>
                <dt className="text-[0.62rem] font-bold tracking-[0.14em] text-blue-100/60 uppercase">From Chennai</dt>
                <dd className="mt-1 text-sm font-extrabold">{current.flight || current.destination}</dd>
              </div>
              <div>
                <dt className="text-[0.62rem] font-bold tracking-[0.14em] text-blue-100/60 uppercase">Starting from</dt>
                <dd className="mt-1 text-sm font-extrabold text-sun tabular-nums">
                  {current.price ? formatINR(current.price) : "On request"}
                </dd>
              </div>
            </dl>
          </div>

          {/* Controls */}
          <div className="mt-4 flex flex-wrap items-center gap-2.5 sm:mt-5 sm:gap-3">
            <div className="flex items-center gap-2" role="group" aria-label="Shuffle holiday deck">
              <button
                type="button"
                aria-label="Previous holiday"
                onClick={() => step(-1)}
                className="grid size-10 place-items-center rounded-full border border-white/30 bg-white/10 text-white transition hover:border-sun hover:bg-sun hover:text-sun-foreground"
              >
                <ArrowLeft className="size-4" />
              </button>
              <span className="min-w-14 text-center text-xs font-extrabold text-blue-100 tabular-nums">
                {String(safeActive + 1).padStart(2, "0")} / {String(visible.length).padStart(2, "0")}
              </span>
              <button
                type="button"
                aria-label="Next holiday"
                onClick={() => step(1)}
                className="grid size-10 place-items-center rounded-full border border-white/30 bg-white/10 text-white transition hover:border-sun hover:bg-sun hover:text-sun-foreground"
              >
                <ArrowRight className="size-4" />
              </button>
            </div>

            <button
              type="button"
              aria-pressed={autoPlay}
              onClick={() => setAutoPlay((v) => !v)}
              className="inline-flex h-10 items-center gap-1.5 rounded-full border border-white/25 bg-white/8 px-4 text-xs font-bold text-white transition hover:border-sun hover:bg-sun hover:text-sun-foreground"
            >
              {autoPlay ? <Pause className="size-3.5" /> : <Play className="size-3.5" />}
              {autoPlay ? "Pause cycle" : "Auto-cycle"}
            </button>

            <Magnet>
              <Link
                href={`/packages/${current.slug}`}
                className="inline-flex h-10 items-center gap-1.5 rounded-full bg-sun px-5 text-xs font-extrabold text-sun-foreground transition hover:bg-white"
              >
                Explore trip <ArrowUpRight className="size-3.5" />
              </Link>
            </Magnet>
          </div>
        </div>

        {/* Right: Draggable 3D Card Swap Deck */}
        <div>
          <div
            className="relative h-[285px] select-none [--swap-tx:10px] [--swap-ty:8px] sm:h-[430px] sm:[--swap-tx:18px] sm:[--swap-ty:12px]"
            style={{ perspective: "1200px", touchAction: "pan-y" }}
          >
            {visible.map((trip, i) => {
              const offset = (i - safeActive + visible.length) % visible.length;
              const isFront = offset === 0;
              const depth = Math.min(offset, 3);
              const tz = -depth * 64;
              const rot = depth === 0 ? 0 : depth % 2 === 1 ? 3 : -2.5;
              const sc = 1 - depth * 0.055;
              const op = offset > 3 ? 0 : 1 - depth * 0.16;

              return (
                <SwapDeckCard
                  key={trip.slug}
                  trip={trip}
                  isFront={isFront}
                  reduce={!!reduce}
                  baseTransform={`translate3d(calc(var(--swap-tx) * ${depth}), calc(var(--swap-ty) * ${depth}), ${tz}px) rotate(${rot}deg) scale(${sc})`}
                  opacity={op}
                  zIndex={visible.length - offset}
                  onStep={step}
                />
              );
            })}
          </div>
          <p className="mt-2 text-center text-xs font-semibold text-blue-100/70">
            Drag horizontally, tap the front card, or use arrows to shuffle
          </p>
        </div>
      </div>
    </section>
  );
}

function SwapDeckCard({
  trip,
  isFront,
  reduce,
  baseTransform,
  opacity,
  zIndex,
  onStep,
}: {
  trip: SwapTrip;
  isFront: boolean;
  reduce: boolean;
  baseTransform: string;
  opacity: number;
  zIndex: number;
  onStep: (delta: -1 | 1) => void;
}) {
  const ref = useRef<HTMLElement>(null);
  const drag = useRef<{ active: boolean; startX: number; dx: number }>({ active: false, startX: 0, dx: 0 });

  function onPointerDown(e: React.PointerEvent<HTMLElement>) {
    if (!isFront) return;
    drag.current = { active: true, startX: e.clientX, dx: 0 };
    e.currentTarget.setPointerCapture(e.pointerId);
    if (ref.current) ref.current.style.transition = "none";
  }

  function onPointerMove(e: React.PointerEvent<HTMLElement>) {
    if (!isFront || !ref.current) return;
    const r = ref.current.getBoundingClientRect();
    const x = (e.clientX - r.left) / r.width;
    const y = (e.clientY - r.top) / r.height;
    ref.current.style.setProperty("--gx", `${(x * 100).toFixed(1)}%`);
    ref.current.style.setProperty("--gy", `${(y * 100).toFixed(1)}%`);

    if (drag.current.active) {
      const dx = e.clientX - drag.current.startX;
      drag.current.dx = dx;
      ref.current.style.transform = `translate3d(${dx}px, ${Math.abs(dx) * 0.07}px, 0) rotate(${dx * 0.04}deg)`;
    } else if (!reduce && e.pointerType === "mouse") {
      const rx = (0.5 - y) * 7;
      const ry = (x - 0.5) * 9;
      ref.current.style.transform = `perspective(1000px) rotateX(${rx.toFixed(2)}deg) rotateY(${ry.toFixed(2)}deg) translateZ(8px)`;
    }
  }

  function onPointerUp() {
    if (!drag.current.active) return;
    const dx = drag.current.dx;
    drag.current.active = false;
    if (ref.current) {
      ref.current.style.transition = "";
      ref.current.style.transform = baseTransform;
    }
    if (Math.abs(dx) > 52) {
      onStep(dx < 0 ? 1 : -1);
    } else if (Math.abs(dx) < 8) {
      onStep(1);
    }
  }

  function onPointerLeave() {
    if (!drag.current.active && ref.current) {
      ref.current.style.transform = baseTransform;
    }
  }

  return (
    <article
      ref={ref}
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={onPointerUp}
      onPointerLeave={onPointerLeave}
      className={cn(
        "group/card absolute inset-x-5 top-1 bottom-4 overflow-hidden rounded-[1.45rem] border border-white/25 bg-[#0c1733] shadow-[0_30px_60px_-24px_rgba(2,6,23,0.85)] sm:inset-x-3 sm:top-2 sm:bottom-6 sm:rounded-[1.6rem]",
        !reduce && "transition-[transform,opacity] duration-500 ease-[cubic-bezier(0.34,1.56,0.64,1)]",
        isFront ? "cursor-grab active:cursor-grabbing" : "pointer-events-none",
      )}
      style={{ transform: baseTransform, opacity, zIndex }}
    >
      <Image src={trip.image} unoptimized={isRemoteImage(trip.image)} alt={trip.title} fill sizes="(min-width:1024px) 42vw, 90vw" className="pointer-events-none object-cover" />
      <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/90 via-black/20 to-black/15" />
      {isFront && (
        <span
          aria-hidden
          className="pointer-events-none absolute inset-0 opacity-0 transition-opacity duration-300 group-hover/card:opacity-100"
          style={{
            background: "radial-gradient(340px circle at var(--gx, 50%) var(--gy, 35%), rgba(255,255,255,0.28), transparent 62%)",
          }}
        />
      )}

      <div className="absolute inset-x-4 top-4 flex items-center justify-between gap-2">
        <span className="rounded-full border border-white/20 bg-black/55 px-3 py-1 text-[0.65rem] font-extrabold tracking-wider text-white uppercase backdrop-blur">
          {trip.region}
          {trip.code ? ` · ${trip.code}` : ""}
        </span>
        {trip.plansLabel && (
          <span className="rounded-full bg-sun px-3 py-1 text-[0.65rem] font-extrabold tracking-wider text-sun-foreground uppercase">
            {trip.plansLabel}
          </span>
        )}
      </div>

      <div className="absolute inset-x-5 bottom-5 flex items-end justify-between gap-3 text-white">
        <div className="min-w-0">
          <h3 className="truncate font-display text-xl leading-tight font-extrabold sm:text-2xl">{trip.title}</h3>
          <p className="mt-0.5 truncate text-xs text-white/80">
            {trip.durationLabel}
            {trip.flight ? ` · ${trip.flight}` : ""}
          </p>
        </div>
        {trip.price && (
          <div className="shrink-0 text-right">
            <span className="block text-[0.6rem] tracking-widest text-white/70 uppercase">From</span>
            <strong className="font-display text-xl font-extrabold text-sun tabular-nums">{formatINR(trip.price)}</strong>
          </div>
        )}
      </div>
    </article>
  );
}
