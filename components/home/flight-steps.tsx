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
    <section className="relative mt-9 overflow-hidden bg-[linear-gradient(180deg,#dfe8ff_0%,#f1f3fa_100%)] py-9 sm:mt-16 sm:py-14 lg:mt-28 lg:py-24 dark:bg-[linear-gradient(180deg,#0b1340_0%,#050817_100%)]">
      <div className="relative mx-auto max-w-7xl px-3.5 sm:px-6">
        <div className="mx-auto max-w-3xl text-center">
          <p className="max-lg:hidden mb-2 inline-flex items-center gap-1.5 rounded-full bg-secondary px-2.5 py-0.5 text-[0.58rem] font-bold tracking-[0.16em] text-secondary-foreground uppercase sm:mb-3 sm:gap-2 sm:px-3.5 sm:py-1 sm:text-[0.65rem] lg:mb-4 lg:py-1.5 lg:text-[0.7rem] lg:tracking-[0.18em]">
            <span className="size-1.5 rounded-full bg-sun ring-2 ring-sun/40 lg:size-2" />How it works
          </p>
          <h2 className="text-[1.6rem] leading-[1.05] font-extrabold sm:text-4xl lg:text-6xl lg:leading-[1]">
            From idea to <span className="accent-word text-brand">boarding pass</span>
          </h2>
          <p className="max-lg:hidden mx-auto mt-1.5 max-w-xl text-xs text-muted-foreground sm:mt-2.5 sm:text-sm">
            Four quick steps from picking a trip to live itinerary &amp; voucher tracking in your Profile.
          </p>
        </div>

        {/* Mobile & tablet: ultra-compact 2x2 boarding-pass grid */}
        <ol className="mt-5 grid grid-cols-2 gap-2.5 sm:mt-7 sm:gap-3.5 lg:hidden">
          {steps.map((s, i) => {
            const focused = i === activeStep;
            return (
              <li key={s.n}>
                <button
                  type="button"
                  aria-pressed={focused}
                  onClick={() => setPinned((prev) => (prev === i ? null : i))}
                  className={cn(
                    "flex h-full w-full flex-col rounded-2xl border bg-card p-3 text-left transition-all sm:p-4",
                    focused
                      ? "border-primary shadow-[0_12px_26px_-14px_rgb(30_75_230/.55)]"
                      : "border-border/80",
                  )}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className={cn(
                      "rounded-full px-2 py-0.5 font-mono text-[0.58rem] font-extrabold tracking-[0.14em]",
                      focused ? "bg-sun text-sun-foreground" : "bg-secondary text-brand",
                    )}>
                      {s.n} · {s.code}
                    </span>
                  </div>
                  <h3 className="mt-2 text-sm leading-tight font-extrabold sm:text-base">{s.title}</h3>
                  <p className="mt-1 text-xs leading-snug text-muted-foreground">{["Choose a destination and dates.", "Hold seats without paying online.", "Finalise plans with our team.", "Find tickets and vouchers here."][i]}</p>
                </button>
              </li>
            );
          })}
        </ol>

        {/* Desktop: original horizontal flight route + 4-col scroll stack (untouched) */}
        <div ref={ref} className="relative mt-16 hidden lg:block">
          <div className="relative mx-[12.5%] h-10" aria-hidden>
            <div className="absolute top-1/2 inset-x-0 border-t-2 border-dashed border-primary/30" />
            <motion.div className="absolute top-1/2 left-0 h-0.5 -translate-y-px bg-primary" style={{ width: pct }} />
            <motion.div className="absolute top-1/2 -translate-x-1/2 -translate-y-1/2" style={{ left: pct }}>
              <span className="grid size-10 place-items-center rounded-full bg-sun text-sun-foreground shadow-[0_8px_20px_-6px_rgb(255_210_63/.9)]">
                <Plane className="size-5 rotate-45" />
              </span>
            </motion.div>
          </div>

          <div className="relative mt-8">
            <ol className="relative grid grid-cols-4 gap-5">
              {steps.map((s, i) => {
                const on = i <= activeStep;
                const focused = i === activeStep;
                return (
                  <li key={s.n}>
                    <button
                      type="button"
                      aria-pressed={focused}
                      onClick={() => setPinned((prev) => (prev === i ? null : i))}
                      className={cn(
                        "flex h-full w-full overflow-hidden rounded-3xl border bg-card text-left transition-all duration-500 ease-[cubic-bezier(0.34,1.56,0.64,1)] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-primary",
                        focused
                          ? "-translate-y-2.5 scale-[1.02] border-primary shadow-[0_20px_40px_-20px_rgb(30_75_230/.65)]"
                          : on
                            ? "-translate-y-0.5 border-primary/50 shadow-[0_14px_30px_-20px_rgb(30_75_230/.4)]"
                            : "opacity-75 hover:opacity-100",
                      )}
                    >
                      <div className="min-w-0 flex-1 p-5">
                        <p className="font-mono text-[0.65rem] font-bold tracking-[0.25em] text-muted-foreground uppercase">
                          Step {s.n}
                        </p>
                        <h3 className="mt-2 text-2xl font-extrabold">{s.title}</h3>
                        <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{s.body}</p>
                      </div>
                      <div
                        className={cn(
                          "flex w-14 shrink-0 flex-col items-center justify-center gap-1 border-l-2 border-dashed transition-colors duration-500",
                          focused
                            ? "border-sun/60 bg-sun text-sun-foreground"
                            : on
                              ? "border-primary/40 bg-primary text-primary-foreground"
                              : "bg-muted text-muted-foreground",
                        )}
                      >
                        <span className="font-mono text-xs font-bold [writing-mode:vertical-rl]">{s.code}</span>
                        <span className="font-display text-lg font-extrabold">{s.n}</span>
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
