"use client";
import Image from "next/image";
import Link from "next/link";
import { useMemo, useState } from "react";
import { CalendarRange, Copy, ExternalLink, Pencil, Plus, Users } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { departureStatuses, saveDepartures, useDb, useHydrated } from "@/lib/data/store";
import { addDays, useAllPackages } from "@/lib/data/live";
import { formatINR } from "@/lib/site";
import type { Departure, DepartureStatus, TravelPackage, TravellerType } from "@/lib/types";
import { packageTripPlan } from "@/lib/travel/trip-plan";
import { DEFAULT_STRANGER_TRIP_RULES } from "@/lib/travel/types";
import { cn } from "@/lib/utils";
import { DeleteButton } from "./bookings-table";
import { Empty, PageHeader, StatusTabs, when } from "./ui";
import { StandardDays } from "@/components/travel/package-editor";
import { clean, F, Lines, nativeSelect, toNumber } from "./form";

const statusLabel: Record<DepartureStatus, string> = { open: "Open", filling: "Filling fast", full: "Full", closed: "Closed" };
export const departureTone: Record<DepartureStatus, string> = {
  open: "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300",
  filling: "bg-amber-500/15 text-amber-700 dark:text-amber-300",
  full: "bg-rose-500/15 text-rose-700 dark:text-rose-300",
  closed: "bg-muted text-muted-foreground",
};

const isoToday = () => new Date().toISOString().slice(0, 10);

export function DeparturesAdmin() {
  const db = useDb();
  const hydrated = useHydrated();
  const pkgs = useAllPackages();
  const list = db.departures;
  const [edit, setEdit] = useState<Departure | null>(null);
  const [status, setStatus] = useState<DepartureStatus | "all">("all");
  const [showPast, setShowPast] = useState(false);
  const [today] = useState(isoToday);

  const rows = useMemo(
    () => [...list].filter((d) => (status === "all" || d.status === status) && (showPast || d.startDate >= today)).sort((a, b) => a.startDate.localeCompare(b.startDate)),
    [list, status, showPast, today],
  );
  const upcoming = list.filter((d) => d.startDate >= today);
  const counts = Object.fromEntries(departureStatuses.map((s) => [s, list.filter((d) => d.status === s && (showPast || d.startDate >= today)).length]));
  const seatsLeft = upcoming.filter((d) => d.published && d.status !== "closed").reduce((n, d) => n + Math.max(0, d.seatsTotal - d.seatsBooked), 0);

  function blank(): Departure {
    const p = pkgs.find((x) => x.published) ?? pkgs[0];
    const start = addDays(today, 30);
    return { id: `dep-${Date.now()}`, packageSlug: p?.slug ?? "", title: "", startDate: start, endDate: "", from: "Chennai", seatsTotal: 15, seatsBooked: 0, price: p?.price ?? null, status: "open", note: "", published: true };
  }

  function save(d: Departure) {
    const tidy = { ...d, title: d.title.trim(), seatsBooked: Math.min(d.seatsBooked, d.seatsTotal), status: d.status !== "closed" && d.seatsTotal > 0 && d.seatsBooked >= d.seatsTotal ? "full" : d.status } satisfies Departure;
    saveDepartures(list.some((x) => x.id === d.id) ? list.map((x) => (x.id === d.id ? tidy : x)) : [...list, tidy]);
    setEdit(null);
    toast.success(tidy.published ? "Trip saved and shown on the website" : "Trip saved (hidden)");
  }

  const patch = (id: string, p: Partial<Departure>) => saveDepartures(list.map((x) => (x.id === id ? { ...x, ...p } : x)));

  return (
    <div>
      <PageHeader title="Upcoming trips" sub={`${upcoming.filter((d) => d.published).length} dates on the website · ${seatsLeft} seats left to sell`}>
        <a href="/upcoming" target="_blank" rel="noreferrer" className="inline-flex h-9 items-center gap-1.5 rounded-lg border px-3 text-sm font-medium hover:bg-muted"><ExternalLink className="size-4" /> View page</a>
        <Button className="h-9" onClick={() => setEdit(blank())}><Plus /> New trip date</Button>
      </PageHeader>

      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <StatusTabs options={departureStatuses} value={status} onChange={setStatus} counts={counts} />
        <label className="flex items-center gap-2 text-sm"><Switch size="sm" checked={showPast} onCheckedChange={setShowPast} /> Show past trips</label>
      </div>

      {hydrated && !rows.length ? (
        <Empty icon={CalendarRange} title="No trip dates here" sub="Add a fixed-date group trip and it appears on the homepage, the Upcoming trips page and the holiday's page." />
      ) : (
        <ul className="grid gap-3 lg:grid-cols-2">
          {rows.map((d) => {
            const p = pkgs.find((x) => x.slug === d.packageSlug);
            const left = Math.max(0, d.seatsTotal - d.seatsBooked);
            const pct = d.seatsTotal ? Math.min(100, (d.seatsBooked / d.seatsTotal) * 100) : 0;
            const past = d.startDate < today;
            return (
              <li key={d.id} className={cn("flex min-w-0 gap-3 rounded-2xl border bg-card p-3", (!d.published || past) && "border-dashed opacity-80")}>
                <div className="relative w-20 shrink-0 overflow-hidden rounded-xl bg-muted sm:w-24">
                  {p && <Image src={p.image} alt="" fill sizes="96px" className={cn("object-cover", (!d.published || past) && "grayscale")} />}
                  <span className="absolute inset-x-1 bottom-1 rounded-md bg-black/60 py-0.5 text-center text-xs font-bold text-white uppercase">{new Date(`${d.startDate}T00:00`).toLocaleDateString("en-IN", { day: "2-digit", month: "short" })}</span>
                </div>
                <div className="flex min-w-0 flex-1 flex-col gap-1.5">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="truncate font-semibold">{d.title || p?.title || "Holiday removed"}</p>
                      <p className="truncate text-[13px] text-muted-foreground">{when(d.startDate)} → {when(d.endDate || addDays(d.startDate, p?.nights ?? 1))} · from {d.from || "anywhere"}</p>
                    </div>
                    <span className="flex shrink-0">
                      <Button variant="ghost" size="icon-sm" aria-label="Duplicate trip date" onClick={() => setEdit({ ...d, id: `dep-${Date.now()}`, startDate: addDays(d.startDate, 7), endDate: "", seatsBooked: 0, status: "open" })}><Copy /></Button>
                      <Button variant="ghost" size="icon-sm" aria-label={`Edit ${d.title || p?.title}`} onClick={() => setEdit(d)}><Pencil /></Button>
                    </span>
                  </div>
                  <div className="flex items-center gap-2 text-[13px]">
                    <Users className="size-3.5 text-muted-foreground" />
                    <span className="h-1.5 flex-1 overflow-hidden rounded-full bg-muted"><span className={cn("block h-full rounded-full", left === 0 ? "bg-rose-500" : pct > 70 ? "bg-amber-500" : "bg-emerald-500")} style={{ width: `${pct}%` }} /></span>
                    <span className="tabular-nums">{d.seatsBooked}/{d.seatsTotal}</span>
                    <span className="flex">
                      <Button variant="ghost" size="icon-xs" aria-label="One seat fewer booked" disabled={d.seatsBooked <= 0} onClick={() => patch(d.id, { seatsBooked: d.seatsBooked - 1, status: d.status === "full" ? "filling" : d.status })}>−</Button>
                      <Button variant="ghost" size="icon-xs" aria-label="One more seat booked" disabled={d.seatsBooked >= d.seatsTotal} onClick={() => patch(d.id, { seatsBooked: d.seatsBooked + 1, ...(d.seatsBooked + 1 >= d.seatsTotal && { status: "full" as const }) })}>+</Button>
                    </span>
                  </div>
                  <div className="mt-auto flex flex-wrap items-center justify-between gap-2 text-[13px]">
                    <span className="font-semibold">{d.price ? <>{formatINR(d.price)} <span className="font-normal text-muted-foreground">pp</span></> : <span className="text-muted-foreground">Quote on request</span>}</span>
                    <span className="flex items-center gap-3">
                      <span className={cn("rounded-full px-2 py-0.5 font-bold", past ? "bg-muted text-muted-foreground" : departureTone[d.status])}>{past ? "Departed" : statusLabel[d.status]}</span>
                      <label className="flex items-center gap-1.5"><Switch size="sm" checked={d.published} onCheckedChange={(x) => { patch(d.id, { published: x }); toast.success(x ? "Shown on the website" : "Hidden from the website"); }} aria-label="Show on website" />Show</label>
                    </span>
                  </div>
                </div>
              </li>
            );
          })}
        </ul>
      )}

      <Sheet open={!!edit} onOpenChange={(o) => !o && setEdit(null)}>
        <SheetContent className="w-full overflow-y-auto sm:max-w-lg">
          {edit && <DepartureEditor key={edit.id} d={edit} pkgs={pkgs} isNew={!list.some((x) => x.id === edit.id)} onSave={save} onDelete={() => { saveDepartures(list.filter((x) => x.id !== edit.id)); setEdit(null); toast.success("Trip date deleted"); }} />}
        </SheetContent>
      </Sheet>
    </div>
  );
}

export function DepartureEditor({ d, pkgs, isNew, onSave, onDelete, busy = false, shared = false, error }: {
  d: Departure;
  pkgs: TravelPackage[];
  isNew: boolean;
  onSave: (d: Departure) => void;
  onDelete: () => void;
  busy?: boolean;
  shared?: boolean;
  error?: string;
}) {
  const [v, setV] = useState<Departure>({
    ...d,
    travellerTypes: d.travellerTypes?.length ? d.travellerTypes : ["Solo", "Couples", "Family", "Group"],
    holdHours: d.holdHours ?? 48,
    meetingPoint: d.meetingPoint ?? "",
    cancellationNote: d.cancellationNote ?? "",
    rules: d.rules?.length ? d.rules : [],
  });
  const [ownPlan, setOwnPlan] = useState(Boolean(d.customItinerary?.length || d.inclusions?.length || d.exclusions?.length));
  const [rulesText, setRulesText] = useState((d.rules ?? []).join("\n"));
  const set = <K extends keyof Departure>(k: K, val: Departure[K]) => setV((x) => ({ ...x, [k]: val }));
  const p = pkgs.find((x) => x.slug === v.packageSlug);
  const autoEnd = p ? addDays(v.startDate, p.nights) : "";
  const valid = !!v.packageSlug && !!v.startDate && v.seatsTotal > 0 && (!v.endDate || v.endDate >= v.startDate);

  function toggleType(t: TravellerType) {
    const cur = v.travellerTypes ?? [];
    const next = cur.includes(t) ? cur.filter((x) => x !== t) : [...cur, t];
    set("travellerTypes", next.length ? next : [t]);
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!valid) return;
    const parsedRules = rulesText.split("\n").map((s) => s.trim()).filter(Boolean);
    onSave({
      ...v,
      rules: parsedRules,
      customItinerary: ownPlan ? (v.customItinerary ?? []).filter((x) => x.title.trim()) : [],
      inclusions: ownPlan ? clean(v.inclusions ?? []) : [],
      exclusions: ownPlan ? clean(v.exclusions ?? []) : [],
      meetingPoint: (v.meetingPoint ?? "").trim(),
      cancellationNote: (v.cancellationNote ?? "").trim(),
      holdHours: Math.min(168, Math.max(1, Number(v.holdHours) || 48)),
    });
  }

  return (
    <>
      <SheetHeader>
        <SheetTitle className="font-display text-3xl font-extrabold">{isNew ? "New group trip" : "Edit group trip"}</SheetTitle>
        <SheetDescription>A trip on a fixed date. Visitors see the plan, rules and seats left, and sign in to block a seat.</SheetDescription>
      </SheetHeader>
      <form className="grid gap-4 px-4 pb-8" onSubmit={handleSubmit}>
        <label className="flex items-center justify-between gap-3 rounded-xl bg-muted px-3 py-2.5 text-sm font-medium">Show on the website <Switch checked={v.published} onCheckedChange={(x) => set("published", x)} /></label>
        <F label="Package">
          <select className={nativeSelect} value={v.packageSlug} onChange={(e) => { const np = pkgs.find((x) => x.slug === e.target.value); setV((x) => ({
              ...x,
              packageSlug: e.target.value,
              // A new trip follows the chosen package; a saved trip keeps the price and dates people booked with.
              ...(isNew && np ? { price: np.price, endDate: np.days > 1 ? addDays(x.startDate, np.days - 1) : "" } : { price: x.price ?? np?.price ?? null }),
            })); }}>
            {pkgs.map((x) => <option key={x.slug} value={x.slug}>{x.title} · {x.durationLabel}{x.published ? "" : " (draft)"}</option>)}
          </select>
        </F>
        <F label="Trip name" hint="optional"><Input value={v.title} onChange={(e) => set("title", e.target.value)} placeholder={p ? `${p.title} Stranger Trip` : "Christmas Stranger Trip to Kashmir"} /></F>
        <div className="grid grid-cols-2 gap-4">
          <F label="Leaves on"><Input type="date" required value={v.startDate} onChange={(e) => set("startDate", e.target.value)} /></F>
          <F label="Returns on" hint={v.endDate ? undefined : "auto"}><Input type="date" value={v.endDate} min={v.startDate} placeholder={autoEnd} onChange={(e) => set("endDate", e.target.value)} /></F>
          <F label="Leaving from"><Input value={v.from} onChange={(e) => set("from", e.target.value)} placeholder="Chennai / Puducherry" /></F>
          <F label="Price per person (₹)"><Input inputMode="numeric" value={v.price ?? ""} onChange={(e) => set("price", toNumber(e.target.value))} placeholder="Blank = on request" /></F>
          <F label="Seats in total"><Input type="number" min={1} max={500} value={v.seatsTotal} onChange={(e) => set("seatsTotal", Math.max(1, Number(e.target.value) || 1))} /></F>
          <F label={shared ? "Seats booked offline" : "Seats booked"}><Input type="number" min={0} max={v.seatsTotal} value={v.seatsBooked} onChange={(e) => set("seatsBooked", Math.max(0, Number(e.target.value) || 0))} /></F>
        </div>

        <div className="grid grid-cols-2 gap-4">
          <F label="Status">
            <select className={nativeSelect} value={v.status} onChange={(e) => set("status", e.target.value as DepartureStatus)}>
              {departureStatuses.map((s) => <option key={s} value={s}>{statusLabel[s]}</option>)}
            </select>
          </F>
          <F label="Hours to keep blocked seats" hint="display">
            <Input type="number" min={1} max={168} value={v.holdHours ?? 48} onChange={(e) => set("holdHours", Math.max(1, Number(e.target.value) || 48))} />
          </F>
        </div>

        <F label="Meeting / pickup point" hint="optional">
          <Input value={v.meetingPoint ?? ""} onChange={(e) => set("meetingPoint", e.target.value)} placeholder="e.g. Koyambedu / Puducherry Bus Stand at 9:00 PM" />
        </F>

        <div>
          <span className="mb-1.5 block text-[13px] font-semibold text-muted-foreground">Open to traveller types</span>
          <div className="flex flex-wrap gap-2">
            {(["Solo", "Couples", "Family", "Group"] as TravellerType[]).map((t) => {
              const on = (v.travellerTypes ?? []).includes(t);
              return (
                <button key={t} type="button" onClick={() => toggleType(t)} className={cn("h-8 rounded-full border px-3 text-[13px] font-bold transition", on ? "border-primary bg-primary text-primary-foreground" : "bg-background")}>
                  {t}
                </button>
              );
            })}
          </div>
        </div>

        <F label="Summary / note for travellers" hint="optional"><Textarea rows={2} maxLength={300} value={v.note} onChange={(e) => set("note", e.target.value)} placeholder="Flights quoted separately. Great for solo & couple travellers." /></F>

        <div>
          <div className="mb-1.5 flex items-center justify-between">
            <span className="text-[13px] font-semibold text-muted-foreground">Trip rules &amp; conditions (one per line)</span>
            <button type="button" className="text-[13px] font-bold text-brand hover:underline" onClick={() => setRulesText(DEFAULT_STRANGER_TRIP_RULES.join("\n"))}>
              Load default rules
            </button>
          </div>
          <Textarea
            rows={5}
            value={rulesText}
            onChange={(e) => setRulesText(e.target.value)}
            placeholder="Leave blank to use default stranger-trip rules, or write one rule per line…"
          />
        </div>

        <F label="Cancellation & payment note" hint="optional">
          <Textarea rows={2} maxLength={600} value={v.cancellationNote ?? ""} onChange={(e) => set("cancellationNote", e.target.value)} placeholder="50% advance confirms seat; balance due 7 days before departure." />
        </F>

        <div className="grid gap-4 rounded-2xl border p-4">
          <label className="flex items-center justify-between gap-3 text-sm font-medium">
            This trip has its own plan
            <Switch checked={ownPlan} onCheckedChange={(on) => {
              setOwnPlan(on);
              // Start from the package's plan, so only the differences need typing.
              if (on && p && !v.customItinerary?.length) {
                const plan = packageTripPlan(p, v.startDate, v.endDate);
                setV((x) => ({ ...x, customItinerary: structuredClone(plan.itinerary), inclusions: [...plan.inclusions], exclusions: [...plan.exclusions] }));
              }
            }} />
          </label>
          {ownPlan ? (
            <>
              <StandardDays days={v.customItinerary ?? []} onChange={(x) => set("customItinerary", x)} />
              <Lines label="Included" value={v.inclusions ?? []} onChange={(x) => set("inclusions", x)} />
              <Lines label="Not included" value={v.exclusions ?? []} onChange={(x) => set("exclusions", x)} />
            </>
          ) : <p className="text-[13px] text-muted-foreground">Uses the day plan and inclusions of the package. Switch on to change them for this date only.</p>}
        </div>

        {!v.endDate && autoEnd && <p className="text-[13px] text-muted-foreground">Returns {when(autoEnd)}, from the package&apos;s {p?.nights} nights.</p>}
        {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
        <Button type="submit" disabled={!valid || busy}>{busy ? "Saving…" : "Save trip"}</Button>
        {!isNew && <Link href={`/upcoming/${v.id}`} target="_blank" className="inline-flex items-center gap-1 text-sm text-brand hover:underline">Preview live event page <ExternalLink className="size-3" /></Link>}
        {!isNew && !busy && <DeleteButton noun="trip" onConfirm={onDelete} />}
      </form>
    </>
  );
}
