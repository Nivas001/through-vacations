"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  Check,
  ChevronDown,
  ChevronUp,
  Compass,
  Image as ImageIcon,
  Images,
  Link2,
  ListChecks,
  Loader2,
  MessageCircle,
  Palette,
  PenTool,
  Plus,
  Search,
  Sparkles,
  Tag,
  Trash2,
  Upload,
  X,
} from "lucide-react";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { mediaLibrary } from "@/lib/data/media";
import { packages as cataloguePackages } from "@/lib/mock/packages";
import type {
  BroadcastDesign,
  BroadcastFactPill,
  BroadcastGalleryItem,
  BroadcastTheme,
  BroadcastTripCard,
} from "@/lib/travel/email-templates";
import { cn } from "@/lib/utils";

type UploadedMediaItem = {
  id: string;
  url: string;
  filename: string;
  contentType: string;
  byteSize: number;
  createdAt: string;
};

type Props = {
  design: BroadcastDesign;
  onChange: (next: BroadcastDesign) => void;
};

const THEME_OPTIONS: {
  id: BroadcastTheme;
  name: string;
  tagline: string;
  swatchTop: string;
  swatchAccent: string;
  swatchHeader: string;
  darkHeader?: boolean;
}[] = [
  {
    id: "royal",
    name: "Royal Swiss",
    tagline: "Signature blue & sun-yellow",
    swatchTop: "#1e4be6",
    swatchAccent: "#facc15",
    swatchHeader: "#ffffff",
  },
  {
    id: "editorial",
    name: "Editorial Luxury",
    tagline: "Warm linen, gold & serif",
    swatchTop: "#b8893a",
    swatchAccent: "#d4af63",
    swatchHeader: "#fdfbf7",
  },
  {
    id: "sunset",
    name: "Sunset Offer",
    tagline: "Vibrant amber & coral",
    swatchTop: "#f59e0b",
    swatchAccent: "#ea580c",
    swatchHeader: "#ffffff",
  },
  {
    id: "midnight",
    name: "Midnight VIP",
    tagline: "Deep navy header & gold",
    swatchTop: "#facc15",
    swatchAccent: "#1e4be6",
    swatchHeader: "#0b1636",
    darkHeader: true,
  },
];

function labelFromMediaPath(path: string): string {
  const file = path.split("/").pop() || path;
  return file
    .replace(/\.(webp|jpe?g|png|gif)$/i, "")
    .replace(/[-_]+/g, " ")
    .replace(/\b\w/g, (m) => m.toUpperCase());
}

/** Compress image to email-universal JPEG (max 1200px wide) before uploading to D1 media store. */
async function compressForEmail(file: File): Promise<{ dataUrl: string; filename: string }> {
  if (!file.type.startsWith("image/")) {
    throw new Error("Please select an image file (JPG, PNG, or WebP).");
  }
  if (file.size > 15 * 1024 * 1024) {
    throw new Error("Please pick an image smaller than 15 MB.");
  }
  const bitmap = await createImageBitmap(file);
  const maxWidth = 1200;
  const maxHeight = 1200;
  const scale = Math.min(1, maxWidth / bitmap.width, maxHeight / bitmap.height);
  const canvas = document.createElement("canvas");
  canvas.width = Math.max(1, Math.round(bitmap.width * scale));
  canvas.height = Math.max(1, Math.round(bitmap.height * scale));
  const ctx = canvas.getContext("2d");
  if (!ctx) {
    bitmap.close();
    throw new Error("Could not initialize image compressor.");
  }
  // White backdrop for transparent PNGs converted to JPEG
  ctx.fillStyle = "#ffffff";
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  bitmap.close();

  const dataUrl = canvas.toDataURL("image/jpeg", 0.84);
  const baseName = (file.name || "email-photo").replace(/\.[^.]+$/, "");
  return { dataUrl, filename: `${baseName}.jpg` };
}

export function BroadcastDesignBuilder({ design, onChange }: Props) {
  const [uploadedMedia, setUploadedMedia] = useState<UploadedMediaItem[]>([]);
  const [uploadingTarget, setUploadingTarget] = useState<"hero" | "gallery" | number | null>(null);
  const [pickerTarget, setPickerTarget] = useState<"hero" | "gallery" | { tripIdx: number } | null>(null);
  const [pickerTab, setPickerTab] = useState<"destinations" | "uploads" | "url">("destinations");
  const [pickerSearch, setPickerSearch] = useState("");
  const [urlDraft, setUrlDraft] = useState("");

  const [tripPickerOpen, setTripPickerOpen] = useState(false);
  const [tripSearch, setTripSearch] = useState("");

  // Collapsible sections (null = auto-open when populated by a template/campaign)
  const [openGalleryState, setOpenGalleryState] = useState<boolean | null>(null);
  const [openFactsState, setOpenFactsState] = useState<boolean | null>(null);
  const [openChecklistState, setOpenChecklistState] = useState<boolean | null>(null);
  const [openTripsState, setOpenTripsState] = useState<boolean | null>(null);
  const [openExtrasState, setOpenExtrasState] = useState<boolean | null>(null);
  const [mediaNonce, setMediaNonce] = useState(0);

  const openGallery = openGalleryState ?? Boolean(design.galleryImages?.length);
  const openFacts = openFactsState ?? Boolean(design.factPills?.length);
  const openChecklist = openChecklistState ?? Boolean(design.checklistItems?.length);
  const openTrips = openTripsState ?? Boolean(design.featuredTrips?.length);
  const openExtras =
    openExtrasState ??
    Boolean(design.includeWhatsappCta || design.secondaryCtaLabel || design.showSignature || design.preheader);

  const heroFileRef = useRef<HTMLInputElement | null>(null);
  const galleryFileRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    let cancelled = false;
    async function run() {
      try {
        const res = await fetch("/api/broadcasts/media", { cache: "no-store" });
        if (!res.ok) return;
        const json = (await res.json()) as { items?: UploadedMediaItem[] };
        if (!cancelled) setUploadedMedia(json.items ?? []);
      } catch {
        // ignore
      }
    }
    void run();
    return () => {
      cancelled = true;
    };
  }, [mediaNonce]);

  const update = useCallback(
    (patch: Partial<BroadcastDesign>) => {
      onChange({ ...design, ...patch });
    },
    [design, onChange],
  );

  const uploadPhotoFile = useCallback(
    async (file: File, target: "hero" | "gallery" | number) => {
      setUploadingTarget(target);
      try {
        const compressed = await compressForEmail(file);
        const res = await fetch("/api/broadcasts/media", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(compressed),
        });
        const json = (await res.json()) as { url?: string; error?: string };
        if (!res.ok || !json.url) throw new Error(json.error || "Upload failed");

        if (target === "hero") {
          update({ heroImageUrl: json.url });
        } else if (target === "gallery") {
          const cur = design.galleryImages ?? [];
          if (cur.length >= 4) {
            toast.warning("Gallery supports up to 4 photos.");
          } else {
            update({ galleryImages: [...cur, { url: json.url, caption: "" }] });
          }
        } else if (typeof target === "number") {
          const trips = [...(design.featuredTrips ?? [])];
          if (trips[target]) {
            trips[target] = { ...trips[target], imageUrl: json.url };
            update({ featuredTrips: trips });
          }
        }
        toast.success("Photo uploaded & ready for email!");
        setMediaNonce((n) => n + 1);
      } catch (err) {
        toast.error(err instanceof Error ? err.message : "Could not upload photo.");
      } finally {
        setUploadingTarget(null);
      }
    },
    [design.galleryImages, design.featuredTrips, update],
  );

  function applyPickedUrl(url: string) {
    const clean = url.trim();
    if (!clean) return;
    if (pickerTarget === "hero") {
      update({ heroImageUrl: clean });
    } else if (pickerTarget === "gallery") {
      const cur = design.galleryImages ?? [];
      if (cur.length >= 4) {
        toast.warning("Gallery supports up to 4 photos.");
      } else {
        update({ galleryImages: [...cur, { url: clean, caption: "" }] });
        setOpenGalleryState(true);
      }
    } else if (pickerTarget && typeof pickerTarget === "object") {
      const trips = [...(design.featuredTrips ?? [])];
      if (trips[pickerTarget.tripIdx]) {
        trips[pickerTarget.tripIdx] = { ...trips[pickerTarget.tripIdx], imageUrl: clean };
        update({ featuredTrips: trips });
      }
    }
    setPickerTarget(null);
    setUrlDraft("");
  }

  const filteredDestinationMedia = useMemo(() => {
    const q = pickerSearch.trim().toLowerCase();
    if (!q) return mediaLibrary.slice(0, 60);
    return mediaLibrary.filter((p) => p.toLowerCase().includes(q)).slice(0, 60);
  }, [pickerSearch]);

  const filteredCatalogueTrips = useMemo(() => {
    const q = tripSearch.trim().toLowerCase();
    if (!q) return cataloguePackages;
    return cataloguePackages.filter(
      (p) =>
        p.title.toLowerCase().includes(q) ||
        p.destination.toLowerCase().includes(q) ||
        p.region.toLowerCase().includes(q),
    );
  }, [tripSearch]);

  function addPackageToFeaturedTrips(pkg: (typeof cataloguePackages)[number]) {
    const cur = design.featuredTrips ?? [];
    if (cur.length >= 3) {
      toast.warning("You can showcase up to 3 trips per email.");
      return;
    }
    const lowestPrice = pkg.price
      ? `From ₹${pkg.price.toLocaleString("en-IN")}`
      : pkg.modes?.length
        ? (() => {
            const nums = pkg.modes
              .flatMap((m) => m.plans.map((pl) => pl.pricePerPerson))
              .filter((n): n is number => typeof n === "number" && n > 0);
            return nums.length ? `From ₹${Math.min(...nums).toLocaleString("en-IN")}` : "Custom Quote";
          })()
        : "Custom Quote";

    const nextCard: BroadcastTripCard = {
      title: pkg.title,
      subtitle: `${pkg.durationLabel} · ${pkg.region}`,
      price: lowestPrice,
      imageUrl: pkg.image,
      href: `https://throughvacations.com/packages/${pkg.slug}`,
      tag: pkg.featured ? "POPULAR PICK" : pkg.region.toUpperCase(),
    };
    update({ featuredTrips: [...cur, nextCard] });
    setOpenTripsState(true);
    setTripPickerOpen(false);
    toast.success(`Added "${pkg.title}" card`);
  }

  const gallery = design.galleryImages ?? [];
  const factPills = design.factPills ?? [];
  const checklistItems = design.checklistItems ?? [];
  const featuredTrips = design.featuredTrips ?? [];
  const activeTheme: BroadcastTheme = design.theme ?? "royal";

  return (
    <div className="space-y-4">
      {/* 1. Email Aesthetic Theme */}
      <div className="space-y-2">
        <label className="flex items-center gap-1.5 text-xs font-bold">
          <Palette className="size-3.5 text-primary" /> Email Look &amp; Theme
        </label>
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
          {THEME_OPTIONS.map((opt) => {
            const active = activeTheme === opt.id;
            return (
              <button
                key={opt.id}
                type="button"
                onClick={() => update({ theme: opt.id })}
                className={cn(
                  "group relative overflow-hidden rounded-xl border p-2.5 text-left transition",
                  active
                    ? "border-primary bg-primary/5 ring-1 ring-primary/30"
                    : "bg-card hover:border-primary/40 hover:bg-muted/30",
                )}
              >
                <div className="mb-2 flex h-1.5 w-full overflow-hidden rounded-full">
                  <span className="h-full w-3/4" style={{ backgroundColor: opt.swatchTop }} />
                  <span className="h-full w-1/4" style={{ backgroundColor: opt.swatchAccent }} />
                </div>
                <div className="flex items-center justify-between gap-1">
                  <span className="text-xs font-bold">{opt.name}</span>
                  {active && <Check className="size-3.5 text-primary" />}
                </div>
                <p className="mt-0.5 text-[0.65rem] leading-tight text-muted-foreground">{opt.tagline}</p>
              </button>
            );
          })}
        </div>
      </div>

      {/* 2. Hero Cover Photo */}
      <div className="space-y-2.5 rounded-xl border bg-muted/20 p-3.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="flex items-center gap-2 text-xs font-bold">
            <ImageIcon className="size-3.5 text-primary" /> Hero Banner Photo
            <Badge variant="secondary" className="text-[0.62rem] font-normal">
              Full-bleed header
            </Badge>
          </span>
          <div className="flex flex-wrap items-center gap-1.5">
            <input
              ref={heroFileRef}
              type="file"
              accept="image/*"
              className="hidden"
              onChange={(e) => {
                const file = e.target.files?.[0];
                e.target.value = "";
                if (file) void uploadPhotoFile(file, "hero");
              }}
            />
            <Button
              type="button"
              size="sm"
              variant="outline"
              className="h-7 px-2.5 text-[0.7rem]"
              disabled={uploadingTarget === "hero"}
              onClick={() => heroFileRef.current?.click()}
            >
              {uploadingTarget === "hero" ? (
                <Loader2 className="mr-1 size-3 animate-spin" />
              ) : (
                <Upload className="mr-1 size-3" />
              )}
              Upload Photo
            </Button>
            <Button
              type="button"
              size="sm"
              variant="secondary"
              className="h-7 px-2.5 text-[0.7rem]"
              onClick={() => {
                setPickerTarget("hero");
                setPickerTab("destinations");
                setPickerSearch("");
              }}
            >
              <Images className="mr-1 size-3" /> Photo Library
            </Button>
            {design.heroImageUrl && (
              <Button
                type="button"
                size="sm"
                variant="ghost"
                className="h-7 px-2 text-[0.7rem] text-destructive hover:text-destructive"
                onClick={() => update({ heroImageUrl: "", heroCaption: "", heroLinkUrl: "" })}
              >
                <X className="size-3.5" />
              </Button>
            )}
          </div>
        </div>

        {design.heroImageUrl ? (
          <div className="space-y-2.5">
            <div className="relative overflow-hidden rounded-lg border bg-muted">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={design.heroImageUrl}
                alt="Hero preview"
                className="h-36 w-full object-cover"
              />
            </div>
            <div className="grid gap-2 sm:grid-cols-2">
              <Input
                value={design.heroCaption || ""}
                onChange={(e) => update({ heroCaption: e.target.value })}
                placeholder="Optional photo caption (e.g., Sunrise over Pangong Lake, Ladakh)"
                className="h-8 text-xs"
              />
              <Input
                value={design.heroLinkUrl || ""}
                onChange={(e) => update({ heroLinkUrl: e.target.value })}
                placeholder="Optional click URL (https://throughvacations.com/...)"
                className="h-8 text-xs"
              />
            </div>
          </div>
        ) : (
          <p className="text-[0.7rem] text-muted-foreground">
            Add a crisp widescreen destination photo at the top of your email. Uploaded photos are auto-compressed and
            hosted publicly so they load reliably in Gmail, Apple Mail &amp; Outlook.
          </p>
        )}
      </div>

      {/* 3. Photo Gallery Strip (up to 4 photos) */}
      <div className="rounded-xl border bg-card">
        <button
          type="button"
          onClick={() => setOpenGalleryState(!openGallery)}
          className="flex w-full items-center justify-between px-3.5 py-2.5 text-left text-xs font-bold hover:bg-muted/30"
        >
          <span className="flex items-center gap-2">
            <Images className="size-3.5 text-primary" /> Photo Gallery Grid
            <Badge variant="outline" className="font-mono text-[0.62rem]">
              {gallery.length}/4
            </Badge>
          </span>
          {openGallery ? <ChevronUp className="size-3.5 text-muted-foreground" /> : <ChevronDown className="size-3.5 text-muted-foreground" />}
        </button>

        {openGallery && (
          <div className="space-y-3 border-t p-3.5">
            <div className="flex flex-wrap items-center gap-2">
              <input
                ref={galleryFileRef}
                type="file"
                accept="image/*"
                className="hidden"
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  e.target.value = "";
                  if (file) void uploadPhotoFile(file, "gallery");
                }}
              />
              <Button
                type="button"
                size="sm"
                variant="outline"
                className="h-7 px-2.5 text-[0.7rem]"
                disabled={gallery.length >= 4 || uploadingTarget === "gallery"}
                onClick={() => galleryFileRef.current?.click()}
              >
                {uploadingTarget === "gallery" ? (
                  <Loader2 className="mr-1 size-3 animate-spin" />
                ) : (
                  <Upload className="mr-1 size-3" />
                )}
                Upload Photo
              </Button>
              <Button
                type="button"
                size="sm"
                variant="secondary"
                className="h-7 px-2.5 text-[0.7rem]"
                disabled={gallery.length >= 4}
                onClick={() => {
                  setPickerTarget("gallery");
                  setPickerTab("destinations");
                  setPickerSearch("");
                }}
              >
                <Plus className="mr-1 size-3" /> Pick from Library
              </Button>
            </div>

            {gallery.length > 0 && (
              <div className="grid gap-2.5 sm:grid-cols-2">
                {gallery.map((item, idx) => (
                  <div key={`${item.url}-${idx}`} className="overflow-hidden rounded-lg border bg-muted/20 p-2">
                    <div className="relative overflow-hidden rounded-md">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src={item.url} alt={item.caption || `Gallery ${idx + 1}`} className="h-24 w-full object-cover" />
                      <button
                        type="button"
                        onClick={() =>
                          update({ galleryImages: gallery.filter((_, i) => i !== idx) })
                        }
                        className="absolute right-1.5 top-1.5 rounded-full bg-black/70 p-1 text-white hover:bg-black"
                        title="Remove photo"
                      >
                        <X className="size-3" />
                      </button>
                    </div>
                    <Input
                      value={item.caption || ""}
                      onChange={(e) => {
                        const next: BroadcastGalleryItem[] = [...gallery];
                        next[idx] = { ...next[idx], caption: e.target.value };
                        update({ galleryImages: next });
                      }}
                      placeholder="Short caption (optional)"
                      className="mt-2 h-7 text-[0.72rem]"
                    />
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </div>

      {/* 4. Quick-Facts Boarding-Pass Strip */}
      <div className="rounded-xl border bg-card">
        <button
          type="button"
          onClick={() => setOpenFactsState(!openFacts)}
          className="flex w-full items-center justify-between px-3.5 py-2.5 text-left text-xs font-bold hover:bg-muted/30"
        >
          <span className="flex items-center gap-2">
            <Tag className="size-3.5 text-primary" /> Trip Quick-Facts Strip
            <Badge variant="outline" className="font-mono text-[0.62rem]">
              {factPills.length}/4
            </Badge>
          </span>
          {openFacts ? <ChevronUp className="size-3.5 text-muted-foreground" /> : <ChevronDown className="size-3.5 text-muted-foreground" />}
        </button>

        {openFacts && (
          <div className="space-y-2.5 border-t p-3.5">
            <p className="text-[0.68rem] text-muted-foreground">
              Boarding-pass style summary bar right under the headline (e.g., Dates · Duration · Group Size · Starting Price).
            </p>
            {factPills.map((pill, idx) => (
              <div key={idx} className="flex items-center gap-2">
                <Input
                  value={pill.label}
                  onChange={(e) => {
                    const next: BroadcastFactPill[] = [...factPills];
                    next[idx] = { ...next[idx], label: e.target.value };
                    update({ factPills: next });
                  }}
                  placeholder="Label (e.g., DATES)"
                  className="h-8 w-1/3 text-xs"
                />
                <Input
                  value={pill.value}
                  onChange={(e) => {
                    const next: BroadcastFactPill[] = [...factPills];
                    next[idx] = { ...next[idx], value: e.target.value };
                    update({ factPills: next });
                  }}
                  placeholder="Value (e.g., 18–22 May)"
                  className="h-8 flex-1 text-xs"
                />
                <Button
                  type="button"
                  size="icon"
                  variant="ghost"
                  className="size-8 shrink-0 text-muted-foreground hover:text-destructive"
                  onClick={() => update({ factPills: factPills.filter((_, i) => i !== idx) })}
                >
                  <Trash2 className="size-3.5" />
                </Button>
              </div>
            ))}
            <div className="flex flex-wrap gap-2">
              {factPills.length < 4 && (
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  className="h-7 text-[0.7rem]"
                  onClick={() => update({ factPills: [...factPills, { label: "", value: "" }] })}
                >
                  <Plus className="mr-1 size-3" /> Add Fact
                </Button>
              )}
              {factPills.length === 0 && (
                <Button
                  type="button"
                  size="sm"
                  variant="secondary"
                  className="h-7 text-[0.7rem]"
                  onClick={() =>
                    update({
                      factPills: [
                        { label: "Duration", value: "4N / 5D" },
                        { label: "Group Size", value: "Max 14" },
                        { label: "Starts At", value: "₹14,999" },
                      ],
                    })
                  }
                >
                  <Sparkles className="mr-1 size-3" /> Insert Sample Bar
                </Button>
              )}
            </div>
          </div>
        )}
      </div>

      {/* 5. Featured Trip Showcase Cards */}
      <div className="rounded-xl border bg-card">
        <button
          type="button"
          onClick={() => setOpenTripsState(!openTrips)}
          className="flex w-full items-center justify-between px-3.5 py-2.5 text-left text-xs font-bold hover:bg-muted/30"
        >
          <span className="flex items-center gap-2">
            <Compass className="size-3.5 text-primary" /> Featured Trip Cards
            <Badge variant="outline" className="font-mono text-[0.62rem]">
              {featuredTrips.length}/3
            </Badge>
          </span>
          {openTrips ? <ChevronUp className="size-3.5 text-muted-foreground" /> : <ChevronDown className="size-3.5 text-muted-foreground" />}
        </button>

        {openTrips && (
          <div className="space-y-3 border-t p-3.5">
            <div className="flex flex-wrap items-center gap-2">
              <Button
                type="button"
                size="sm"
                variant="secondary"
                className="h-7 text-[0.7rem]"
                disabled={featuredTrips.length >= 3}
                onClick={() => setTripPickerOpen((v) => !v)}
              >
                <Sparkles className="mr-1 size-3" /> Pick from Trip Catalogue
              </Button>
              <Button
                type="button"
                size="sm"
                variant="outline"
                className="h-7 text-[0.7rem]"
                disabled={featuredTrips.length >= 3}
                onClick={() =>
                  update({
                    featuredTrips: [
                      ...featuredTrips,
                      {
                        title: "",
                        subtitle: "",
                        price: "",
                        imageUrl: "",
                        href: "https://throughvacations.com/packages",
                        tag: "FEATURED",
                      },
                    ],
                  })
                }
              >
                <Plus className="mr-1 size-3" /> Custom Card
              </Button>
            </div>

            {tripPickerOpen && (
              <div className="space-y-2 rounded-lg border bg-muted/30 p-2.5">
                <div className="relative">
                  <Search className="pointer-events-none absolute left-2.5 top-2 size-3.5 text-muted-foreground" />
                  <Input
                    value={tripSearch}
                    onChange={(e) => setTripSearch(e.target.value)}
                    placeholder="Search Maldives, Dubai, Kashmir, Coorg…"
                    className="h-7 pl-8 text-xs"
                  />
                </div>
                <div className="grid max-h-48 gap-1.5 overflow-y-auto sm:grid-cols-2">
                  {filteredCatalogueTrips.map((pkg) => (
                    <button
                      key={pkg.slug}
                      type="button"
                      onClick={() => addPackageToFeaturedTrips(pkg)}
                      className="flex items-center gap-2 rounded-lg border bg-background p-1.5 text-left hover:border-primary"
                    >
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src={pkg.image} alt={pkg.title} className="size-10 shrink-0 rounded object-cover" />
                      <div className="min-w-0">
                        <p className="truncate text-xs font-bold">{pkg.title}</p>
                        <p className="truncate text-[0.65rem] text-muted-foreground">
                          {pkg.durationLabel} · {pkg.region}
                        </p>
                      </div>
                    </button>
                  ))}
                </div>
              </div>
            )}

            {featuredTrips.map((trip, idx) => (
              <div key={idx} className="space-y-2 rounded-lg border bg-muted/20 p-2.5">
                <div className="flex items-start gap-2.5">
                  <button
                    type="button"
                    onClick={() => {
                      setPickerTarget({ tripIdx: idx });
                      setPickerTab("destinations");
                      setPickerSearch("");
                    }}
                    className="relative flex size-16 shrink-0 items-center justify-center overflow-hidden rounded-lg border bg-muted hover:opacity-90"
                    title="Change trip photo"
                  >
                    {trip.imageUrl ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={trip.imageUrl} alt={trip.title} className="size-full object-cover" />
                    ) : (
                      <ImageIcon className="size-5 text-muted-foreground" />
                    )}
                  </button>
                  <div className="grid flex-1 gap-1.5 sm:grid-cols-2">
                    <Input
                      value={trip.title}
                      onChange={(e) => {
                        const next = [...featuredTrips];
                        next[idx] = { ...next[idx], title: e.target.value };
                        update({ featuredTrips: next });
                      }}
                      placeholder="Trip title"
                      className="h-7 text-xs"
                    />
                    <Input
                      value={trip.price || ""}
                      onChange={(e) => {
                        const next = [...featuredTrips];
                        next[idx] = { ...next[idx], price: e.target.value };
                        update({ featuredTrips: next });
                      }}
                      placeholder="Price (e.g., From ₹24,999)"
                      className="h-7 text-xs"
                    />
                    <Input
                      value={trip.subtitle || ""}
                      onChange={(e) => {
                        const next = [...featuredTrips];
                        next[idx] = { ...next[idx], subtitle: e.target.value };
                        update({ featuredTrips: next });
                      }}
                      placeholder="4N / 5D · International"
                      className="h-7 text-xs"
                    />
                    <Input
                      value={trip.tag || ""}
                      onChange={(e) => {
                        const next = [...featuredTrips];
                        next[idx] = { ...next[idx], tag: e.target.value };
                        update({ featuredTrips: next });
                      }}
                      placeholder="Tag (e.g., BESTSELLER)"
                      className="h-7 text-xs"
                    />
                  </div>
                  <Button
                    type="button"
                    size="icon"
                    variant="ghost"
                    className="size-7 shrink-0 text-muted-foreground hover:text-destructive"
                    onClick={() => update({ featuredTrips: featuredTrips.filter((_, i) => i !== idx) })}
                  >
                    <Trash2 className="size-3.5" />
                  </Button>
                </div>
                <Input
                  value={trip.href || ""}
                  onChange={(e) => {
                    const next = [...featuredTrips];
                    next[idx] = { ...next[idx], href: e.target.value };
                    update({ featuredTrips: next });
                  }}
                  placeholder="Link URL (https://throughvacations.com/packages/...)"
                  className="h-7 text-[0.7rem]"
                />
              </div>
            ))}
          </div>
        )}
      </div>

      {/* 6. Highlights / Inclusions Checklist */}
      <div className="rounded-xl border bg-card">
        <button
          type="button"
          onClick={() => setOpenChecklistState(!openChecklist)}
          className="flex w-full items-center justify-between px-3.5 py-2.5 text-left text-xs font-bold hover:bg-muted/30"
        >
          <span className="flex items-center gap-2">
            <ListChecks className="size-3.5 text-primary" /> Perks &amp; Inclusions Checklist
            <Badge variant="outline" className="font-mono text-[0.62rem]">
              {checklistItems.length}/8
            </Badge>
          </span>
          {openChecklist ? <ChevronUp className="size-3.5 text-muted-foreground" /> : <ChevronDown className="size-3.5 text-muted-foreground" />}
        </button>

        {openChecklist && (
          <div className="space-y-2.5 border-t p-3.5">
            <Input
              value={design.checklistTitle || ""}
              onChange={(e) => update({ checklistTitle: e.target.value })}
              placeholder="Section Heading (e.g., WHAT'S INCLUDED)"
              className="h-8 text-xs font-semibold"
            />
            {checklistItems.map((item, idx) => (
              <div key={idx} className="flex items-center gap-2">
                <Input
                  value={item}
                  onChange={(e) => {
                    const next = [...checklistItems];
                    next[idx] = e.target.value;
                    update({ checklistItems: next });
                  }}
                  placeholder="e.g., Handpicked 4-star boutique stays with breakfast"
                  className="h-8 flex-1 text-xs"
                />
                <Button
                  type="button"
                  size="icon"
                  variant="ghost"
                  className="size-8 shrink-0 text-muted-foreground hover:text-destructive"
                  onClick={() => update({ checklistItems: checklistItems.filter((_, i) => i !== idx) })}
                >
                  <Trash2 className="size-3.5" />
                </Button>
              </div>
            ))}
            {checklistItems.length < 8 && (
              <Button
                type="button"
                size="sm"
                variant="outline"
                className="h-7 text-[0.7rem]"
                onClick={() => update({ checklistItems: [...checklistItems, ""] })}
              >
                <Plus className="mr-1 size-3" /> Add Checklist Item
              </Button>
            )}
          </div>
        )}
      </div>

      {/* 7. WhatsApp Concierge, Secondary Button, Preheader & Personal Signature */}
      <div className="rounded-xl border bg-card">
        <button
          type="button"
          onClick={() => setOpenExtrasState(!openExtras)}
          className="flex w-full items-center justify-between px-3.5 py-2.5 text-left text-xs font-bold hover:bg-muted/30"
        >
          <span className="flex items-center gap-2">
            <MessageCircle className="size-3.5 text-emerald-600" /> WhatsApp Button, Preheader &amp; Signature
          </span>
          {openExtras ? <ChevronUp className="size-3.5 text-muted-foreground" /> : <ChevronDown className="size-3.5 text-muted-foreground" />}
        </button>

        {openExtras && (
          <div className="space-y-3.5 border-t p-3.5">
            {/* Preheader */}
            <div className="space-y-1">
              <label className="text-[0.7rem] font-semibold text-muted-foreground">
                Inbox Preview Text (Preheader — shown beside subject in Gmail &amp; Apple Mail)
              </label>
              <Input
                value={design.preheader || ""}
                onChange={(e) => update({ preheader: e.target.value })}
                placeholder="e.g., 48-hour early access + ₹1,500 off inside for {{name}}…"
                className="h-8 text-xs"
              />
            </div>

            {/* WhatsApp CTA */}
            <div className="space-y-2 rounded-lg border bg-emerald-500/5 p-2.5">
              <label className="flex cursor-pointer items-center justify-between text-xs font-semibold">
                <span className="flex items-center gap-2">
                  <MessageCircle className="size-3.5 text-emerald-600" /> Add 1-Click &ldquo;Chat on WhatsApp&rdquo; Button
                </span>
                <input
                  type="checkbox"
                  checked={Boolean(design.includeWhatsappCta)}
                  onChange={(e) => update({ includeWhatsappCta: e.target.checked })}
                  className="size-4 accent-emerald-600"
                />
              </label>
              {design.includeWhatsappCta && (
                <Input
                  value={design.whatsappMessage || ""}
                  onChange={(e) => update({ whatsappMessage: e.target.value })}
                  placeholder="Custom pre-filled WhatsApp message (optional)"
                  className="h-8 text-xs"
                />
              )}
            </div>

            {/* Secondary Button */}
            <div className="grid gap-2 sm:grid-cols-2">
              <Input
                value={design.secondaryCtaLabel || ""}
                onChange={(e) => update({ secondaryCtaLabel: e.target.value })}
                placeholder="Secondary Button Label (optional)"
                className="h-8 text-xs"
              />
              <Input
                value={design.secondaryCtaUrl || ""}
                onChange={(e) => update({ secondaryCtaUrl: e.target.value })}
                placeholder="Secondary Button URL (https://...)"
                className="h-8 text-xs"
              />
            </div>

            {/* Signature & Trust Bar */}
            <div className="space-y-2 border-t pt-2.5">
              <label className="flex cursor-pointer items-center justify-between text-xs font-semibold">
                <span className="flex items-center gap-2">
                  <PenTool className="size-3.5 text-primary" /> Personal Concierge Sign-off
                </span>
                <input
                  type="checkbox"
                  checked={Boolean(design.showSignature)}
                  onChange={(e) =>
                    update({
                      showSignature: e.target.checked,
                      signatureName: design.signatureName || "Team Through Vacations",
                      signatureRole: design.signatureRole || "Curated Journeys Desk · Puducherry",
                    })
                  }
                  className="size-4 accent-primary"
                />
              </label>
              {design.showSignature && (
                <div className="grid gap-2 sm:grid-cols-2">
                  <Input
                    value={design.signatureName || ""}
                    onChange={(e) => update({ signatureName: e.target.value })}
                    placeholder="Sender name (e.g., Team Through Vacations)"
                    className="h-8 text-xs"
                  />
                  <Input
                    value={design.signatureRole || ""}
                    onChange={(e) => update({ signatureRole: e.target.value })}
                    placeholder="Role (e.g., Curated Journeys Desk · Puducherry)"
                    className="h-8 text-xs"
                  />
                </div>
              )}

              <label className="flex cursor-pointer items-center justify-between pt-1 text-xs font-medium">
                <span>Show Trust Strip (Verified Stays · Transparent Pricing · Dedicated Support)</span>
                <input
                  type="checkbox"
                  checked={design.showTrustBar !== false}
                  onChange={(e) => update({ showTrustBar: e.target.checked })}
                  className="size-4 accent-primary"
                />
              </label>
            </div>
          </div>
        )}
      </div>

      {/* Photo Picker Modal */}
      {pickerTarget !== null && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-xs">
          <div className="flex max-h-[85vh] w-full max-w-3xl flex-col overflow-hidden rounded-2xl border bg-background shadow-2xl">
            <div className="flex items-center justify-between border-b px-5 py-3.5">
              <div>
                <h3 className="text-sm font-bold">Choose Email Photo</h3>
                <p className="text-[0.72rem] text-muted-foreground">
                  Pick from Through Vacations destinations, your uploads, or paste any HTTPS photo link.
                </p>
              </div>
              <Button type="button" size="icon" variant="ghost" onClick={() => setPickerTarget(null)}>
                <X className="size-4" />
              </Button>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 border-b bg-muted/30 px-5 py-2.5">
              <div className="inline-flex rounded-lg border bg-background p-0.5 text-xs">
                <button
                  type="button"
                  onClick={() => setPickerTab("destinations")}
                  className={cn(
                    "rounded-md px-3 py-1 font-semibold transition",
                    pickerTab === "destinations" ? "bg-primary text-primary-foreground" : "text-muted-foreground",
                  )}
                >
                  Destinations ({mediaLibrary.length})
                </button>
                <button
                  type="button"
                  onClick={() => setPickerTab("uploads")}
                  className={cn(
                    "rounded-md px-3 py-1 font-semibold transition",
                    pickerTab === "uploads" ? "bg-primary text-primary-foreground" : "text-muted-foreground",
                  )}
                >
                  Uploaded ({uploadedMedia.length})
                </button>
                <button
                  type="button"
                  onClick={() => setPickerTab("url")}
                  className={cn(
                    "rounded-md px-3 py-1 font-semibold transition",
                    pickerTab === "url" ? "bg-primary text-primary-foreground" : "text-muted-foreground",
                  )}
                >
                  Image URL
                </button>
              </div>

              {pickerTab === "destinations" && (
                <div className="relative w-full sm:w-56">
                  <Search className="pointer-events-none absolute left-2.5 top-2 size-3.5 text-muted-foreground" />
                  <Input
                    value={pickerSearch}
                    onChange={(e) => setPickerSearch(e.target.value)}
                    placeholder="Filter maldives, dubai, goa…"
                    className="h-7 pl-8 text-xs"
                  />
                </div>
              )}
            </div>

            <div className="flex-1 overflow-y-auto p-5">
              {pickerTab === "destinations" && (
                <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4">
                  {filteredDestinationMedia.map((src) => (
                    <button
                      key={src}
                      type="button"
                      onClick={() => applyPickedUrl(src)}
                      className="group overflow-hidden rounded-xl border bg-muted/20 text-left transition hover:border-primary hover:ring-2 hover:ring-primary/20"
                    >
                      <div className="aspect-[16/10] w-full overflow-hidden bg-muted">
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src={src}
                          alt={labelFromMediaPath(src)}
                          loading="lazy"
                          className="size-full object-cover transition duration-300 group-hover:scale-105"
                        />
                      </div>
                      <p className="truncate px-2 py-1.5 text-[0.68rem] font-semibold">{labelFromMediaPath(src)}</p>
                    </button>
                  ))}
                </div>
              )}

              {pickerTab === "uploads" && (
                <div className="space-y-3">
                  {uploadedMedia.length === 0 ? (
                    <div className="rounded-xl border border-dashed py-10 text-center text-xs text-muted-foreground">
                      No uploaded email photos yet. Click &ldquo;Upload Photo&rdquo; in the composer to upload from your device.
                    </div>
                  ) : (
                    <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
                      {uploadedMedia.map((item) => (
                        <div
                          key={item.id}
                          className="group relative overflow-hidden rounded-xl border bg-muted/20 transition hover:border-primary"
                        >
                          <button
                            type="button"
                            onClick={() => applyPickedUrl(item.url)}
                            className="block w-full text-left"
                          >
                            <div className="aspect-[16/10] w-full overflow-hidden bg-muted">
                              {/* eslint-disable-next-line @next/next/no-img-element */}
                              <img src={item.url} alt={item.filename} className="size-full object-cover" />
                            </div>
                            <p className="truncate px-2 py-1.5 text-[0.68rem] font-semibold">{item.filename}</p>
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}

              {pickerTab === "url" && (
                <div className="mx-auto max-w-md space-y-3 py-6">
                  <label className="flex items-center gap-1.5 text-xs font-bold">
                    <Link2 className="size-3.5 text-primary" /> Public Image URL
                  </label>
                  <Input
                    value={urlDraft}
                    onChange={(e) => setUrlDraft(e.target.value)}
                    placeholder="https://images.unsplash.com/... or /media/dubai-2.webp"
                  />
                  <Button
                    type="button"
                    size="sm"
                    onClick={() => applyPickedUrl(urlDraft)}
                    disabled={!urlDraft.trim()}
                  >
                    Use This Photo
                  </Button>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
