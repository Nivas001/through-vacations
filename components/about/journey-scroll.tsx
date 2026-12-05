"use client";
import Image from "next/image";
import Link from "next/link";
import dynamic from "next/dynamic";
import { Component, useRef, type ReactNode } from "react";
import { motion, useInView, useReducedMotion, useScroll, useTransform, type MotionValue } from "motion/react";
import {
  ArrowUpRight, BedDouble, Camera, Car, CheckCheck, FileText, Heart, Home, MessageCircle, Smartphone,
  MousePointerClick, Search, UtensilsCrossed,
} from "lucide-react";

export type JourneyTrip = { slug: string; title: string; image: string; durationLabel: string };

type Step = { k: string; icon: React.ComponentType<{ className?: string }>; t: string; d: string };

const STEPS: Step[] = [
  { k: "Spot", icon: Smartphone, t: "It starts with a scroll.", d: "You see one of our trips on Instagram and think: I need that." },
  { k: "Visit", icon: Search, t: "You land on our website.", d: "Holidays across India and abroad, each one a starting point, not a fixed box." },
  { k: "Choose", icon: MousePointerClick, t: "You pick the trip that feels right.", d: "Tea hills, backwaters, islands or mountains. Choose one, or tell us something new." },
  { k: "Ask", icon: MessageCircle, t: "You send us a message.", d: "On WhatsApp, a call or the plan form. Your dates, who is going and what you love." },
  { k: "Plan", icon: FileText, t: "We send your itinerary.", d: "Day by day, with stays, drives and timings. Change anything you like; it is a conversation." },
  { k: "Drive", icon: Car, t: "A car and driver, door to door.", d: "Airport pickup, every transfer and every viewpoint. No haggling, no waiting at the kerb." },
  { k: "Stay", icon: BedDouble, t: "Hotels booked and checked.", d: "Handpicked stays, confirmed before you pack, so check-in is the easy part." },
  { k: "Eat", icon: UtensilsCrossed, t: "Breakfast and dinner, sorted.", d: "Your meal plan is set in your quote, so you are never hunting for a table at 9 pm." },
  { k: "See", icon: Camera, t: "Sightseeing, planned around you.", d: "Tickets, timings and the order of the day, so all you have to do is look up." },
  { k: "Support", icon: MessageCircle, t: "We are a message away.", d: "Your planner stays on WhatsApp from takeoff to touchdown." },
  { k: "Home", icon: Home, t: "Home, already planning the next one.", d: "You bring back the stories. We handled everything in between." },
];
const N = STEPS.length;
const HOME = 10;

const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v));
/** 1 while the scroll is inside steps [a, b), easing in and out over `f` of a step. The first and last steps hold. */
const win = (x: number, a: number, b: number, f = 0.18) => {
  const inn = a <= 0 ? 1 : clamp((x - a + f) / f);
  const out = b >= N ? 1 : clamp((b - x) / f);
  return Math.min(inn, out);
};

const DAYS = [
  ["Day 1", "Kochi airport to Munnar, check in"],
  ["Day 2", "Tea estates and Mattupetty Lake"],
  ["Day 3", "Drive to Alleppey, board the houseboat"],
  ["Day 4", "Backwaters, then Fort Kochi"],
  ["Day 5", "Drop at Kochi airport"],
];

// The 3D diorama only loads in the browser, and only on this page.
const Journey3D = dynamic(() => import("./journey-3d"), { ssr: false, loading: () => null });

/** No WebGL on this device: keep the sky, the timeline and the words rather than losing the page. */
class SceneBoundary extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  render() {
    return this.state.failed ? null : this.props.children;
  }
}

/** Sky behind the island: bright morning through the trip, warm sunset for the flight home. */
const mix = (a: string, b: string, k: number) => {
  const p = (h: string, i: number) => parseInt(h.slice(1 + i * 2, 3 + i * 2), 16);
  return `rgb(${[0, 1, 2].map((i) => Math.round(p(a, i) + (p(b, i) - p(a, i)) * k)).join(" ")})`;
};
const sky = (v: number) => {
  const k = clamp((v - 9.4) / 1.2);
  return `linear-gradient(180deg, ${mix("#7cc8f0", "#ff9466", k)} 0%, ${mix("#cdeeff", "#ffc98f", k)} 55%, ${mix("#f3fbff", "#ffe6c4", k)} 100%)`;
};

/** Pinned scroll story: a trip with us, built piece by piece on a 3D island as you scroll. */
export function JourneyScroll({ trips }: { trips: JourneyTrip[] }) {
  const ref = useRef<HTMLElement>(null);
  const screenEl = useRef<HTMLDivElement>(null);
  const chatEl = useRef<HTMLDivElement>(null);
  const reduce = useReducedMotion();
  const near = useInView(ref, { margin: "300px 0px" });
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start start", "end end"] });
  const x = useTransform(scrollYProgress, (v) => v * N - 0.0001);
  const background = useTransform(x, sky);
  const featured = trips[0];

  if (reduce) return <StaticJourney />;

  return (
    <section ref={ref} data-sr-skip className="relative mt-16 h-[720vh] sm:mt-24 sm:h-[1100vh]" aria-label="How a trip with us goes">
      <motion.div className="sticky top-0 h-dvh overflow-hidden" style={{ background }}>
        <div className="absolute inset-0">
          <SceneBoundary>{near && <Journey3D x={x} active={near} images={trips.map((t) => t.image)} screenEl={screenEl} chatEl={chatEl} />}</SceneBoundary>
          {/* DOM pinned onto the 3D scene each frame: the phone's live screen and the planner's message */}
          <div ref={screenEl} className="pointer-events-none absolute top-0 left-0 origin-top-left overflow-hidden rounded-[22px] bg-[#f4f1ec] text-[#111] opacity-0" style={{ width: 240, height: 496 }}>
            <PhoneScreens x={x} trips={trips} featured={featured} />
          </div>
          <div ref={chatEl} className="pointer-events-none absolute top-0 left-0 w-52 overflow-hidden rounded-2xl bg-[#ECE5DD] text-[#111] opacity-0 shadow-xl">
            <div className="bg-[#075E54] px-2.5 py-1.5 text-[0.65rem] font-extrabold text-white">Your planner</div>
            <p className="m-2 rounded-xl rounded-tl-sm bg-white px-2 py-1.5 text-[0.7rem] leading-snug font-semibold">Good morning! Your driver is at the lobby at 9. Enjoy the backwaters today.</p>
          </div>
        </div>
        <div className="pointer-events-none absolute inset-x-0 top-0 pt-24 lg:pt-28">
          <Rail x={x} />
        </div>
        {/* the words ride on a card over the scene */}
        <div className="absolute inset-x-3 bottom-[5.5rem] sm:inset-x-6 lg:inset-x-auto lg:top-1/2 lg:bottom-auto lg:left-[max(1.5rem,calc((100vw-80rem)/2+1.5rem))] lg:w-[min(30rem,38vw)] lg:-translate-y-1/2">
          <div className="grid rounded-[1.45rem] bg-background/85 p-4 shadow-[0_30px_60px_-30px_rgb(7_11_36/0.5)] ring-1 ring-border backdrop-blur-md sm:rounded-[1.75rem] sm:p-7">
            {STEPS.map((s, i) => <Words key={s.k} s={s} i={i} x={x} />)}
          </div>
        </div>
        <HomeStamp x={x} />
      </motion.div>
    </section>
  );
}

function HomeStamp({ x }: { x: MotionValue<number> }) {
  const opacity = useTransform(x, (v) => clamp((v - 10.35) / 0.2));
  const scale = useTransform(x, (v) => 1.6 - 0.6 * clamp((v - 10.35) / 0.2));
  return (
    <motion.div className="pointer-events-none absolute right-[6%] bottom-[8%] hidden -rotate-6 rounded-xl border-4 border-dashed border-brand bg-white/90 px-5 py-3 text-center sm:block" style={{ opacity, scale }}>
      <p className="text-[0.65rem] font-bold tracking-[0.3em] text-brand uppercase">Trip complete</p>
      <p className="font-display text-2xl leading-none font-extrabold text-[#111]">Welcome home</p>
    </motion.div>
  );
}

function Rail({ x }: { x: MotionValue<number> }) {
  const width = useTransform(x, (v) => `${clamp(v / (N - 1)) * 100}%`);
  return (
    <div className="mx-auto mb-2 w-full max-w-3xl px-6">
      <div className="relative flex items-center justify-between">
        <div className="absolute inset-x-2 top-1/2 h-0.5 -translate-y-1/2 rounded-full bg-foreground/10" />
        <motion.div className="absolute top-1/2 left-2 h-0.5 -translate-y-1/2 rounded-full bg-brand" style={{ width }} />
        {STEPS.map((s, i) => <RailDot key={s.k} s={s} i={i} x={x} />)}
      </div>
    </div>
  );
}

function RailDot({ s, i, x }: { s: Step; i: number; x: MotionValue<number> }) {
  const on = useTransform(x, (v) => (v >= i - 0.02 ? 1 : 0));
  const now = useTransform(x, (v) => (v >= i && v < i + 1 ? 1.2 : 1));
  const bg = useTransform(on, (o) => (o ? "var(--brand)" : "var(--card)"));
  const color = useTransform(on, (o) => (o ? "#fff" : "var(--muted-foreground)"));
  const Icon = s.icon;
  return (
    <motion.span className="relative grid size-6 place-items-center rounded-full border shadow-sm sm:size-8" style={{ background: bg, color, scale: now }} title={s.k}>
      <Icon className="size-3 sm:size-4" />
    </motion.span>
  );
}

function Words({ s, i, x }: { s: Step; i: number; x: MotionValue<number> }) {
  // Out, then in: the old line leaves before the new one arrives, so the words never overlap.
  const o = useTransform(x, (v) => Math.min(i <= 0 ? 1 : clamp((v - i) / 0.2), i >= N - 1 ? 1 : clamp((i + 1 - v) / 0.2)));
  const y = useTransform(x, (v) => (v < i + 0.5 ? 1 : -1) * (1 - Math.min(i <= 0 ? 1 : clamp((v - i) / 0.2), i >= N - 1 ? 1 : clamp((i + 1 - v) / 0.2))) * 24);
  const pointerEvents = useTransform(o, (k) => (k > 0.5 ? "auto" : "none"));
  const Icon = s.icon;
  return (
    <motion.div className="col-start-1 row-start-1 self-center" style={{ opacity: o, y, pointerEvents }}>
      <p className="inline-flex items-center gap-2 rounded-full bg-sun px-3.5 py-1.5 text-[0.7rem] font-bold tracking-[0.18em] text-sun-foreground uppercase">
        <Icon className="size-3.5" /> {String(i + 1).padStart(2, "0")} · {s.k}
      </p>
      <h2 className="mt-3 text-2xl leading-[0.98] font-extrabold sm:mt-4 sm:text-4xl lg:text-5xl">{s.t}</h2>
      <p className="mt-2 max-w-md text-sm text-muted-foreground sm:mt-3 sm:text-base">{s.d}</p>
      {i === HOME && (
        <div className="mt-5 flex flex-wrap gap-3">
          <Link href="/plan" className="inline-flex h-11 items-center gap-2 rounded-full bg-brand px-6 font-bold text-white transition hover:opacity-90">Plan my trip <ArrowUpRight className="size-5" /></Link>
          <Link href="/packages" className="inline-flex h-11 items-center rounded-full border-2 border-foreground px-6 font-bold transition hover:bg-foreground hover:text-background">Browse holidays</Link>
        </div>
      )}
      {i === 0 && <p className="mt-5 hidden animate-bounce text-xs font-bold tracking-[0.25em] text-muted-foreground uppercase sm:block">Scroll to follow the trip</p>}
    </motion.div>
  );
}

/* ------------------------------------------------------------------ */
/* Phone: steps 1-5                                                    */
/* ------------------------------------------------------------------ */

/** The five phone screens, shown on the 3D phone. */
function PhoneScreens({ x, trips, featured }: { x: MotionValue<number>; trips: JourneyTrip[]; featured: JourneyTrip }) {
  return (
    <>
      <div className="absolute top-1.5 left-1/2 z-20 h-4 w-20 -translate-x-1/2 rounded-full bg-[#111]" />
      <Screen x={x} i={0}><PostScreen x={x} trip={featured} /></Screen>
      <Screen x={x} i={1}><SiteScreen x={x} trips={trips} /></Screen>
      <Screen x={x} i={2}><PickScreen x={x} trip={featured} /></Screen>
      <Screen x={x} i={3}><ChatScreen x={x} trip={featured} /></Screen>
      <Screen x={x} i={4}><PlanScreen x={x} trip={featured} /></Screen>
    </>
  );
}

function Screen({ x, i, children }: { x: MotionValue<number>; i: number; children: React.ReactNode }) {
  const o = useTransform(x, (v) => (i === 4 ? clamp((v - i + 0.15) / 0.15) : win(v, i, i + 1, 0.15)));
  return <motion.div className="absolute inset-0 pt-7 text-[#111]" style={{ opacity: o }}>{children}</motion.div>;
}

/** progress through step i, 0..1 */
const useLocal = (x: MotionValue<number>, i: number) => useTransform(x, (v) => clamp(v - i));

function PostScreen({ x, trip }: { x: MotionValue<number>; trip: JourneyTrip }) {
  const k = useLocal(x, 0);
  const heart = useTransform(k, (v) => (v > 0.35 ? 1 + Math.sin((v - 0.35) * 18) * 0.12 * (1 - v) + 0.05 : 1));
  const liked = useTransform(k, (v) => (v > 0.35 ? 1 : 0));
  const tap = useTransform(k, (v) => clamp((v - 0.7) / 0.2));
  const ring = useTransform(tap, (v) => 0.6 + v * 1.6);
  const ringO = useTransform(tap, (v) => (v > 0 ? 1 - v : 0));
  return (
    <div className="flex h-full flex-col px-2.5">
      <div className="flex items-center gap-2 py-2">
        <span className="grid size-7 place-items-center rounded-full bg-brand text-[0.6rem] font-black text-white">TV</span>
        <span className="text-[0.7rem] leading-tight font-extrabold">throughvacations<span className="block text-[0.6rem] font-semibold text-neutral-500">Sponsored trip</span></span>
      </div>
      <div className="relative aspect-square overflow-hidden rounded-xl"><Image src={trip.image} alt="" fill sizes="240px" className="object-cover" /></div>
      <div className="flex items-center gap-3 py-2">
        <motion.span className="relative" style={{ scale: heart }}>
          <Heart className="size-5" />
          <motion.span className="absolute inset-0 text-red-500" style={{ opacity: liked }}><Heart className="size-5" style={{ fill: "currentColor" }} /></motion.span>
        </motion.span>
        <MessageCircle className="size-5" />
      </div>
      <p className="text-[0.7rem] leading-snug"><b>throughvacations</b> {trip.title}, {trip.durationLabel}. Need a break? We plan it all.</p>
      <div className="relative mt-auto mb-4">
        <div className="rounded-full bg-brand py-2 text-center text-[0.7rem] font-extrabold text-white">Plan my holiday</div>
        <motion.span className="absolute top-1/2 left-1/2 size-8 -translate-x-1/2 -translate-y-1/2 rounded-full border-4 border-sun" style={{ scale: ring, opacity: ringO }} />
      </div>
      <HeartPop k={k} />
    </div>
  );
}

function HeartPop({ k }: { k: MotionValue<number> }) {
  const o = useTransform(k, (v) => (v > 0.3 && v < 0.65 ? Math.sin(((v - 0.3) / 0.35) * Math.PI) : 0));
  const s = useTransform(k, (v) => 0.6 + clamp((v - 0.3) / 0.2) * 0.8);
  return (
    <motion.span className="pointer-events-none absolute top-[38%] left-1/2 -translate-x-1/2 -translate-y-1/2 text-red-500" style={{ opacity: o, scale: s }}>
      <Heart className="size-16 drop-shadow-lg" style={{ fill: "currentColor" }} />
    </motion.span>
  );
}

function SiteScreen({ x, trips }: { x: MotionValue<number>; trips: JourneyTrip[] }) {
  const k = useLocal(x, 1);
  const y = useTransform(k, (v) => `${-clamp((v - 0.25) / 0.6) * 22}%`);
  return (
    <div className="h-full overflow-hidden">
      <div className="flex items-center justify-between px-3 py-1.5 text-[0.65rem] font-extrabold"><span className="text-brand">through</span><span className="rounded-full bg-sun px-2 py-0.5 text-[0.55rem]">Plan a trip</span></div>
      <motion.div className="px-3" style={{ y }}>
        <p className="mt-1 font-display text-lg leading-[1] font-extrabold">Holidays planned <span className="text-brand">around you.</span></p>
        <div className="mt-3 grid grid-cols-2 gap-2">
          {trips.slice(0, 6).map((t, i) => (
            <div key={t.slug} className="overflow-hidden rounded-lg bg-white shadow-sm">
              <div className="relative aspect-[4/3]"><Image src={t.image} alt="" fill sizes="120px" className="object-cover" /></div>
              <p className="truncate px-1.5 py-1 text-[0.55rem] font-extrabold">{t.title}</p>
              {i === 0 && <span className="sr-only">featured</span>}
            </div>
          ))}
        </div>
      </motion.div>
    </div>
  );
}

function PickScreen({ x, trip }: { x: MotionValue<number>; trip: JourneyTrip }) {
  const k = useLocal(x, 2);
  const press = useTransform(k, (v) => (v > 0.6 && v < 0.75 ? 0.94 : 1));
  const btn = useTransform(k, (v) => (v > 0.6 ? "var(--sun)" : "var(--brand)"));
  return (
    <div className="flex h-full flex-col">
      <div className="relative aspect-[4/3.4]"><Image src={trip.image} alt="" fill sizes="240px" className="object-cover" /></div>
      <div className="flex flex-1 flex-col px-3 pt-2">
        <p className="font-display text-lg leading-none font-extrabold">{trip.title}</p>
        <p className="mt-1 text-[0.65rem] font-semibold text-neutral-500">{trip.durationLabel}</p>
        <ul className="mt-2 flex flex-wrap gap-1 text-[0.55rem] font-bold">
          {["Tea estates", "Houseboat", "Fort Kochi"].map((t) => <li key={t} className="rounded-full bg-white px-2 py-0.5 shadow-sm">{t}</li>)}
        </ul>
        <motion.div className="mt-auto mb-4 rounded-full py-2 text-center text-[0.7rem] font-extrabold text-white" style={{ scale: press, background: btn }}>Ask about this trip</motion.div>
      </div>
    </div>
  );
}

function Bubble({ show, me, children }: { show: MotionValue<number>; me?: boolean; children: React.ReactNode }) {
  const y = useTransform(show, (v) => (1 - v) * 12);
  return (
    <motion.div className={`max-w-[82%] rounded-2xl px-2.5 py-1.5 text-[0.65rem] leading-snug font-semibold shadow-sm ${me ? "self-end rounded-tr-sm bg-[#DCF8C6]" : "self-start rounded-tl-sm bg-white"}`} style={{ opacity: show, y }}>
      {children}
      {me && <CheckCheck className="ml-1 inline size-3 text-sky-500" />}
    </motion.div>
  );
}

function ChatScreen({ x, trip }: { x: MotionValue<number>; trip: JourneyTrip }) {
  const k = useLocal(x, 3);
  const a = useTransform(k, (v) => clamp((v - 0.1) / 0.15));
  const b = useTransform(k, (v) => clamp((v - 0.45) / 0.15));
  const c = useTransform(k, (v) => clamp((v - 0.7) / 0.15));
  return (
    <div className="flex h-full flex-col bg-[#ECE5DD]">
      <div className="flex items-center gap-2 bg-[#075E54] px-2.5 py-2 text-white">
        <span className="grid size-6 place-items-center rounded-full bg-brand text-[0.5rem] font-black">TV</span>
        <span className="text-[0.65rem] leading-tight font-extrabold">Through Vacations<span className="block text-[0.55rem] font-semibold opacity-80">online</span></span>
      </div>
      <div className="flex flex-1 flex-col justify-end gap-1.5 p-2 pb-4">
        <Bubble show={a} me>Hi! Can you plan {trip.title} for 4 of us, 12 to 16 Dec?</Bubble>
        <Bubble show={b}>Lovely choice! Any must-dos, and what pace do you like?</Bubble>
        <Bubble show={c} me>Slow mornings, a houseboat night, and good food!</Bubble>
      </div>
    </div>
  );
}

function PlanScreen({ x, trip }: { x: MotionValue<number>; trip: JourneyTrip }) {
  const k = useLocal(x, 4);
  return (
    <div className="flex h-full flex-col bg-white">
      <div className="bg-brand px-3 pt-2 pb-3 text-white">
        <p className="text-[0.55rem] font-bold tracking-[0.2em] uppercase opacity-80">Your itinerary</p>
        <p className="font-display text-base leading-none font-extrabold">{trip.title}</p>
        <p className="mt-0.5 text-[0.55rem] font-semibold opacity-80">4 travellers · sample plan</p>
      </div>
      <ol className="flex-1 space-y-1.5 px-3 pt-2">
        {DAYS.map(([d, t], i) => <DayRow key={d} d={d} t={t} k={k} i={i} />)}
      </ol>
      <p className="mx-3 mb-4 rounded-lg bg-sun/30 px-2 py-1 text-center text-[0.55rem] font-bold">Car, hotels, meals and sightseeing included as quoted</p>
    </div>
  );
}

function DayRow({ d, t, k, i }: { d: string; t: string; k: MotionValue<number>; i: number }) {
  const show = useTransform(k, (v) => clamp((v - 0.05 - i * 0.13) / 0.12));
  const xx = useTransform(show, (v) => (1 - v) * 16);
  return (
    <motion.li className="flex gap-2 rounded-lg border px-2 py-1" style={{ opacity: show, x: xx }}>
      <span className="text-[0.55rem] font-black text-brand">{d}</span>
      <span className="text-[0.6rem] leading-tight font-semibold">{t}</span>
    </motion.li>
  );
}

/** The same journey as a list, for visitors who prefer reduced motion. */
function StaticJourney() {
  return (
    <section className="mx-auto mt-24 max-w-7xl px-4 sm:px-6" aria-label="How a trip with us goes">
      <ol className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {STEPS.map((s, i) => {
          const Icon = s.icon;
          return (
            <li key={s.k} className="rounded-[1.5rem] border bg-card p-6">
              <span className="inline-flex items-center gap-2 rounded-full bg-sun px-3 py-1 text-[0.7rem] font-bold tracking-[0.18em] text-sun-foreground uppercase"><Icon className="size-3.5" />{String(i + 1).padStart(2, "0")} · {s.k}</span>
              <h2 className="mt-4 text-2xl leading-none font-extrabold">{s.t}</h2>
              <p className="mt-2 text-muted-foreground">{s.d}</p>
            </li>
          );
        })}
      </ol>
    </section>
  );
}
