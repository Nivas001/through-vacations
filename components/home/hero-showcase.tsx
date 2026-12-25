"use client";
import Image from "next/image";
import { isRemoteImage } from "@/lib/image-src";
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
    <section ref={ref} className="relative isolate mx-2 -mt-[62px] overflow-hidden rounded-[1.45rem] bg-[#030a2c] text-white sm:mx-4 sm:-mt-[68px] sm:rounded-[1.75rem] lg:-mt-[88px]" aria-label="Through Vacations">
      {/* Photos: the active one fades up and drifts slowly; the scroll pushes the whole stack in. */}
      <motion.div aria-hidden className="absolute inset-0 -z-10" style={{ scale: zoom }}>
        {/* Isolated so the incoming photo's z-index stays below the grade layers. */}
        <div className="absolute inset-0 isolate">
          {slides.map((x, k) => (
            <div key={x.slug} className={cn("absolute inset-0", k === i ? "z-[1] opacity-100 transition-opacity duration-[1400ms] ease-out" : k === prev ? "opacity-100" : "opacity-0")}>
              <Image src={x.image} unoptimized={isRemoteImage(x.image)} alt="" fill priority={k === 0} sizes="100vw" quality={85} className={cn("object-cover", k === i && "hero-drift")} />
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

      <motion.div style={{ y: lift, opacity: fade }} className="relative mx-auto grid max-w-7xl grid-cols-[minmax(0,1fr)] items-end gap-x-10 gap-y-4 px-3.5 pt-[4.6rem] pb-3.5 sm:gap-y-7 sm:px-8 sm:pt-[6.25rem] sm:pb-7 lg:min-h-[42rem] lg:grid-cols-[minmax(0,1.25fr)_minmax(0,0.75fr)] lg:gap-y-10 lg:px-10 lg:pt-[11rem] lg:pb-12">
        <div>
          {/* Departure board: compact live pill on small phones, full split-flap on sm+ */}
          <div className="fade-up flex flex-wrap items-center gap-x-2 gap-y-1 text-[0.62rem] font-semibold tracking-[0.16em] text-white/85 uppercase sm:gap-x-3 sm:text-[0.68rem] sm:tracking-[0.18em]">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-white/10 px-2.5 py-1 ring-1 ring-white/15 backdrop-blur-sm sm:rounded-none sm:bg-transparent sm:p-0 sm:ring-0 sm:backdrop-blur-none">
              <span className="relative size-1.5 rounded-full bg-[#5ee0ff] sm:size-2"><span className="absolute inset-0 animate-ping rounded-full bg-[#5ee0ff]/70" /></span>
              <span>Now boarding · MAA</span>
              <span className="text-[#9db4ff] sm:hidden">→</span>
              <span className="font-bold text-sun sm:hidden">{s.place}</span>
            </span>
            <ArrowRight aria-hidden className="hidden size-3.5 text-[#9db4ff] sm:block" />
            <div className="hidden sm:block">
              <SplitFlapText
                text={s.place}
                length={longest}
                className="gap-[0.06em] text-[0.72rem] font-bold tracking-normal sm:text-sm"
                tileClassName="bg-white/12 text-white shadow-[inset_0_0_0_1px_rgb(255_255_255/0.16)] backdrop-blur-md"
              />
            </div>
          </div>

          <h1 className="mt-3 font-display text-[2.05rem] leading-[0.98] font-extrabold tracking-[-0.038em] min-[390px]:text-[2.3rem] sm:mt-5 sm:text-5xl lg:mt-6 lg:text-[6.2rem] lg:leading-[0.94] lg:tracking-[-0.04em]">
            {lead.length > 0 && (
              <span className="block">
                {lead.map((w, k) => <span key={k}><span className="word-rise" style={{ animationDelay: `${60 + k * 80}ms` }}>{w}</span>{k < lead.length - 1 && " "}</span>)}
              </span>
            )}
            {/* One gradient across the whole line, so it rises as one piece. */}
            <span className="word-rise hero-gradient-text" style={{ animationDelay: `${60 + lead.length * 80}ms` }}>{tail}</span>
          </h1>
          <p className="fade-up mt-2.5 line-clamp-2 max-w-lg text-[0.82rem] leading-relaxed font-medium text-white/85 sm:mt-4 sm:line-clamp-none sm:text-base lg:mt-6 lg:text-xl" style={{ animationDelay: "480ms" }}>
            {settings.intro}
          </p>

          <div className="fade-up mt-4 flex flex-wrap items-center gap-2 sm:mt-6 sm:gap-3 lg:mt-9" style={{ animationDelay: "580ms" }}>
            <Link href="/plan" className="hero-pill group inline-flex h-10 items-center gap-1.5 rounded-full bg-white px-4 text-xs font-bold text-[#030a2c] sm:h-11 sm:px-6 sm:text-sm lg:h-13 lg:gap-2 lg:px-7 lg:text-base lg:font-semibold">
              Plan a trip <ArrowUpRight className="size-3.5 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5 lg:size-4" />
            </Link>
            <a href={whatsapp()} target="_blank" rel="noopener noreferrer" className="glass-btn inline-flex h-10 items-center gap-1.5 rounded-full px-4 text-xs font-bold sm:h-11 sm:px-5 sm:text-sm lg:h-13 lg:gap-2 lg:px-6 lg:text-base lg:font-semibold">
              <MessageCircle className="size-3.5 lg:size-4" /> WhatsApp
            </a>
            <Link href="/couples#quiz" className="group inline-flex h-9 items-center gap-1.5 rounded-full bg-white/10 px-3 text-xs font-semibold text-white/90 ring-1 ring-white/15 hover:text-white sm:ml-1 sm:h-auto sm:rounded-none sm:bg-transparent sm:p-0 sm:text-sm sm:ring-0">
              <Heart className="size-3.5 fill-rose-400 text-rose-400 lg:size-4" /> Honeymoon match
              <ArrowRight className="size-3 transition-transform group-hover:translate-x-0.5 lg:size-3.5" />
            </Link>
          </div>
        </div>

        {/* Now boarding: compact single-strip card on mobile/tablet, full detailed card on desktop */}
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
          {/* Mobile & tablet compact glass strip */}
          <div className="hero-card flex items-center gap-2.5 rounded-2xl p-2.5 sm:max-w-md sm:p-3 lg:hidden">
            <div key={s.slug} className="hero-card-in min-w-0 flex-1" aria-live="polite">
              <p className="font-mono text-[0.58rem] font-bold tracking-[0.16em] text-[#9db4ff] uppercase">
                MAA → {s.code} · {s.nights}N · {String(i + 1).padStart(2, "0")}/{String(n).padStart(2, "0")}
              </p>
              <p className="mt-0.5 truncate font-display text-base leading-tight font-extrabold">{s.place}</p>
            </div>
            <div className="flex shrink-0 items-center gap-1.5">
              <button type="button" onClick={() => go(-1)} aria-label="Previous destination" className="glass-btn grid size-8 place-items-center rounded-full"><ArrowLeft className="size-3.5" /></button>
              <button type="button" onClick={() => go(1)} aria-label="Next destination" className="glass-btn grid size-8 place-items-center rounded-full"><ArrowRight className="size-3.5" /></button>
              <Link href={`/packages/${s.slug}`} className="hero-pill inline-flex h-8 items-center gap-1 rounded-full bg-white px-3 text-[0.72rem] font-bold text-[#030a2c]">
                View <ArrowUpRight className="size-3" />
              </Link>
            </div>
          </div>

          {/* Desktop full card (untouched) */}
          <div className="hero-card hidden w-full max-w-sm rounded-[1.6rem] p-5 lg:block">
            <div key={s.slug} className="hero-card-in" aria-live="polite">
              <p className="font-mono text-[0.68rem] tracking-[0.18em] text-[#9db4ff] uppercase">MAA → {s.code} · {String(i + 1).padStart(2, "0")}/{String(n).padStart(2, "0")}</p>
              <p className="mt-2 font-display text-[1.75rem] leading-none font-extrabold tracking-[-0.02em]">{s.place}</p>
              {s.title !== s.place && <p className="mt-1.5 truncate text-sm text-white/75">{s.title}</p>}
              <p className="mt-3 flex items-start gap-1.5 text-sm leading-snug text-white/85"><Clock className="mt-0.5 size-3.5 shrink-0 text-[#9db4ff]" /><span><span className="text-white/60">From Chennai:</span> {s.flight}</span></p>
              <dl className="mt-3 grid grid-cols-2 gap-2 text-center">
                {[
                  { icon: Moon, k: "Nights", v: String(s.nights) },
                  { icon: Sun, k: "Best in", v: s.months },
                ].map(({ icon: Icon, k, v }) => (
                  <div key={k} className="rounded-2xl bg-white/[0.08] px-2 py-2.5 ring-1 ring-white/10">
                    <dt className="flex items-center justify-center gap-1 text-[0.62rem] font-semibold tracking-[0.14em] text-white/60 uppercase"><Icon className="size-3" />{k}</dt>
                    <dd className="mt-1 truncate text-sm font-bold">{v}</dd>
                  </div>
                ))}
              </dl>
            </div>
            <div className="mt-4 flex items-center gap-2">
              <button type="button" onClick={() => go(-1)} aria-label="Previous destination" className="glass-btn grid size-10 shrink-0 place-items-center rounded-full"><ArrowLeft className="size-4" /></button>
              <button type="button" onClick={() => go(1)} aria-label="Next destination" className="glass-btn grid size-10 shrink-0 place-items-center rounded-full"><ArrowRight className="size-4" /></button>
              <Link href={`/packages/${s.slug}`} className="hero-pill ml-auto inline-flex h-10 items-center gap-1.5 rounded-full bg-white px-4 text-sm font-semibold text-[#030a2c]">
                View trip <ArrowUpRight className="size-3.5" />
              </Link>
            </div>
          </div>
          <div className="mt-1.5 flex max-w-md gap-1 sm:mt-2.5 lg:mt-4 lg:max-w-sm lg:gap-1.5" role="tablist" aria-label="Choose destination">
            {slides.map((x, k) => (
              <button key={x.slug} type="button" role="tab" aria-selected={k === i} aria-label={x.place} onClick={() => show(k)} className="h-5 flex-1 lg:h-6">
                <span className="relative block h-[2.5px] overflow-hidden rounded-full bg-white/25 lg:h-[3px]">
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

      <div className="relative mx-auto max-w-7xl px-2.5 pb-2.5 sm:px-8 sm:pb-6 lg:px-10 lg:pb-8">
        <HeroSearch destinations={destinations} />
      </div>
    </section>
  );
}
