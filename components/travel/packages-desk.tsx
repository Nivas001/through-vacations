"use client";
import { useState } from "react";
import { ChevronRight, ExternalLink, Pencil, Plus, Search } from "lucide-react";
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
        title="Tour packages"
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
        <label className="relative min-w-0 flex-1 basis-56 sm:max-w-sm">
          <Search className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-[var(--cb-muted)]" />
          <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search packages" aria-label="Search packages" className="h-10 w-full border pr-3 pl-10 text-sm" />
        </label>
      </Land>

      {error && <p role="alert" className="rounded-2xl bg-[var(--cb-down-soft)] p-3 text-sm text-[var(--cb-down)]">{error}</p>}

      {visible.length === 0 && <p className="cb-pane p-8 text-center text-sm text-[var(--cb-muted)]">No package matches your search.</p>}
      <ul className="cb-pane divide-y divide-[var(--cb-line)] overflow-hidden">
        {visible.map((p) => (
          <li key={p.id} className="cb-row relative flex items-center gap-4 px-3 py-3 sm:px-4">
            <span className="relative h-16 w-20 shrink-0 overflow-hidden rounded-xl bg-[var(--cb-well)] sm:w-28">
              <Image src={p.image} alt="" fill sizes="112px" className={cn("object-cover", !p.published && "grayscale")} />
            </span>
            <span className="min-w-0 flex-1">
              {/* The whole row opens the editor; the link on the right stays separate. */}
              <button type="button" onClick={() => setEditing(p)} className="block max-w-full truncate text-left text-base font-semibold text-[var(--cb-text)] after:absolute after:inset-0">
                <span className="sr-only">Edit </span>{p.title}
              </button>
              <span className="block truncate text-sm text-[var(--cb-muted)]">{p.region === "India" ? "Domestic" : "International"} · {p.durationLabel}</span>
              <span className="mt-0.5 block text-sm font-medium sm:hidden">{p.price ? `From ${formatINR(p.price)}` : "Price on request"}{!p.published && " · Hidden"}</span>
            </span>
            <span className="hidden w-36 shrink-0 text-sm font-medium tabular-nums sm:block">{p.price ? `From ${formatINR(p.price)}` : "Price on request"}</span>
            <span className="hidden w-44 shrink-0 flex-wrap gap-1.5 md:flex">
              <StatusDot status={p.published ? "success" : "neutral"} label={p.published ? "On website" : "Hidden"} />
              {p.featured && <StatusDot status="info" label="Homepage" />}
            </span>
            <a href={`/packages/${p.slug}`} target="_blank" rel="noreferrer" aria-label={`View ${p.title} on the website`} className="relative z-10 hidden size-10 shrink-0 place-items-center rounded-full text-[var(--cb-muted)] hover:bg-[var(--cb-well)] hover:text-[var(--cb-text)] sm:grid">
              <ExternalLink className="size-[18px]" />
            </a>
            <span aria-hidden="true" className="hidden shrink-0 sm:block"><span className="cb-btn cb-btn-sm"><Pencil className="size-3.5" /> Edit</span></span>
            <ChevronRight aria-hidden="true" className="size-5 shrink-0 text-[var(--cb-faint)] sm:hidden" />
          </li>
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
