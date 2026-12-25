"use client";
import Image from "next/image";
import { isRemoteImage } from "@/lib/image-src";
import Link from "next/link";
import { useRef, useState, type CSSProperties } from "react";
import { ArrowLeft, ArrowRight, ArrowUpRight } from "lucide-react";
import { cn } from "@/lib/utils";
import "./skewed-carousel.css";

export type SkewedCarouselItem = { id: string; title: string; subtitle: string; badge?: string; meta?: string; image: string; href: string; filterKey?: string };

/** Independent implementation based on the public Skewed Carousel preview. */
export function SkewedCarousel({ items, eyebrow, title, accentWord, subtitle, filters = [], ctaLabel = "Explore trip" }: {
  items: SkewedCarouselItem[]; eyebrow: string; title: string; accentWord?: string; subtitle?: string; filters?: string[]; ctaLabel?: string;
}) {
  const [filter, setFilter] = useState("All");
  const [active, setActive] = useState(() => Math.min(2, Math.max(0, items.length - 1)));
  const [drag, setDrag] = useState(0);
  const origin = useRef<number | null>(null);
  const dragged = useRef(false);
  const visible = filter === "All" ? items : items.filter(item => item.filterKey === filter || item.badge === filter);
  const count = visible.length;
  const wrap = (value: number) => ((value % count) + count) % count;
  const index = count ? wrap(active) : 0;
  const current = visible[index];
  const step = (delta: number) => { if (count > 1) setActive(value => value + delta); };
  const goTo = (target: number) => {
    let delta = target - index;
    if (delta > count / 2) delta -= count;
    if (delta < -count / 2) delta += count;
    setActive(value => value + delta);
  };
  if (!current) return null;
  return <section className="couples-skew rounded-[2rem] px-4 py-10 text-white sm:px-8 sm:py-14" aria-label={`${title} ${accentWord || ""}`}>
    <div className="mx-auto max-w-6xl">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div><p className="text-xs font-bold tracking-wide text-rose-100/80">{eyebrow}</p>
          <h2 className="mt-3 font-display text-3xl font-extrabold sm:text-5xl">{title} <span className="font-editorial-italic font-normal text-sun">{accentWord}</span></h2>
          {subtitle && <p className="mt-3 max-w-xl text-sm text-rose-100/80">{subtitle}</p>}
        </div>
        <div className="flex gap-1.5" role="group" aria-label="Filter couples trips">
          {["All", ...filters].map(value => <button key={value} type="button" aria-pressed={filter === value} onClick={() => { setFilter(value); setActive(0); setDrag(0); }} className={cn("rounded-full border px-3.5 py-1.5 text-xs font-bold", filter === value ? "border-sun bg-sun text-sun-foreground" : "border-white/20 bg-white/5 hover:bg-white/15")}>{value}</button>)}
        </div>
      </div>
      <div className="couples-skew__stage" role="region" aria-roledescription="carousel" aria-label="Romantic destinations" tabIndex={0}
        onKeyDown={event => { if (event.key === "ArrowLeft" || event.key === "ArrowRight") { event.preventDefault(); step(event.key === "ArrowLeft" ? -1 : 1); } }}
        onPointerDown={event => { if (event.pointerType === "mouse" && event.button !== 0) return; origin.current = event.clientX; dragged.current = false; }}
        onPointerMove={event => { if (origin.current === null) return; const dx = event.clientX - origin.current; if (Math.abs(dx) > 8) { dragged.current = true; event.currentTarget.setPointerCapture(event.pointerId); setDrag(Math.max(-1, Math.min(1, dx / (event.currentTarget.clientWidth < 640 ? 185 : 260)))); } }}
        onPointerUp={event => { if (origin.current === null) return; const dx = event.clientX - origin.current; if (Math.abs(dx) > 42) step(dx < 0 ? 1 : -1); origin.current = null; setDrag(0); }}
        onPointerCancel={() => { origin.current = null; setDrag(0); }} onLostPointerCapture={() => { origin.current = null; setDrag(0); }}>
        {Array.from({ length: count > 1 ? 11 : 1 }, (_, slot) => {
          // Stable virtual positions keep the last-to-first transition moving forward.
          // New copies enter outside the clipped stage, never across its centre.
          const position = count > 1 ? active + slot - 5 : active;
          const item = visible[wrap(position)];
          const offset = position - active;
          const progress = offset + drag;
          return <Link key={`${filter}-${position}`} href={item.href} draggable={false} className={cn("couples-skew__card", offset === 0 && "is-active")} aria-label={`Explore ${item.title}`} aria-hidden={Math.abs(offset) > 2} tabIndex={Math.abs(offset) > 2 ? -1 : 0} onClick={event => { if (dragged.current && event.detail !== 0) { event.preventDefault(); dragged.current = false; } }}
            style={{ "--offset": progress, "--rotation": `${progress * 60}deg`, "--scale": .85 + .15 * Math.max(0, 1 - Math.abs(progress)), zIndex: 10 - Math.abs(offset), opacity: Math.abs(progress) > 3 ? 0 : 1, pointerEvents: Math.abs(offset) > 2 ? "none" : undefined, transitionDuration: drag ? "0ms" : undefined } as CSSProperties}>
            <Image src={item.image} unoptimized={isRemoteImage(item.image)} alt={item.title} fill quality={90} sizes="(max-width: 639px) 210px, 280px" className="pointer-events-none object-cover" draggable={false} />
            <span className="absolute inset-0 bg-gradient-to-t from-black/85 via-transparent to-transparent" />
            {item.badge && <span className="absolute top-3 left-3 rounded-full bg-black/50 px-2.5 py-1 text-[0.6rem] font-bold text-sun">{item.badge}</span>}
            <span className="couples-skew__caption absolute inset-x-4 bottom-4 text-left"><span className="block font-display text-lg font-extrabold">{item.title}</span><span className="mt-1 block text-xs text-white/80">{item.subtitle}</span></span>
          </Link>;
        })}
      </div>
      <div className="flex items-center justify-center gap-4" aria-label="Carousel controls">
        <button type="button" aria-label="Previous destination" disabled={count < 2} onClick={() => step(-1)} className="couples-skew__arrow"><ArrowLeft className="size-4" /></button>
        <div className="flex flex-wrap justify-center gap-1">{visible.map((item, position) => <button key={item.id} type="button" aria-label={`Go to ${item.title}`} aria-current={position === index ? "true" : undefined} onClick={() => goTo(position)} className="group grid h-9 w-6 place-items-center"><span className={cn("h-0.5 w-5", position === index ? "bg-sun" : "bg-white/30 group-hover:bg-white/70")} /></button>)}</div>
        <button type="button" aria-label="Next destination" disabled={count < 2} onClick={() => step(1)} className="couples-skew__arrow"><ArrowRight className="size-4" /></button>
      </div>
      <div className="mt-5 flex flex-wrap items-center justify-between gap-4 border-t border-white/15 pt-5">
        <div aria-live="polite" aria-atomic="true"><p className="font-display text-lg font-extrabold">{current.title}</p><p className="mt-1 text-xs text-white/75">{current.subtitle}{current.meta ? ` · ${current.meta}` : ""}</p></div>
        <Link href={current.href} className="inline-flex h-10 items-center gap-2 rounded-full bg-sun px-5 text-xs font-extrabold text-sun-foreground hover:bg-white">{ctaLabel}<ArrowUpRight className="size-4" /></Link>
      </div>
    </div>
  </section>;
}
