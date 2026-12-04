"use client";

import Image from "next/image";
import { useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import {
  Bike, Car, Check, ChevronDown, Clock, Compass, Info, MapPin, Moon, Plane, ShieldCheck,
  Users, Utensils, X,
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
  photos,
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
  photos: string[];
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
  const [expandedDays, setExpandedDays] = useState<Record<number, boolean>>({});
  const mode = modes.find((m) => m.id === activeModeId) ?? modes[0];
  const safeIdx = Math.max(0, Math.min(mode.plans.length - 1, activePlanIndex));
  const plan = mode.plans[safeIdx];
  const ModeIcon = vehicleIcons[mode.vehicleKind];
  const progressPct = mode.plans.length > 1 ? (safeIdx / (mode.plans.length - 1)) * 100 : 100;
  const fallbackPhoto = photos[0] || "/media/maldives.webp";

  const quickInclusions = [
    `${plan.nights}N Hotel Stay`,
    `${plan.nights} Breakfast${plan.nights > 1 ? "s" : ""}`,
    mode.vehicleKind === "scooter" ? `${plan.days}-Day Rental Scooter` : "Private AC Car",
    mode.vehicleKind === "scooter" ? "Local Pickup & Drop" : "Driver, Fuel & Tolls",
    "24×7 Desk Support",
  ];
  const quickExclusions = [
    "Lunch & Dinner",
    mode.vehicleKind === "scooter" ? "Scooter Fuel" : "Entry Tickets",
    "Boating / Activities",
  ];

  function toggleDay(dayNum: number) {
    setExpandedDays((prev) => ({ ...prev, [dayNum]: !prev[dayNum] }));
  }

  return (
    <div className="space-y-8">
      {/* 1. Clean 4-Icon Quick Fact Strip (Zero Text Walls!) */}
      <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
        <div className="rounded-2xl border bg-card p-3.5">
          <ModeIcon className="size-5 text-brand" />
          <p className="mt-2 text-xs font-bold text-foreground">{mode.vehicleKind === "scooter" ? "Self-Ride Scooter" : "Private AC Car"}</p>
          <p className="mt-0.5 truncate text-[0.72rem] text-muted-foreground">{mode.shortLabel}</p>
        </div>
        <div className="rounded-2xl border bg-card p-3.5">
          <Utensils className="size-5 text-brand" />
          <p className="mt-2 text-xs font-bold text-foreground">Stay + Breakfast</p>
          <p className="mt-0.5 truncate text-[0.72rem] text-muted-foreground">{plan.nights}N · {plan.nights} Breakfast{plan.nights > 1 ? "s" : ""}</p>
        </div>
        <div className="rounded-2xl border bg-card p-3.5">
          <Users className="size-5 text-brand" />
          <p className="mt-2 text-xs font-bold text-foreground">Who It Suits</p>
          <p className="mt-0.5 truncate text-[0.72rem] text-muted-foreground">Solo · Couples · Family</p>
        </div>
        <div className="rounded-2xl border bg-card p-3.5">
          <Clock className="size-5 text-brand" />
          <p className="mt-2 text-xs font-bold text-foreground">{plan.durationLabel}</p>
          <p className="mt-0.5 truncate text-[0.72rem] text-muted-foreground">Check-in 12 PM / Out 11 AM</p>
        </div>
      </div>

      {/* 2. Slim 1-Bar Mode & Duration Slider Control */}
      <section className="rounded-2xl border bg-card p-4 sm:p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          {/* Mode Switcher Pills */}
          <div className="flex flex-wrap gap-1.5" role="group" aria-label="Travel mode and pickup">
            {modes.map((m) => {
              const active = m.id === mode.id;
              const Icon = vehicleIcons[m.vehicleKind];
              return (
                <button
                  key={m.id}
                  type="button"
                  aria-pressed={active}
                  onClick={() => onSelectMode(m.id)}
                  className={cn(
                    "inline-flex h-10 items-center gap-1.5 rounded-full border px-3.5 text-xs font-bold transition",
                    active
                      ? "border-primary bg-primary text-primary-foreground shadow-sm"
                      : "bg-background text-foreground hover:border-primary/50",
                  )}
                >
                  <Icon className="size-3.5" />
                  <span>{m.shortLabel}</span>
                </button>
              );
            })}
          </div>

          {/* Live Price Pill */}
          <p className="font-display text-2xl font-extrabold text-brand tabular-nums">
            {formatINR(plan.pricePerPerson)}
            <span className="font-sans text-xs font-medium text-muted-foreground"> /person</span>
          </p>
        </div>

        {/* Compact Duration Slider Row */}
        <div className="mt-4 flex flex-col gap-3 border-t pt-4 sm:flex-row sm:items-center sm:gap-5">
          <div className="relative flex flex-1 items-center py-2">
            <div className="h-2 w-full overflow-hidden rounded-full bg-muted">
              <div
                className="h-full rounded-full bg-gradient-to-r from-primary to-sun transition-all duration-300"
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
            <div
              aria-hidden
              className="pointer-events-none absolute top-1/2 -translate-x-1/2 -translate-y-1/2 transition-all duration-300"
              style={{ left: `${progressPct}%` }}
            >
              <span className="grid size-6 place-items-center rounded-full border-2 border-primary bg-sun text-[0.6rem] font-extrabold text-sun-foreground shadow">
                {plan.days}D
              </span>
            </div>
          </div>

          <div className="grid grid-cols-3 gap-1.5 sm:shrink-0">
            {mode.plans.map((p, idx) => {
              const selected = idx === safeIdx;
              return (
                <button
                  key={p.durationLabel}
                  type="button"
                  aria-pressed={selected}
                  onClick={() => onSelectPlanIndex(idx)}
                  className={cn(
                    "rounded-xl border px-3 py-1.5 text-center transition",
                    selected
                      ? "border-primary bg-secondary font-bold text-foreground ring-1 ring-primary/30"
                      : "bg-background text-muted-foreground hover:border-primary/40",
                  )}
                >
                  <span className="block font-mono text-[0.62rem] font-extrabold text-brand uppercase">{p.nights}N/{p.days}D</span>
                  <span className="block text-xs font-extrabold tabular-nums">{formatINR(p.pricePerPerson)}</span>
                </button>
              );
            })}
          </div>
        </div>

        <p className="mt-3 flex items-center gap-1.5 text-xs text-muted-foreground">
          <MapPin className="size-3.5 shrink-0 text-brand" />
          <span><strong>Pickup &amp; Drop:</strong> {mode.pickupDrop} · {plan.priceBasis}</span>
        </p>
      </section>

      {/* 3. Photo-Backed Visual Day-by-Day Cards */}
      <section>
        <div className="flex items-baseline justify-between gap-2">
          <h2 className="text-2xl font-extrabold sm:text-3xl">Day-by-Day Route</h2>
          <span className="font-mono text-xs font-bold text-muted-foreground">{plan.days} Days · {mode.shortLabel}</span>
        </div>

        <AnimatePresence mode="wait">
          <motion.ol
            key={`${mode.id}-${plan.nights}`}
            initial={reduce ? false : { opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={reduce ? undefined : { opacity: 0, y: -6 }}
            transition={{ duration: 0.22 }}
            className="mt-4 space-y-3"
          >
            {plan.itinerary.map((day, idx) => {
              const activeOption = day.options?.find((o) => o.id === selectedOptionId) ?? day.options?.[0];
              const displayBullets = activeOption ? activeOption.bullets : day.bullets;
              const displayStops = activeOption?.stops ?? day.stops;
              const dayPhoto = photos[idx % photos.length] || fallbackPhoto;
              const isExpanded = Boolean(expandedDays[day.day]);

              return (
                <li
                  key={day.day}
                  className="card-lift overflow-hidden rounded-[1.5rem] border bg-card p-3 sm:p-3.5"
                >
                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-[164px_1fr] sm:items-start">
                    {/* Scenic Day Photo Thumbnail */}
                    <div className="relative aspect-[16/10] overflow-hidden rounded-2xl bg-secondary sm:aspect-[4/3] sm:h-full sm:min-h-[124px]">
                      <Image
                        src={dayPhoto}
                        alt={day.title}
                        fill
                        sizes="(min-width:640px) 170px, 100vw"
                        className="object-cover"
                      />
                      <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-transparent to-transparent" />
                      <span className="absolute top-2.5 left-2.5 rounded-full bg-sun px-2.5 py-0.5 font-mono text-[0.62rem] font-extrabold text-sun-foreground uppercase shadow">
                        Day {String(day.day).padStart(2, "0")}
                      </span>
                      {day.overnight && (
                        <span className="absolute bottom-2 left-2.5 inline-flex items-center gap-1 text-[0.65rem] font-bold text-white/95">
                          <Moon className="size-3" /> {day.overnight}
                        </span>
                      )}
                    </div>

                    {/* Crisp Visual Stops + Expandable Full Schedule */}
                    <div className="min-w-0 py-0.5">
                      <div className="flex flex-wrap items-start justify-between gap-2">
                        <h3 className="text-lg leading-snug font-extrabold sm:text-xl">{day.title}</h3>
                        <button
                          type="button"
                          onClick={() => toggleDay(day.day)}
                          aria-expanded={isExpanded}
                          className="inline-flex shrink-0 items-center gap-1 rounded-full border bg-background px-2.5 py-1 text-[0.7rem] font-bold text-brand transition hover:border-brand"
                        >
                          {isExpanded ? "Hide schedule" : "Full schedule"}
                          <ChevronDown className={cn("size-3.5 transition-transform", isExpanded && "rotate-180")} />
                        </button>
                      </div>

                      {/* Pondicherry Private Car Option A / Option B Switcher */}
                      {day.options && day.options.length > 0 && (
                        <div className="mt-2.5 flex flex-wrap gap-1.5">
                          {day.options.map((opt) => {
                            const isChosen = activeOption?.id === opt.id;
                            return (
                              <button
                                key={opt.id}
                                type="button"
                                aria-pressed={isChosen}
                                onClick={() => onSelectOptionId(opt.id)}
                                className={cn(
                                  "inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-bold transition",
                                  isChosen
                                    ? "border-primary bg-primary text-primary-foreground"
                                    : "bg-secondary/60 text-foreground hover:border-primary/50",
                                )}
                              >
                                <Compass className="size-3" />
                                {opt.label.replace(" Sightseeing", "")}
                              </button>
                            );
                          })}
                        </div>
                      )}

                      {/* Visual Route Stop Chips */}
                      {displayStops && displayStops.length > 0 && (
                        <div className="mt-2.5 flex flex-wrap gap-1.5">
                          {displayStops.map((stop) => (
                            <span
                              key={stop}
                              className="inline-flex items-center gap-1 rounded-full bg-secondary px-2.5 py-1 text-xs font-semibold text-secondary-foreground"
                            >
                              <MapPin className="size-3 text-brand" /> {stop}
                            </span>
                          ))}
                        </div>
                      )}

                      {/* Compact Preview Line or Expanded Full Schedule */}
                      {isExpanded ? (
                        <ul className="mt-3 space-y-1.5 border-t pt-3 text-xs leading-relaxed text-muted-foreground sm:text-sm">
                          {displayBullets.map((b, i) => (
                            <li key={i} className="flex items-start gap-2">
                              <span className="mt-2 size-1.5 shrink-0 rounded-full bg-brand" />
                              <span>{b}</span>
                            </li>
                          ))}
                        </ul>
                      ) : (
                        <p className="mt-2.5 line-clamp-2 text-xs leading-relaxed text-muted-foreground">
                          {displayBullets.slice(0, 3).join(" · ")}
                        </p>
                      )}
                    </div>
                  </div>
                </li>
              );
            })}
          </motion.ol>
        </AnimatePresence>
      </section>

      {/* 4. Included at a Glance (Pictorial Pill Strip) + Collapsible Full Details & Terms */}
      <section className="rounded-2xl border bg-card p-4 sm:p-5">
        <h3 className="ui-heading text-base">Included at a Glance</h3>
        <div className="mt-3 flex flex-wrap gap-2 text-xs">
          {quickInclusions.map((item) => (
            <span key={item} className="inline-flex items-center gap-1 rounded-full bg-emerald-500/12 px-3 py-1 font-semibold text-emerald-800 dark:text-emerald-300">
              <Check className="size-3.5" /> {item}
            </span>
          ))}
          {quickExclusions.map((item) => (
            <span key={item} className="inline-flex items-center gap-1 rounded-full bg-muted px-3 py-1 font-medium text-muted-foreground">
              <X className="size-3.5" /> {item}
            </span>
          ))}
        </div>

        {/* Optional Sightseeing (Compact) */}
        {optionalSightseeing && optionalSightseeing.length > 0 && (
          <div className="mt-4 flex flex-wrap gap-2 border-t pt-4">
            {optionalSightseeing.map((opt) => (
              <div key={opt.title} className="flex-1 basis-56 rounded-xl bg-sun/15 px-3.5 py-2.5 text-xs">
                <p className="font-bold text-foreground">✦ Optional: {opt.title}</p>
                <p className="mt-0.5 text-[0.72rem] text-muted-foreground">{opt.note}</p>
              </div>
            ))}
          </div>
        )}

        {/* Clean Collapsible Full Lists & Terms */}
        <Accordion multiple className="mt-3 border-t pt-1">
          <AccordionItem value="full-inclusions" className="border-b">
            <AccordionTrigger className="py-3 text-left text-sm font-bold hover:no-underline">
              <span className="flex items-center gap-2"><Check className="size-4 text-emerald-600" /> Full Inclusions &amp; Exclusions</span>
            </AccordionTrigger>
            <AccordionContent className="pb-4">
              <div className="grid gap-4 text-xs sm:grid-cols-2">
                <ul className="space-y-1.5 text-foreground/90">
                  {plan.inclusions.map((x, i) => (
                    <li key={i} className="flex items-start gap-2"><Check className="mt-0.5 size-3.5 shrink-0 text-emerald-600" />{x}</li>
                  ))}
                </ul>
                <ul className="space-y-1.5 text-muted-foreground">
                  {plan.exclusions.map((x, i) => (
                    <li key={i} className="flex items-start gap-2"><X className="mt-0.5 size-3.5 shrink-0" />{x}</li>
                  ))}
                </ul>
              </div>
            </AccordionContent>
          </AccordionItem>

          {priceNotes && priceNotes.length > 0 && (
            <AccordionItem value="price-notes" className="border-b">
              <AccordionTrigger className="py-3 text-left text-sm font-bold hover:no-underline">
                <span className="flex items-center gap-2"><Info className="size-4 text-brand" /> Pricing Notes ({priceNotes.length})</span>
              </AccordionTrigger>
              <AccordionContent className="pb-4">
                <ul className="grid gap-1.5 text-xs text-muted-foreground sm:grid-cols-2">
                  {priceNotes.map((n, i) => (
                    <li key={i} className="flex items-start gap-2"><Check className="mt-0.5 size-3.5 shrink-0 text-brand" />{n}</li>
                  ))}
                </ul>
              </AccordionContent>
            </AccordionItem>
          )}

          <AccordionItem value="terms" className="border-b-0">
            <AccordionTrigger className="py-3 text-left text-sm font-bold hover:no-underline">
              <span className="flex items-center gap-2"><ShieldCheck className="size-4 text-brand" /> Common Terms &amp; Conditions ({mode.terms.length})</span>
            </AccordionTrigger>
            <AccordionContent className="pb-2">
              <ol className="space-y-1.5 text-xs leading-relaxed text-muted-foreground">
                {mode.terms.map((t, i) => (
                  <li key={i} className="flex items-start gap-2">
                    <span className="font-mono font-bold text-brand tabular-nums">{String(i + 1).padStart(2, "0")}.</span>
                    <span>{t}</span>
                  </li>
                ))}
              </ol>
            </AccordionContent>
          </AccordionItem>
        </Accordion>
      </section>
    </div>
  );
}
