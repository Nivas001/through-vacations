"use client";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { ArrowUpRight, CalendarDays, MessageCircle, Minus, Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { LinkButton } from "@/components/brand/link-button";
import { estimate, isTooSoon } from "@/lib/pricing";
import { toast } from "sonner";
import { formatINR, whatsappLink } from "@/lib/site";
import { shownPrice } from "@/lib/data/packages";
import type { TravelPackage, TravellerType } from "@/lib/types";
import type { ActiveTierSelection } from "@/components/packages/tiered-package-explorer";
import { cn } from "@/lib/utils";

const TRAVELLER_TYPES: TravellerType[] = ["Solo", "Couples", "Family", "Group"];

export function BookingWidget({ pkg, activeTier }: { pkg: TravelPackage; activeTier?: ActiveTierSelection }) {
  const router = useRouter();
  const preset = activeTier?.plan.travellerPreset ?? activeTier?.mode.travellerPreset;
  const [travellerType, setTravellerType] = useState<TravellerType>(
    preset?.type ?? (pkg.styles.includes("Honeymoon") || pkg.styles.includes("Couples") ? "Couples" : "Family"),
  );
  const [date, setDate] = useState("");
  const [adults, setAdults] = useState(preset?.adults ?? 2);
  const [children, setChildren] = useState(preset?.children ?? 0);
  const price = activeTier ? activeTier.plan.pricePerPerson : shownPrice(pkg);
  const total = activeTier ? price! * (adults + children) : estimate(pkg, adults, children);

  function pickType(t: TravellerType) {
    setTravellerType(t);
    if (t === "Solo") { setAdults(1); setChildren(0); }
    else if (t === "Couples") { setAdults(2); setChildren(0); }
    else if (t === "Family" && adults < 2) { setAdults(2); }
    else if (t === "Group" && adults < 4) { setAdults(4); }
  }

  function reserve() {
    if (date && isTooSoon(date)) return toast.error("Please choose a start date at least 3 days from today");
    const p = new URLSearchParams({
      type: travellerType,
      adults: String(adults),
      children: String(children),
    });
    if (date) p.set("date", date);
    if (activeTier) {
      p.set("mode", activeTier.mode.id);
      p.set("nights", String(activeTier.plan.nights));
      if (activeTier.plan.tabLabel) p.set("tier", activeTier.plan.tabLabel);
      if (activeTier.optionId) p.set("option", activeTier.optionId);
    }
    router.push(`/book/${pkg.slug}?${p}`);
  }

  return (
    <section aria-labelledby="package-booking">
      <h2 id="package-booking" className="font-display text-2xl leading-tight font-extrabold">Book this trip</h2>
      {activeTier?.optionLabel && (
        <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{activeTier.optionLabel}</p>
      )}
      {!activeTier && (
        <>
          {price ? (
            <p className="mt-3 tabular-nums">
              <span className="text-sm font-medium text-muted-foreground">From </span>
              <span className="font-display text-4xl font-extrabold">{formatINR(price)}</span>
              <span className="text-sm font-medium text-muted-foreground"> / person</span>
            </p>
          ) : (
            <p className="mt-2 text-lg font-semibold">Quote on request</p>
          )}
          <p className="mt-1 text-sm leading-relaxed text-muted-foreground">{pkg.priceNote}</p>
        </>
      )}

      {/* Traveller type: Solo / Couples / Family / Group */}
      <div className="mt-5">
        <span id="package-traveller-type" className="mb-2 block text-sm font-semibold">
          Travelling as
        </span>
        <div className="grid grid-cols-2 gap-1.5 min-[390px]:grid-cols-4" role="group" aria-labelledby="package-traveller-type">
          {TRAVELLER_TYPES.map((t) => (
            <button
              key={t}
              type="button"
              aria-pressed={travellerType === t}
              onClick={() => pickType(t)}
              className={cn(
                "min-h-10 rounded-xl border text-sm font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring",
                travellerType === t ? "border-primary bg-primary text-primary-foreground" : "bg-background hover:border-primary/50",
              )}
            >
              {t}
            </button>
          ))}
        </div>
      </div>

      <div className="mt-4 space-y-3">
        <label className="block">
          <span className="mb-1.5 flex items-center gap-1.5 text-sm font-semibold">
            <CalendarDays aria-hidden="true" className="size-4 text-brand" /> Preferred start date
          </span>
          <input
            type="date"
            value={date}
            onChange={(e) => setDate(e.target.value)}
            className="h-11 w-full rounded-xl border bg-background px-3 text-sm"
          />
        </label>
        <Counter label="Adults" sub="12+ years" value={adults} min={1} max={30} onChange={setAdults} />
        <Counter label="Children" sub="Under 12" value={children} min={0} max={20} onChange={setChildren} />
      </div>

      {total && (
        <div className="mt-5 flex flex-wrap items-center justify-between gap-x-2 rounded-xl bg-secondary px-4 py-3 text-sm tabular-nums">
          <span className="font-medium text-secondary-foreground">Indicative total</span>
          <span className="font-display text-2xl font-extrabold text-secondary-foreground tabular-nums">{formatINR(total)}</span>
        </div>
      )}

      <Button onClick={reserve} size="lg" className="mt-5 h-12 w-full rounded-full text-base">
        Book seats for this tour <ArrowUpRight />
      </Button>
      <LinkButton
        href={`/plan?trip=${pkg.slug}`}
        variant="outline"
        size="lg"
        className="mt-2.5 h-11 w-full rounded-full text-sm"
      >
        Customise itinerary
      </LinkButton>
      <a
        href={whatsappLink(`Hi Through Vacations! I'm interested in the ${pkg.title} tour (${[activeTier?.mode.shortLabel, activeTier?.plan.tabLabel, activeTier?.plan.durationLabel ?? pkg.durationLabel, activeTier?.optionLabel].filter(Boolean).join(" · ")}) for ${travellerType} (${adults} adults${children ? `, ${children} children` : ""}).`)}
        target="_blank"
        rel="noreferrer"
        className="mt-4 inline-flex w-full items-center justify-center gap-1.5 text-sm font-bold text-brand underline-offset-4 hover:underline"
      >
        <MessageCircle className="size-4" /> Ask a planner on WhatsApp
      </a>
      <p className="mt-3 text-center text-sm leading-relaxed text-muted-foreground">
        We confirm your trip details and payment over WhatsApp. You can follow your booking in your profile.
      </p>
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
