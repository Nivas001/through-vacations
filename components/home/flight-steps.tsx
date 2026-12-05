"use client";

import { useRef, useState } from "react";
import { motion, useMotionValueEvent, useScroll, useSpring, useTransform } from "motion/react";
import { Plane } from "lucide-react";
import { cn } from "@/lib/utils";

const steps = [
  { n: "01", code: "EXPLORE", title: "Pick a trip", body: "Browse Domestic & International tours or check full itineraries, seats & rules on Upcoming Stranger Trips." },
  { n: "02", code: "BLOCK", title: "Block your seats", body: "Login, choose how many seats you need (Solo, Couple, Family or Group), and hold them instantly — no online payment." },
  { n: "03", code: "CHAT", title: "Confirm on WhatsApp", body: "Our Puducherry desk chats with you on WhatsApp, call, or email to personalize everything and complete payment." },
  { n: "04", code: "TRACK", title: "Track in Profile", body: "Once confirmed, view your final itinerary, hotels, pickup times, coordinator, payments & vouchers live in Profile." },
];

/** "How it works" as a flight + interactive Scroll Stack: plane follows scroll along the route and each card elevates on scroll or click. */
export function FlightSteps() {
  const ref = useRef<HTMLDivElement>(null);
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start 80%", "end 55%"] });
  const p = useSpring(scrollYProgress, { stiffness: 90, damping: 22, mass: 0.4 });
  const pct = useTransform(p, (v) => `${Math.min(100, Math.max(0, v * 100))}%`);
  const [scrollAt, setScrollAt] = useState(0);
  const [pinned, setPinned] = useState<number | null>(null);

  useMotionValueEvent(p, "change", (v) => {
    setScrollAt(Math.max(0, Math.min(steps.length - 1, Math.floor(v * steps.length + 0.15))));
  });

  const activeStep = pinned ?? scrollAt;

  return (
    <section className="relative mt-16 overflow-hidden bg-[linear-gradient(180deg,#dfe8ff_0%,#f1f3fa_100%)] py-14 sm:mt-28 sm:py-24 dark:bg-[linear-gradient(180deg,#0b1340_0%,#050817_100%)]">
      <div className="relative mx-auto max-w-7xl px-4 sm:px-6">
        <div className="mx-auto max-w-3xl text-center">
          <p className="mb-3 inline-flex items-center gap-2 rounded-full bg-secondary px-3.5 py-1 text-[0.65rem] font-bold tracking-[0.18em] text-secondary-foreground uppercase sm:mb-4 sm:py-1.5 sm:text-[0.7rem]">
            <span className="size-2 rounded-full bg-sun ring-2 ring-sun/40" />How it works
          </p>
          <h2 className="text-3xl leading-[1] font-extrabold sm:text-6xl">
            From idea to <span className="accent-word text-brand">boarding pass</span>
          </h2>
          <p className="mx-auto mt-2.5 max-w-xl text-xs text-muted-foreground sm:mt-3 sm:text-sm">
            Scroll along the flight path or tap any step card to inspect how your booking moves from inquiry to live Profile tracking.
          </p>
        </div>

        <div ref={ref} className="relative mt-10 sm:mt-16">
          {/* desktop: horizontal route */}
          <div className="relative mx-[12.5%] hidden h-10 lg:block" aria-hidden>
            <div className="absolute top-1/2 inset-x-0 border-t-2 border-dashed border-primary/30" />
            <motion.div className="absolute top-1/2 left-0 h-0.5 -translate-y-px bg-primary" style={{ width: pct }} />
            <motion.div className="absolute top-1/2 -translate-x-1/2 -translate-y-1/2" style={{ left: pct }}>
              <span className="grid size-10 place-items-center rounded-full bg-sun text-sun-foreground shadow-[0_8px_20px_-6px_rgb(255_210_63/.9)]">
                <Plane className="size-5 rotate-45" />
              </span>
            </motion.div>
          </div>

          <div className="relative lg:mt-8">
            {/* phone: vertical route */}
            <div className="absolute top-0 bottom-0 left-4 lg:hidden" aria-hidden>
              <div className="absolute inset-y-0 border-l-2 border-dashed border-primary/30" />
              <motion.div className="absolute top-0 -ml-px w-0.5 bg-primary" style={{ height: pct }} />
              <motion.div className="absolute -translate-x-1/2 -translate-y-1/2" style={{ top: pct, left: 1 }}>
                <span className="grid size-8 place-items-center rounded-full bg-sun text-sun-foreground shadow-lg">
                  <Plane className="size-3.5 rotate-[135deg]" />
                </span>
              </motion.div>
            </div>

            <ol className="relative grid grid-cols-1 gap-3 sm:gap-5 lg:grid-cols-4">
              {steps.map((s, i) => {
                const on = i <= activeStep;
                const focused = i === activeStep;
                return (
                  <li key={s.n} className="ml-10 lg:ml-0">
                    <button
                      type="button"
                      aria-pressed={focused}
                      onClick={() => setPinned((prev) => (prev === i ? null : i))}
                      className={cn(
                        "flex h-full w-full overflow-hidden rounded-2xl border bg-card text-left transition-all duration-500 ease-[cubic-bezier(0.34,1.56,0.64,1)] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-primary sm:rounded-3xl",
                        focused
                          ? "scale-[1.01] border-primary shadow-[0_20px_40px_-20px_rgb(30_75_230/.65)] sm:scale-[1.02] lg:-translate-y-2.5"
                          : on
                            ? "border-primary/50 shadow-[0_14px_30px_-20px_rgb(30_75_230/.4)] lg:-translate-y-0.5"
                            : "opacity-75 hover:opacity-100",
                      )}
                    >
                      <div className="min-w-0 flex-1 p-3.5 sm:p-5">
                        <p className="font-mono text-[0.6rem] font-bold tracking-[0.22em] text-muted-foreground uppercase sm:text-[0.65rem] sm:tracking-[0.25em]">
                          Step {s.n}
                        </p>
                        <h3 className="mt-1 text-lg font-extrabold sm:mt-2 sm:text-2xl">{s.title}</h3>
                        <p className="mt-1 text-xs leading-relaxed text-muted-foreground sm:mt-2 sm:text-sm">{s.body}</p>
                      </div>
                      <div
                        className={cn(
                          "flex w-11 shrink-0 flex-col items-center justify-center gap-1 border-l-2 border-dashed transition-colors duration-500 sm:w-14",
                          focused
                            ? "border-sun/60 bg-sun text-sun-foreground"
                            : on
                              ? "border-primary/40 bg-primary text-primary-foreground"
                              : "bg-muted text-muted-foreground",
                        )}
                      >
                        <span className="font-mono text-[0.65rem] font-bold [writing-mode:vertical-rl] sm:text-xs">{s.code}</span>
                        <span className="font-display text-sm font-extrabold sm:text-lg">{s.n}</span>
                      </div>
                    </button>
                  </li>
                );
              })}
            </ol>
          </div>
        </div>
      </div>
    </section>
  );
}
