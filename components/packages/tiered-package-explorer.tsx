"use client";

import Image from "@/components/ui/loading-image";
import { useState, type CSSProperties } from "react";
import {
  ArrowDown, BedDouble, Bike, Building2, Bus, CalendarDays, Car, Check, ChevronDown, ChevronUp,
  Flag, Heart, Info, MapPin, ShieldCheck, Ship, Sparkles, Table2, User, Users, UsersRound, Utensils, X,
} from "lucide-react";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import { ImmersiveItinerary } from "@/components/packages/immersive/immersive-itinerary";
import { getImmersiveRoute } from "@/lib/data/immersive-itineraries";
import { itineraryStopMapLink } from "@/lib/data/itinerary-maps";
import { formatINR } from "@/lib/site";
import type { PackageDurationPlan, PackageMode, PackageVehicleKind } from "@/lib/types";
import { cn } from "@/lib/utils";

export type ActiveTierSelection = {
  mode: PackageMode;
  plan: PackageDurationPlan;
  optionId: string;
  optionLabel?: string;
};

const vehicleIcons: Record<PackageVehicleKind, typeof Car> = {
  scooter: Bike,
  car: Car,
  "transfer-car": Car,
  bus: Bus,
  boat: Ship,
  resort: Building2,
  solo: User,
  couple: Heart,
  family: Users,
  friends: Sparkles,
  group: UsersRound,
};

const focusRing = "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring";
const triggerStyle = "min-h-11 items-center gap-3 px-2 py-2.5 text-left text-sm font-semibold hover:bg-secondary/60 hover:no-underline motion-reduce:transition-none";
const immersivePreviewEnabled = false;

export function PackageOverview({ mode, plan }: {
  mode: PackageMode;
  plan: PackageDurationPlan;
}) {
  const ModeIcon = vehicleIcons[mode.vehicleKind] ?? Car;
  const facts = [
    {
      Icon: BedDouble,
      label: "Accommodation",
      value: plan.stayBreakdown ?? `${plan.nights} ${plan.nights === 1 ? "night" : "nights"} at a hotel`,
    },
    {
      Icon: Utensils,
      label: "Meals",
      value: plan.mealsSummary ?? `${plan.nights} ${plan.nights === 1 ? "breakfast" : "breakfasts"}`,
    },
    {
      Icon: ModeIcon,
      label: "Transport",
      value: mode.transportLabel ?? (mode.vehicleKind === "scooter" ? "Self-ride scooter" : "Private car"),
    },
    {
      Icon: MapPin,
      label: "Pickup & drop-off",
      value: mode.pickupDrop,
    },
  ];

  return (
    <section className="min-w-0 rounded-2xl border bg-card p-4 sm:rounded-3xl sm:p-7" aria-labelledby="package-overview">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 id="package-overview" className="font-display text-2xl leading-tight font-extrabold sm:text-4xl">
          Included at a Glance
        </h2>
        <span className="inline-flex items-center gap-1.5 rounded-full bg-secondary px-2.5 py-1 font-mono text-[0.62rem] font-extrabold tracking-[0.1em] text-secondary-foreground uppercase sm:px-3 sm:text-[0.65rem]">
          {mode.shortLabel} · {plan.nights}N/{plan.days}D
        </span>
      </div>
      {plan.summary && <p className="mt-2.5 max-w-[62ch] text-sm leading-relaxed text-muted-foreground sm:mt-3 sm:text-base">{plan.summary}</p>}

      {!!plan.highlights?.length && (
        <ul className="no-scrollbar -mx-1 mt-3.5 flex flex-nowrap gap-1.5 overflow-x-auto px-1 pb-0.5 sm:mx-0 sm:mt-4 sm:flex-wrap sm:gap-2 sm:overflow-visible sm:px-0" aria-label="Selected plan highlights">
          {plan.highlights.map((item) => (
            <li
              key={item}
              className="inline-flex shrink-0 items-center gap-1.5 rounded-full border border-primary/20 bg-secondary/70 px-2.5 py-1 text-xs font-semibold whitespace-nowrap text-secondary-foreground sm:px-3"
            >
              <Check aria-hidden="true" className="size-3.5 shrink-0 text-brand" />
              {item}
            </li>
          ))}
        </ul>
      )}

      <dl className="mt-4 grid grid-cols-2 gap-px overflow-hidden rounded-2xl border bg-border sm:mt-5">
        {facts.map(({ Icon, label, value }) => (
          <div key={label} className="flex min-w-0 items-start gap-2.5 bg-background p-3 sm:gap-3 sm:px-4 sm:py-4">
            <Icon aria-hidden="true" className="mt-0.5 size-4 shrink-0 text-brand sm:size-5" />
            <div className="min-w-0">
              <dt className="text-xs font-semibold sm:text-sm">{label}</dt>
              <dd className="mt-0.5 text-xs leading-snug text-muted-foreground wrap-break-word sm:mt-1 sm:text-sm">{value}</dd>
            </div>
          </div>
        ))}
      </dl>
      <a href="#package-details" className={cn("mt-4 inline-flex min-h-9 items-center gap-2 rounded-sm text-xs font-semibold text-brand underline-offset-4 hover:underline sm:mt-5 sm:min-h-10 sm:text-sm", focusRing)}>
        View all inclusions and terms <ArrowDown aria-hidden="true" className="size-4" />
      </a>
    </section>
  );
}

export function PackagePlanPicker({
  modes,
  mode,
  modeSelectorLabel,
  planSelectorLabel,
  planIndex,
  onSelectMode,
  onSelectPlanIndex,
}: {
  modes: PackageMode[];
  mode: PackageMode;
  modeSelectorLabel?: string;
  planSelectorLabel?: string;
  planIndex: number;
  onSelectMode: (id: string) => void;
  onSelectPlanIndex: (index: number) => void;
}) {
  const plan = mode.plans[planIndex];
  const canSelectDuration = mode.plans.length > 1;
  const progress = canSelectDuration ? planIndex / (mode.plans.length - 1) : 1;
  const SingleIcon = vehicleIcons[mode.vehicleKind] ?? Car;

  return (
    <section aria-labelledby="package-plan">
      <div className="flex items-center gap-3">
        <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-secondary text-brand">
          <CalendarDays aria-hidden="true" className="size-5" />
        </span>
        <h2 id="package-plan" className="font-display text-2xl leading-tight font-extrabold">Choose your trip</h2>
      </div>

      {modes.length > 1 ? (
        <div className="mt-5">
          <p id="package-mode-label" className="mb-2 text-sm font-semibold">
            {modeSelectorLabel || "Transport & pickup"}
          </p>
          <div className="flex flex-wrap gap-2" role="group" aria-labelledby="package-mode-label">
            {modes.map((item) => {
              const active = item.id === mode.id;
              const Icon = vehicleIcons[item.vehicleKind] ?? Car;
              return (
                <button
                  key={item.id}
                  type="button"
                  aria-pressed={active}
                  onClick={() => onSelectMode(item.id)}
                  className={cn(
                    "inline-flex min-h-10 items-center gap-2 rounded-xl border px-3 py-2 text-left text-sm font-semibold transition-colors motion-reduce:transition-none",
                    focusRing,
                    active ? "border-primary/60 bg-secondary text-secondary-foreground" : "hover:border-primary/60 hover:bg-background",
                  )}
                >
                  <Icon aria-hidden="true" className={cn("size-4 shrink-0", active ? "text-brand" : "text-muted-foreground")} />
                  {item.shortLabel}
                  {active && <Check aria-hidden="true" className="size-4 shrink-0 text-brand" />}
                </button>
              );
            })}
          </div>
          {mode.idealFor && (
            <p className="mt-2 text-xs leading-snug text-muted-foreground">{mode.idealFor}</p>
          )}
        </div>
      ) : (
        <div className="mt-4 flex items-center gap-2.5 rounded-2xl border bg-secondary/50 px-3.5 py-2.5">
          <SingleIcon aria-hidden="true" className="size-4 shrink-0 text-brand" />
          <div className="min-w-0">
            <p className="text-sm font-semibold text-foreground">{mode.shortLabel}</p>
            <p className="text-xs text-muted-foreground truncate">{mode.pickupDrop}</p>
          </div>
        </div>
      )}

      <div className="mt-5 border-t pt-4">
        <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
          {canSelectDuration ? (
            <label htmlFor="package-duration" className="text-sm font-semibold">{planSelectorLabel || "Trip duration"}</label>
          ) : (
            <span className="text-sm font-semibold">{planSelectorLabel || "Trip duration"}</span>
          )}
          <span className="text-sm font-semibold text-brand">{plan.tabLabel ? `${plan.tabLabel} · ${plan.durationLabel}` : plan.durationLabel}</span>
        </div>
        {canSelectDuration && (
          <>
            <input
              id="package-duration"
              type="range"
              min={0}
              max={mode.plans.length - 1}
              step={1}
              value={planIndex}
              aria-valuetext={plan.tabLabel ? `${plan.tabLabel}, ${plan.durationLabel}` : plan.durationLabel}
              onChange={(event) => onSelectPlanIndex(Number(event.target.value))}
              className="package-duration-range mt-0.5 w-full"
              style={{ "--package-duration-progress": `${progress * 100}%` } as CSSProperties}
            />
            <div className="flex flex-wrap gap-1.5" role="group" aria-label={planSelectorLabel || "Duration options"}>
              {mode.plans.map((option, index) => (
                <button
                  key={option.tabLabel ?? option.durationLabel}
                  type="button"
                  aria-label={`${option.tabLabel ?? option.durationLabel}, ${formatINR(option.pricePerPerson)} per person`}
                  aria-pressed={index === planIndex}
                  onClick={() => onSelectPlanIndex(index)}
                  className={cn(
                    "min-h-10 flex-1 rounded-xl border px-2 py-1.5 text-center text-xs font-semibold whitespace-nowrap transition-colors motion-reduce:transition-none sm:text-sm",
                    focusRing,
                    index === planIndex ? "border-primary bg-primary text-primary-foreground" : "text-muted-foreground hover:border-primary/60 hover:bg-background hover:text-foreground",
                  )}
                >
                  <span className="block">{option.tabLabel ?? `${option.nights}N / ${option.days}D`}</span>
                  <span className="block text-[0.7rem] font-medium tabular-nums sm:text-xs">{formatINR(option.pricePerPerson)}</span>
                </button>
              ))}
            </div>
            {plan.upgradeBadge && (
              <p className="mt-2.5 flex items-center gap-1.5 rounded-lg bg-accent/70 px-2.5 py-1.5 text-xs font-semibold text-accent-foreground">
                <Sparkles aria-hidden="true" className="size-3.5 shrink-0 text-brand" />
                {plan.upgradeBadge}
              </p>
            )}
          </>
        )}
      </div>

      <div className="mt-4 flex flex-wrap items-center justify-between gap-x-3 gap-y-2 border-t pt-4">
        <p className="font-display text-2xl leading-none font-extrabold text-brand tabular-nums">
          {formatINR(plan.pricePerPerson)} <span className="font-sans text-xs font-medium text-muted-foreground sm:text-sm">/ person</span>
        </p>
        <div className="flex items-center gap-2 lg:hidden">
          {!!plan.itinerary.length && (
            <a href="#package-route" className={cn("inline-flex h-8 items-center gap-1 rounded-full border px-3 text-xs font-semibold text-foreground hover:bg-secondary", focusRing)}>
              Route <ArrowDown aria-hidden="true" className="size-3" />
            </a>
          )}
          <a href="#book-trip-panel" className={cn("inline-flex h-8 items-center gap-1 rounded-full bg-primary px-3.5 text-xs font-bold text-primary-foreground", focusRing)}>
            Book <ArrowDown aria-hidden="true" className="size-3" />
          </a>
        </div>
        <p className="w-full text-xs leading-snug text-muted-foreground sm:text-sm">{plan.priceBasis}</p>
      </div>
    </section>
  );
}

export function TieredPackageExplorer({
  modes,
  mode,
  plan,
  planIndex,
  onSelectMode,
  onSelectPlanIndex,
  photos,
  packageSlug,
  selectedOptionId,
  onSelectOptionId,
  priceNotes,
  optionalSightseeing,
}: {
  modes: PackageMode[];
  mode: PackageMode;
  plan: PackageDurationPlan;
  planIndex: number;
  onSelectMode: (id: string) => void;
  onSelectPlanIndex: (index: number) => void;
  photos: string[];
  packageSlug: string;
  selectedOptionId: string;
  onSelectOptionId: (id: string) => void;
  priceNotes?: string[];
  optionalSightseeing?: { title: string; note: string }[];
}) {
  const immersiveRoute = immersivePreviewEnabled ? getImmersiveRoute(packageSlug, mode, plan, selectedOptionId) : undefined;
  const [expandedAllKey, setExpandedAllKey] = useState<string | null>(null);
  const currentRouteKey = `${mode.id}-${plan.nights}`;
  const isAllExpanded = expandedAllKey === currentRouteKey;
  const [openDays, setOpenDays] = useState<Record<string, string[]>>({});
  const allDayValues = plan.itinerary.map((d) => `day-${d.day}`);
  const currentOpen = isAllExpanded ? allDayValues : (openDays[currentRouteKey] ?? (plan.itinerary[0] ? [`day-${plan.itinerary[0].day}`] : []));

  function toggleDay(dayVal: string) {
    setExpandedAllKey(null);
    setOpenDays((prev) => {
      const existing = isAllExpanded ? allDayValues : (prev[currentRouteKey] ?? (plan.itinerary[0] ? [`day-${plan.itinerary[0].day}`] : []));
      const next = existing.includes(dayVal) ? existing.filter((v) => v !== dayVal) : [...existing, dayVal];
      return { ...prev, [currentRouteKey]: next };
    });
  }

  function toggleAllDays() {
    if (isAllExpanded) {
      setExpandedAllKey(null);
      setOpenDays((prev) => ({ ...prev, [currentRouteKey]: [] }));
    } else {
      setExpandedAllKey(currentRouteKey);
    }
  }

  return (
    <div className="space-y-8">
      {/* Interactive Quick-Compare Matrix for multi-tier packages */}
      {modes.length > 1 && (
        <PlanRateMatrix
          modes={modes}
          activeModeId={mode.id}
          activePlanIndex={planIndex}
          onSelect={(modeId, idx) => {
            onSelectMode(modeId);
            onSelectPlanIndex(idx);
          }}
        />
      )}

      {plan.itinerary.length > 0 && (
        <section className="card-lift min-w-0 rounded-3xl border bg-card p-3.5 sm:p-6" aria-labelledby="package-route">
          <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-2 px-1 sm:px-0">
            <div>
              <h2 id="package-route" className="scroll-mt-24 font-display text-2xl leading-tight font-extrabold sm:text-3xl">
                Day-by-Day Route
              </h2>
              <p className="mt-0.5 text-xs font-medium text-muted-foreground">
                {mode.label} · {plan.durationLabel}
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
              <p className="inline-flex items-center gap-1.5 text-sm font-semibold text-muted-foreground">
                <CalendarDays aria-hidden="true" className="size-4 text-brand" /> {plan.days} days
              </p>
              <button
                type="button"
                onClick={toggleAllDays}
                className={cn(
                  "inline-flex min-h-8 items-center gap-1 rounded-full border bg-background px-3 text-xs font-semibold text-foreground transition-colors hover:border-primary/60 hover:bg-secondary",
                  focusRing,
                )}
              >
                {isAllExpanded ? (
                  <><ChevronUp aria-hidden="true" className="size-3.5 text-brand" /> Collapse all</>
                ) : (
                  <><ChevronDown aria-hidden="true" className="size-3.5 text-brand" /> Expand all</>
                )}
              </button>
              {immersiveRoute && (
                <ImmersiveItinerary key={`${mode.id}-${plan.nights}-${selectedOptionId}`} route={immersiveRoute} />
              )}
            </div>
          </div>

          <ol key={`${mode.id}-${plan.nights}`} className="package-route-list mt-4 grid gap-3 sm:mt-5" role="list">
            {plan.itinerary.map((day, index) => {
              const activeOption = day.options?.find((option) => option.id === selectedOptionId) ?? day.options?.[0];
              const bullets = activeOption?.bullets ?? day.bullets;
              const stops = activeOption?.stops ?? day.stops;
              const photo = photos.length ? photos[index % photos.length] : undefined;
              const isDeparture = day.overnight === "Departure";
              const OvernightIcon = isDeparture ? Flag : BedDouble;
              const dayVal = `day-${day.day}`;
              const isOpen = currentOpen.includes(dayVal);

              return (
                <li key={day.day} className="relative min-w-0 sm:pl-[3.75rem] sm:before:absolute sm:before:top-6 sm:before:-bottom-8 sm:before:left-6 sm:before:w-px sm:before:bg-brand/25 sm:last:before:hidden">
                  <div className="package-route-card group rounded-2xl border bg-background p-3 sm:px-4">
                    <div className={cn("grid min-w-0 gap-x-3 gap-y-2 sm:gap-x-4", photo && "grid-cols-[minmax(0,1fr)_auto] sm:grid-rows-[max-content_1fr]")}>
                      <div className="min-w-0">
                        <div className="mb-1 flex flex-wrap items-center gap-1.5 sm:mb-0">
                          <span className="inline-flex rounded-lg bg-secondary px-2 py-1 text-xs leading-4 font-bold whitespace-nowrap text-secondary-foreground sm:absolute sm:top-4 sm:left-0 sm:w-12 sm:justify-center sm:border sm:border-brand/20 sm:px-0">
                            Day {day.day}
                          </span>
                          {day.badge && (
                            <span className="inline-flex items-center rounded-full bg-accent px-2.5 py-0.5 font-mono text-[0.62rem] font-extrabold tracking-[0.06em] text-accent-foreground uppercase">
                              {day.badge}
                            </span>
                          )}
                        </div>
                        <h3 className="mt-0.5 font-display text-lg leading-snug font-extrabold text-foreground sm:text-xl">{day.title}</h3>
                        {day.overnight && (
                          <p className="mt-1.5 flex items-start gap-1.5 text-sm leading-snug text-muted-foreground">
                            <OvernightIcon aria-hidden="true" className="mt-0.5 size-3.5 shrink-0 text-brand" />
                            {isDeparture ? "Departure day" : `Overnight in ${day.overnight}`}
                          </p>
                        )}
                      </div>

                      {photo && (
                        <div className="relative col-start-2 row-start-1 aspect-square w-16 self-start overflow-hidden rounded-xl bg-secondary sm:row-span-2 sm:aspect-[4/3] sm:w-24 xl:w-32">
                          <Image
                            src={photo}
                            alt=""
                            fill
                            sizes="(min-width: 1280px) 192px, (min-width: 640px) 144px, 116px"
                            className="object-cover motion-safe:transition-transform motion-safe:duration-500 motion-safe:group-hover:scale-105"
                          />
                        </div>
                      )}

                      <div className={cn("min-w-0 space-y-2", photo && "col-span-2 sm:col-span-1")}>
                        {!!day.options?.length && (
                          <div className="flex flex-wrap gap-2" role="group" aria-label={`Sightseeing options for day ${day.day}`}>
                            {day.options.map((option) => {
                              const chosen = activeOption?.id === option.id;
                              return (
                                <button
                                  key={option.id}
                                  type="button"
                                  aria-pressed={chosen}
                                  onClick={() => onSelectOptionId(option.id)}
                                  className={cn(
                                    "min-h-10 rounded-lg border px-2.5 py-1.5 text-left text-sm font-semibold transition-colors motion-reduce:transition-none",
                                    focusRing,
                                    chosen ? "border-primary bg-primary text-primary-foreground" : "bg-card hover:border-primary/60",
                                  )}
                                >
                                  {option.label.replace(" Sightseeing", "")}
                                </button>
                              );
                            })}
                          </div>
                        )}

                        {!!stops?.length && (
                          <div className="flex items-start gap-1.5">
                            <MapPin aria-hidden="true" className="mt-0.5 size-4 shrink-0 text-brand" />
                            <ul className="flex min-w-0 flex-wrap gap-x-2 gap-y-0.5 text-sm leading-snug text-foreground" role="list" aria-label="Route stops">
                              {stops.map((stop) => {
                                const href = itineraryStopMapLink(packageSlug, stop);
                                return (
                                  <li key={stop} className="flex items-start gap-2 not-first:before:mt-2 not-first:before:size-1 not-first:before:shrink-0 not-first:before:rounded-full not-first:before:bg-brand">
                                    {href ? (
                                      <a
                                        href={href}
                                        target="_blank"
                                        rel="noopener noreferrer"
                                        className={cn("rounded-sm text-brand underline decoration-brand/45 underline-offset-3 hover:decoration-current", focusRing)}
                                      >
                                        {stop}<span className="sr-only"> on Google Maps (opens in a new tab)</span>
                                      </a>
                                    ) : stop}
                                  </li>
                                );
                              })}
                            </ul>
                          </div>
                        )}

                        {!stops?.length && bullets[0] && <p className="text-sm leading-relaxed text-muted-foreground">{bullets[0]}</p>}
                      </div>
                    </div>

                    {!!bullets.length && (
                      <div className="mt-2 border-t border-brand/10 pt-1.5">
                        <button
                          type="button"
                          aria-expanded={isOpen}
                          onClick={() => toggleDay(dayVal)}
                          className={cn(
                            "inline-flex min-h-9 items-center gap-1.5 rounded-lg px-1.5 py-1 text-sm font-semibold text-brand transition-colors hover:bg-secondary",
                            focusRing,
                          )}
                        >
                          <span>{isOpen ? "Hide schedule" : "View schedule"}</span>
                          <span className="sr-only"> for day {day.day}</span>
                          {isOpen ? <ChevronUp aria-hidden="true" className="size-4" /> : <ChevronDown aria-hidden="true" className="size-4" />}
                        </button>
                        {isOpen && (
                          <div className="mt-1.5 border-t border-brand/15 px-1 pt-3 pb-1">
                            <ul className="max-w-[70ch] list-disc space-y-2 pl-5 text-base leading-relaxed text-foreground marker:text-brand">
                              {bullets.map((bullet, bulletIdx) => <li key={bulletIdx}>{bullet}</li>)}
                            </ul>
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                </li>
              );
            })}
          </ol>
        </section>
      )}

      <section id="package-details" className="scroll-mt-24 rounded-2xl border bg-card p-4 sm:rounded-3xl sm:p-6" aria-labelledby="package-details-heading">
        <h2 id="package-details-heading" className="font-display text-xl leading-tight font-extrabold sm:text-2xl">Package details</h2>
        {!!optionalSightseeing?.length && (
          <div className="no-scrollbar -mx-1 mt-3.5 flex snap-x gap-2.5 overflow-x-auto px-1 pb-1 sm:mx-0 sm:mt-4 sm:grid sm:grid-cols-2 sm:gap-3 sm:overflow-visible sm:px-0 sm:pb-0">
            {optionalSightseeing.map((item) => (
              <div key={item.title} className="w-[74vw] max-w-[270px] shrink-0 snap-start rounded-xl bg-accent px-3.5 py-3 text-xs leading-relaxed text-accent-foreground sm:w-auto sm:max-w-none sm:px-4 sm:text-sm">
                <p className="font-semibold">Optional: {item.title}</p>
                <p className="mt-1">{item.note}</p>
              </div>
            ))}
          </div>
        )}
        <Accordion multiple defaultValue={["full-inclusions"]} className="mt-4 border-t pt-1">
          <AccordionItem value="full-inclusions">
            <AccordionTrigger className={triggerStyle}>
              <span className="flex items-center gap-2"><Check aria-hidden="true" className="size-4 shrink-0 text-brand" /> Inclusions &amp; exclusions</span>
            </AccordionTrigger>
            <AccordionContent className="px-2 pb-4">
              <div className="grid gap-5 text-sm leading-relaxed sm:grid-cols-2">
                <div>
                  <p className="font-semibold">Included ({plan.inclusions.length})</p>
                  <ul className="mt-2 space-y-2">
                    {plan.inclusions.map((item, index) => (
                      <li key={index} className="flex items-start gap-2"><Check aria-hidden="true" className="mt-0.5 size-4 shrink-0 text-brand" />{item}</li>
                    ))}
                  </ul>
                </div>
                <div>
                  <p className="font-semibold">Not included ({plan.exclusions.length})</p>
                  <ul className="mt-2 space-y-2">
                    {plan.exclusions.map((item, index) => (
                      <li key={index} className="flex items-start gap-2"><X aria-hidden="true" className="mt-0.5 size-4 shrink-0 text-muted-foreground" />{item}</li>
                    ))}
                  </ul>
                </div>
              </div>
            </AccordionContent>
          </AccordionItem>

          {!!priceNotes?.length && (
            <AccordionItem value="price-notes">
              <AccordionTrigger className={triggerStyle}>
                <span className="flex items-center gap-2"><Info aria-hidden="true" className="size-4 shrink-0 text-brand" /> Pricing notes</span>
              </AccordionTrigger>
              <AccordionContent className="px-2 pb-4">
                <ul className="list-disc space-y-2 pl-4 text-sm leading-relaxed marker:text-brand">
                  {priceNotes.map((note, index) => <li key={index}>{note}</li>)}
                </ul>
              </AccordionContent>
            </AccordionItem>
          )}

          {mode.terms.length > 0 && (
            <AccordionItem value="terms">
              <AccordionTrigger className={triggerStyle}>
                <span className="flex items-center gap-2"><ShieldCheck aria-hidden="true" className="size-4 shrink-0 text-brand" /> Terms &amp; conditions</span>
              </AccordionTrigger>
              <AccordionContent className="px-2 pb-4">
                <ol className="list-decimal space-y-2 pl-5 text-sm leading-relaxed marker:font-semibold marker:text-brand">
                  {mode.terms.map((term, index) => <li key={index}>{term}</li>)}
                </ol>
              </AccordionContent>
            </AccordionItem>
          )}
        </Accordion>
      </section>
    </div>
  );
}

function PlanRateMatrix({
  modes,
  activeModeId,
  activePlanIndex,
  onSelect,
}: {
  modes: PackageMode[];
  activeModeId: string;
  activePlanIndex: number;
  onSelect: (modeId: string, planIndex: number) => void;
}) {
  const columns = modes[0]?.plans ?? [];
  if (!columns.length) return null;

  return (
    <section className="rounded-2xl border bg-card p-4 sm:rounded-3xl sm:p-6" aria-labelledby="compare-rates-heading">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h2 id="compare-rates-heading" className="flex items-center gap-2 font-display text-lg leading-tight font-extrabold sm:text-2xl">
          <Table2 aria-hidden="true" className="size-4 text-brand sm:size-5" />
          Compare all plans &amp; rates
        </h2>
        <p className="text-xs font-medium text-muted-foreground">Tap any rate to switch</p>
      </div>

      <div className="no-scrollbar mt-3 overflow-x-auto sm:mt-4">
        <table className="w-full min-w-[380px] border-separate border-spacing-1 text-left text-xs sm:min-w-[440px] sm:border-spacing-1.5 sm:text-sm">
          <thead>
            <tr>
              <th className="sticky left-0 z-10 bg-card px-2 py-1 font-mono text-[0.6rem] font-extrabold tracking-[0.12em] text-muted-foreground uppercase sm:text-[0.65rem]">
                Option
              </th>
              {columns.map((col) => (
                <th key={col.tabLabel ?? col.durationLabel} className="px-1.5 py-1 text-center font-mono text-[0.6rem] font-extrabold tracking-[0.1em] text-muted-foreground uppercase sm:px-2 sm:text-[0.65rem]">
                  {col.tabLabel ?? `${col.nights}N/${col.days}D`}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {modes.map((item) => {
              const Icon = vehicleIcons[item.vehicleKind] ?? Car;
              return (
                <tr key={item.id}>
                  <td className="sticky left-0 z-10 rounded-xl bg-background px-2.5 py-2 shadow-[4px_0_8px_-6px_rgba(0,0,0,0.18)] sm:px-3 sm:py-2.5 sm:shadow-none">
                    <span className="flex items-center gap-1.5 font-semibold whitespace-nowrap text-foreground sm:gap-2">
                      <Icon aria-hidden="true" className="size-3.5 shrink-0 text-brand sm:size-4" />
                      <span>{item.shortLabel}</span>
                    </span>
                  </td>
                  {item.plans.map((p, idx) => {
                    const isSelected = item.id === activeModeId && idx === activePlanIndex;
                    return (
                      <td key={p.tabLabel ?? p.durationLabel} className="p-0">
                        <button
                          type="button"
                          aria-pressed={isSelected}
                          onClick={() => onSelect(item.id, idx)}
                          className={cn(
                            "flex w-full flex-col items-center justify-center rounded-xl border px-2 py-1.5 text-center transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring sm:px-2.5 sm:py-2",
                            isSelected
                              ? "border-primary bg-primary text-primary-foreground shadow-xs"
                              : "bg-background hover:border-primary/60 hover:bg-secondary/60",
                          )}
                        >
                          <span className="font-display text-sm font-extrabold tabular-nums sm:text-base">
                            {formatINR(p.pricePerPerson)}
                          </span>
                          <span className={cn("text-[0.6rem] font-medium sm:text-[0.65rem]", isSelected ? "text-primary-foreground/85" : "text-muted-foreground")}>
                            / person
                          </span>
                        </button>
                      </td>
                    );
                  })}
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </section>
  );
}
