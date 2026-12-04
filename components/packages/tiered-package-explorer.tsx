"use client";

import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import {
  Bike, Car, Check, ChevronDown, Clock, Compass, Info, MapPin, Moon, Plane, ShieldCheck,
  Sparkles, Utensils, X,
} from "lucide-react";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import { formatINR } from "@/lib/site";
import type { PackageDurationPlan, PackageMode } from "@/lib/types";
import { cn } from "@/lib/utils";

export type ActiveTierSelection = {
  mode: PackageMode;
  plan: PackageDurationPlan;
  optionId: string;
  optionLabel?: string;
};

const vehicleIcons = {
  scooter: Bike,
  car: Car,
  "transfer-car": Plane,
} as const;

export function TieredPackageExplorer({
  modes,
  activeModeId,
  onSelectMode,
  activePlanIndex,
  onSelectPlanIndex,
  selectedOptionId,
  onSelectOptionId,
  priceNotes,
  optionalSightseeing,
}: {
  modes: PackageMode[];
  activeModeId: string;
  onSelectMode: (id: string) => void;
  activePlanIndex: number;
  onSelectPlanIndex: (index: number) => void;
  selectedOptionId: string;
  onSelectOptionId: (id: string) => void;
  priceNotes?: string[];
  optionalSightseeing?: { title: string; note: string }[];
}) {
  const reduce = useReducedMotion();
  const mode = modes.find((m) => m.id === activeModeId) ?? modes[0];
  const safeIdx = Math.max(0, Math.min(mode.plans.length - 1, activePlanIndex));
  const plan = mode.plans[safeIdx];
  const progressPct = mode.plans.length > 1 ? (safeIdx / (mode.plans.length - 1)) * 100 : 100;

  return (
    <div className="space-y-12">
      {/* Interactive Plan Configurator Card */}
      <section className="card-lift overflow-hidden rounded-[2rem] border bg-card">
        {/* Step 1: Travel Mode / Pickup Switcher */}
        <div className="border-b bg-secondary/35 p-5 sm:p-7">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <p className="font-mono text-[0.65rem] font-extrabold tracking-[0.18em] text-brand uppercase">
                Step 01 · Choose Mode &amp; Pickup
              </p>
              <h2 className="mt-1 text-2xl font-extrabold sm:text-3xl">Pick how you want to travel</h2>
            </div>
            <span className="rounded-full bg-sun px-3 py-1 font-mono text-[0.65rem] font-extrabold text-sun-foreground uppercase">
              {modes.length} Verified Option{modes.length > 1 ? "s" : ""}
            </span>
          </div>

          <div className={cn("mt-5 grid gap-3", modes.length === 2 ? "sm:grid-cols-2" : "sm:grid-cols-3")}>
            {modes.map((m) => {
              const active = m.id === mode.id;
              const Icon = vehicleIcons[m.vehicleKind];
              const lowest = Math.min(...m.plans.map((p) => p.pricePerPerson));
              return (
                <button
                  key={m.id}
                  type="button"
                  aria-pressed={active}
                  onClick={() => onSelectMode(m.id)}
                  className={cn(
                    "group relative flex flex-col rounded-2xl border-2 p-4 text-left transition-all",
                    active
                      ? "border-primary bg-primary text-primary-foreground shadow-lg shadow-primary/20"
                      : "border-border bg-card text-foreground hover:border-primary/50 hover:bg-secondary/40",
                  )}
                >
                  <div className="flex items-start justify-between gap-2">
                    <span className={cn(
                      "grid size-10 shrink-0 place-items-center rounded-xl transition",
                      active ? "bg-sun text-sun-foreground" : "bg-secondary text-brand",
                    )}>
                      <Icon className="size-5" />
                    </span>
                    <span className={cn("text-right tabular-nums", active ? "text-sun" : "text-brand")}>
                      <span className={cn("block font-mono text-[0.58rem] uppercase", active ? "text-white/75" : "text-muted-foreground")}>
                        From
                      </span>
                      <span className="font-display text-lg leading-none font-extrabold">{formatINR(lowest)}</span>
                    </span>
                  </div>
                  <p className="mt-3 font-display text-lg leading-tight font-extrabold">{m.shortLabel}</p>
                  <p className={cn("mt-1 flex items-start gap-1 text-xs leading-snug", active ? "text-white/80" : "text-muted-foreground")}>
                    <MapPin className="mt-0.5 size-3.5 shrink-0" />
                    <span>{m.pickupDrop}</span>
                  </p>
                </button>
              );
            })}
          </div>
          <p className="mt-4 text-sm leading-relaxed text-muted-foreground">{mode.subtitle}</p>
        </div>

        {/* Step 2: Interactive Duration Slider (1N/2D ↔ 2N/3D ↔ 3N/4D) */}
        <div className="p-5 sm:p-7">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <p className="font-mono text-[0.65rem] font-extrabold tracking-[0.18em] text-brand uppercase">
                Step 02 · Slide Your Trip Duration
              </p>
              <h3 className="mt-1 font-display text-2xl font-extrabold sm:text-3xl">
                {plan.durationLabel}
                <span className="ml-2.5 font-editorial-italic text-lg font-normal text-muted-foreground">
                  · {mode.shortLabel}
                </span>
              </h3>
            </div>
            <div className="text-left sm:text-right">
              <p className="font-mono text-[0.62rem] font-bold tracking-[0.16em] text-muted-foreground uppercase">
                Starting Rate · {plan.priceBasis}
              </p>
              <p className="mt-0.5 font-display text-3xl leading-none font-extrabold text-brand tabular-nums sm:text-4xl">
                {formatINR(plan.pricePerPerson)}
                <span className="font-sans text-sm font-medium text-muted-foreground"> /person</span>
              </p>
            </div>
          </div>

          {/* Tactile Range Slider */}
          <div className="mt-6">
            <div className="relative flex items-center py-2">
              <div className="h-2.5 w-full overflow-hidden rounded-full bg-muted">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-primary via-primary to-sun transition-all duration-300"
                  style={{ width: `${Math.max(10, progressPct)}%` }}
                />
              </div>
              <input
                type="range"
                min={0}
                max={mode.plans.length - 1}
                step={1}
                value={safeIdx}
                aria-label="Slide to choose trip duration"
                onChange={(e) => onSelectPlanIndex(Number(e.target.value))}
                className="absolute inset-0 h-full w-full cursor-pointer opacity-0"
              />
              {/* Visible thumb indicator */}
              <div
                aria-hidden
                className="pointer-events-none absolute top-1/2 -translate-x-1/2 -translate-y-1/2 transition-all duration-300"
                style={{ left: `${progressPct}%` }}
              >
                <span className="grid size-7 place-items-center rounded-full border-[3px] border-primary bg-sun text-[0.65rem] font-extrabold text-sun-foreground shadow-md">
                  {plan.days}D
                </span>
              </div>
            </div>

            {/* Clickable Duration Stop Cards */}
            <div className="mt-4 grid grid-cols-3 gap-2.5">
              {mode.plans.map((p, idx) => {
                const selected = idx === safeIdx;
                return (
                  <button
                    key={p.durationLabel}
                    type="button"
                    aria-pressed={selected}
                    onClick={() => onSelectPlanIndex(idx)}
                    className={cn(
                      "rounded-2xl border px-3 py-3 text-center transition-all sm:px-4",
                      selected
                        ? "border-primary bg-secondary ring-2 ring-primary/25"
                        : "bg-background hover:border-primary/40",
                    )}
                  >
                    <span className="block font-mono text-[0.65rem] font-extrabold tracking-[0.14em] text-brand uppercase">
                      {p.nights}N / {p.days}D
                    </span>
                    <span className="mt-1 block font-display text-lg font-extrabold tabular-nums sm:text-xl">
                      {formatINR(p.pricePerPerson)}
                    </span>
                    <span className="block text-[0.68rem] text-muted-foreground">per person</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Active Plan Quick Facts Strip */}
          <div className="mt-6 flex flex-wrap items-center gap-2 rounded-2xl bg-muted/60 px-4 py-3 text-xs font-medium text-muted-foreground">
            <span className="inline-flex items-center gap-1.5 text-foreground"><Clock className="size-3.5 text-brand" /> Check-in 12:00 PM · Check-out 11:00 AM</span>
            <span aria-hidden className="opacity-40">•</span>
            <span className="inline-flex items-center gap-1.5 text-foreground"><Utensils className="size-3.5 text-brand" /> {plan.nights} Breakfast{plan.nights > 1 ? "s" : ""} Included</span>
            <span aria-hidden className="opacity-40">•</span>
            <span className="inline-flex items-center gap-1.5 text-foreground"><Sparkles className="size-3.5 text-brand" /> {mode.idealFor}</span>
          </div>
          <p className="mt-4 text-sm leading-[1.68] text-muted-foreground">{plan.summary}</p>
        </div>
      </section>

      {/* Step 3: Live Day-by-Day Editorial Itinerary */}
      <section>
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <p className="font-mono text-[0.65rem] font-extrabold tracking-[0.18em] text-brand uppercase">
              Full Day-by-Day Itinerary · {plan.durationLabel}
            </p>
            <h2 className="mt-1 text-3xl font-extrabold sm:text-4xl">
              Your {mode.shortLabel} route
            </h2>
          </div>
          <span className="rounded-full border bg-card px-3.5 py-1.5 font-mono text-xs font-bold text-muted-foreground">
            {plan.days} Days · {plan.nights} Night{plan.nights > 1 ? "s" : ""}
          </span>
        </div>

        <AnimatePresence mode="wait">
          <motion.ol
            key={`${mode.id}-${plan.nights}`}
            initial={reduce ? false : { opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={reduce ? undefined : { opacity: 0, y: -8 }}
            transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
            className="mt-6 space-y-4"
          >
            {plan.itinerary.map((day) => {
              const activeOption = day.options?.find((o) => o.id === selectedOptionId) ?? day.options?.[0];
              const displayBullets = activeOption ? activeOption.bullets : day.bullets;
              const displayStops = activeOption?.stops ?? day.stops;

              return (
                <li
                  key={day.day}
                  className="card-lift relative overflow-hidden rounded-[1.5rem] border bg-card p-5 sm:p-6"
                >
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="flex items-start gap-3.5">
                      <span className="grid h-12 min-w-12 shrink-0 place-items-center rounded-2xl bg-primary px-2.5 text-center text-primary-foreground">
                        <span className="font-mono text-[0.55rem] font-bold tracking-[0.18em] opacity-80">DAY</span>
                        <span className="-mt-1 font-display text-xl leading-none font-extrabold">
                          {String(day.day).padStart(2, "0")}
                        </span>
                      </span>
                      <div>
                        <h3 className="text-xl leading-snug font-extrabold sm:text-2xl">{day.title}</h3>
                        {day.overnight && (
                          <p className="mt-1 inline-flex items-center gap-1.5 font-mono text-[0.68rem] font-bold tracking-[0.12em] text-brand uppercase">
                            <Moon className="size-3" />
                            {day.overnight === "Departure" ? "Checkout & Departure" : `Overnight stay: ${day.overnight}`}
                          </p>
                        )}
                      </div>
                    </div>
                  </div>

                  {/* Interactive Option A / Option B Switcher (Pondicherry Private Car) */}
                  {day.options && day.options.length > 0 && (
                    <div className="mt-5 rounded-2xl border border-brand/25 bg-secondary/45 p-3.5 sm:p-4">
                      <p className="mb-2.5 flex items-center gap-1.5 font-mono text-[0.65rem] font-extrabold tracking-[0.16em] text-brand uppercase">
                        <Compass className="size-3.5" /> Choose Your Included Day {day.day} Excursion
                      </p>
                      <div className="grid gap-2 sm:grid-cols-2">
                        {day.options.map((opt) => {
                          const isChosen = activeOption?.id === opt.id;
                          return (
                            <button
                              key={opt.id}
                              type="button"
                              aria-pressed={isChosen}
                              onClick={() => onSelectOptionId(opt.id)}
                              className={cn(
                                "rounded-xl border-2 px-3.5 py-2.5 text-left transition-all",
                                isChosen
                                  ? "border-primary bg-primary text-primary-foreground shadow-sm"
                                  : "border-border bg-card text-foreground hover:border-primary/50",
                              )}
                            >
                              {opt.badge && (
                                <span className={cn(
                                  "inline-block rounded-full px-2 py-0.5 font-mono text-[0.58rem] font-extrabold uppercase",
                                  isChosen ? "bg-sun text-sun-foreground" : "bg-secondary text-brand",
                                )}>
                                  {opt.badge}
                                </span>
                              )}
                              <span className="mt-1 block text-sm font-bold">{opt.label}</span>
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  )}

                  {/* Stop Chips */}
                  {displayStops && displayStops.length > 0 && (
                    <div className="mt-4 flex flex-wrap gap-1.5">
                      {displayStops.map((stop) => (
                        <span
                          key={stop}
                          className="inline-flex items-center gap-1 rounded-full bg-secondary px-3 py-1 text-xs font-semibold text-secondary-foreground"
                        >
                          <MapPin className="size-3 text-brand" /> {stop}
                        </span>
                      ))}
                    </div>
                  )}

                  {/* Full Sightseeing Bullets */}
                  <ul className="mt-4 space-y-2 border-t pt-4 text-sm leading-[1.65] text-muted-foreground">
                    {displayBullets.map((b, idx) => (
                      <li key={idx} className="flex items-start gap-2.5">
                        <span className="mt-2 size-1.5 shrink-0 rounded-full bg-brand" />
                        <span>{b}</span>
                      </li>
                    ))}
                  </ul>
                </li>
              );
            })}
          </motion.ol>
        </AnimatePresence>
      </section>

      {/* Step 4: Mode- & Duration-Specific Inclusions & Exclusions */}
      <section className="grid gap-5 md:grid-cols-2">
        <div className="card-lift rounded-[1.5rem] border border-emerald-500/25 bg-card p-6">
          <p className="font-mono text-[0.65rem] font-extrabold tracking-[0.18em] text-emerald-700 uppercase dark:text-emerald-400">
            Included in {plan.durationLabel}
          </p>
          <h3 className="mt-1 text-2xl font-extrabold">Package Inclusions</h3>
          <ul className="mt-4 space-y-2.5 text-sm leading-relaxed text-muted-foreground">
            {plan.inclusions.map((inc, i) => (
              <li key={i} className="flex items-start gap-2.5">
                <span className="mt-0.5 grid size-5 shrink-0 place-items-center rounded-full bg-emerald-500/15 text-emerald-700 dark:text-emerald-300">
                  <Check className="size-3.5" />
                </span>
                <span className="text-foreground/90">{inc}</span>
              </li>
            ))}
          </ul>
        </div>

        <div className="card-lift rounded-[1.5rem] border bg-card p-6">
          <p className="font-mono text-[0.65rem] font-extrabold tracking-[0.18em] text-muted-foreground uppercase">
            Not Included
          </p>
          <h3 className="mt-1 text-2xl font-extrabold">Package Exclusions</h3>
          <ul className="mt-4 space-y-2.5 text-sm leading-relaxed text-muted-foreground">
            {plan.exclusions.map((exc, i) => (
              <li key={i} className="flex items-start gap-2.5">
                <span className="mt-0.5 grid size-5 shrink-0 place-items-center rounded-full bg-muted text-muted-foreground">
                  <X className="size-3.5" />
                </span>
                <span>{exc}</span>
              </li>
            ))}
          </ul>
        </div>
      </section>

      {/* Optional Sightseeing (if provided, e.g., Pondicherry) */}
      {optionalSightseeing && optionalSightseeing.length > 0 && (
        <section className="rounded-[1.5rem] border border-sun/60 bg-sun/10 p-6">
          <p className="font-mono text-[0.65rem] font-extrabold tracking-[0.18em] text-foreground uppercase">
            Optional Add-On Excursions
          </p>
          <div className="mt-3 grid gap-3 sm:grid-cols-2">
            {optionalSightseeing.map((opt) => (
              <div key={opt.title} className="rounded-xl border bg-card p-4">
                <p className="ui-heading text-base">{opt.title}</p>
                <p className="mt-1 text-xs leading-relaxed text-muted-foreground">{opt.note}</p>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Step 5: Price Notes & Common Terms Accordion */}
      <section className="rounded-[1.5rem] border bg-card p-5 sm:p-6">
        <Accordion multiple defaultValue={["price-notes"]}>
          {priceNotes && priceNotes.length > 0 && (
            <AccordionItem value="price-notes" className="border-b">
              <AccordionTrigger className="py-3 text-left font-display text-lg font-extrabold hover:no-underline">
                <span className="flex items-center gap-2"><Info className="size-4 text-brand" /> Pricing Notes &amp; Rate Basis</span>
              </AccordionTrigger>
              <AccordionContent className="pb-4">
                <ul className="grid gap-2 text-sm text-muted-foreground sm:grid-cols-2">
                  {priceNotes.map((n, i) => (
                    <li key={i} className="flex items-start gap-2">
                      <Check className="mt-0.5 size-4 shrink-0 text-brand" />
                      <span>{n}</span>
                    </li>
                  ))}
                </ul>
              </AccordionContent>
            </AccordionItem>
          )}
          <AccordionItem value="terms" className="border-b-0">
            <AccordionTrigger className="py-3 text-left font-display text-lg font-extrabold hover:no-underline">
              <span className="flex items-center gap-2">
                <ShieldCheck className="size-4 text-brand" />
                Common Terms &amp; Conditions — {mode.label} ({mode.terms.length})
              </span>
            </AccordionTrigger>
            <AccordionContent className="pb-2">
              <ol className="space-y-2 text-sm leading-relaxed text-muted-foreground">
                {mode.terms.map((t, i) => (
                  <li key={i} className="flex items-start gap-2.5">
                    <span className="font-mono text-xs font-bold text-brand tabular-nums">
                      {String(i + 1).padStart(2, "0")}.
                    </span>
                    <span>{t}</span>
                  </li>
                ))}
              </ol>
            </AccordionContent>
          </AccordionItem>
        </Accordion>
        <p className="mt-2 flex items-center gap-1.5 text-[0.7rem] text-muted-foreground">
          <ChevronDown className="size-3.5" /> Expand Common Terms &amp; Conditions above before booking.
        </p>
      </section>
    </div>
  );
}
