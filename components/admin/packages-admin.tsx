"use client";
import Image from "next/image";
import Link from "next/link";
import { useState } from "react";
import { Copy, ExternalLink, Package, Pencil, Plus, Star } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { saveDepartures, saveOffers, savePackages, useDb, useHydrated } from "@/lib/data/store";
import { packages as seed } from "@/lib/mock/packages";
import { slugify } from "@/lib/data/packages";
import { formatINR } from "@/lib/site";
import type { DayPace, ItineraryDay, Region, TravelPackage, TravelStyle } from "@/lib/types";
import { cn } from "@/lib/utils";
import { DeleteButton } from "./bookings-table";
import { Empty, PageHeader, SearchBox, selectCls } from "./ui";
import { Block, Chips, clean, F, ImagePicker, LineList, MonthPicker, move, nativeSelect, RowTools, toNumber } from "./form";

const allStyles: TravelStyle[] = ["Couples", "Honeymoon", "Family", "Friends", "Group", "Corporate", "Student", "Beach", "Nature", "City", "Culture"];
const paces: DayPace[] = ["Easy", "Active", "Adventure", "Travel day", "Free"];

export function PackagesAdmin() {
  const db = useDb();
  const hydrated = useHydrated();
  const list = db.packages ?? seed;
  const [edit, setEdit] = useState<TravelPackage | null>(null);
  const [q, setQ] = useState("");
  const [region, setRegion] = useState<Region | "all">("all");
  const [state, setState] = useState<"all" | "live" | "draft">("all");

  const rows = list.filter((p) => (region === "all" || p.region === region) && (state === "all" || (state === "live" ? p.published : !p.published)) && (!q || `${p.title} ${p.destination}`.toLowerCase().includes(q.toLowerCase())));
  const patch = (id: string, p: Partial<TravelPackage>) => savePackages(list.map((x) => (x.id === id ? { ...x, ...p } : x)));

  function blank(): TravelPackage {
    return { ...seed[0], id: `new-${Date.now()}`, slug: "new-holiday", title: "", tagline: "", destination: "", summary: "", price: null, validUntil: null, published: false, featured: false, gallery: [], bestMonths: [], highlights: [], inclusions: [], itinerary: [], styles: [], facts: undefined, sourceUrl: "", imageAlt: "", poster: undefined };
  }
  function save(p: TravelPackage) {
    const slug = slugify(p.slug === "new-holiday" || !p.slug.trim() ? p.title : p.slug);
    if (list.some((x) => x.slug === slug && x.id !== p.id)) return toast.error(`Another holiday already uses the address /packages/${slug}`, { description: "Change the web address (slug) and save again." });
    const nights = Math.max(1, p.nights);
    const tidy: TravelPackage = {
      ...p, slug, nights, days: nights + 1, durationLabel: `${nights} night${nights > 1 ? "s" : ""} / ${nights + 1} days`,
      title: p.title.trim(), destination: p.destination.trim(), imageAlt: p.imageAlt.trim() || `${p.destination.trim()} holiday`,
      gallery: p.gallery.filter((g) => g !== p.image), highlights: clean(p.highlights), inclusions: clean(p.inclusions), exclusions: clean(p.exclusions),
      itinerary: p.itinerary.filter((d) => d.title.trim() || d.description.trim()).map((d) => ({ ...d, stops: d.stops?.map((x) => x.trim()).filter(Boolean) })),
    };
    const before = list.find((x) => x.id === p.id);
    savePackages(before ? list.map((x) => (x.id === p.id ? tidy : x)) : [tidy, ...list]);
    // Keep offers and group trips pointing at the holiday when its web address changes.
    if (before && before.slug !== slug) {
      saveOffers(db.offers.map((o) => (o.packageSlug === before.slug ? { ...o, packageSlug: slug } : o)));
      saveDepartures(db.departures.map((d) => (d.packageSlug === before.slug ? { ...d, packageSlug: slug } : d)));
    }
    setEdit(null);
    toast.success(tidy.published ? `${tidy.title} saved and live` : `${tidy.title} saved as a draft`);
  }

  return (
    <div>
      <PageHeader title="Holidays" sub={`${list.filter((p) => p.published).length} live · ${list.filter((p) => !p.published).length} drafts · ${list.filter((p) => p.featured).length} featured on the homepage`}>
        <Button className="h-9" onClick={() => setEdit(blank())}><Plus /> New holiday</Button>
      </PageHeader>

      <div className="mb-4 flex flex-wrap items-center gap-2">
        <SearchBox value={q} onChange={setQ} placeholder="Search holidays…" />
        <select aria-label="Region" className={selectCls + " normal-case"} value={region} onChange={(e) => setRegion(e.target.value as Region | "all")}><option value="all">All regions</option><option>India</option><option>International</option></select>
        <select aria-label="State" className={selectCls + " normal-case"} value={state} onChange={(e) => setState(e.target.value as typeof state)}><option value="all">Live and drafts</option><option value="live">Live only</option><option value="draft">Drafts only</option></select>
      </div>

      {hydrated && !rows.length ? <Empty icon={Package} title="No holidays match" /> : (
        <ul className="grid gap-3 sm:grid-cols-2 2xl:grid-cols-3">
          {rows.map((p) => (
            <li key={p.id} className={cn("flex min-w-0 gap-3 rounded-2xl border bg-card p-3", !p.published && "border-dashed")}>
              <div className="relative size-24 shrink-0 overflow-hidden rounded-xl bg-muted sm:size-28">
                <Image src={p.image} alt="" fill sizes="112px" className={cn("object-cover", !p.published && "opacity-50 grayscale")} />
                {p.featured && <span className="absolute top-1.5 left-1.5 grid size-6 place-items-center rounded-full bg-sun text-sun-foreground" title="Featured"><Star className="size-3.5 fill-current" /></span>}
              </div>
              <div className="flex min-w-0 flex-1 flex-col">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0"><p className="truncate font-semibold">{p.title}</p><p className="truncate text-xs text-muted-foreground">{p.region} · {p.durationLabel}</p></div>
                  <Button variant="ghost" size="icon-sm" aria-label={`Edit ${p.title}`} onClick={() => setEdit(p)}><Pencil /></Button>
                </div>
                <p className="mt-1 text-sm font-semibold">{p.price ? <>{formatINR(p.price)} <span className="text-xs font-normal text-muted-foreground">pp</span></> : <span className="text-muted-foreground">Quote on request</span>}</p>
                <div className="mt-auto flex flex-wrap items-center gap-x-4 gap-y-1 pt-2 text-xs">
                  <label className="flex items-center gap-1.5"><Switch size="sm" checked={p.published} onCheckedChange={(v) => { patch(p.id, { published: v }); toast.success(v ? `${p.title} is live` : `${p.title} hidden`); }} aria-label={`Publish ${p.title}`} />Live</label>
                  <label className="flex items-center gap-1.5"><Switch size="sm" checked={p.featured} onCheckedChange={(v) => patch(p.id, { featured: v })} aria-label={`Feature ${p.title}`} />Featured</label>
                </div>
              </div>
            </li>
          ))}
        </ul>
      )}
      <p className="mt-4 text-xs text-muted-foreground">Changes show on the website straight away in this browser. They reach every visitor once the database is connected.</p>

      <Sheet open={!!edit} onOpenChange={(o) => !o && setEdit(null)}>
        <SheetContent className="w-full overflow-y-auto sm:max-w-2xl">
          {edit && <Editor key={edit.id} p={edit} destinations={[...new Set(list.map((x) => x.destination))]} isNew={!list.some((x) => x.id === edit.id)} onSave={save}
            onDuplicate={() => { const copy = { ...edit, id: `new-${Date.now()}`, slug: `${edit.slug}-copy`, title: `${edit.title} (copy)`, published: false, featured: false }; savePackages([copy, ...list]); setEdit(copy); toast.success("Duplicated as a draft"); }}
            onDelete={() => { savePackages(list.filter((x) => x.id !== edit.id)); setEdit(null); toast.success("Holiday deleted"); }} />}
        </SheetContent>
      </Sheet>
    </div>
  );
}

function Editor({ p, destinations, isNew, onSave, onDuplicate, onDelete }: { p: TravelPackage; destinations: string[]; isNew: boolean; onSave: (p: TravelPackage) => void; onDuplicate: () => void; onDelete: () => void }) {
  const [v, setV] = useState(p);
  const set = <K extends keyof TravelPackage>(k: K, val: TravelPackage[K]) => setV((x) => ({ ...x, [k]: val }));
  const setDay = (i: number, d: Partial<ItineraryDay>) => set("itinerary", v.itinerary.map((x, k) => (k === i ? { ...x, ...d } : x)));
  const valid = v.title.trim().length > 1 && v.destination.trim().length > 1;
  return (
    <>
      <SheetHeader>
        <SheetTitle className="font-display text-3xl font-extrabold">{isNew ? "New holiday" : "Edit holiday"}</SheetTitle>
        <SheetDescription>{isNew ? "Saved as a draft until you switch it live." : <Link href={`/packages/${p.slug}`} target="_blank" className="inline-flex items-center gap-1 text-brand hover:underline">View on the website <ExternalLink className="size-3" /></Link>}</SheetDescription>
      </SheetHeader>
      <form className="grid gap-5 px-4 pb-8" onSubmit={(e) => { e.preventDefault(); if (valid) onSave(v); }}>
        <div className="flex flex-wrap gap-6 rounded-xl bg-muted p-3 text-sm">
          <label className="flex items-center gap-2"><Switch checked={v.published} onCheckedChange={(x) => set("published", x)} /> Live on website</label>
          <label className="flex items-center gap-2"><Switch checked={v.featured} onCheckedChange={(x) => set("featured", x)} /> Featured on homepage</label>
        </div>

        <Block title="Basics">
          <F label="Title"><Input required value={v.title} onChange={(e) => set("title", e.target.value)} /></F>
          <F label="Tagline"><Input value={v.tagline} onChange={(e) => set("tagline", e.target.value)} placeholder="A short, warm line" /></F>
          <div className="grid gap-4 sm:grid-cols-2">
            <F label="Destination">
              <Input required list="tv-destinations" value={v.destination} onChange={(e) => set("destination", e.target.value)} />
              <datalist id="tv-destinations">{destinations.map((d) => <option key={d} value={d} />)}</datalist>
            </F>
            <F label="Region"><select className={nativeSelect} value={v.region} onChange={(e) => set("region", e.target.value as Region)}><option>India</option><option>International</option></select></F>
            <F label="Nights" hint={`${v.nights + 1} days`}><Input type="number" min={1} max={30} value={v.nights} onChange={(e) => set("nights", Math.max(1, Number(e.target.value) || 1))} /></F>
            <F label="Web address" hint="/packages/…"><Input value={v.slug === "new-holiday" ? "" : v.slug} placeholder={slugify(v.title || "new holiday")} onChange={(e) => set("slug", e.target.value)} /></F>
          </div>
          <F label="Summary"><Textarea rows={3} value={v.summary} onChange={(e) => set("summary", e.target.value)} /></F>
        </Block>

        <Block title="Price">
          <div className="grid gap-4 sm:grid-cols-2">
            <F label="From price per person (₹)"><Input inputMode="numeric" placeholder="Blank = quote on request" value={v.price ?? ""} onChange={(e) => set("price", toNumber(e.target.value))} /></F>
            <F label="Price valid until" hint="optional"><Input type="date" value={v.validUntil ?? ""} onChange={(e) => set("validUntil", e.target.value || null)} /></F>
          </div>
          <F label="Price note"><Input value={v.priceNote} onChange={(e) => set("priceNote", e.target.value)} placeholder="Per person on twin sharing" /></F>
        </Block>

        <Block title="Photos">
          <ImagePicker label="Cover photo" value={[v.image]} onChange={(x) => set("image", x[0] ?? v.image)} />
          <F label="Cover description" hint="for screen readers"><Input value={v.imageAlt} onChange={(e) => set("imageAlt", e.target.value)} placeholder="Houseboat on the Kerala backwaters" /></F>
          <ImagePicker multiple label="Gallery" value={v.gallery} onChange={(x) => set("gallery", x)} />
        </Block>

        <Block title="Who it's for">
          <Chips label="Kind of trip" options={allStyles} value={v.styles} onChange={(x) => set("styles", x)} />
          <MonthPicker value={v.bestMonths} onChange={(x) => set("bestMonths", x)} />
        </Block>

        <Block title="What's included">
          <LineList label="Highlights" value={v.highlights} onChange={(x) => set("highlights", x)} placeholder="Sunset at Radhanagar Beach" />
          <LineList label="Inclusions" value={v.inclusions} onChange={(x) => set("inclusions", x)} placeholder="Hotel stays with breakfast" />
          <LineList label="Not included" value={v.exclusions} onChange={(x) => set("exclusions", x)} placeholder="Flights" />
        </Block>

        <Block title="Day-by-day itinerary">
          {!v.itinerary.length && <p className="text-sm text-muted-foreground">No days yet. Without an itinerary the page says the plan is built around the traveller.</p>}
          <ol className="grid gap-3">
            {v.itinerary.map((d, i) => (
              <li key={i} className="grid gap-2 rounded-xl bg-muted/50 p-3">
                <div className="flex items-center gap-2">
                  <span className="grid size-7 shrink-0 place-items-center rounded-full bg-primary text-xs font-bold text-primary-foreground">{i + 1}</span>
                  <Input aria-label={`Day ${i + 1} title`} value={d.title} onChange={(e) => setDay(i, { title: e.target.value })} placeholder="Arrive in Port Blair" />
                  <RowTools i={i} n={v.itinerary.length} onMove={(a, b) => set("itinerary", move(v.itinerary, a, b))} onRemove={() => set("itinerary", v.itinerary.filter((_, k) => k !== i))} />
                </div>
                <Textarea aria-label={`Day ${i + 1} description`} rows={2} value={d.description} onChange={(e) => setDay(i, { description: e.target.value })} placeholder="What the day looks like" />
                <div className="grid gap-2 sm:grid-cols-3">
                  <Input aria-label={`Day ${i + 1} stops`} value={(d.stops ?? []).join(", ")} onChange={(e) => setDay(i, { stops: e.target.value.split(",") })} placeholder="Stops, comma separated" />
                  <Input aria-label={`Day ${i + 1} overnight`} value={d.overnight ?? ""} onChange={(e) => setDay(i, { overnight: e.target.value || undefined })} placeholder="Overnight in…" />
                  <select aria-label={`Day ${i + 1} pace`} className={nativeSelect} value={d.pace ?? ""} onChange={(e) => setDay(i, { pace: (e.target.value || undefined) as DayPace | undefined })}>
                    <option value="">Pace</option>{paces.map((x) => <option key={x}>{x}</option>)}
                  </select>
                </div>
                <Input aria-label={`Day ${i + 1} tip`} value={d.tip ?? ""} onChange={(e) => setDay(i, { tip: e.target.value || undefined })} placeholder="Planner's tip (optional)" />
              </li>
            ))}
          </ol>
          <Button type="button" variant="outline" size="sm" className="w-fit" onClick={() => set("itinerary", [...v.itinerary, { title: `Day ${v.itinerary.length + 1}`, description: "" }])}><Plus /> Add day</Button>
        </Block>

        <F label="Instagram post link" hint="optional"><Input type="url" value={v.sourceUrl} onChange={(e) => set("sourceUrl", e.target.value)} placeholder="https://www.instagram.com/p/…" /></F>

        <div className="sticky bottom-0 -mx-4 flex flex-wrap gap-2 border-t bg-background/95 px-4 py-3 backdrop-blur">
          <Button type="submit" disabled={!valid}>Save holiday</Button>
          {!isNew && <Button type="button" variant="outline" onClick={onDuplicate}><Copy /> Duplicate</Button>}
        </div>
        {!isNew && <DeleteButton noun="holiday" onConfirm={onDelete} />}
      </form>
    </>
  );
}

