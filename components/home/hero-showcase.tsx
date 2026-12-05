"use client";
import Image from "next/image";
import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import { motion, useReducedMotion, useScroll, useTransform } from "motion/react";
import { ArrowLeft, ArrowRight, ArrowUpRight, Clock, Heart, MessageCircle, Moon, Sun } from "lucide-react";
import SplitFlapText from "@/components/kokonutui/split-flap-text";
import { HeroSearch } from "@/components/home/hero-search";
import { useContactLinks } from "@/lib/data/live";
import { cn } from "@/lib/utils";

export type HeroSlide = {
  slug: string;
  place: string;
  title: string;
  image: string;
  alt: string;
  code: string;
  nights: number;
  flight: string;
  months: string;
};

const DWELL = 7000;

/**
 * Home hero: each destination fills the frame as a photo graded to the brand's blue hour,
 * with a departure board, a glass "now boarding" card and a zoom that follows the scroll.
 */
export function HeroShowcase({ slides, destinations }: { slides: HeroSlide[]; destinations: string[] }) {
  const n = slides.length;
  const { settings, whatsapp } = useContactLinks();
  // The headline comes from Site settings; its last two words carry the gradient.
  const words = settings.headline.trim().split(/\s+/);
  const lead = words.slice(0, Math.max(0, words.length - 2));
  const tail = words.slice(-2).join(" ");
  // The previous photo stays up underneath while the new one fades in over it.
  const [[i, prev], setPair] = useState([0, -1]);
  const [paused, setPaused] = useState(false);
  const reduce = useReducedMotion();
  const ref = useRef<HTMLElement>(null);
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start start", "end start"] });
  const zoom = useTransform(scrollYProgress, [0, 1], [1, reduce ? 1 : 1.18]);
  const lift = useTransform(scrollYProgress, [0, 1], [0, reduce ? 0 : -80]);
  const fade = useTransform(scrollYProgress, [0.4, 0.9], [1, reduce ? 1 : 0]);

  const show = useCallback((next: number) => setPair(([k]) => (next === k ? [k, -1] : [next, k])), []);
  const go = useCallback((d: number) => show((i + d + n) % n), [show, i, n]);

  useEffect(() => {
    if (paused || reduce) return;
    const t = setTimeout(() => go(1), DWELL);
    return () => clearTimeout(t);
  }, [i, paused, reduce, go]);

  const s = slides[i];
  const longest = Math.max(...slides.map((x) => x.place.length));

  return (
    <section ref={ref} className="relative isolate mx-2 -mt-[76px] overflow-hidden rounded-[1.75rem] bg-[#030a2c] text-white sm:mx-4 lg:-mt-[88px]" aria-label="Through Vacations">
      {/* Photos: the active one fades up and drifts slowly; the scroll pushes the whole stack in. */}
      <motion.div aria-hidden className="absolute inset-0 -z-10" style={{ scale: zoom }}>
        {/* Isolated so the incoming photo's z-index stays below the grade layers. */}
        <div className="absolute inset-0 isolate">
          {slides.map((x, k) => (
            <div key={x.slug} className={cn("absolute inset-0", k === i ? "z-[1] opacity-100 transition-opacity duration-[1400ms] ease-out" : k === prev ? "opacity-100" : "opacity-0")}>
              <Image src={x.image} alt="" fill priority={k === 0} sizes="100vw" quality={85} className={cn("object-cover", k === i && "hero-drift")} />
            </div>
          ))}
        </div>
        {/* Blue hour grade: pull every photo toward the brand blue, then deepen the reading side. */}
        <div className="absolute inset-0 bg-[#1e4be6] mix-blend-color opacity-45" />
        <div className="absolute inset-0 bg-[linear-gradient(100deg,#030a2c_0%,rgb(5_16_80/.9)_30%,rgb(14_44_170/.45)_58%,rgb(30_75_230/.05)_85%)]" />
        <div className="absolute inset-0 bg-[linear-gradient(180deg,rgb(3_10_44/.75)_0%,transparent_22%,transparent_52%,#030a2c_100%)]" />
        <div className="hero-glow hero-glow-a" />
        <div className="hero-glow hero-glow-b" />
      </motion.div>
      <div aria-hidden className="grain pointer-events-none absolute inset-0 -z-10" />

      <motion.div style={{ y: lift, opacity: fade }} className="relative mx-auto grid max-w-7xl grid-cols-[minmax(0,1fr)] items-end gap-x-10 gap-y-5 px-4 pt-[5.75rem] pb-6 sm:gap-y-10 sm:px-10 sm:pt-[9.5rem] sm:pb-10 lg:min-h-[42rem] lg:grid-cols-[minmax(0,1.25fr)_minmax(0,0.75fr)] lg:pt-[11rem] lg:pb-12">
        <div>
          {/* Departure board: the destination flaps over with every new photo. */}
          <div className="fade-up flex flex-wrap items-center gap-x-2.5 gap-y-1.5 text-[0.65rem] font-semibold tracking-[0.18em] text-white/80 uppercase sm:gap-x-3 sm:text-[0.68rem]">
            <span className="inline-flex items-center gap-2">
              <span className="relative size-2 rounded-full bg-[#5ee0ff]"><span className="absolute inset-0 animate-ping rounded-full bg-[#5ee0ff]/70" /></span>
              Now boarding · MAA
            </span>
            <ArrowRight aria-hidden className="size-3.5 text-[#9db4ff]" />
            <SplitFlapText
              text={s.place}
              length={longest}
              className="gap-[0.06em] text-[0.72rem] font-bold tracking-normal sm:text-sm"
              tileClassName="bg-white/12 text-white shadow-[inset_0_0_0_1px_rgb(255_255_255/0.16)] backdrop-blur-md"
            />
          </div>

          <h1 className="mt-4 font-display text-[2.4rem] leading-[0.94] font-extrabold tracking-[-0.04em] sm:mt-6 sm:text-6xl lg:text-[6.2rem]">
            {lead.length > 0 && (
              <span className="block">
                {lead.map((w, k) => <span key={k}><span className="word-rise" style={{ animationDelay: `${60 + k * 80}ms` }}>{w}</span>{k < lead.length - 1 && " "}</span>)}
              </span>
            )}
            {/* One gradient across the whole line, so it rises as one piece. */}
            <span className="word-rise hero-gradient-text" style={{ animationDelay: `${60 + lead.length * 80}ms` }}>{tail}</span>
          </h1>
          <p className="fade-up mt-4 max-w-lg text-sm leading-relaxed font-medium text-white/85 sm:mt-6 sm:text-lg lg:text-xl" style={{ animationDelay: "480ms" }}>
            {settings.intro}
          </p>

          <div className="fade-up mt-6 flex flex-wrap items-center gap-2.5 sm:mt-9 sm:gap-3" style={{ animationDelay: "580ms" }}>
            <Link href="/plan" className="hero-pill group inline-flex h-11 items-center gap-2 rounded-full bg-white px-5 text-sm font-semibold text-[#030a2c] sm:h-13 sm:px-7 sm:text-base">
              Plan a trip <ArrowUpRight className="size-4 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
            </Link>
            <a href={whatsapp()} target="_blank" rel="noopener noreferrer" className="glass-btn inline-flex h-11 items-center gap-2 rounded-full px-5 text-sm font-semibold sm:h-13 sm:px-6 sm:text-base">
              <MessageCircle className="size-4" /> WhatsApp us
            </a>
            <Link href="/couples#quiz" className="group ml-1 inline-flex items-center gap-1.5 text-sm font-semibold text-white/90 hover:text-white">
              <Heart className="size-4 fill-rose-400 text-rose-400" /> Honeymoon match
              <ArrowRight className="size-3.5 transition-transform group-hover:translate-x-0.5" />
            </Link>
          </div>
        </div>

        {/* Now boarding: the trip behind the photo, with the slide controls. */}
        <div
          className="fade-up lg:justify-self-end"
          style={{ animationDelay: "700ms" }}
          role="group"
          aria-roledescription="carousel"
          aria-label="Featured destinations"
          onMouseEnter={() => setPaused(true)}
          onMouseLeave={() => setPaused(false)}
          onFocus={() => setPaused(true)}
          onBlur={() => setPaused(false)}
        >
          <div className="hero-card w-full max-w-sm rounded-[1.35rem] p-3.5 sm:rounded-[1.6rem] sm:p-5">
            <div key={s.slug} className="hero-card-in" aria-live="polite">
              <p className="font-mono text-[0.62rem] tracking-[0.18em] text-[#9db4ff] uppercase sm:text-[0.68rem]">MAA → {s.code} · {String(i + 1).padStart(2, "0")}/{String(n).padStart(2, "0")}</p>
              <p className="mt-1.5 font-display text-[1.45rem] leading-none font-extrabold tracking-[-0.02em] sm:mt-2 sm:text-[1.75rem]">{s.place}</p>
              {s.title !== s.place && <p className="mt-1 truncate text-xs text-white/75 sm:mt-1.5 sm:text-sm">{s.title}</p>}
              <p className="mt-2 flex items-start gap-1.5 text-xs leading-snug text-white/85 sm:mt-3 sm:text-sm"><Clock className="mt-0.5 size-3.5 shrink-0 text-[#9db4ff]" /><span><span className="text-white/60">From Chennai:</span> {s.flight}</span></p>
              <dl className="mt-2.5 grid grid-cols-2 gap-2 text-center sm:mt-3">
                {[
                  { icon: Moon, k: "Nights", v: String(s.nights) },
                  { icon: Sun, k: "Best in", v: s.months },
                ].map(({ icon: Icon, k, v }) => (
                  <div key={k} className="rounded-xl bg-white/[0.08] px-2 py-2 ring-1 ring-white/10 sm:rounded-2xl sm:py-2.5">
                    <dt className="flex items-center justify-center gap-1 text-[0.58rem] font-semibold tracking-[0.14em] text-white/60 uppercase sm:text-[0.62rem]"><Icon className="size-3" />{k}</dt>
                    <dd className="mt-0.5 truncate text-xs font-bold sm:mt-1 sm:text-sm">{v}</dd>
                  </div>
                ))}
              </dl>
            </div>
            <div className="mt-3 flex items-center gap-2 sm:mt-4">
              <button type="button" onClick={() => go(-1)} aria-label="Previous destination" className="glass-btn grid size-9 shrink-0 place-items-center rounded-full sm:size-10"><ArrowLeft className="size-4" /></button>
              <button type="button" onClick={() => go(1)} aria-label="Next destination" className="glass-btn grid size-9 shrink-0 place-items-center rounded-full sm:size-10"><ArrowRight className="size-4" /></button>
              <Link href={`/packages/${s.slug}`} className="hero-pill ml-auto inline-flex h-9 items-center gap-1.5 rounded-full bg-white px-4 text-xs font-semibold text-[#030a2c] sm:h-10 sm:text-sm">
                View trip <ArrowUpRight className="size-3.5" />
              </Link>
            </div>
          </div>
          <div className="mt-2.5 flex max-w-sm gap-1.5 sm:mt-4" role="tablist" aria-label="Choose destination">
            {slides.map((x, k) => (
              <button key={x.slug} type="button" role="tab" aria-selected={k === i} aria-label={x.place} onClick={() => show(k)} className="h-6 flex-1">
                <span className="relative block h-[3px] overflow-hidden rounded-full bg-white/25">
                  <span
                    key={k === i ? `${i}-${paused}` : undefined}
                    className={cn("absolute inset-y-0 left-0 rounded-full bg-white", k < i && "w-full", k === i && (paused || reduce ? "w-full" : "hero-progress"))}
                  />
                </span>
              </button>
            ))}
          </div>
        </div>
      </motion.div>

      <div className="relative mx-auto max-w-7xl px-3 pb-3 sm:px-10 sm:pb-8">
        <HeroSearch destinations={destinations} />
      </div>
    </section>
  );
}
