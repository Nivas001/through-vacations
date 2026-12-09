"use client";
import { useState } from "react";
import { ExternalLink, Pencil, Plus, Sparkles, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { formatINR } from "@/lib/site";
import { postTravel } from "@/lib/travel/client";
import type { ItineraryDay, PackageMode, Region, TravelPackage, TravelStyle } from "@/lib/types";
import { cn } from "@/lib/utils";
import { Land, RiseTitle, Segmented, StatusDot } from "./corbel/primitives";
import { useTravelFeed } from "./use-travel-feed";

const ALL_STYLES: TravelStyle[] = ["Solo", "Couples", "Honeymoon", "Family", "Friends", "Group", "Beach", "Nature", "City", "Culture"];

export function PackagesDesk({ initial }: { initial: TravelPackage[] }) {
  const { data, setData, error, refresh } = useTravelFeed<TravelPackage[]>("packages");
  const list = data ?? initial;
  const [region, setRegion] = useState<"All" | Region>("All");
  const [editing, setEditing] = useState<TravelPackage | null>(null);
  const [saving, setSaving] = useState(false);

  const visible = list.filter((p) => region === "All" || p.region === region);

  function createNew(): TravelPackage {
    const id = `pkg-${Date.now()}`;
    return {
      id,
      slug: `new-tour-${Date.now().toString().slice(-4)}`,
      title: "",
      tagline: "",
      destination: "",
      region: "India",
      nights: 3,
      days: 4,
      durationLabel: "3 nights / 4 days",
      summary: "",
      image: "/media/kashmir.webp",
      imageAlt: "",
      gallery: [],
      price: null,
      currency: "INR",
      priceNote: "Final price & inclusions confirmed on WhatsApp.",
      validUntil: null,
      styles: ["Solo", "Couples", "Family"],
      bestMonths: [10, 11, 12, 1, 2, 3],
      highlights: [],
      inclusions: [],
      exclusions: [],
      itinerary: [],
      sourceUrl: "https://throughvacations.com",
      featured: false,
      published: true,
    };
  }

  async function savePackage(updated: TravelPackage) {
    setSaving(true);
    try {
      const exists = list.some((p) => p.id === updated.id);
      const next = exists ? list.map((p) => (p.id === updated.id ? updated : p)) : [updated, ...list];
      await postTravel("packages", next);
      setData(next);
      setEditing(null);
      toast.success("Tour package saved to Cloudflare D1");
    } catch (cause) {
      toast.error(cause instanceof Error ? cause.message : "Could not save package.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <section className="space-y-6">
      <RiseTitle
        title="Tour Packages"
        subtitle="Manage domestic and international itineraries, pricing, highlights, and live publishing visibility."
        actions={
          <>
            <button type="button" onClick={refresh} className="cb-btn cb-btn-sm">
              Refresh
            </button>
            <button type="button" onClick={() => setEditing(createNew())} className="cb-btn cb-btn-ink cb-btn-sm">
              <Plus className="size-3.5" /> Add tour package
            </button>
          </>
        }
      />

      <Land delay={0.05}>
        <Segmented
          layoutId="cb-pkg-region"
          value={region}
          onChange={setRegion}
          items={(["All", "India", "International"] as const).map((r) => ({
            id: r,
            label: `${r === "India" ? "Domestic" : r} (${list.filter((p) => r === "All" || p.region === r).length})`,
          }))}
        />
      </Land>

      {error && <p role="alert" className="rounded-2xl bg-[var(--cb-down-soft)] p-3 text-sm text-[var(--cb-down)]">{error}</p>}

      <ul className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        {visible.map((p, idx) => (
          <Land key={p.id} delay={Math.min(idx * 0.03, 0.25)}>
            <li className={cn("cb-pane flex h-full flex-col justify-between gap-3 p-5", !p.published && "opacity-75")}>
              <div>
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <p className="text-[0.65rem] font-extrabold tracking-wider text-[var(--cb-primary)] uppercase">
                      {p.region === "India" ? "Domestic" : "International"} · {p.durationLabel}
                    </p>
                    <h3 className="mt-0.5 font-display text-xl font-bold text-[var(--cb-text)]">{p.title}</h3>
                    <p className="text-xs text-[var(--cb-muted)]">{p.destination} · {p.price ? formatINR(p.price) : "Quote on request"}</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setEditing(p)}
                    aria-label={`Edit ${p.title}`}
                    className="grid size-8 shrink-0 place-items-center rounded-full bg-[var(--cb-well)] text-[var(--cb-text)] transition hover:bg-[var(--cb-line)]"
                  >
                    <Pencil className="size-3.5" />
                  </button>
                </div>
                <div className="mt-3 flex flex-wrap gap-1.5">
                  {p.styles.map((s) => (
                    <span key={s} className="rounded-full bg-[var(--cb-well)] px-2.5 py-0.5 text-[0.65rem] font-semibold text-[var(--cb-text)]">{s}</span>
                  ))}
                </div>
              </div>
              <div className="flex items-center justify-between border-t border-[var(--cb-line)] pt-3 text-xs">
                <StatusDot
                  status={p.published ? "success" : "neutral"}
                  label={`${p.published ? "Published" : "Hidden"}${p.featured ? " · Featured" : ""}`}
                />
                <a href={`/packages/${p.slug}`} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 font-semibold text-[var(--cb-primary)] hover:underline">
                  View <ExternalLink className="size-3" />
                </a>
              </div>
            </li>
          </Land>
        ))}
      </ul>

      <Sheet open={Boolean(editing)} onOpenChange={(o) => !o && !saving && setEditing(null)}>
        <SheetContent className="w-full overflow-y-auto sm:max-w-xl">
          {editing && <PackageEditorForm pkg={editing} saving={saving} onSave={savePackage} onCancel={() => setEditing(null)} />}
        </SheetContent>
      </Sheet>
    </section>
  );
}

function PackageEditorForm({
  pkg, saving, onSave, onCancel,
}: {
  pkg: TravelPackage;
  saving: boolean;
  onSave: (p: TravelPackage) => void;
  onCancel: () => void;
}) {
  const [v, setV] = useState<TravelPackage>(pkg);
  const [galleryText, setGalleryText] = useState(pkg.gallery.join("\n"));
  const [inclusionsText, setInclusionsText] = useState(pkg.inclusions.join("\n"));
  const [exclusionsText, setExclusionsText] = useState(pkg.exclusions.join("\n"));
  const [itinerary, setItinerary] = useState<ItineraryDay[]>(pkg.itinerary ?? []);
  const [modes, setModes] = useState<PackageMode[]>(pkg.modes ?? []);

  function toggleStyle(s: TravelStyle) {
    setV((cur) => ({
      ...cur,
      styles: cur.styles.includes(s) ? cur.styles.filter((x) => x !== s) : [...cur.styles, s],
    }));
  }

  function addPresetInclusion(line: string) {
    setInclusionsText((cur) => (cur.includes(line) ? cur : cur.trim() ? `${cur.trim()}\n${line}` : line));
  }

  function addDay() {
    setItinerary((cur) => [...cur, { title: `Day ${cur.length + 1} Sightseeing`, description: "", stops: [], overnight: v.destination || "" }]);
  }

  function updateModePrice(modeIdx: number, planIdx: number, nextPrice: number) {
    setModes((cur) =>
      cur.map((m, mi) =>
        mi !== modeIdx
          ? m
          : {
              ...m,
              plans: m.plans.map((p, pi) => (pi !== planIdx ? p : { ...p, pricePerPerson: Math.max(0, nextPrice) })),
            },
      ),
    );
  }

  function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!v.title.trim() || !v.slug.trim()) return toast.error("Title and URL slug are required.");
    const cleanedModes = modes.length ? modes : undefined;
    const lowestModePrice = cleanedModes
      ? Math.min(...cleanedModes.flatMap((m) => m.plans.map((p) => p.pricePerPerson)))
      : v.price;
    onSave({
      ...v,
      title: v.title.trim(),
      slug: v.slug.trim().toLowerCase().replace(/[^a-z0-9-]+/g, "-"),
      destination: v.destination.trim() || v.title.trim(),
      durationLabel: v.durationLabel.trim() || `${v.nights} nights / ${v.days} days`,
      price: cleanedModes ? lowestModePrice : v.price,
      gallery: galleryText.split("\n").map((s) => s.trim()).filter(Boolean),
      inclusions: inclusionsText.split("\n").map((s) => s.trim()).filter(Boolean),
      exclusions: exclusionsText.split("\n").map((s) => s.trim()).filter(Boolean),
      itinerary: itinerary.filter((d) => d.title.trim()),
      modes: cleanedModes,
      extraDetailsTitle: v.extraDetailsTitle?.trim() || undefined,
      extraDetailsBody: v.extraDetailsBody?.trim() || undefined,
    });
  }

  return (
    <form onSubmit={submit} className="space-y-5 px-4 pb-10">
      <SheetHeader className="px-0">
        <SheetTitle className="font-display text-2xl font-extrabold">{pkg.title ? `Edit ${pkg.title}` : "New tour package"}</SheetTitle>
        <SheetDescription>Fill only the must-have details below. Optional Extra Details automatically appear on the website when filled.</SheetDescription>
      </SheetHeader>

      <div className="grid grid-cols-2 gap-3">
        <label className="flex items-center justify-between rounded-xl bg-muted px-3 py-2 text-xs font-bold">
          Published <Switch checked={v.published} onCheckedChange={(x) => setV((c) => ({ ...c, published: x }))} />
        </label>
        <label className="flex items-center justify-between rounded-xl bg-muted px-3 py-2 text-xs font-bold">
          Featured <Switch checked={v.featured} onCheckedChange={(x) => setV((c) => ({ ...c, featured: x }))} />
        </label>
      </div>

      {/* 1. Essentials */}
      <div className="space-y-3 rounded-2xl border p-4">
        <p className="font-mono text-[0.65rem] font-extrabold tracking-[0.16em] text-brand uppercase">1. Essentials</p>
        <div className="grid gap-3 sm:grid-cols-2">
          <label className="space-y-1">
            <span className="text-xs font-bold">Tour title *</span>
            <Input required value={v.title} onChange={(e) => setV((c) => ({ ...c, title: e.target.value }))} placeholder="e.g. Munnar & Alleppey" />
          </label>
          <label className="space-y-1">
            <span className="text-xs font-bold">URL slug *</span>
            <Input required value={v.slug} onChange={(e) => setV((c) => ({ ...c, slug: e.target.value }))} placeholder="e.g. munnar-alleppey" />
          </label>
          <label className="space-y-1">
            <span className="text-xs font-bold">Region</span>
            <select value={v.region} onChange={(e) => setV((c) => ({ ...c, region: e.target.value as Region }))} className="h-9 w-full rounded-lg border bg-background px-2.5 text-sm">
              <option value="India">Domestic (India)</option>
              <option value="International">International</option>
            </select>
          </label>
          <label className="space-y-1">
            <span className="text-xs font-bold">Destination</span>
            <Input value={v.destination} onChange={(e) => setV((c) => ({ ...c, destination: e.target.value }))} />
          </label>
          <label className="space-y-1">
            <span className="text-xs font-bold">Duration label</span>
            <Input value={v.durationLabel} onChange={(e) => setV((c) => ({ ...c, durationLabel: e.target.value }))} placeholder="e.g. 1N/2D – 3N/4D" />
          </label>
          <label className="space-y-1">
            <span className="text-xs font-bold">Starting price (₹, blank = quote)</span>
            <Input inputMode="numeric" value={v.price ?? ""} onChange={(e) => setV((c) => ({ ...c, price: e.target.value.trim() ? Number(e.target.value) || null : null }))} />
          </label>
        </div>

        <label className="block space-y-1">
          <span className="text-xs font-bold">Short 1-line tagline</span>
          <Input value={v.tagline} onChange={(e) => setV((c) => ({ ...c, tagline: e.target.value }))} placeholder="e.g. Misty tea estates & Nilgiri viewpoints" />
        </label>

        <div className="grid gap-3 sm:grid-cols-2">
          <label className="space-y-1">
            <span className="text-xs font-bold">Cover photo path / URL</span>
            <Input value={v.image} onChange={(e) => setV((c) => ({ ...c, image: e.target.value }))} placeholder="/media/ooty.webp" />
          </label>
          <label className="space-y-1">
            <span className="text-xs font-bold">Gallery photos (1 URL per line, 3 recommended)</span>
            <Textarea rows={2} value={galleryText} onChange={(e) => setGalleryText(e.target.value)} placeholder="/media/ooty-2.webp" />
          </label>
        </div>

        <div>
          <span className="mb-1.5 block text-xs font-bold">Traveller types &amp; styles</span>
          <div className="flex flex-wrap gap-1.5">
            {ALL_STYLES.map((s) => (
              <button key={s} type="button" onClick={() => toggleStyle(s)} className={cn("h-7 rounded-full border px-2.5 text-[0.7rem] font-bold", v.styles.includes(s) ? "border-primary bg-primary text-primary-foreground" : "bg-background")}>
                {s}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* 2. Multi-Mode & Duration Pricing (when configured, e.g. Ooty & Pondicherry) */}
      {modes.length > 0 && (
        <div className="space-y-3 rounded-2xl border p-4">
          <p className="font-mono text-[0.65rem] font-extrabold tracking-[0.16em] text-brand uppercase">2. Modes &amp; Duration Rates ({modes.length} Modes)</p>
          {modes.map((m, mi) => (
            <div key={m.id} className="rounded-xl bg-muted/50 p-3 space-y-2">
              <p className="text-xs font-extrabold">{m.label} <span className="font-normal text-muted-foreground">({m.pickupDrop})</span></p>
              <div className="grid grid-cols-3 gap-2">
                {m.plans.map((p, pi) => (
                  <label key={p.durationLabel} className="space-y-1">
                    <span className="block font-mono text-[0.62rem] font-bold text-muted-foreground">{p.nights}N/{p.days}D (₹)</span>
                    <Input
                      type="number"
                      className="h-8 text-xs tabular-nums"
                      value={p.pricePerPerson}
                      onChange={(e) => updateModePrice(mi, pi, Number(e.target.value) || 0)}
                    />
                  </label>
                ))}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* 3. Visual Day-by-Day Itinerary (for standard packages) */}
      {modes.length === 0 && (
        <div className="space-y-3 rounded-2xl border p-4">
          <div className="flex items-center justify-between">
            <p className="font-mono text-[0.65rem] font-extrabold tracking-[0.16em] text-brand uppercase">2. Visual Day-by-Day Stops ({itinerary.length})</p>
            <Button type="button" size="sm" variant="outline" className="h-7 text-xs" onClick={addDay}><Plus className="size-3" /> Add Day</Button>
          </div>
          {itinerary.map((day, i) => (
            <div key={i} className="space-y-2 rounded-xl bg-muted/50 p-3">
              <div className="flex items-center justify-between gap-2">
                <span className="font-mono text-[0.65rem] font-extrabold text-brand uppercase">Day {String(i + 1).padStart(2, "0")}</span>
                <button type="button" onClick={() => setItinerary((cur) => cur.filter((_, idx) => idx !== i))} className="text-destructive hover:opacity-75" aria-label="Remove day">
                  <Trash2 className="size-3.5" />
                </button>
              </div>
              <Input
                value={day.title}
                onChange={(e) => setItinerary((cur) => cur.map((d, idx) => (idx === i ? { ...d, title: e.target.value } : d)))}
                placeholder="Day title (e.g. Arrival & Botanical Garden)"
                className="h-8 text-xs"
              />
              <Input
                value={(day.stops ?? []).join(", ")}
                onChange={(e) => setItinerary((cur) => cur.map((d, idx) => (idx === i ? { ...d, stops: e.target.value.split(",").map((s) => s.trim()).filter(Boolean) } : d)))}
                placeholder="Stop chips (comma-separated, e.g. Botanical Garden, Ooty Lake)"
                className="h-8 text-xs"
              />
              <Textarea
                rows={2}
                value={day.description}
                onChange={(e) => setItinerary((cur) => cur.map((d, idx) => (idx === i ? { ...d, description: e.target.value } : d)))}
                placeholder="Short day summary..."
                className="text-xs"
              />
            </div>
          ))}
        </div>
      )}

      {/* 4. Inclusions & Exclusions */}
      <div className="space-y-3 rounded-2xl border p-4">
        <p className="font-mono text-[0.65rem] font-extrabold tracking-[0.16em] text-brand uppercase">Inclusions &amp; Exclusions</p>
        <div className="flex flex-wrap gap-1.5">
          {["Hotel accommodation", "Daily breakfast", "Private AC car", "Driver, fuel, tolls & parking", "24×7 WhatsApp support"].map((preset) => (
            <button key={preset} type="button" onClick={() => addPresetInclusion(preset)} className="rounded-full bg-secondary px-2.5 py-0.5 text-[0.68rem] font-bold text-secondary-foreground hover:bg-primary hover:text-primary-foreground">
              + {preset}
            </button>
          ))}
        </div>
        <label className="block space-y-1">
          <span className="text-xs font-bold">Inclusions (1 per line)</span>
          <Textarea rows={3} value={inclusionsText} onChange={(e) => setInclusionsText(e.target.value)} />
        </label>
        <label className="block space-y-1">
          <span className="text-xs font-bold">Exclusions (1 per line)</span>
          <Textarea rows={2} value={exclusionsText} onChange={(e) => setExclusionsText(e.target.value)} />
        </label>
      </div>

      {/* 5. Optional Extra Details (Renders on Public Page ONLY When Filled!) */}
      <div className="space-y-2.5 rounded-2xl border-2 border-amber-500/40 bg-amber-500/[0.05] p-4">
        <p className="inline-flex items-center gap-1.5 font-mono text-[0.65rem] font-extrabold tracking-[0.16em] text-amber-800 uppercase dark:text-amber-300">
          <Sparkles className="size-3.5" /> Optional Extra Details (Shows on Website When Filled)
        </p>
        <p className="text-[0.72rem] text-muted-foreground">
          Leave blank to hide automatically. Add seasonal alerts, toy train / permit tips, special offers, or custom travel notes here and they will display cleanly on the package page.
        </p>
        <Input
          value={v.extraDetailsTitle ?? ""}
          onChange={(e) => setV((c) => ({ ...c, extraDetailsTitle: e.target.value }))}
          placeholder="Optional heading (e.g. Good to Know · Nilgiri Toy Train Tip)"
          className="h-9 bg-background text-xs"
        />
        <Textarea
          rows={3}
          value={v.extraDetailsBody ?? ""}
          onChange={(e) => setV((c) => ({ ...c, extraDetailsBody: e.target.value }))}
          placeholder="Optional extra details shown to travellers..."
          className="bg-background text-xs"
        />
      </div>

      <div className="flex justify-end gap-2 pt-2">
        <Button type="button" variant="outline" onClick={onCancel}>Cancel</Button>
        <Button type="submit" disabled={saving}>{saving ? "Saving…" : "Save package"}</Button>
      </div>
    </form>
  );
}
