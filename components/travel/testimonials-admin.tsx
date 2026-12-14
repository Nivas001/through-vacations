"use client";
import { ListSkeleton } from "@/components/ui/loading-skeletons";

import Image from "@/components/ui/loading-image";
import { useCallback, useEffect, useMemo, useState } from "react";
import { CheckCircle2, Eye, EyeOff, Home, ImagePlus, Package, Pencil, Plus, Star, Trash2, Upload, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { useLivePackages } from "@/lib/data/live";
import type { TestimonialItem } from "@/lib/data/testimonials";
import { isSafeTestimonialPhoto } from "@/lib/url-safety";
import { cn } from "@/lib/utils";

type Draft = {
  id?: string;
  customerName: string;
  destination: string;
  packageSlug: string;
  tripDuration: string;
  travelDate: string;
  rating: number;
  quote: string;
  source: string;
  photos: string[];
  featured: boolean;
  sortOrder: number;
  published: boolean;
};

const emptyDraft: Draft = {
  customerName: "",
  destination: "",
  packageSlug: "",
  tripDuration: "",
  travelDate: "",
  rating: 5,
  quote: "",
  source: "Google Reviews",
  photos: [],
  featured: false,
  sortOrder: 100,
  published: true,
};

/** Compress an uploaded image file on client canvas into a crisp WebP data URL for D1 storage. */
async function compressImage(file: File): Promise<string> {
  const bitmap = await createImageBitmap(file);
  const maxDim = 960;
  const scale = Math.min(1, maxDim / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.max(1, Math.round(bitmap.width * scale));
  canvas.height = Math.max(1, Math.round(bitmap.height * scale));
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Canvas unavailable");
  ctx.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  bitmap.close();
  return canvas.toDataURL("image/webp", 0.78);
}

export function TestimonialsAdminManager() {
  const packages = useLivePackages();
  const sortedPackages = useMemo(
    () => [...packages].sort((a, b) => a.title.localeCompare(b.title)),
    [packages],
  );
  const packageTitleBySlug = useMemo(
    () => new Map(packages.map((p) => [p.slug, p.title])),
    [packages],
  );
  const [loaded, setLoaded] = useState(false);
  const [loadError, setLoadError] = useState("");
  const [reviews, setReviews] = useState<TestimonialItem[]>([]);
  const [draft, setDraft] = useState<Draft | null>(null);
  const [photoUrlInput, setPhotoUrlInput] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [version, setVersion] = useState(0);

  const reload = useCallback(() => setVersion((v) => v + 1), []);

  useEffect(() => {
    const controller = new AbortController();
    fetch("/api/services?kind=all_testimonials", { cache: "no-store", signal: controller.signal })
      .then(async (res) => {
        if (!res.ok) throw new Error("Could not load testimonials.");
        if (controller.signal.aborted) return;
        const d = (await res.json()) as { testimonials?: TestimonialItem[] };
        setReviews(d.testimonials ?? []);
        setLoadError("");
      })
      .catch(() => { if (!controller.signal.aborted) setLoadError("Could not load testimonials. Please try again."); })
      .finally(() => { if (!controller.signal.aborted) setLoaded(true); });
    return () => controller.abort();
  }, [version]);

  const featuredCount = reviews.filter((r) => r.published && r.featured).length;
  const pendingCount = reviews.filter((r) => !r.published && Boolean(r.bookingReference)).length;

  async function saveDraft(e: React.FormEvent) {
    e.preventDefault();
    if (!draft || busy) return;
    setBusy(true);
    setError("");
    try {
      const action = draft.id ? "update_testimonial" : "create_testimonial";
      const res = await fetch("/api/services", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action, ...draft }),
      });
      const data = (await res.json().catch(() => ({}))) as { error?: string };
      if (!res.ok) throw new Error(data.error || "Could not save testimonial.");
      setDraft(null);
      setPhotoUrlInput("");
      reload();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Could not save testimonial.");
    } finally {
      setBusy(false);
    }
  }

  async function quickUpdate(item: TestimonialItem, patch: Partial<TestimonialItem>) {
    setBusy(true);
    try {
      await fetch("/api/services", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "update_testimonial", ...item, ...patch }),
      });
      reload();
    } finally {
      setBusy(false);
    }
  }

  async function deleteItem(id: string) {
    setBusy(true);
    try {
      await fetch("/api/services", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "delete_testimonial", id }),
      });
      if (draft?.id === id) setDraft(null);
      reload();
    } finally {
      setBusy(false);
    }
  }

  async function handleFileUpload(files: FileList | null) {
    if (!files || !draft) return;
    setError("");
    const added: string[] = [];
    for (const file of Array.from(files).slice(0, Math.max(0, 8 - draft.photos.length))) {
      try {
        added.push(await compressImage(file));
      } catch {
        setError("One of the selected images could not be read.");
      }
    }
    if (added.length) setDraft((prev) => (prev ? { ...prev, photos: [...prev.photos, ...added].slice(0, 8) } : prev));
  }

  function addPhotoUrl() {
    const clean = photoUrlInput.trim();
    if (!clean || !draft) return;
    setDraft((prev) => (prev ? { ...prev, photos: [...prev.photos, clean].slice(0, 8) } : prev));
    setPhotoUrlInput("");
  }

  return (
    <section className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border bg-card p-5">
        <div>
          <h2 className="font-display text-xl font-extrabold">
            Customer Testimonials ({reviews.length})
            {pendingCount > 0 && (
              <span className="ml-2 rounded-full bg-amber-500/20 px-2.5 py-0.5 align-middle text-xs font-extrabold text-amber-800 dark:text-amber-300">
                {pendingCount} pending approval
              </span>
            )}
          </h2>
          <p className="mt-0.5 text-xs text-muted-foreground">
            Feature verified reviews in the Homepage Flex Carousel ({featuredCount} featured now). Approving a customer-submitted review automatically unlocks their <strong>Trip Stories</strong> badge.
          </p>
        </div>
        <Button onClick={() => { setError(""); setDraft({ ...emptyDraft }); }}>
          <Plus className="size-4" /> Add testimonial
        </Button>
      </div>

      {!loaded && <ListSkeleton label="Loading testimonials…" />}
      {loadError && <div role="alert" className="text-sm text-destructive">{loadError} <button type="button" onClick={reload} className="underline">Try again</button></div>}
      {/* Add / Edit Form */}
      {draft && (
        <form onSubmit={saveDraft} className="space-y-5 rounded-3xl border-2 border-primary/30 bg-card p-6 shadow-sm">
          <div className="flex items-center justify-between gap-3">
            <h3 className="font-display text-xl font-extrabold">{draft.id ? `Edit ${draft.customerName}` : "Add new testimonial"}</h3>
            <Button type="button" variant="ghost" size="icon" onClick={() => setDraft(null)} aria-label="Close editor"><X className="size-4" /></Button>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="grid gap-1.5"><Label className="font-bold">Customer name</Label><Input required className="h-11" value={draft.customerName} onChange={(e) => setDraft({ ...draft, customerName: e.target.value })} placeholder="e.g. Bhuvaneswar" /></div>
            <div className="grid gap-1.5"><Label className="font-bold">Destination</Label><Input required className="h-11" value={draft.destination} onChange={(e) => setDraft({ ...draft, destination: e.target.value })} placeholder="e.g. Phu Quoc, Vietnam" /></div>
            <div className="grid gap-1.5 sm:col-span-2">
              <Label className="font-bold">Linked package (optional)</Label>
              <select
                value={draft.packageSlug}
                onChange={(e) => setDraft({ ...draft, packageSlug: e.target.value })}
                className="h-11 rounded-md border bg-background px-3 text-sm"
              >
                <option value="">Auto-match by destination</option>
                {sortedPackages.map((p) => (
                  <option key={p.slug} value={p.slug}>
                    {p.title} ({p.region === "India" ? "Domestic" : "International"}{p.isCombo ? " · Combo" : ""})
                  </option>
                ))}
              </select>
              <p className="text-xs text-muted-foreground">
                Pick a specific package to show this review only on that package page, or leave on auto-match to match by destination name.
              </p>
            </div>
            <div className="grid gap-1.5"><Label className="font-bold">Trip duration (optional)</Label><Input className="h-11" value={draft.tripDuration} onChange={(e) => setDraft({ ...draft, tripDuration: e.target.value })} placeholder="e.g. 5 Nights / 6 Days" /></div>
            <div className="grid gap-1.5"><Label className="font-bold">Review platform</Label><Input className="h-11" value={draft.source} onChange={(e) => setDraft({ ...draft, source: e.target.value })} placeholder="Google Reviews" /></div>
            <div className="grid gap-1.5">
              <Label className="font-bold">Rating</Label>
              <select value={draft.rating} onChange={(e) => setDraft({ ...draft, rating: Number(e.target.value) })} className="h-11 rounded-md border bg-background px-3 text-sm">
                {[5, 4, 3, 2, 1].map((n) => <option key={n} value={n}>{n} Stars</option>)}
              </select>
            </div>
            <div className="grid gap-1.5"><Label className="font-bold">Display order (lower = first)</Label><Input type="number" min={0} max={9999} className="h-11" value={draft.sortOrder} onChange={(e) => setDraft({ ...draft, sortOrder: Number(e.target.value) || 100 })} /></div>
          </div>

          <div className="grid gap-1.5">
            <Label className="font-bold">Customer words</Label>
            <Textarea required rows={4} value={draft.quote} onChange={(e) => setDraft({ ...draft, quote: e.target.value })} placeholder="Paste genuine customer review text..." />
          </div>

          {/* Photo Manager */}
          <div className="space-y-3 rounded-2xl border bg-background p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <Label className="flex items-center gap-1.5 font-bold"><ImagePlus className="size-4 text-brand" /> Trip photos ({draft.photos.length}/8)</Label>
              <label className="inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-lg border bg-card px-3 text-xs font-bold hover:bg-muted">
                <Upload className="size-3.5" /> Upload photo(s)
                <input type="file" accept="image/*" multiple className="hidden" onChange={(e) => void handleFileUpload(e.target.files)} />
              </label>
            </div>

            <div className="flex gap-2">
              <Input
                value={photoUrlInput}
                onChange={(e) => setPhotoUrlInput(e.target.value)}
                placeholder="/media/testimonials/image1.png or https://..."
                className="h-10 text-xs"
              />
              <Button type="button" variant="outline" size="sm" onClick={addPhotoUrl}>Add URL</Button>
            </div>

            {draft.photos.length > 0 && (
              <div className="grid grid-cols-3 gap-2.5 sm:grid-cols-4">
                {draft.photos.map((src, idx) => (
                  <div key={`${src.slice(0, 32)}-${idx}`} className="group relative aspect-[4/3] overflow-hidden rounded-xl border bg-muted">
                    {isSafeTestimonialPhoto(src) ? (
                      <Image src={src} alt={`Photo ${idx + 1}`} fill unoptimized={src.startsWith("data:")} sizes="140px" className="object-cover" />
                    ) : (
                      <span className="grid size-full place-items-center p-2 text-center text-[11px] font-semibold text-destructive">Blocked invalid photo</span>
                    )}
                    <button
                      type="button"
                      aria-label={`Remove photo ${idx + 1}`}
                      onClick={() => setDraft({ ...draft, photos: draft.photos.filter((_, i) => i !== idx) })}
                      className="absolute top-1.5 right-1.5 grid size-6 place-items-center rounded-full bg-black/75 text-white hover:bg-rose-600"
                    >
                      <X className="size-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-5 text-sm font-semibold">
            <label className="flex cursor-pointer items-center gap-2">
              <input type="checkbox" checked={draft.featured} onChange={(e) => setDraft({ ...draft, featured: e.target.checked })} className="size-4 accent-primary" />
              Feature in Homepage Flex Carousel
            </label>
            <label className="flex cursor-pointer items-center gap-2">
              <input type="checkbox" checked={draft.published} onChange={(e) => setDraft({ ...draft, published: e.target.checked })} className="size-4 accent-primary" />
              Published on website
            </label>
          </div>

          {error && <p role="alert" className="text-sm font-medium text-destructive">{error}</p>}

          <div className="flex flex-wrap gap-2">
            <Button type="submit" disabled={busy}>{busy ? "Saving…" : draft.id ? "Save changes" : "Publish testimonial"}</Button>
            <Button type="button" variant="outline" onClick={() => setDraft(null)}>Cancel</Button>
          </div>
        </form>
      )}

      {/* Existing Testimonials List */}
      <ul className="grid gap-3">
        {reviews.map((r) => {
          const isPendingCustomer = !r.published && Boolean(r.bookingReference);
          return (
          <li key={r.id} className={cn("rounded-2xl border bg-card p-5 transition", isPendingCustomer ? "border-amber-500/50 bg-amber-500/[0.04]" : !r.published && "opacity-60")}>
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <p className="font-display text-lg font-extrabold">{r.customerName}</p>
                  <span className="text-xs font-semibold text-brand">{r.destination}{r.tripDuration ? ` · ${r.tripDuration}` : ""}</span>
                  {isPendingCustomer && (
                    <span className="rounded-full bg-amber-500/20 px-2.5 py-0.5 text-[10px] font-extrabold text-amber-800 uppercase dark:text-amber-300">
                      Pending Customer Review · {r.bookingReference}
                    </span>
                  )}
                  {r.packageSlug && (
                    <span className="inline-flex items-center gap-1 rounded-full bg-brand/10 px-2.5 py-0.5 text-[10px] font-bold text-brand">
                      <Package className="size-3" /> {packageTitleBySlug.get(r.packageSlug) ?? r.packageSlug}
                    </span>
                  )}
                  {r.featured && r.published && <span className="rounded-full bg-sun px-2.5 py-0.5 text-[10px] font-extrabold text-sun-foreground uppercase">Homepage</span>}
                  {!r.published && !isPendingCustomer && <span className="rounded-full bg-muted px-2.5 py-0.5 text-[10px] font-bold uppercase">Hidden</span>}
                </div>
                <p className="mt-1 flex items-center gap-0.5 text-amber-500">
                  {Array.from({ length: r.rating }).map((_, i) => <Star key={i} className="size-3.5 fill-amber-400" />)}
                  <span className="ml-2 text-xs text-muted-foreground">{r.photos.length} photo{r.photos.length === 1 ? "" : "s"} · {r.source} · order #{r.sortOrder}</span>
                </p>
                <p className="mt-2 line-clamp-2 text-sm text-muted-foreground">{r.quote}</p>
              </div>

              <div className="flex flex-wrap items-center gap-1.5">
                {isPendingCustomer && (
                  <Button
                    size="sm"
                    className="bg-emerald-600 text-white hover:bg-emerald-700"
                    disabled={busy}
                    onClick={() => void quickUpdate(r, { published: true, featured: true })}
                    title="Approve, publish to site, and unlock Trip Stories badge"
                  >
                    <CheckCircle2 className="size-3.5" /> Approve &amp; Publish
                  </Button>
                )}
                <Button
                  size="sm"
                  variant={r.featured ? "default" : "outline"}
                  disabled={busy}
                  onClick={() => void quickUpdate(r, { featured: !r.featured })}
                  title="Toggle Homepage display"
                >
                  <Home className="size-3.5" /> {r.featured ? "On Home" : "Pin Home"}
                </Button>
                <Button
                  size="sm"
                  variant="outline"
                  disabled={busy}
                  onClick={() => void quickUpdate(r, { published: !r.published })}
                  title={r.published ? "Hide from site" : "Publish to site"}
                >
                  {r.published ? <EyeOff className="size-3.5" /> : <Eye className="size-3.5" />}
                </Button>
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => { setError(""); setDraft({ ...r, packageSlug: r.packageSlug ?? "" }); }}
                  title="Edit testimonial & photos"
                >
                  <Pencil className="size-3.5" /> Edit
                </Button>
                <Button
                  size="sm"
                  variant="ghost"
                  disabled={busy}
                  onClick={() => void deleteItem(r.id)}
                  aria-label={`Delete ${r.customerName}`}
                >
                  <Trash2 className="size-4 text-destructive" />
                </Button>
              </div>
            </div>
          </li>
          );
        })}
      </ul>
    </section>
  );
}
