"use client";
import { useState } from "react";
import { Copy, ExternalLink, Plus, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { DeleteButton } from "@/components/admin/bookings-table";
import { Block, Chips, CommaInput, F, G, ImagePicker, Lines, MonthPicker, move, nativeSelect, RowTools, toNumber } from "@/components/admin/form";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import { slugify } from "@/lib/data/packages";
import { blankMode, blankPlan, durationText, finishPackage } from "@/lib/travel/package-draft";
import type {
  DayPace, DestinationSignature, ItineraryDay, PackageDayOption, PackageDurationDay, PackageDurationPlan, PackageMode,
  PackageVehicleKind, Region, SignatureVisual, TravelPackage, TravelStyle, TripFacts,
} from "@/lib/types";

const STYLES: TravelStyle[] = ["Solo", "Couples", "Honeymoon", "Family", "Friends", "Group", "Corporate", "Student", "Beach", "Nature", "City", "Culture"];
const PACES: DayPace[] = ["Easy", "Active", "Adventure", "Travel day", "Free"];
const INCLUSIONS = ["Hotel accommodation", "Daily breakfast", "Private AC car", "Driver, fuel, tolls & parking", "WhatsApp support during the trip"];
const VEHICLES: [PackageVehicleKind, string][] = [
  ["car", "Private car"], ["transfer-car", "Transfer car"], ["scooter", "Scooter"], ["bus", "Bus or coach"], ["boat", "Boat"], ["resort", "Resort stay"],
  ["solo", "Solo traveller"], ["couple", "Couple"], ["family", "Family"], ["friends", "Friends"], ["group", "Group"],
];
const ACCENTS: DestinationSignature["accent"][] = ["emerald", "amber", "sky", "rose", "indigo", "teal"];
const TRANSFERS = ["1 – very easy", "2 – easy", "3 – moderate", "4 – long", "5 – very long"];

const patchAt = <T,>(list: T[], i: number, patch: Partial<T>) => list.map((x, k) => (k === i ? { ...x, ...patch } : x));
const without = <T,>(list: T[], i: number) => list.filter((_, k) => k !== i);
const whole = (text: string, min: number, max: number) => Math.min(max, Math.max(min, Math.floor(Number(text)) || 0));

/** A section that can be folded away, for the parts most packages leave alone. */
function Fold({ title, note, open, children }: { title: string; note?: string; open?: boolean; children: React.ReactNode }) {
  return (
    <details open={open} className="group rounded-2xl border">
      <summary className="cursor-pointer rounded-2xl p-4 text-sm font-semibold outline-none focus-visible:ring-3 focus-visible:ring-ring/50">
        {title}{note && <span className="mt-0.5 block pl-4 text-[13px] font-normal text-muted-foreground">{note}</span>}
      </summary>
      <div className="grid gap-4 border-t p-4">{children}</div>
    </details>
  );
}

export function PackageEditor({ pkg, all, isNew, shipped, saving, onSave, onDuplicate, onDelete, onCancel }: {
  pkg: TravelPackage;
  all: TravelPackage[];
  isNew: boolean;
  /** Part of the built-in catalogue: it can be hidden, but not deleted. */
  shipped: boolean;
  saving: boolean;
  onSave: (p: TravelPackage) => void;
  onDuplicate: () => void;
  onDelete: () => void;
  onCancel: () => void;
}) {
  const [v, setV] = useState(pkg);
  const [problem, setProblem] = useState("");
  const set = <K extends keyof TravelPackage>(key: K, value: TravelPackage[K]) => setV((x) => ({ ...x, [key]: value }));
  const modes = v.modes ?? [];
  const facts: TripFacts = v.facts ?? { gateway: "", code: "", fromChennai: "", international: v.region === "International", paperwork: "", nights: [v.nights, v.nights], transfer: 2, bases: [] };
  const setFacts = (patch: Partial<TripFacts>) => set("facts", { ...facts, ...patch });

  /** Keeps the printed duration in step unless the team wrote their own. */
  function setLength(nights: number, days: number) {
    setV((x) => ({ ...x, nights, days, durationLabel: x.durationLabel === durationText(x.nights, x.days) ? durationText(nights, days) : x.durationLabel }));
  }

  function submit(e: React.FormEvent) {
    e.preventDefault();
    const result = finishPackage(v, all, slugify);
    if ("problem" in result) {
      setProblem(result.problem);
      toast.error(result.problem);
      return;
    }
    setProblem("");
    onSave(result.pkg);
  }

  return (
    <form onSubmit={submit} noValidate className="grid gap-5 px-4 pb-8 sm:px-6">
      <SheetHeader className="px-0 pb-0">
        <SheetTitle className="font-display text-2xl font-extrabold">{isNew ? "New package" : pkg.title}</SheetTitle>
        <SheetDescription>
          {isNew ? "Only the title and cover photo are required. Everything you fill in appears on the package page." : (
            <a href={`/packages/${pkg.slug}`} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-brand hover:underline">View on the website <ExternalLink className="size-3" /></a>
          )}
        </SheetDescription>
      </SheetHeader>

      <div className="grid gap-2 sm:grid-cols-3">
        {([["published", "Show on website"], ["featured", "Feature on homepage"], ["isCombo", "Combo tour"]] as const).map(([key, text]) => (
          <label key={key} className="flex items-center justify-between gap-2 rounded-xl bg-muted px-3 py-2.5 text-sm font-medium">
            {text} <Switch checked={Boolean(v[key])} onCheckedChange={(x) => set(key, x)} />
          </label>
        ))}
      </div>

      <Block title="Basics">
        <F label="Title *"><Input value={v.title} maxLength={200} onChange={(e) => set("title", e.target.value)} placeholder="Munnar & Alleppey" /></F>
        <F label="Tagline" hint="one short line on the card"><Input value={v.tagline} maxLength={200} onChange={(e) => set("tagline", e.target.value)} placeholder="Tea hills and a night on the backwaters" /></F>
        <div className="grid gap-4 sm:grid-cols-2">
          <F label="Destination" hint="uses the title if blank">
            <Input list="tv-destinations" value={v.destination} maxLength={200} onChange={(e) => set("destination", e.target.value)} placeholder="Kerala" />
            <datalist id="tv-destinations">{[...new Set(all.map((x) => x.destination))].map((d) => <option key={d} value={d} />)}</datalist>
          </F>
          <F label="Region">
            <select className={nativeSelect} value={v.region} onChange={(e) => set("region", e.target.value as Region)}>
              <option value="India">Domestic (India)</option>
              <option value="International">International</option>
            </select>
          </F>
          <F label="Nights"><Input type="number" min={0} max={59} value={v.nights} onChange={(e) => { const n = whole(e.target.value, 0, 59); setLength(n, n + 1); }} /></F>
          <F label="Days"><Input type="number" min={1} max={60} value={v.days} onChange={(e) => setLength(v.nights, whole(e.target.value, 1, 60))} /></F>
          <F label="Duration text" hint="fills in by itself"><Input value={v.durationLabel} maxLength={200} onChange={(e) => set("durationLabel", e.target.value)} placeholder={durationText(v.nights, v.days)} /></F>
          <F label="Web address" hint={isNew ? "/packages/…" : "fixed, so links keep working"}>
            <Input value={v.slug} readOnly={!isNew} maxLength={100} onChange={(e) => set("slug", e.target.value)} placeholder={slugify(v.title) || "munnar-alleppey"} className="read-only:bg-muted read-only:text-muted-foreground" />
          </F>
        </div>
        <F label="Summary" hint="two or three sentences"><Textarea rows={3} value={v.summary} maxLength={4000} onChange={(e) => set("summary", e.target.value)} /></F>
      </Block>

      <Block title="Photos">
        <ImagePicker required label="Cover photo" value={[v.image]} onChange={(x) => set("image", x[0] ?? "")} />
        <F label="Describe the cover photo" hint="for Google and screen readers"><Input value={v.imageAlt} maxLength={200} onChange={(e) => set("imageAlt", e.target.value)} placeholder="Houseboat on the Kerala backwaters" /></F>
        <ImagePicker multiple label="Gallery" hint="3 or more looks best" value={v.gallery} onChange={(x) => set("gallery", x)} />
      </Block>

      <Block title="Price">
        <div className="grid gap-4 sm:grid-cols-2">
          <F label="Price per person (₹)" hint={modes.length ? "lowest plan price below" : "blank = on request"}>
            <Input inputMode="numeric" disabled={modes.length > 0} value={(modes.length ? Math.min(...modes.flatMap((m) => m.plans.map((p) => p.pricePerPerson)), Infinity) : v.price) || ""} onChange={(e) => set("price", toNumber(e.target.value))} />
          </F>
          <F label="Price valid until" hint="hidden after this date"><Input type="date" value={v.validUntil ?? ""} onChange={(e) => set("validUntil", e.target.value || null)} /></F>
        </div>
        <F label="Price note"><Input value={v.priceNote} onChange={(e) => set("priceNote", e.target.value)} placeholder="Per person on twin sharing" /></F>
        <Lines rows={2} label="More price notes" value={v.priceNotes ?? []} onChange={(x) => set("priceNotes", x)} placeholder="Peak-season dates cost extra" />
      </Block>

      <Block title="Who and when">
        <Chips label="Good for" options={STYLES} value={v.styles} onChange={(x) => set("styles", x)} />
        <MonthPicker value={v.bestMonths} onChange={(x) => set("bestMonths", x)} />
      </Block>

      <Block title="What travellers get">
        <Lines label="Highlights" value={v.highlights} onChange={(x) => set("highlights", x)} placeholder={"Sunset at Radhanagar Beach\nTea estate walk"} />
        <Lines label="Included" value={v.inclusions} onChange={(x) => set("inclusions", x)} />
        <div className="-mt-2 flex flex-wrap gap-1.5">
          {INCLUSIONS.filter((x) => !v.inclusions.includes(x)).map((x) => (
            <button key={x} type="button" onClick={() => set("inclusions", [...v.inclusions.filter((line) => line.trim()), x])} className="inline-flex items-center gap-1 rounded-full border px-2.5 py-1 text-[13px] font-medium transition hover:border-primary/50"><Plus className="size-3" />{x}</button>
          ))}
        </div>
        <Lines rows={3} label="Not included" value={v.exclusions} onChange={(x) => set("exclusions", x)} />
      </Block>

      <Block title="Day by day">
        {modes.length > 0 && <p className="text-sm text-muted-foreground">This package has options, so its page shows the day plan inside each option below. The days here are used for group trips.</p>}
        <StandardDays days={v.itinerary} onChange={(x) => set("itinerary", x)} />
      </Block>

      <Fold open={modes.length > 0} title={`Package options and prices${modes.length ? ` (${modes.length})` : ""}`} note="For packages sold in several ways, such as by car or scooter, or for 2, 3 and 4 nights.">
        {modes.length > 0 && (
          <div className="grid gap-4 sm:grid-cols-2">
            <F label="Option menu name"><Input value={v.modeSelectorLabel ?? ""} maxLength={200} onChange={(e) => set("modeSelectorLabel", e.target.value)} placeholder="Choose package" /></F>
            <F label="Length menu name"><Input value={v.planSelectorLabel ?? ""} maxLength={200} onChange={(e) => set("planSelectorLabel", e.target.value)} placeholder="Duration" /></F>
          </div>
        )}
        {modes.map((mode, i) => (
          <ModeEditor key={mode.id} mode={mode} i={i} n={modes.length} canRemove={!shipped || modes.length > 1}
            onChange={(patch) => set("modes", patchAt(modes, i, patch))} onMove={(a, b) => set("modes", move(modes, a, b))} onRemove={() => set("modes", without(modes, i))} />
        ))}
        <Button type="button" variant="outline" size="sm" className="w-fit" onClick={() => set("modes", [...modes, blankMode(Date.now())])}><Plus /> Add option</Button>
      </Fold>

      <Fold title="Getting there" note="Airport, travel time and paperwork. Used on cards, the trip shaper and the brochure.">
        <div className="grid gap-4 sm:grid-cols-2">
          <F label="Arrive at"><Input value={facts.gateway} maxLength={200} onChange={(e) => setFacts({ gateway: e.target.value })} placeholder="Kochi airport" /></F>
          <F label="Airport or station code"><Input value={facts.code} maxLength={6} onChange={(e) => setFacts({ code: e.target.value.toUpperCase() })} placeholder="COK" /></F>
          <F label="From Chennai"><Input value={facts.fromChennai} maxLength={200} onChange={(e) => setFacts({ fromChennai: e.target.value })} placeholder="About 1 hr 15 min by air" /></F>
          <F label="Journey effort">
            <select className={nativeSelect} value={facts.transfer} onChange={(e) => setFacts({ transfer: Number(e.target.value) as TripFacts["transfer"] })}>
              {TRANSFERS.map((text, i) => <option key={text} value={i + 1}>{text}</option>)}
            </select>
          </F>
          <F label="Shortest sensible stay (nights)"><Input type="number" min={0} max={60} value={facts.nights[0]} onChange={(e) => setFacts({ nights: [whole(e.target.value, 0, 60), facts.nights[1]] })} /></F>
          <F label="Longest usual stay (nights)"><Input type="number" min={0} max={60} value={facts.nights[1]} onChange={(e) => setFacts({ nights: [facts.nights[0], whole(e.target.value, 0, 60)] })} /></F>
        </div>
        <G label="Overnight places" hint="in order, commas between"><CommaInput label="Overnight places" value={facts.bases} onChange={(x) => setFacts({ bases: x })} placeholder="Munnar, Alleppey" /></G>
        <F label="Visa and papers"><Input value={facts.paperwork} onChange={(e) => setFacts({ paperwork: e.target.value })} placeholder="Government photo ID for all adults" /></F>
      </Fold>

      <Fold title={`Optional sightseeing${v.optionalSightseeing?.length ? ` (${v.optionalSightseeing.length})` : ""}`} note="Extras travellers can add, with a short note on cost or timing.">
        <PairList value={v.optionalSightseeing ?? []} onChange={(x) => set("optionalSightseeing", x)} make={() => ({ title: "", note: "" })} fields={[["title", "Place or activity"], ["note", "Note"]]} add="Add sightseeing" />
      </Fold>

      <Fold title="Extra note" note="A seasonal alert, permit tip or offer. Hidden on the website while blank.">
        <F label="Heading"><Input value={v.extraDetailsTitle ?? ""} maxLength={200} onChange={(e) => set("extraDetailsTitle", e.target.value)} placeholder="Good to know" /></F>
        <F label="Note"><Textarea rows={3} value={v.extraDetailsBody ?? ""} maxLength={4000} onChange={(e) => set("extraDetailsBody", e.target.value)} /></F>
      </Fold>

      <Fold title="Destination story" note="The “Only in …” section with local food, places and a planner's tip.">
        <StoryEditor value={v.destinationSignature} shipped={shipped} onChange={(x) => set("destinationSignature", x)} />
      </Fold>

      <F label="Source or Instagram link" hint="optional"><Input type="url" value={v.sourceUrl} onChange={(e) => set("sourceUrl", e.target.value)} placeholder="https://www.instagram.com/p/…" /></F>

      <div className="sticky bottom-0 z-10 -mx-4 grid gap-2 border-t bg-popover px-4 py-3 sm:-mx-6 sm:px-6">
        {problem && <p role="alert" className="text-sm text-destructive">{problem}</p>}
        <div className="flex flex-wrap items-center gap-2">
          <Button type="submit" disabled={saving}>{saving ? "Saving…" : v.published ? "Save and publish" : "Save as hidden"}</Button>
          <Button type="button" variant="outline" disabled={saving} onClick={onCancel}>Cancel</Button>
          {!isNew && <Button type="button" variant="ghost" disabled={saving} className="ml-auto" onClick={onDuplicate}><Copy /> Duplicate</Button>}
        </div>
      </div>
      {!isNew && (shipped
        ? <p className="text-[13px] text-muted-foreground">This package is part of the original catalogue, so it can be hidden but not deleted.</p>
        : <DeleteButton noun="package" onConfirm={onDelete} />)}
    </form>
  );
}

export function StandardDays({ days, onChange }: { days: ItineraryDay[]; onChange: (d: ItineraryDay[]) => void }) {
  const patch = (i: number, p: Partial<ItineraryDay>) => onChange(patchAt(days, i, p));
  return (
    <>
      <ol className="grid gap-3">
        {days.map((d, i) => (
          <li key={i} className="grid gap-2 rounded-xl bg-muted/60 p-3">
            <div className="flex items-center gap-2">
              <span className="shrink-0 text-sm font-semibold tabular-nums">Day {i + 1}</span>
              <Input aria-label={`Day ${i + 1} title`} value={d.title} maxLength={200} onChange={(e) => patch(i, { title: e.target.value })} placeholder="Arrive in Port Blair" />
              <RowTools i={i} n={days.length} onMove={(a, b) => onChange(move(days, a, b))} onRemove={() => onChange(without(days, i))} />
            </div>
            <Textarea aria-label={`Day ${i + 1} description`} rows={2} maxLength={4000} value={d.description} onChange={(e) => patch(i, { description: e.target.value })} placeholder="What the day looks like" />
            <CommaInput label={`Day ${i + 1} stops`} value={d.stops ?? []} onChange={(x) => patch(i, { stops: x.length ? x : undefined })} placeholder="Stops, commas between" />
            <div className="grid gap-2 sm:grid-cols-2">
              <Input aria-label={`Day ${i + 1} overnight`} value={d.overnight ?? ""} maxLength={200} onChange={(e) => patch(i, { overnight: e.target.value })} placeholder="Overnight in…" />
              <select aria-label={`Day ${i + 1} pace`} className={nativeSelect} value={d.pace ?? ""} onChange={(e) => patch(i, { pace: (e.target.value || undefined) as DayPace | undefined })}>
                <option value="">Pace (optional)</option>{PACES.map((x) => <option key={x}>{x}</option>)}
              </select>
            </div>
            <Input aria-label={`Day ${i + 1} tip`} value={d.tip ?? ""} onChange={(e) => patch(i, { tip: e.target.value })} placeholder="Planner's tip (optional)" />
          </li>
        ))}
      </ol>
      <Button type="button" variant="outline" size="sm" className="w-fit" onClick={() => onChange([...days, { title: "", description: "" }])}><Plus /> Add day {days.length + 1}</Button>
    </>
  );
}

function ModeEditor({ mode, i, n, canRemove, onChange, onMove, onRemove }: {
  mode: PackageMode; i: number; n: number; canRemove: boolean;
  onChange: (patch: Partial<PackageMode>) => void; onMove: (a: number, b: number) => void; onRemove: () => void;
}) {
  return (
    <details open={!mode.label} className="rounded-xl bg-muted/60 p-3">
      <summary className="cursor-pointer text-sm font-semibold">{mode.label || `Option ${i + 1}`} <span className="font-normal text-muted-foreground">· {mode.plans.length} {mode.plans.length === 1 ? "plan" : "plans"}</span></summary>
      <div className="mt-3 grid gap-4">
        <div className="flex justify-end"><RowTools i={i} n={n} onMove={onMove} onRemove={() => (canRemove ? onRemove() : toast.error("This catalogue package needs at least one option."))} /></div>
        <div className="grid gap-4 sm:grid-cols-2">
          <F label="Option name *"><Input value={mode.label} maxLength={200} onChange={(e) => onChange({ label: e.target.value })} placeholder="With private car" /></F>
          <F label="Short name" hint="for the menu"><Input value={mode.shortLabel} maxLength={200} onChange={(e) => onChange({ shortLabel: e.target.value })} placeholder="Private car" /></F>
          <F label="Icon">
            <select className={nativeSelect} value={mode.vehicleKind} onChange={(e) => onChange({ vehicleKind: e.target.value as PackageVehicleKind })}>
              {VEHICLES.map(([id, text]) => <option key={id} value={id}>{text}</option>)}
            </select>
          </F>
          <F label="Transport"><Input value={mode.transportLabel ?? ""} maxLength={200} onChange={(e) => onChange({ transportLabel: e.target.value })} placeholder="Private AC sedan" /></F>
          <F label="Pickup and drop"><Input value={mode.pickupDrop} maxLength={200} onChange={(e) => onChange({ pickupDrop: e.target.value })} placeholder="Coimbatore railway station" /></F>
          <F label="Subtitle"><Input value={mode.subtitle} maxLength={200} onChange={(e) => onChange({ subtitle: e.target.value })} /></F>
        </div>
        <F label="Ideal for"><Input value={mode.idealFor} onChange={(e) => onChange({ idealFor: e.target.value })} placeholder="Couples who like to ride at their own pace" /></F>
        {mode.plans.map((plan, k) => (
          <PlanEditor key={k} plan={plan} i={k} n={mode.plans.length} onChange={(patch) => onChange({ plans: patchAt(mode.plans, k, patch) })}
            onMove={(a, b) => onChange({ plans: move(mode.plans, a, b) })} onRemove={() => onChange({ plans: without(mode.plans, k) })} />
        ))}
        <Button type="button" variant="outline" size="sm" className="w-fit" onClick={() => {
          const last = mode.plans.at(-1);
          onChange({ plans: [...mode.plans, last ? { ...structuredClone(last), nights: last.nights + 1, days: last.days + 1, durationLabel: durationText(last.nights + 1, last.days + 1), pricePerPerson: 0 } : blankPlan()] });
        }}><Plus /> Add length and price</Button>
        <Lines label="Terms for this option" value={mode.terms} onChange={(x) => onChange({ terms: x })} />
      </div>
    </details>
  );
}

function PlanEditor({ plan, i, n, onChange, onMove, onRemove }: {
  plan: PackageDurationPlan; i: number; n: number;
  onChange: (patch: Partial<PackageDurationPlan>) => void; onMove: (a: number, b: number) => void; onRemove: () => void;
}) {
  const setLength = (nights: number, days: number) => onChange({ nights, days, ...(plan.durationLabel === durationText(plan.nights, plan.days) ? { durationLabel: durationText(nights, days) } : {}) });
  return (
    <div className="grid gap-3 rounded-xl border bg-background p-3">
      <div className="flex items-center justify-between gap-2">
        <p className="text-sm font-semibold">{plan.tabLabel || plan.durationLabel || `Plan ${i + 1}`}</p>
        <RowTools i={i} n={n} onMove={onMove} onRemove={onRemove} />
      </div>
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <F label="Nights"><Input type="number" min={0} max={59} value={plan.nights} onChange={(e) => { const x = whole(e.target.value, 0, 59); setLength(x, x + 1); }} /></F>
        <F label="Days"><Input type="number" min={1} max={60} value={plan.days} onChange={(e) => setLength(plan.nights, whole(e.target.value, 1, 60))} /></F>
        <F label="Price (₹) *"><Input inputMode="numeric" value={plan.pricePerPerson || ""} onChange={(e) => onChange({ pricePerPerson: toNumber(e.target.value) ?? 0 })} /></F>
        <F label="Min. people"><Input type="number" min={1} max={50} value={plan.minPax} onChange={(e) => onChange({ minPax: whole(e.target.value, 1, 50) })} /></F>
      </div>
      <details>
        <summary className="cursor-pointer text-sm font-medium text-muted-foreground">Details, days and inclusions</summary>
        <div className="mt-3 grid gap-3">
          <div className="grid gap-3 sm:grid-cols-2">
            <F label="Duration text"><Input value={plan.durationLabel} maxLength={200} onChange={(e) => onChange({ durationLabel: e.target.value })} /></F>
            <F label="Tab name" hint="only if sold by group size"><Input value={plan.tabLabel ?? ""} maxLength={200} onChange={(e) => onChange({ tabLabel: e.target.value })} placeholder="Family of 4" /></F>
            <F label="Price basis"><Input value={plan.priceBasis} maxLength={200} onChange={(e) => onChange({ priceBasis: e.target.value })} /></F>
            <F label="Plan heading"><Input value={plan.upgradeBadge ?? ""} maxLength={200} onChange={(e) => onChange({ upgradeBadge: e.target.value })} /></F>
            <F label="Stay"><Input value={plan.stayBreakdown ?? ""} onChange={(e) => onChange({ stayBreakdown: e.target.value })} placeholder="2N Munnar + 1N Alleppey" /></F>
            <F label="Meals"><Input value={plan.mealsSummary ?? ""} onChange={(e) => onChange({ mealsSummary: e.target.value })} placeholder="3 breakfasts" /></F>
          </div>
          <F label="Summary"><Textarea rows={2} maxLength={4000} value={plan.summary} onChange={(e) => onChange({ summary: e.target.value })} /></F>
          <Lines rows={3} label="Highlights" value={plan.highlights ?? []} onChange={(x) => onChange({ highlights: x })} />
          <PlanDays days={plan.itinerary} onChange={(x) => onChange({ itinerary: x })} />
          <Lines label="Included" value={plan.inclusions} onChange={(x) => onChange({ inclusions: x })} />
          <Lines label="Not included" value={plan.exclusions} onChange={(x) => onChange({ exclusions: x })} />
        </div>
      </details>
    </div>
  );
}

function PlanDays({ days, onChange }: { days: PackageDurationDay[]; onChange: (d: PackageDurationDay[]) => void }) {
  const patch = (i: number, p: Partial<PackageDurationDay>) => onChange(patchAt(days, i, p));
  return (
    <G label="Days">
      <ol className="grid gap-3">
        {days.map((d, i) => {
          const options = d.options ?? [];
          const setOption = (k: number, p: Partial<PackageDayOption>) => patch(i, { options: patchAt(options, k, p) });
          return (
            <li key={i} className="grid gap-2 rounded-xl bg-muted/60 p-3">
              <div className="flex items-center gap-2">
                <span className="shrink-0 text-sm font-semibold tabular-nums">Day {i + 1}</span>
                <Input aria-label={`Day ${i + 1} title`} value={d.title} maxLength={200} onChange={(e) => patch(i, { title: e.target.value })} placeholder="Arrival and lake visit" />
                <RowTools i={i} n={days.length} onMove={(a, b) => onChange(move(days, a, b))} onRemove={() => onChange(without(days, i))} />
              </div>
              <div className="grid gap-2 sm:grid-cols-3">
                <Input aria-label={`Day ${i + 1} subtitle`} value={d.subtitle ?? ""} maxLength={200} onChange={(e) => patch(i, { subtitle: e.target.value })} placeholder="Subtitle" />
                <Input aria-label={`Day ${i + 1} label`} value={d.badge ?? ""} maxLength={200} onChange={(e) => patch(i, { badge: e.target.value })} placeholder="Small label" />
                <Input aria-label={`Day ${i + 1} overnight`} value={d.overnight ?? ""} maxLength={200} onChange={(e) => patch(i, { overnight: e.target.value })} placeholder="Overnight in…" />
              </div>
              <Lines rows={3} label="What happens" value={d.bullets} onChange={(x) => patch(i, { bullets: x })} />
              <CommaInput label={`Day ${i + 1} stops`} value={d.stops ?? []} onChange={(x) => patch(i, { stops: x.length ? x : undefined })} placeholder="Stops, commas between" />
              {options.map((o, k) => (
                <div key={o.id} className="grid gap-2 rounded-lg border bg-background p-2.5">
                  <div className="flex items-center gap-2">
                    <Input aria-label={`Choice ${k + 1} name`} value={o.label} maxLength={200} onChange={(e) => setOption(k, { label: e.target.value })} placeholder="Choice name" />
                    <Button type="button" variant="ghost" size="icon-sm" aria-label="Remove choice" onClick={() => patch(i, { options: without(options, k) })}><Trash2 /></Button>
                  </div>
                  <Lines rows={2} label="What happens" value={o.bullets} onChange={(x) => setOption(k, { bullets: x })} />
                  <CommaInput label={`Choice ${k + 1} stops`} value={o.stops ?? []} onChange={(x) => setOption(k, { stops: x.length ? x : undefined })} placeholder="Stops, commas between" />
                </div>
              ))}
              <Button type="button" variant="ghost" size="sm" className="w-fit" onClick={() => patch(i, { options: [...options, { id: `choice-${Date.now()}`, label: "", bullets: [] }] })}><Plus /> Let travellers choose between places</Button>
            </li>
          );
        })}
      </ol>
      <Button type="button" variant="outline" size="sm" className="w-fit" onClick={() => onChange([...days, { day: days.length + 1, title: "", bullets: [] }])}><Plus /> Add day {days.length + 1}</Button>
    </G>
  );
}

/** Rows of small text fields, e.g. a dish and what it is. */
function PairList<T extends object>({ value, onChange, make, fields, add }: {
  value: T[]; onChange: (v: T[]) => void; make: () => T; fields: [key: keyof T & string, label: string, kind?: "number" | "list"][]; add: string;
}) {
  return (
    <>
      <ul className="grid gap-3">
        {value.map((row, i) => (
          <li key={i} className="flex items-start gap-2 rounded-xl bg-muted/60 p-3">
            <div className="grid min-w-0 flex-1 gap-2 sm:grid-cols-2">
              {fields.map(([key, label, kind]) => kind === "list" ? (
                <CommaInput key={key} label={`${label} ${i + 1}`} value={row[key] as string[]} onChange={(x) => onChange(patchAt(value, i, { [key]: x } as Partial<T>))} placeholder={`${label}, commas between`} />
              ) : (
                <Input key={key} aria-label={`${label} ${i + 1}`} type={kind === "number" ? "number" : "text"} value={String(row[key] ?? "")} placeholder={label}
                  onChange={(e) => onChange(patchAt(value, i, { [key]: kind === "number" ? Number(e.target.value) || 0 : e.target.value } as Partial<T>))} />
              ))}
            </div>
            <RowTools i={i} n={value.length} onMove={(a, b) => onChange(move(value, a, b))} onRemove={() => onChange(without(value, i))} />
          </li>
        ))}
      </ul>
      <Button type="button" variant="outline" size="sm" className="w-fit" onClick={() => onChange([...value, make()])}><Plus /> {add}</Button>
    </>
  );
}

const VISUALS: Record<SignatureVisual["kind"], { name: string; blank: SignatureVisual }> = {
  "wildlife-heritage": { name: "Places worth knowing", blank: { kind: "wildlife-heritage", title: "", subtitle: "", pillars: [{ name: "", area: "", note: "", tag: "" }] } },
  "coastal-zones": { name: "Beach by beach", blank: { kind: "coastal-zones", title: "", subtitle: "", zones: [{ name: "", vibe: "", timing: "", highlight: "" }] } },
  "twin-city": { name: "Two or more bases", blank: { kind: "twin-city", title: "", subtitle: "", hubs: [{ name: "", role: "", tag: "", highlights: [] }] } },
  elevation: { name: "Climb in metres", blank: { kind: "elevation", title: "", subtitle: "", stops: [{ name: "", elevationM: 0, tag: "" }] } },
};

function StoryEditor({ value, shipped, onChange }: { value?: DestinationSignature; shipped: boolean; onChange: (v: DestinationSignature | undefined) => void }) {
  if (!value) {
    return <Button type="button" variant="outline" size="sm" className="w-fit" onClick={() => onChange({ epithet: "", telemetry: "", lead: "", accent: "teal", visual: VISUALS["wildlife-heritage"].blank, localFlavours: [], insiderTip: { title: "", body: "" } })}><Plus /> Write a destination story</Button>;
  }
  const set = (patch: Partial<DestinationSignature>) => onChange({ ...value, ...patch });
  const { visual } = value;
  return (
    <>
      <div className="grid gap-4 sm:grid-cols-2">
        <F label="Nickname"><Input value={value.epithet} maxLength={200} onChange={(e) => set({ epithet: e.target.value })} placeholder="Queen of the Nilgiris" /></F>
        <F label="Quick facts"><Input value={value.telemetry} maxLength={200} onChange={(e) => set({ telemetry: e.target.value })} placeholder="2,240 m · 10–20°C" /></F>
      </div>
      <F label="Introduction"><Textarea rows={3} maxLength={4000} value={value.lead} onChange={(e) => set({ lead: e.target.value })} /></F>
      <div className="grid gap-4 sm:grid-cols-2">
        <F label="Colour"><select className={nativeSelect} value={value.accent} onChange={(e) => set({ accent: e.target.value as DestinationSignature["accent"] })}>{ACCENTS.map((x) => <option key={x} value={x}>{x[0].toUpperCase() + x.slice(1)}</option>)}</select></F>
        <F label="Kind of guide"><select className={nativeSelect} value={visual.kind} onChange={(e) => { const next = VISUALS[e.target.value as SignatureVisual["kind"]].blank; set({ visual: { ...next, title: visual.title, subtitle: visual.subtitle } }); }}>{Object.entries(VISUALS).map(([id, x]) => <option key={id} value={id}>{x.name}</option>)}</select></F>
        <F label="Guide title"><Input value={visual.title} maxLength={200} onChange={(e) => set({ visual: { ...visual, title: e.target.value } })} /></F>
        <F label="Guide subtitle"><Input value={visual.subtitle} maxLength={200} onChange={(e) => set({ visual: { ...visual, subtitle: e.target.value } })} /></F>
      </div>
      {visual.kind === "elevation" && <PairList value={visual.stops} onChange={(stops) => set({ visual: { ...visual, stops } })} make={() => ({ name: "", elevationM: 0, tag: "" })} fields={[["name", "Place"], ["elevationM", "Height in metres", "number"], ["tag", "Known for"]]} add="Add place" />}
      {visual.kind === "coastal-zones" && <PairList value={visual.zones} onChange={(zones) => set({ visual: { ...visual, zones } })} make={() => ({ name: "", vibe: "", timing: "", highlight: "" })} fields={[["name", "Beach or area"], ["vibe", "Feel"], ["timing", "Best time"], ["highlight", "Known for"]]} add="Add area" />}
      {visual.kind === "twin-city" && <PairList value={visual.hubs} onChange={(hubs) => set({ visual: { ...visual, hubs } })} make={() => ({ name: "", role: "", tag: "", highlights: [] as string[] })} fields={[["name", "Base"], ["role", "What it is for"], ["tag", "Small label"], ["highlights", "Sights", "list"]]} add="Add base" />}
      {visual.kind === "wildlife-heritage" && <PairList value={visual.pillars} onChange={(pillars) => set({ visual: { ...visual, pillars } })} make={() => ({ name: "", area: "", note: "", tag: "" })} fields={[["name", "Place"], ["area", "Area"], ["note", "Note"], ["tag", "Small label"]]} add="Add place" />}
      <G label="Local food and must-try"><PairList value={value.localFlavours} onChange={(x) => set({ localFlavours: x })} make={() => ({ name: "", detail: "" })} fields={[["name", "Name"], ["detail", "What it is"]]} add="Add food or experience" /></G>
      <F label="Planner's tip heading"><Input value={value.insiderTip.title} maxLength={200} onChange={(e) => set({ insiderTip: { ...value.insiderTip, title: e.target.value } })} /></F>
      <F label="Planner's tip"><Textarea rows={2} maxLength={4000} value={value.insiderTip.body} onChange={(e) => set({ insiderTip: { ...value.insiderTip, body: e.target.value } })} /></F>
      {!shipped && <Button type="button" variant="ghost" size="sm" className="w-fit text-destructive" onClick={() => onChange(undefined)}><Trash2 /> Remove the story</Button>}
    </>
  );
}
