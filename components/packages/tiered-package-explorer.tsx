"use client";

import Image from "next/image";
import type { CSSProperties } from "react";
import {
  ArrowDown, BedDouble, Bike, CalendarDays, Car, Check, Flag, Info, MapPin, ShieldCheck, Utensils, X,
} from "lucide-react";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import { ImmersiveItinerary } from "@/components/packages/immersive/immersive-itinerary";
import { getImmersiveRoute } from "@/lib/data/immersive-itineraries";
import { itineraryStopMapLink } from "@/lib/data/itinerary-maps";
import { formatINR } from "@/lib/site";
import type { PackageDurationPlan, PackageMode } from "@/lib/types";
import { cn } from "@/lib/utils";

export type ActiveTierSelection = {
  mode: PackageMode;
  plan: PackageDurationPlan;
  optionId: string;
  optionLabel?: string;
};

const vehicleIcons = { scooter: Bike, car: Car, "transfer-car": Car } as const;
const focusRing = "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring";
const triggerStyle = "min-h-11 items-center gap-3 px-2 py-2.5 text-left text-sm font-semibold hover:bg-secondary/60 hover:no-underline motion-reduce:transition-none";
const immersivePreviewEnabled = false;

export function PackageOverview({ mode, plan }: {
  mode: PackageMode;
  plan: PackageDurationPlan;
}) {
  const ModeIcon = vehicleIcons[mode.vehicleKind];
  const facts = [
    { Icon: BedDouble, label: "Accommodation", value: `${plan.nights} ${plan.nights === 1 ? "night" : "nights"} at a hotel` },
    { Icon: Utensils, label: "Meals", value: `${plan.nights} ${plan.nights === 1 ? "breakfast" : "breakfasts"}` },
    { Icon: ModeIcon, label: "Transport", value: mode.vehicleKind === "scooter" ? "Self-ride scooter" : "Private car" },
    { Icon: MapPin, label: "Pickup & drop-off", value: mode.pickupDrop },
  ];

  return (
    <section className="min-w-0 rounded-3xl border bg-card p-5 sm:p-7 lg:col-start-1 lg:row-start-1" aria-labelledby="package-overview">
      <h2 id="package-overview" className="font-display text-3xl leading-tight font-extrabold sm:text-4xl">
        Included at a Glance
      </h2>
      {plan.summary && <p className="mt-3 max-w-[60ch] text-base leading-relaxed text-muted-foreground">{plan.summary}</p>}
      <dl className="mt-6 grid gap-px overflow-hidden rounded-2xl border bg-border sm:grid-cols-2">
        {facts.map(({ Icon, label, value }) => (
          <div key={label} className="flex min-w-0 items-start gap-3 bg-background px-3.5 py-4 sm:px-4">
            <Icon aria-hidden="true" className="mt-0.5 size-5 shrink-0 text-brand" />
            <div className="min-w-0">
              <dt className="text-sm font-semibold">{label}</dt>
              <dd className="mt-1 text-sm leading-snug text-muted-foreground wrap-break-word">{value}</dd>
            </div>
          </div>
        ))}
      </dl>
      <a href="#package-details" className={cn("mt-5 inline-flex min-h-10 items-center gap-2 rounded-sm text-sm font-semibold text-brand underline-offset-4 hover:underline", focusRing)}>
        View all inclusions and terms <ArrowDown aria-hidden="true" className="size-4" />
      </a>
    </section>
  );
}

export function PackagePlanPicker({ modes, mode, planIndex, onSelectMode, onSelectPlanIndex }: {
  modes: PackageMode[];
  mode: PackageMode;
  planIndex: number;
  onSelectMode: (id: string) => void;
  onSelectPlanIndex: (index: number) => void;
}) {
  const plan = mode.plans[planIndex];
  const canSelectDuration = mode.plans.length > 1;
  const progress = canSelectDuration ? planIndex / (mode.plans.length - 1) : 1;

  return (
    <section aria-labelledby="package-plan">
      <div className="flex items-center gap-3">
        <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-secondary text-brand">
          <CalendarDays aria-hidden="true" className="size-5" />
        </span>
        <h2 id="package-plan" className="font-display text-2xl leading-tight font-extrabold">Choose your trip</h2>
      </div>

      <div className="mt-5">
        <p id="package-mode-label" className="mb-2 text-sm font-semibold">Transport &amp; pickup</p>
        <div className="flex flex-wrap gap-2" role="group" aria-labelledby="package-mode-label">
          {modes.map((item) => {
            const active = item.id === mode.id;
            const Icon = vehicleIcons[item.vehicleKind];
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
      </div>

      <div className="mt-5 border-t pt-4">
        <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
          {canSelectDuration ? (
            <label htmlFor="package-duration" className="text-sm font-semibold">Trip duration</label>
          ) : (
            <span className="text-sm font-semibold">Trip duration</span>
          )}
          <span className="text-sm font-semibold text-brand">{plan.durationLabel}</span>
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
              aria-valuetext={plan.durationLabel}
              onChange={(event) => onSelectPlanIndex(Number(event.target.value))}
              className="package-duration-range mt-0.5 w-full"
              style={{ "--package-duration-progress": `${progress * 100}%` } as CSSProperties}
            />
            <div className="flex flex-wrap gap-1.5" role="group" aria-label="Duration options">
              {mode.plans.map((option, index) => (
                <button
                  key={option.durationLabel}
                  type="button"
                  aria-label={`${option.durationLabel}, ${formatINR(option.pricePerPerson)} per person`}
                  aria-pressed={index === planIndex}
                  onClick={() => onSelectPlanIndex(index)}
                  className={cn(
                    "min-h-10 flex-1 rounded-xl border px-2 py-1.5 text-center text-sm font-semibold whitespace-nowrap transition-colors motion-reduce:transition-none",
                    focusRing,
                    index === planIndex ? "border-primary bg-primary text-primary-foreground" : "text-muted-foreground hover:border-primary/60 hover:bg-background hover:text-foreground",
                  )}
                >
                  <span className="block">{option.days} days</span>
                  <span className="block text-xs font-medium tabular-nums">{formatINR(option.pricePerPerson)}</span>
                </button>
              ))}
            </div>
          </>
        )}
      </div>

      <div className="mt-4 flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1 border-t pt-4">
        <p className="font-display text-2xl leading-none font-extrabold text-brand tabular-nums">
          {formatINR(plan.pricePerPerson)} <span className="font-sans text-sm font-medium text-muted-foreground">/ person</span>
        </p>
        {!!plan.itinerary.length && (
          <a href="#package-route" className={cn("inline-flex items-center gap-1 rounded-sm text-sm font-semibold text-brand underline-offset-4 hover:underline lg:hidden", focusRing)}>
            View itinerary <ArrowDown aria-hidden="true" className="size-3.5" />
          </a>
        )}
        <p className="w-full text-sm leading-snug text-muted-foreground">{plan.priceBasis}</p>
      </div>
    </section>
  );
}

export function TieredPackageExplorer({ mode, plan, photos, packageSlug, selectedOptionId, onSelectOptionId, priceNotes, optionalSightseeing }: {
  mode: PackageMode;
  plan: PackageDurationPlan;
  photos: string[];
  packageSlug: string;
  selectedOptionId: string;
  onSelectOptionId: (id: string) => void;
  priceNotes?: string[];
  optionalSightseeing?: { title: string; note: string }[];
}) {
  const immersiveRoute = immersivePreviewEnabled ? getImmersiveRoute(packageSlug, mode, plan, selectedOptionId) : undefined;

  return (
    <div className="space-y-8">
      {plan.itinerary.length > 0 && (
        <section className="card-lift min-w-0 rounded-3xl border bg-card p-3.5 sm:p-6" aria-labelledby="package-route">
          <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-2 px-1 sm:px-0">
            <h2 id="package-route" className="scroll-mt-24 font-display text-2xl leading-tight font-extrabold sm:text-3xl">Day-by-Day Route</h2>
            <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
              <p className="inline-flex items-center gap-1.5 text-sm font-semibold text-muted-foreground">
                <CalendarDays aria-hidden="true" className="size-4 text-brand" /> {plan.days} days
              </p>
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

              return (
                <li key={day.day} className="relative min-w-0 sm:pl-[3.75rem] sm:before:absolute sm:before:top-6 sm:before:-bottom-8 sm:before:left-6 sm:before:w-px sm:before:bg-brand/25 sm:last:before:hidden">
                  <div className="package-route-card group rounded-2xl border bg-background p-3 sm:px-4">
                    <div className={cn("grid min-w-0 gap-x-3 gap-y-2 sm:gap-x-4", photo && "grid-cols-[minmax(0,1fr)_auto] sm:grid-rows-[max-content_1fr]")}>
                      <div className="min-w-0">
                        <span className="mb-1 inline-flex rounded-lg bg-secondary px-2 py-1 text-xs leading-4 font-bold whitespace-nowrap text-secondary-foreground sm:absolute sm:top-4 sm:left-0 sm:w-12 sm:justify-center sm:border sm:border-brand/20 sm:px-0">
                          Day {day.day}
                        </span>
                        <h3 className="font-display text-lg leading-snug font-extrabold text-foreground sm:text-xl">{day.title}</h3>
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
                      <Accordion className="mt-1.5">
                        <AccordionItem value="schedule">
                          <AccordionTrigger className="min-h-9 flex-none items-center gap-1.5 px-1 py-1.5 text-sm font-semibold text-brand hover:bg-secondary hover:no-underline motion-reduce:transition-none **:data-[slot=accordion-trigger-icon]:ml-0 **:data-[slot=accordion-trigger-icon]:text-brand">
                            <span>
                              <span className="group-aria-expanded/accordion-trigger:hidden">View schedule</span>
                              <span className="hidden group-aria-expanded/accordion-trigger:inline">Hide schedule</span>
                              <span className="sr-only"> for day {day.day}</span>
                            </span>
                          </AccordionTrigger>
                          <AccordionContent className="mt-1 border-t border-brand/15 px-1 pt-3 pb-1">
                            <ul className="max-w-[70ch] list-disc space-y-2 pl-5 text-base leading-relaxed text-foreground marker:text-brand">
                              {bullets.map((bullet, index) => <li key={index}>{bullet}</li>)}
                            </ul>
                          </AccordionContent>
                        </AccordionItem>
                      </Accordion>
                    )}
                  </div>
                </li>
              );
            })}
          </ol>
        </section>
      )}

      <section id="package-details" className="scroll-mt-24 rounded-3xl border bg-card p-5 sm:p-6" aria-labelledby="package-details-heading">
        <h2 id="package-details-heading" className="font-display text-2xl leading-tight font-extrabold">Package details</h2>
        {!!optionalSightseeing?.length && (
          <div className="mt-4 grid gap-3 sm:grid-cols-2">
            {optionalSightseeing.map((item) => (
              <div key={item.title} className="rounded-xl bg-accent px-4 py-3 text-sm leading-relaxed text-accent-foreground">
                <p className="font-semibold">Optional: {item.title}</p>
                <p className="mt-1">{item.note}</p>
              </div>
            ))}
          </div>
        )}
        <Accordion multiple className="mt-4 border-t pt-1">
          <AccordionItem value="full-inclusions">
            <AccordionTrigger className={triggerStyle}>
              <span className="flex items-center gap-2"><Check aria-hidden="true" className="size-4 shrink-0 text-brand" /> Inclusions &amp; exclusions</span>
            </AccordionTrigger>
            <AccordionContent className="px-2 pb-4">
              <div className="grid gap-5 text-sm leading-relaxed sm:grid-cols-2">
                <div>
                  <p className="font-semibold">Included</p>
                  <ul className="mt-2 space-y-2">
                    {plan.inclusions.map((item, index) => (
                      <li key={index} className="flex items-start gap-2"><Check aria-hidden="true" className="mt-0.5 size-4 shrink-0 text-brand" />{item}</li>
                    ))}
                  </ul>
                </div>
                <div>
                  <p className="font-semibold">Not included</p>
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
