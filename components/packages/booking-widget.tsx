"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import {
  ArrowRight, BedDouble, CalendarDays, Car, ChevronDown, Clock3, Info, MessageCircle,
  Minus, Plus, SlidersHorizontal, Ticket, UsersRound, type LucideIcon,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Popover, PopoverContent, PopoverTitle, PopoverTrigger } from "@/components/ui/popover";
import { LinkButton } from "@/components/brand/link-button";
import { CustomInquiryCard } from "./custom-inquiry-card";
import { isTooSoon } from "@/lib/pricing";
import { formatINR, whatsappLink } from "@/lib/site";
import { shownPrice } from "@/lib/data/packages";
import { useHydrated } from "@/lib/data/store";
import { indiaDate } from "@/lib/travel/types";
import type { PackageMode, TravelPackage, TravellerType } from "@/lib/types";
import type { ActiveTierSelection } from "./tiered-package-explorer";
import { cn } from "@/lib/utils";

const TRAVELLER_TYPES: TravellerType[] = ["Solo", "Couples", "Family", "Group"];
const GROUP_MODES = ["couple", "solo", "family", "friends", "group"];

type BookingProps = {
  pkg: TravelPackage;
  modes: PackageMode[];
  activeTier?: ActiveTierSelection;
  planIndex: number;
  onSelectMode: (id: string) => void;
  onSelectPlanIndex: (index: number) => void;
};

function PassSelect({ label, icon: Icon, choices, index, onSelect }: {
  label: string;
  icon: LucideIcon;
  choices: string[];
  index: number;
  onSelect: (index: number) => void;
}) {
  return (
    <label className="pass-field">
      {label}
      <span className="pass-control">
        <Icon aria-hidden />
        {choices.length === 1 ? <span>{choices[0]}</span> : (
          <>
            <select value={index} aria-label={label} onChange={(e) => onSelect(Number(e.target.value))}>
              {choices.map((choice, i) => <option key={i} value={i}>{choice}</option>)}
            </select>
            <ChevronDown aria-hidden />
          </>
        )}
      </span>
    </label>
  );
}

export function BookingWidget({ pkg, activeTier, modes, planIndex, onSelectMode, onSelectPlanIndex }: BookingProps) {
  const router = useRouter();
  const hydrated = useHydrated();
  const [date, setDate] = useState("");
  const [editing, setEditing] = useState(false);
  const mode = activeTier?.mode;
  const plan = activeTier?.plan;
  const minPax = plan?.minPax ?? 1;
  const preset = plan?.travellerPreset ?? mode?.travellerPreset;
  const initialType: TravellerType = preset?.type ?? (pkg.styles.includes("Honeymoon") || pkg.styles.includes("Couples") ? "Couples" : "Family");
  const defaults = { type: initialType, adults: preset?.adults ?? Math.max(2, minPax), children: preset?.children ?? 0 };
  // An occupancy change from either the pass or the rate matrix sets a new party.
  // Date and manual counts survive switches between equivalent plans.
  const presetKey = `${defaults.type}-${defaults.adults}-${defaults.children}-${minPax}`;
  const [party, setParty] = useState({ ...defaults, presetKey });
  if (party.presetKey !== presetKey) setParty({ ...defaults, presetKey });

  const { type, adults, children } = party;
  const count = adults + children;
  const expired = hydrated && pkg.validUntil && pkg.validUntil < indiaDate();
  const price = expired ? null : plan?.pricePerPerson ?? shownPrice(pkg);
  const total = price ? price * count : null;
  const dateError = date && isTooSoon(date);
  const groupModes = modes.length > 1 && modes.every((m) => GROUP_MODES.includes(m.vehicleKind));
  const groupPlan = mode?.plans.some((p) => p.tabLabel);
  const description = [mode?.shortLabel, plan?.tabLabel, plan?.durationLabel ?? pkg.durationLabel, activeTier?.optionLabel].filter(Boolean).join(" · ");
  const guests = `${adults} adult${adults === 1 ? "" : "s"}${children ? `, ${children} ${children === 1 ? "child" : "children"}` : ""}`;
  const modeLabel = pkg.modeSelectorLabel?.replace(/^Choose (.)/, (_, first: string) => first.toUpperCase()) || "Package";
  const ModeIcon = groupModes ? UsersRound : /hotel|stay/i.test(modeLabel) ? BedDouble : Car;

  function pickType(next: TravellerType) {
    if (next === "Solo") setParty({ presetKey, type: next, adults: 1, children: 0 });
    else if (next === "Couples") setParty({ presetKey, type: next, adults: 2, children: 0 });
    else setParty({ ...party, type: next, adults: Math.max(adults, next === "Group" ? 4 : 2) });
  }

  function reserve() {
    if (dateError || count < minPax) return;
    const params = new URLSearchParams({ type, adults: String(adults), children: String(children) });
    if (date) params.set("date", date);
    if (activeTier) {
      params.set("mode", activeTier.mode.id);
      params.set("nights", String(activeTier.plan.nights));
      if (activeTier.plan.tabLabel) params.set("tier", activeTier.plan.tabLabel);
      if (activeTier.optionId) params.set("option", activeTier.optionId);
    }
    router.push(`/book/${pkg.slug}?${params}`);
  }

  return (
    <section aria-labelledby="package-booking" className="trip-pass">
      <h2 id="package-booking" className="flex items-center gap-2.5 font-display text-2xl leading-tight font-extrabold">
        <Ticket aria-hidden className="size-6 -rotate-12 text-[#ffd35c]" /> Your trip pass
      </h2>
      <div className="mt-4 flex flex-wrap items-baseline gap-x-2">
        <span className="font-display text-[2.125rem] leading-tight font-extrabold tabular-nums">
          {price ? formatINR(price) : "Custom quote"}
        </span>
        {price && <span className="text-sm text-blue-100">per person</span>}
        <Popover>
          <PopoverTrigger aria-label="View package and pricing details" className="ml-auto grid size-10 place-items-center self-center rounded-full text-blue-100 hover:bg-white/10">
            <Info aria-hidden className="size-4" />
          </PopoverTrigger>
          <PopoverContent align="end" data-lenis-prevent className="max-h-[70dvh] max-w-[90vw] overflow-auto p-4">
            <PopoverTitle>{plan?.upgradeBadge || pkg.title}</PopoverTitle>
            {mode?.idealFor && <p>{mode.idealFor}</p>}
            <p>{expired ? "Ask a planner for updated rates." : plan?.priceBasis ?? pkg.priceNote}</p>
          </PopoverContent>
        </Popover>
      </div>

      <PassSelect
        icon={groupPlan ? UsersRound : Clock3}
        label={pkg.planSelectorLabel || (groupPlan ? "Traveller group" : "Duration")}
        choices={mode?.plans.map((p) => p.tabLabel ? `${p.tabLabel} · ${p.durationLabel}` : p.durationLabel.toLowerCase()) ?? [pkg.durationLabel]}
        index={planIndex}
        onSelect={onSelectPlanIndex}
      />
      {mode && (
        <PassSelect
          icon={ModeIcon}
          label={modeLabel}
          choices={modes.map((m) => m.shortLabel)}
          index={modes.indexOf(mode)}
          onSelect={(i) => onSelectMode(modes[i].id)}
        />
      )}
      {activeTier?.optionLabel && <p className="mt-2 text-sm text-blue-100">{activeTier.optionLabel}</p>}

      <label className="pass-field">
        Start date
        <span className="pass-control pass-date">
          <CalendarDays aria-hidden />
          {!date && <span aria-hidden>Choose a date</span>}
          <input
            type="date"
            aria-label="Start date"
            value={date}
            aria-invalid={!!dateError}
            aria-describedby={dateError ? "pass-date-error" : undefined}
            onChange={(e) => setDate(e.target.value)}
          />
          <ChevronDown aria-hidden />
        </span>
      </label>
      {dateError && <p role="alert" id="pass-date-error" className="mt-1.5 text-sm text-amber-200">Choose a date at least 3 days from today.</p>}

      <div className="pass-field">
        <span id="pass-travellers">Travellers</span>
        <Popover open={editing} onOpenChange={setEditing}>
          <PopoverTrigger className="pass-control" aria-labelledby="pass-travellers pass-party">
            <UsersRound aria-hidden />
            <span id="pass-party">{guests} · {type}</span>
            <ChevronDown aria-hidden />
          </PopoverTrigger>
          <PopoverContent data-lenis-prevent className="max-h-[min(80dvh,var(--available-height))] w-[min(21rem,calc(100vw-2rem))] overflow-auto rounded-2xl p-4">
            <PopoverTitle className="text-base font-bold">Travellers</PopoverTitle>
            {groupModes || groupPlan ? (
              <p className="text-muted-foreground">Choose a different group in the trip pass to change your rate.</p>
            ) : (
              <div role="group" aria-label="Travelling as" className="grid grid-cols-2 gap-1.5 min-[375px]:grid-cols-4">
                {TRAVELLER_TYPES.map((t) => (
                  <button
                    key={t}
                    type="button"
                    aria-pressed={type === t}
                    disabled={(t === "Solo" && minPax > 1) || (t === "Couples" && minPax > 2)}
                    onClick={() => pickType(t)}
                    className={cn("min-h-11 rounded-lg border text-xs font-semibold disabled:opacity-40", type === t && "border-primary bg-primary text-primary-foreground")}
                  >{t}</button>
                ))}
              </div>
            )}
            <Counter label="Adults" sub="12+ years" value={adults} min={1} max={30} onChange={(value) => setParty({ ...party, adults: value })} />
            <Counter label="Children" sub="Under 12" value={children} min={0} max={20} onChange={(value) => setParty({ ...party, children: value })} />
            {minPax > 1 && <p className="text-xs text-muted-foreground">Minimum {minPax} travellers for this plan.</p>}
            <Button type="button" className="h-11" onClick={() => setEditing(false)}>Done</Button>
          </PopoverContent>
        </Popover>
      </div>
      <div className="pass-tear" aria-hidden />
      <div className="flex flex-wrap items-center justify-between gap-2" aria-live="polite" aria-atomic="true">
        <div>
          <p className="text-sm font-semibold">{total ? "Estimated total" : "Price on request"}</p>
          <p className="mt-0.5 text-[0.8125rem] text-blue-100">
            {price ? `${formatINR(price)} × ${count} traveller${count === 1 ? "" : "s"}` : guests}
          </p>
        </div>
        {total && <strong className="font-display text-[1.75rem] leading-tight font-extrabold tabular-nums">{formatINR(total)}</strong>}
      </div>
      {count < minPax && <p role="alert" className="mt-2 text-sm text-amber-200">This plan requires at least {minPax} travellers. Update your group or choose another plan.</p>}
      <button className="pass-review" type="button" disabled={!!dateError || count < minPax} onClick={reserve}>
        {price ? "Review trip" : "Request a quote"} <ArrowRight aria-hidden className="size-5" />
      </button>
      <p className="mt-3 text-center text-xs leading-relaxed text-blue-100">Final price and availability confirmed on WhatsApp.</p>
      <div className="mt-2 flex flex-wrap items-center justify-evenly gap-x-3 text-[0.8125rem] font-semibold">
        <Dialog>
          <DialogTrigger className="inline-flex min-h-11 items-center gap-1.5 hover:underline">
            <SlidersHorizontal aria-hidden className="size-4" /> Customise
          </DialogTrigger>
          <DialogContent data-lenis-prevent className="max-h-[85dvh] overflow-y-auto sm:max-w-md">
            <DialogTitle className="sr-only">Customise your trip</DialogTitle>
            <CustomInquiryCard
              destinationTitle={pkg.title}
              region={pkg.region}
              modeLabel={mode?.label}
              durationLabel={plan?.durationLabel ?? pkg.durationLabel}
              optionLabel={activeTier?.optionLabel}
              startingPrice={price}
            />
            <LinkButton href={`/plan?trip=${pkg.slug}`} variant="outline" className="h-11">Customise itinerary</LinkButton>
          </DialogContent>
        </Dialog>
        <a
          href={whatsappLink(`Hi Through Vacations! I'm interested in the ${pkg.title} tour (${description}) for ${type} (${guests})${date ? ` starting ${date}` : ""}.`)}
          target="_blank" rel="noreferrer"
          className="inline-flex min-h-11 items-center gap-1.5 hover:underline"
        >
          <MessageCircle aria-hidden className="size-4" /> Ask a planner
        </a>
      </div>
    </section>
  );
}

export function Counter({
  label, sub, value, min, max, onChange,
}: { label: string; sub: string; value: number; min: number; max: number; onChange: (n: number) => void }) {
  return (
    <div className="flex items-center justify-between rounded-xl border px-3 py-2">
      <div>
        <p className="text-sm font-medium">{label}</p>
        <p className="text-xs text-muted-foreground">{sub}</p>
      </div>
      <div className="flex items-center gap-3">
        <Button type="button" variant="outline" size="icon-sm" className="rounded-full" aria-label={`Fewer ${label.toLowerCase()}`} disabled={value <= min} onClick={() => onChange(value - 1)}>
          <Minus />
        </Button>
        <span className="w-6 text-center text-sm font-medium tabular-nums" aria-live="polite">{value}</span>
        <Button type="button" variant="outline" size="icon-sm" className="rounded-full" aria-label={`More ${label.toLowerCase()}`} disabled={value >= max} onClick={() => onChange(value + 1)}>
          <Plus />
        </Button>
      </div>
    </div>
  );
}
