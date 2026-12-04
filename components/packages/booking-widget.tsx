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
  const [travellerType, setTravellerType] = useState<TravellerType>(
    pkg.styles.includes("Honeymoon") || pkg.styles.includes("Couples") ? "Couples" : "Family",
  );
  const [date, setDate] = useState("");
  const [adults, setAdults] = useState(2);
  const [children, setChildren] = useState(0);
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
      if (activeTier.optionId) p.set("option", activeTier.optionId);
    }
    router.push(`/book/${pkg.slug}?${p}`);
  }

  return (
    <div className="rounded-3xl border bg-card p-6 shadow-xl shadow-brand/5">
      {activeTier && (
        <div className="mb-4 rounded-2xl bg-secondary/75 px-3.5 py-2.5 text-xs">
          <p className="font-mono text-[0.6rem] font-extrabold tracking-[0.16em] text-brand uppercase">Selected Plan</p>
          <p className="mt-0.5 font-bold text-foreground">
            {activeTier.mode.shortLabel} · {activeTier.plan.durationLabel}
          </p>
          {activeTier.optionLabel && (
            <p className="mt-0.5 text-[0.7rem] text-muted-foreground">{activeTier.optionLabel}</p>
          )}
        </div>
      )}
      <div className="flex items-baseline justify-between">
        {price ? (
          <p className="tabular-nums">
            <span className="font-mono text-[0.68rem] tracking-[0.16em] text-muted-foreground uppercase">From </span>
            <span className="font-display text-4xl font-extrabold tabular-nums">{formatINR(price)}</span>
            <span className="text-sm font-medium text-muted-foreground"> /person</span>
          </p>
        ) : (
          <p className="font-display text-3xl font-extrabold">Quote on request</p>
        )}
      </div>
      <p className="mt-1 text-xs text-muted-foreground">
        {activeTier ? `${activeTier.plan.priceBasis} · ${activeTier.mode.pickupDrop}` : pkg.priceNote}
      </p>

      {/* Traveller type: Solo / Couples / Family / Group */}
      <div className="mt-5">
        <span className="mb-2 block text-xs font-semibold tracking-[0.16em] text-muted-foreground uppercase">
          Travelling as
        </span>
        <div className="grid grid-cols-4 gap-1.5">
          {TRAVELLER_TYPES.map((t) => (
            <button
              key={t}
              type="button"
              aria-pressed={travellerType === t}
              onClick={() => pickType(t)}
              className={cn(
                "h-9 rounded-xl border text-xs font-bold transition",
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
          <span className="mb-1.5 flex items-center gap-1.5 text-xs font-semibold tracking-[0.16em] text-muted-foreground uppercase">
            <CalendarDays className="size-3.5" /> Preferred start date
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
        <div className="mt-5 flex items-center justify-between rounded-xl bg-secondary px-4 py-3 text-sm tabular-nums">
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
        href={whatsappLink(`Hi Through Vacations! I'm interested in the ${pkg.title} tour (${pkg.durationLabel}) for ${travellerType} (${adults} adults${children ? `, ${children} children` : ""}).`)}
        target="_blank"
        rel="noreferrer"
        className="mt-4 inline-flex w-full items-center justify-center gap-1.5 text-sm font-bold text-brand underline-offset-4 hover:underline"
      >
        <MessageCircle className="size-4" /> Ask a planner on WhatsApp
      </a>
      <p className="mt-3 text-center text-xs text-muted-foreground">
        No online payment now. We confirm details &amp; payment over WhatsApp, then show everything live in your Profile.
      </p>
    </div>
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
