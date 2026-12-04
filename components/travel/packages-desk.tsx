"use client";
import { useState } from "react";
import { Pencil, Plus, ExternalLink } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { formatINR } from "@/lib/site";
import { postTravel } from "@/lib/travel/client";
import type { Region, TravelPackage, TravelStyle } from "@/lib/types";
import { cn } from "@/lib/utils";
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
    <section className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-2">
          {(["All", "India", "International"] as const).map((r) => (
            <button key={r} type="button" onClick={() => setRegion(r)} className={cn("h-9 rounded-full border px-4 text-xs font-bold transition", region === r ? "border-primary bg-primary text-primary-foreground" : "bg-card")}>
              {r === "India" ? "Domestic" : r} ({list.filter((p) => r === "All" || p.region === r).length})
            </button>
          ))}
        </div>
        <div className="flex gap-2">
          <Button variant="outline" onClick={refresh}>Refresh</Button>
          <Button onClick={() => setEditing(createNew())}><Plus /> Add tour package</Button>
        </div>
      </div>

      {error && <p role="alert" className="text-sm text-destructive">{error}</p>}

      <ul className="grid gap-3 md:grid-cols-2 lg:grid-cols-3">
        {visible.map((p) => (
          <li key={p.id} className={cn("flex flex-col justify-between gap-3 rounded-2xl border bg-card p-4", !p.published && "border-dashed opacity-75")}>
            <div>
              <div className="flex items-start justify-between gap-2">
                <div>
                  <p className="text-[0.65rem] font-extrabold tracking-wider text-brand uppercase">
                    {p.region === "India" ? "Domestic" : "International"} · {p.durationLabel}
                  </p>
                  <h3 className="mt-0.5 font-display text-xl font-extrabold">{p.title}</h3>
                  <p className="text-xs text-muted-foreground">{p.destination} · {p.price ? formatINR(p.price) : "Quote on request"}</p>
                </div>
                <Button variant="ghost" size="icon-sm" onClick={() => setEditing(p)} aria-label={`Edit ${p.title}`}>
                  <Pencil className="size-4" />
                </Button>
              </div>
              <div className="mt-2.5 flex flex-wrap gap-1">
                {p.styles.map((s) => (
                  <span key={s} className="rounded-full bg-secondary px-2 py-0.5 text-[0.62rem] font-bold text-secondary-foreground">{s}</span>
                ))}
              </div>
            </div>
            <div className="flex items-center justify-between border-t pt-2.5 text-xs">
              <span className={p.published ? "font-bold text-emerald-700 dark:text-emerald-300" : "text-muted-foreground"}>
                {p.published ? "Published" : "Hidden"}{p.featured ? " · Featured" : ""}
              </span>
              <a href={`/packages/${p.slug}`} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 font-bold text-brand hover:underline">
                View <ExternalLink className="size-3" />
              </a>
            </div>
          </li>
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
  const [highlightsText, setHighlightsText] = useState(pkg.highlights.join("\n"));
  const [inclusionsText, setInclusionsText] = useState(pkg.inclusions.join("\n"));
  const [exclusionsText, setExclusionsText] = useState(pkg.exclusions.join("\n"));

  function toggleStyle(s: TravelStyle) {
    setV((cur) => ({
      ...cur,
      styles: cur.styles.includes(s) ? cur.styles.filter((x) => x !== s) : [...cur.styles, s],
    }));
  }

  function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!v.title.trim() || !v.slug.trim()) return toast.error("Title and URL slug are required.");
    onSave({
      ...v,
      title: v.title.trim(),
      slug: v.slug.trim().toLowerCase().replace(/[^a-z0-9-]+/g, "-"),
      destination: v.destination.trim() || v.title.trim(),
      durationLabel: v.durationLabel.trim() || `${v.nights} nights / ${v.days} days`,
      highlights: highlightsText.split("\n").map((s) => s.trim()).filter(Boolean),
      inclusions: inclusionsText.split("\n").map((s) => s.trim()).filter(Boolean),
      exclusions: exclusionsText.split("\n").map((s) => s.trim()).filter(Boolean),
    });
  }

  return (
    <form onSubmit={submit} className="space-y-4 px-4 pb-10">
      <SheetHeader className="px-0">
        <SheetTitle className="font-display text-2xl font-extrabold">{pkg.title ? `Edit ${pkg.title}` : "New tour package"}</SheetTitle>
        <SheetDescription>Saved directly to Cloudflare D1 so Domestic &amp; International pages stay live.</SheetDescription>
      </SheetHeader>

      <div className="grid grid-cols-2 gap-3">
        <label className="flex items-center justify-between rounded-xl bg-muted px-3 py-2 text-xs font-bold">
          Published <Switch checked={v.published} onCheckedChange={(x) => setV((c) => ({ ...c, published: x }))} />
        </label>
        <label className="flex items-center justify-between rounded-xl bg-muted px-3 py-2 text-xs font-bold">
          Featured <Switch checked={v.featured} onCheckedChange={(x) => setV((c) => ({ ...c, featured: x }))} />
        </label>
      </div>

      <div className="grid gap-3 sm:grid-cols-2">
        <label className="space-y-1">
          <span className="text-xs font-bold">Tour title *</span>
          <Input required value={v.title} onChange={(e) => setV((c) => ({ ...c, title: e.target.value }))} />
        </label>
        <label className="space-y-1">
          <span className="text-xs font-bold">URL slug *</span>
          <Input required value={v.slug} onChange={(e) => setV((c) => ({ ...c, slug: e.target.value }))} />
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
          <span className="text-xs font-bold">Nights</span>
          <Input type="number" min={1} max={30} value={v.nights} onChange={(e) => setV((c) => ({ ...c, nights: Number(e.target.value) || 1, days: (Number(e.target.value) || 1) + 1 }))} />
        </label>
        <label className="space-y-1">
          <span className="text-xs font-bold">Starting price (₹, blank = quote)</span>
          <Input inputMode="numeric" value={v.price ?? ""} onChange={(e) => setV((c) => ({ ...c, price: e.target.value.trim() ? Number(e.target.value) || null : null }))} />
        </label>
      </div>

      <label className="block space-y-1">
        <span className="text-xs font-bold">Tagline</span>
        <Input value={v.tagline} onChange={(e) => setV((c) => ({ ...c, tagline: e.target.value }))} />
      </label>

      <label className="block space-y-1">
        <span className="text-xs font-bold">Summary</span>
        <Textarea rows={3} value={v.summary} onChange={(e) => setV((c) => ({ ...c, summary: e.target.value }))} />
      </label>

      <div>
        <span className="mb-1.5 block text-xs font-bold">Traveller types &amp; styles</span>
        <div className="flex flex-wrap gap-1.5">
          {ALL_STYLES.map((s) => (
            <button key={s} type="button" onClick={() => toggleStyle(s)} className={cn("h-8 rounded-full border px-3 text-xs font-bold", v.styles.includes(s) ? "border-primary bg-primary text-primary-foreground" : "bg-background")}>
              {s}
            </button>
          ))}
        </div>
      </div>

      <label className="block space-y-1">
        <span className="text-xs font-bold">Highlights (1 per line)</span>
        <Textarea rows={3} value={highlightsText} onChange={(e) => setHighlightsText(e.target.value)} />
      </label>
      <label className="block space-y-1">
        <span className="text-xs font-bold">Inclusions (1 per line)</span>
        <Textarea rows={3} value={inclusionsText} onChange={(e) => setInclusionsText(e.target.value)} />
      </label>
      <label className="block space-y-1">
        <span className="text-xs font-bold">Exclusions (1 per line)</span>
        <Textarea rows={2} value={exclusionsText} onChange={(e) => setExclusionsText(e.target.value)} />
      </label>

      <div className="flex justify-end gap-2 pt-2">
        <Button type="button" variant="outline" onClick={onCancel}>Cancel</Button>
        <Button type="submit" disabled={saving}>{saving ? "Saving…" : "Save package"}</Button>
      </div>
    </form>
  );
}
