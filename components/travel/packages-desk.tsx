"use client";
import { useState } from "react";
import { ExternalLink, Pencil, Plus, Search } from "lucide-react";
import { toast } from "sonner";
import Image from "@/components/ui/loading-image";
import { Sheet, SheetContent } from "@/components/ui/sheet";
import { packages as catalogue } from "@/lib/mock/packages";
import { invalidateLiveCache } from "@/lib/data/live";
import { withoutUnchangedPackages } from "@/lib/data/packages";
import { formatINR } from "@/lib/site";
import { postTravel } from "@/lib/travel/client";
import { blankPackage } from "@/lib/travel/package-draft";
import type { Region, TravelPackage } from "@/lib/types";
import { cn } from "@/lib/utils";
import { Land, RiseTitle, Segmented, StatusDot } from "./corbel/primitives";
import { PackageEditor } from "./package-editor";
import { useTravelFeed } from "./use-travel-feed";

const shippedIds = new Set(catalogue.map((p) => p.id));

export function PackagesDesk({ initial }: { initial: TravelPackage[] }) {
  const { data, setData, error, refresh } = useTravelFeed<TravelPackage[]>("packages");
  const list = data ?? initial;
  const [region, setRegion] = useState<"All" | Region>("All");
  const [editing, setEditing] = useState<TravelPackage | null>(null);
  const [saving, setSaving] = useState(false);

  const [query, setQuery] = useState("");
  const words = query.trim().toLowerCase();
  const visible = list.filter((p) => (region === "All" || p.region === region) && (!words || `${p.title} ${p.destination}`.toLowerCase().includes(words)));

  /** Saves the whole list; only what differs from the built-in catalogue is sent and stored. */
  async function store(next: TravelPackage[], message: string) {
    setSaving(true);
    try {
      await postTravel("packages", withoutUnchangedPackages(next));
      setData(next);
      invalidateLiveCache("packages");
      toast.success(message);
      return true;
    } catch (cause) {
      toast.error(cause instanceof Error ? cause.message : "The package could not be saved.");
      return false;
    } finally {
      setSaving(false);
    }
  }

  async function savePackage(updated: TravelPackage) {
    const exists = list.some((p) => p.id === updated.id);
    const next = exists ? list.map((p) => (p.id === updated.id ? updated : p)) : [updated, ...list];
    if (await store(next, updated.published ? `${updated.title} is saved and live` : `${updated.title} is saved and hidden`)) setEditing(null);
  }

  function duplicate(source: TravelPackage) {
    const stamp = Date.now();
    setEditing({ ...structuredClone(source), id: `pkg-${stamp}`, slug: "", title: `${source.title} (copy)`, published: false, featured: false });
  }

  async function remove(target: TravelPackage) {
    if (await store(list.filter((p) => p.id !== target.id), `${target.title} is deleted`)) setEditing(null);
  }

  return (
    <section className="space-y-6">
      <RiseTitle
        title="Tour Packages"
        subtitle="Add and edit holidays: photos, prices, day plans and what shows on the homepage."
        actions={
          <>
            <button type="button" onClick={refresh} className="cb-btn cb-btn-sm">
              Refresh
            </button>
            <button type="button" onClick={() => setEditing(blankPackage(Date.now()))} className="cb-btn cb-btn-ink cb-btn-sm">
              <Plus className="size-3.5" /> Add tour package
            </button>
          </>
        }
      />

      <Land delay={0.05} className="flex flex-wrap items-center gap-3">
        <Segmented
          layoutId="cb-pkg-region"
          value={region}
          onChange={setRegion}
          items={(["All", "India", "International"] as const).map((r) => ({
            id: r,
            label: `${r === "India" ? "Domestic" : r} (${list.filter((p) => r === "All" || p.region === r).length})`,
          }))}
        />
        <label className="flex h-9 min-w-0 flex-1 items-center gap-2 rounded-full bg-[var(--cb-well)] px-3.5 text-sm text-[var(--cb-text)] sm:max-w-xs">
          <Search className="size-4 shrink-0 text-[var(--cb-muted)]" />
          <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search packages" aria-label="Search packages" className="min-w-0 flex-1 bg-transparent outline-none" />
        </label>
      </Land>

      {error && <p role="alert" className="rounded-2xl bg-[var(--cb-down-soft)] p-3 text-sm text-[var(--cb-down)]">{error}</p>}

      <ul className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        {visible.map((p, idx) => (
          <Land key={p.id} delay={Math.min(idx * 0.03, 0.25)}>
            <li className={cn("cb-pane flex h-full flex-col justify-between gap-3 p-5", !p.published && "opacity-75")}>
              <div>
                <div className="relative mb-4 aspect-[16/9] overflow-hidden rounded-2xl bg-[var(--cb-well)]">
                  <Image src={p.image} alt="" fill sizes="(min-width:1024px) 24rem, (min-width:768px) 50vw, 100vw" className={cn("object-cover", !p.published && "grayscale")} />
                </div>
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
                  label={`${p.published ? "On website" : "Hidden"}${p.featured ? " · Homepage" : ""}`}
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
        <SheetContent className="overflow-y-auto data-[side=right]:w-full data-[side=right]:sm:max-w-3xl">
          {editing && (
            <PackageEditor
              key={editing.id}
              pkg={editing}
              all={list}
              isNew={!list.some((p) => p.id === editing.id)}
              shipped={shippedIds.has(editing.id)}
              saving={saving}
              onSave={savePackage}
              onDuplicate={() => duplicate(editing)}
              onDelete={() => void remove(editing)}
              onCancel={() => setEditing(null)}
            />
          )}
        </SheetContent>
      </Sheet>
    </section>
  );
}
