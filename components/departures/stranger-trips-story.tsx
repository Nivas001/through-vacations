"use client";

import { useRef, useState, useSyncExternalStore } from "react";
import { motion, useMotionValueEvent, useScroll, useTransform, type MotionValue } from "motion/react";
import { ArrowDown, ArrowUpRight, Compass, FileCheck2, TicketCheck, Users } from "lucide-react";
import Image from "@/components/ui/loading-image";
import { cn } from "@/lib/utils";
import "./stranger-trips-story.css";

const steps = [
  { title: "Find your trip.", label: "Choose", icon: Compass, image: "/media/manali-2.webp", alt: "A yak and travellers among pine trees in Manali", tag: "A destination. A date. Your kind of escape.", description: "Explore the upcoming departures above. Check the itinerary, dates, price and live seats to find a trip that fits." },
  { title: "Get to know the details.", label: "Read the rules", icon: FileCheck2, image: "/media/kashmir-2.webp", alt: "Peaceful mountain and lakeside scenery in Kashmir", tag: "Know the plan before you join.", description: "Open the event to read the joining rules, room-sharing options and inclusions. Ask the team anything before reserving." },
  { title: "Make room for adventure.", label: "Hold your seat", icon: TicketCheck, image: "/media/coorg-2.webp", alt: "Lush green hills in Coorg", tag: "Your seat, held while we talk.", description: "Sign in and hold your seat with ₹0 upfront. Check the event’s hold period, then confirm the details and payment with our team on WhatsApp." },
  { title: "Strangers, then stories.", label: "Meet your crew", icon: Users, image: "/media/ladakh.webp", alt: "Open landscapes and mountain roads in Ladakh", tag: "Come for the place. Leave with the memories.", description: "Once your place is confirmed, get your meeting details and group updates from the team. Pack your bags and meet your fellow travellers." },
] as const;
const media = "(min-width: 768px) and (min-height: 600px) and (prefers-reduced-motion: no-preference)";
function subscribe(callback: () => void) {
  const query = window.matchMedia(media);
  query.addEventListener("change", callback);
  return () => query.removeEventListener("change", callback);
}
const getSnapshot = () => window.matchMedia(media).matches;
const getServerSnapshot = () => false;

/** Original nested-frame scroll story, inspired by the public Scroll Portal demo. */
export function StrangerTripsStory() {
  const animated = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
  return (
    <section aria-labelledby="stranger-story-heading" className="stranger-story mt-14 border-t pt-10 sm:mt-20 sm:pt-14" data-sr-skip>
      <div className="mx-auto mb-7 flex max-w-7xl flex-wrap items-end justify-between gap-5 px-4 sm:mb-9 sm:px-6">
        <div className="max-w-2xl">
          <p className="font-mono text-xs font-bold tracking-[0.16em] text-brand uppercase">How stranger trips work</p>
          <h2 id="stranger-story-heading" className="mt-3 font-display text-3xl leading-tight font-extrabold tracking-tight sm:text-5xl">A new place.<br />A whole new crew.</h2>
          <p className="mt-3 max-w-lg text-sm leading-relaxed text-muted-foreground sm:text-base">From finding your next escape to meeting your fellow travellers. Here’s how you get there.</p>
        </div>
        <a href="#upcoming-events" className="inline-flex min-h-11 items-center gap-2 rounded-full border border-border bg-card px-5 text-sm font-bold text-brand hover:bg-secondary">Back to upcoming trips <ArrowUpRight className="size-4" /></a>
      </div>
      {animated ? <PortalStory /> : <StaticStory />}
      <div id="stranger-story-end" className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-4 px-4 py-7 sm:px-6 sm:py-9">
        <p className="max-w-lg text-sm text-muted-foreground">Your event page has the final rules, hold period and trip details. Read them before you reserve.</p>
        <a href="#upcoming-events" className="inline-flex min-h-11 items-center gap-2 rounded-full bg-primary px-6 text-sm font-bold text-primary-foreground hover:opacity-90">Find your next trip <ArrowUpRight className="size-4" /></a>
      </div>
    </section>
  );
}

function StaticStory() {
  return (
    <ol className="mx-auto grid max-w-7xl gap-5 px-4 sm:grid-cols-2 sm:px-6">
      {steps.map((step, i) => <li key={step.label} className="overflow-hidden rounded-3xl border bg-card">
        <div className="relative aspect-[16/9] overflow-hidden"><Image src={step.image} alt={step.alt} fill sizes="(min-width:640px) 50vw, 100vw" className="object-cover" /><span className="absolute top-4 left-4 rounded-full bg-sun px-3 py-1.5 font-mono text-xs font-bold text-sun-foreground">0{i + 1} / 04</span></div>
        <div className="p-5 sm:p-7"><step.icon aria-hidden="true" className="mb-3 size-6 text-brand" /><p className="text-xs font-bold text-brand uppercase">{step.label}</p><h3 className="mt-2 font-display text-2xl font-extrabold">{step.title}</h3><p className="mt-3 text-sm leading-relaxed text-muted-foreground">{step.description}</p></div>
      </li>)}
    </ol>
  );
}

function PortalStory() {
  const runway = useRef<HTMLDivElement>(null);
  const [active, setActive] = useState(0);
  const { scrollYProgress } = useScroll({ target: runway, offset: ["start start", "end end"] });
  const travel = useTransform(scrollYProgress, value => value * (steps.length - 1));
  useMotionValueEvent(travel, "change", value => setActive(Math.min(3, Math.max(0, Math.round(value)))));

  function goToStep(index: number) {
    const el = runway.current;
    if (!el) return;
    const top = el.getBoundingClientRect().top + window.scrollY;
    window.scrollTo({ top: top + (el.offsetHeight - window.innerHeight) * index / (steps.length - 1), behavior: "smooth" });
  }

  return (
    <div ref={runway} className="stranger-portal-runway">
      <a href="#stranger-story-end" className="sr-only focus:not-sr-only focus:absolute focus:z-50 focus:rounded-lg focus:bg-card focus:p-4">Skip the scroll story</a>
      <div className="stranger-portal-stage">
        <div className="stranger-portal-frames" aria-hidden="true">
          {steps.map((step, i) => <PortalFrame key={step.label} index={i} travel={travel} />)}
        </div>
        <div className="stranger-portal-shade" aria-hidden="true" />
        <div className="stranger-portal-copy" aria-hidden="true">
          {steps.map((step, i) => <SceneCopy key={step.label} index={i} travel={travel} />)}
        </div>
        {/* All instructions remain in reading order for assistive technology. */}
        <ol className="sr-only">{steps.map(step => <li key={step.label}><h3>{step.title}</h3><p>{step.description}</p></li>)}</ol>
        <nav aria-label="How stranger trips work steps" className="stranger-portal-progress">
          {steps.map((step, i) => <button key={step.label} type="button" onClick={() => goToStep(i)} aria-current={i === active ? "step" : undefined} className={cn("stranger-portal-step", i === active && "is-active")}><span className="font-mono text-xs">0{i + 1}</span><span>{step.label}</span><span className="stranger-portal-track" aria-hidden="true"><span className={i <= active ? "is-filled" : ""} /></span></button>)}
        </nav>
        <p className="stranger-portal-scroll" aria-hidden="true"><ArrowDown className="size-4" /> Scroll to discover <span className="ml-3 font-mono">0{active + 1} / 04</span></p>
      </div>
    </div>
  );
}

function PortalFrame({ index, travel }: { index: number; travel: MotionValue<number> }) {
  const scale = useTransform(travel, value => Math.pow(0.48, index - value));
  const opacity = useTransform(travel, value => {
    const distance = index - value;
    return distance < -0.65 ? Math.max(0, 1 + (distance + 0.65) / 0.3) : 1;
  });
  return <motion.div className="stranger-portal-frame" style={{ scale, opacity, zIndex: index + 1 }}><Image src={steps[index].image} alt="" fill sizes="100vw" className="object-cover" /></motion.div>;
}

function SceneCopy({ index, travel }: { index: number; travel: MotionValue<number> }) {
  const opacity = useTransform(travel, value => Math.max(0, 1 - Math.max(0, Math.abs(value - index) - 0.25) * 4));
  const y = useTransform(travel, value => (index - value) * 45);
  const step = steps[index];
  return <motion.div className="stranger-portal-scene-copy" style={{ opacity, y }}><p className="mb-4 inline-flex items-center gap-2 rounded-full border border-white/30 bg-black/20 px-3 py-1.5 text-xs font-bold text-white"><step.icon className="size-4 text-sun" /> Step 0{index + 1} · {step.label}</p><h3 className="max-w-[11ch] font-display text-[clamp(2.5rem,5vw,5rem)] leading-[1.02] font-extrabold tracking-tight text-balance">{step.title}</h3><p className="mt-5 max-w-[38ch] text-base leading-relaxed text-white/90 lg:text-lg">{step.description}</p><p className="mt-6 text-xs font-bold tracking-wide text-sun">{step.tag}</p></motion.div>;
}
