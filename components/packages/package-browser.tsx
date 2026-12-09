"use client";
import { CardGridSkeleton } from "@/components/ui/loading-skeletons";

import { Suspense, useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";
import { CalendarDays, ChevronDown, GalleryHorizontalEnd, LayoutGrid, Search, SlidersHorizontal, Sparkles, Timer, X } from "lucide-react";
import { LiquidGlass } from "@/components/fx/liquid-glass";
import { Button } from "@/components/ui/button";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Sheet, SheetContent, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { Slider } from "@/components/ui/slider";
import { SwipeRail } from "@/components/ui/swipe-rail";
import { filterPackages, type PackageFilters } from "@/lib/data/packages";
import { useLivePackages } from "@/lib/data/live";
import { monthName } from "@/lib/site";
import type { Region, TravelPackage, TravelStyle } from "@/lib/types";
import { PackageCard } from "./package-card";
import { LinkButton } from "@/components/brand/link-button";
import { cn } from "@/lib/utils";

const travellerPills: { v: TravelStyle | ""; label: string }[] = [
  { v: "", label: "All travellers" },
  { v: "Solo", label: "Solo" },
  { v: "Couples", label: "Couples" },
  { v: "Honeymoon", label: "Honeymoon" },
  { v: "Family", label: "Family" },
  { v: "Friends", label: "Friends & Group" },
];
const styleOptions: TravelStyle[] = ["Solo", "Couples", "Honeymoon", "Family", "Friends", "Beach", "Nature", "City", "Culture"];
const regions: { v: Region | ""; label: string }[] = [{ v: "", label: "All" }, { v: "India", label: "Domestic" }, { v: "International", label: "International" }];
const MAX_NIGHTS = 10;

type State = { q: string; region: Region | ""; style: TravelStyle | ""; maxNights: number; maxPrice: number; month: number; sort: NonNullable<PackageFilters["sort"]> };
const empty: State = { q: "", region: "", style: "", maxNights: 0, maxPrice: 0, month: 0, sort: "featured" };

export function PackageBrowser({
  packages: published,
  initial = {},
  lockedRegion,
}: {
  packages: TravelPackage[];
  initial?: Partial<State>;
  lockedRegion?: Region;
}) {
  return (
    <Suspense fallback={<CardGridSkeleton count={6} />}>
      <PackageBrowserInner packages={published} initial={initial} lockedRegion={lockedRegion} />
    </Suspense>
  );
}

function PackageBrowserInner({
  packages: published,
  initial,
  lockedRegion,
}: {
  packages: TravelPackage[];
  initial: Partial<State>;
  lockedRegion?: Region;
}) {
  const packages = useLivePackages(published);
  const sp = useSearchParams();
  const [s, setS] = useState<State>(() => ({
    ...empty,
    q: sp.get("q") ?? initial.q ?? "",
    style: ((sp.get("style") as TravelStyle | null) ?? initial.style ?? "") as TravelStyle | "",
    maxNights: Number(sp.get("maxNights")) || initial.maxNights || 0,
    maxPrice: Number(sp.get("maxPrice")) || initial.maxPrice || 0,
    month: Number(sp.get("month")) || initial.month || 0,
    region: lockedRegion ?? ((sp.get("region") as Region | null) ?? initial.region ?? ""),
    sort: initial.sort ?? "featured",
  }));
  const [view, setView] = useState<"grid" | "swipe">("grid");

  const effectiveRegion = lockedRegion ?? s.region;

  const results = useMemo(
    () =>
      filterPackages(packages, {
        q: s.q,
        region: effectiveRegion || undefined,
        style: s.style || undefined,
        maxNights: s.maxNights || undefined,
        maxPrice: s.maxPrice || undefined,
        month: s.month || undefined,
        sort: s.sort,
      }),
    [packages, s, effectiveRegion],
  );

  function set<K extends keyof State>(k: K, v: State[K]) {
    const next = { ...s, [k]: v };
    setS(next);
    const p = new URLSearchParams();
    (["q", "style", "maxNights", "maxPrice", "month"] as const).forEach((key) => next[key] && p.set(key, String(next[key])));
    if (!lockedRegion && next.region) p.set("region", next.region);
    window.history.replaceState(null, "", p.size ? `?${p}` : window.location.pathname);
  }

  const reset = () => {
    setS({ ...empty, ...(lockedRegion ? { region: lockedRegion } : {}) });
    window.history.replaceState(null, "", window.location.pathname);
  };

  const chips: { key: keyof State; label: string }[] = [
    s.style && { key: "style" as const, label: s.style },
    s.maxNights && { key: "maxNights" as const, label: `Up to ${s.maxNights} nights` },
    s.month && { key: "month" as const, label: `Best in ${monthName(s.month)}` },
    s.maxPrice && { key: "maxPrice" as const, label: `Under ₹${s.maxPrice / 1000}k` },
  ].filter(Boolean) as { key: keyof State; label: string }[];
  const clearChip = (k: keyof State) => set(k, (typeof empty[k] === "number" ? 0 : "") as never);

  const stylePicker = (
    <div className="flex max-w-xs flex-wrap gap-2">
      {styleOptions.map((t) => <Chip key={t} on={s.style === t} onClick={() => set("style", s.style === t ? "" : t)}>{t}</Chip>)}
    </div>
  );
  const nightsPicker = (
    <div className="w-64">
      <p className="font-display text-3xl leading-none font-extrabold">{s.maxNights ? `Up to ${s.maxNights}` : "Any"} <span className="serif-i text-xl text-muted-foreground">nights</span></p>
      <Slider className="mt-4" min={2} max={MAX_NIGHTS} step={1} value={[s.maxNights || MAX_NIGHTS]} onValueChange={(v) => { const n = Array.isArray(v) ? v[0] : v; set("maxNights", n >= MAX_NIGHTS ? 0 : n); }} aria-label="Maximum nights" />
      <div className="mt-2 flex justify-between text-xs text-muted-foreground"><span>2</span><span>Any</span></div>
    </div>
  );
  const monthPicker = (
    <div className="grid w-64 grid-cols-4 gap-1.5">
      {Array.from({ length: 12 }, (_, i) => i + 1).map((m) => (
        <button key={m} type="button" aria-pressed={s.month === m} onClick={() => set("month", s.month === m ? 0 : m)} className={cn("h-10 rounded-lg text-sm font-bold transition", s.month === m ? "bg-primary text-primary-foreground" : "bg-muted hover:bg-secondary")}>{monthName(m).slice(0, 3)}</button>
      ))}
    </div>
  );

  return (
    <div>
      {/* Quick Solo / Couples / Family / Friends filter strip — horizontal swipeable on mobile */}
      <div className="no-scrollbar -mx-4 mb-3 flex flex-nowrap items-center gap-1.5 overflow-x-auto px-4 pb-1 sm:mx-0 sm:mb-4 sm:flex-wrap sm:gap-2 sm:overflow-visible sm:px-0" role="group" aria-label="Filter by traveller type">
        {travellerPills.map((t) => (
          <button
            key={t.label}
            type="button"
            aria-pressed={s.style === t.v}
            onClick={() => set("style", s.style === t.v ? "" : t.v)}
            className={cn(
              "h-8 shrink-0 rounded-full border px-3.5 text-xs font-bold whitespace-nowrap transition sm:h-9 sm:px-4 sm:text-sm",
              s.style === t.v ? "border-primary bg-primary text-primary-foreground" : "bg-card text-foreground/80 hover:border-primary/60",
            )}
          >
            {t.label}
          </button>
        ))}
      </div>

      <div className="sticky top-[60px] z-30 -mx-1 sm:top-[66px] lg:top-[84px]">
        <LiquidGlass radius={18} bezel={10} strength={28} frost={12} className="lg-light [--glass-tint:94%] p-1.5 sm:p-2.5">
          <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
            <div className="relative min-w-0 flex-1 basis-full sm:basis-48">
              <Search className="absolute top-1/2 left-3 size-3.5 -translate-y-1/2 text-foreground/70 sm:left-3.5 sm:size-4" />
              <input
                value={s.q}
                onChange={(e) => set("q", e.target.value)}
                placeholder={lockedRegion === "India" ? "Search Ooty, Coorg, Kodaikanal, Kashmir…" : lockedRegion === "International" ? "Search Thailand, Malaysia, Bali, Dubai…" : "Search places, activities…"}
                aria-label="Search tour packages"
                className="glass-well h-9 w-full rounded-full pr-4 pl-8 text-sm outline-none placeholder:text-foreground/70 focus-visible:ring-2 focus-visible:ring-primary sm:h-10.5 sm:pl-10"
              />
            </div>

            {!lockedRegion && (
              <div className="glass-well relative hidden grid-cols-3 rounded-full p-1 md:grid" role="tablist" aria-label="Region">
                <span aria-hidden className="absolute inset-y-1 left-1 w-[calc((100%-0.5rem)/3)] rounded-full bg-primary transition-transform duration-300" style={{ transform: `translateX(${regions.findIndex((r) => r.v === s.region) * 100}%)` }} />
                {regions.map((r) => (
                  <button key={r.label} role="tab" aria-selected={s.region === r.v} type="button" onClick={() => set("region", r.v)} className={cn("relative z-10 h-8.5 rounded-full px-3.5 text-xs font-bold transition-colors sm:text-sm", s.region === r.v ? "text-primary-foreground" : "text-foreground/70")}>{r.label}</button>
                ))}
              </div>
            )}

            <div className="hidden items-center gap-1.5 lg:flex">
              <Pop icon={<Sparkles className="size-3.5" />} label="Style" value={s.style}>{stylePicker}</Pop>
              <Pop icon={<Timer className="size-3.5" />} label="Length" value={s.maxNights ? `≤ ${s.maxNights}` : ""}>{nightsPicker}</Pop>
              <Pop icon={<CalendarDays className="size-3.5" />} label="Month" value={s.month ? monthName(s.month).slice(0, 3) : ""}>{monthPicker}</Pop>
            </div>

            <div className="flex w-full items-center gap-1.5 sm:w-auto">
              <Sheet>
                <SheetTrigger render={<Button variant="outline" className="h-9 rounded-full border px-2.5 text-xs font-bold min-[380px]:px-3 sm:h-10 sm:px-4 sm:text-sm lg:hidden" />}>
                  <SlidersHorizontal className="size-3.5" /> Filters{chips.length > 0 && ` (${chips.length})`}
                </SheetTrigger>
                <SheetContent side="bottom" className="max-h-[85dvh] overflow-y-auto rounded-t-[1.75rem] p-6">
                  <SheetTitle className="font-display text-2xl font-extrabold sm:text-3xl">Filters</SheetTitle>
                  <div className="mt-4 space-y-6">
                    {!lockedRegion && <div><p className="mb-3 text-xs font-bold tracking-[0.18em] uppercase">Where</p><div className="flex flex-wrap gap-2">{regions.map((r) => <Chip key={r.label} on={s.region === r.v} onClick={() => set("region", r.v)}>{r.label}</Chip>)}</div></div>}
                    <div><p className="mb-3 text-xs font-bold tracking-[0.18em] uppercase">Traveller &amp; Style</p>{stylePicker}</div>
                    <div><p className="mb-3 text-xs font-bold tracking-[0.18em] uppercase">Length</p>{nightsPicker}</div>
                    <div><p className="mb-3 text-xs font-bold tracking-[0.18em] uppercase">Best month</p>{monthPicker}</div>
                    {chips.length > 0 && <Button variant="ghost" onClick={reset}><X /> Clear filters</Button>}
                  </div>
                </SheetContent>
              </Sheet>

              <div className="relative min-w-0 flex-1 sm:flex-none">
                <select
                  aria-label="Sort"
                  value={s.sort}
                  onChange={(e) => set("sort", e.target.value as State["sort"])}
                  className="glass-well h-9 w-full appearance-none truncate rounded-full py-0 pr-6 pl-2.5 text-[0.66rem] font-semibold leading-9 min-[380px]:pr-8 min-[380px]:pl-3.5 min-[380px]:text-xs sm:h-10 sm:w-auto sm:text-sm sm:leading-10"
                >
                  <option value="featured">Featured first</option>
                  <option value="price-asc">Price: low to high</option>
                  <option value="price-desc">Price: high to low</option>
                  <option value="duration">Shortest first</option>
                </select>
                <ChevronDown aria-hidden="true" className="pointer-events-none absolute top-1/2 right-2 size-3 -translate-y-1/2 opacity-70 min-[380px]:right-2.5 min-[380px]:size-3.5" />
              </div>

              <div className="glass-well flex shrink-0 items-center gap-0.5 rounded-full p-0.5 sm:p-1" role="group" aria-label="Card layout">
                <button
                  type="button"
                  aria-pressed={view === "grid"}
                  aria-label="Compact grid view"
                  onClick={() => setView("grid")}
                  className={cn("inline-flex h-8 items-center gap-1 rounded-full px-2.5 text-xs font-bold transition", view === "grid" ? "bg-primary text-primary-foreground" : "text-foreground/75 hover:text-foreground")}
                >
                  <LayoutGrid className="size-3.5" />
                  <span className="hidden min-[380px]:inline">Grid</span>
                </button>
                <button
                  type="button"
                  aria-pressed={view === "swipe"}
                  aria-label="Left to right swipe view"
                  onClick={() => setView("swipe")}
                  className={cn("inline-flex h-8 items-center gap-1 rounded-full px-2.5 text-xs font-bold transition", view === "swipe" ? "bg-primary text-primary-foreground" : "text-foreground/75 hover:text-foreground")}
                >
                  <GalleryHorizontalEnd className="size-3.5" />
                  <span className="hidden min-[380px]:inline">Swipe</span>
                </button>
              </div>
            </div>
          </div>

          <div className="mt-1.5 flex flex-wrap items-center gap-1.5 px-1 text-xs sm:mt-2 sm:text-sm" aria-live="polite">
            <span key={results.length} className="word-swap font-bold">{results.length} {results.length === 1 ? "tour package" : "tour packages"}</span>
            {chips.map((c) => (
              <button key={c.key} type="button" onClick={() => clearChip(c.key)} className="inline-flex items-center gap-1 rounded-full bg-sun px-2.5 py-0.5 text-[0.7rem] font-bold text-sun-foreground">{c.label}<X className="size-3" /></button>
            ))}
            {(chips.length > 0 || (!lockedRegion && s.region) || s.q) && <button type="button" onClick={reset} className="text-xs text-foreground/75 underline underline-offset-4">Clear all</button>}
          </div>
        </LiquidGlass>
      </div>

      {results.length ? (
        view === "swipe" ? (
          <SwipeRail label="Tour packages" className="mt-5" hint="Swipe left or right">
            {results.map((p) => (
              <div key={p.id} className="w-[74vw] max-w-[270px] shrink-0 snap-start sm:w-[270px] lg:w-[290px]">
                <PackageCard pkg={p} />
              </div>
            ))}
          </SwipeRail>
        ) : (
          <div className="mt-5 grid grid-cols-2 gap-2.5 sm:gap-4 md:grid-cols-3 xl:grid-cols-4">
            {results.map((p) => <PackageCard key={p.id} pkg={p} compact />)}
          </div>
        )
      ) : (
        <div className="mt-8 rounded-[1.5rem] border border-dashed bg-card p-8 text-center sm:p-12">
          <h2 className="text-2xl font-extrabold sm:text-3xl">Nothing matches just yet</h2>
          <p className="mx-auto mt-2 max-w-md text-sm text-muted-foreground sm:text-base">We plan far more trips than we list. Tell us what you have in mind and we will build it.</p>
          <div className="mt-6 flex flex-wrap justify-center gap-3">
            <Button variant="outline" onClick={reset}>Clear filters</Button>
            <LinkButton href="/plan">Request a custom quote</LinkButton>
          </div>
        </div>
      )}
    </div>
  );
}

function Pop({ icon, label, value, children }: { icon: React.ReactNode; label: string; value: string; children: React.ReactNode }) {
  return (
    <Popover>
      <PopoverTrigger className={cn("inline-flex h-10 items-center gap-1.5 rounded-full px-3.5 text-sm font-bold transition", value ? "bg-primary text-primary-foreground" : "glass-well hover:bg-secondary")}>
        {icon}{value || label}<ChevronDown className="size-3.5 opacity-70" />
      </PopoverTrigger>
      <PopoverContent align="start" className="w-auto rounded-2xl p-4">{children}</PopoverContent>
    </Popover>
  );
}

function Chip({ on, onClick, children }: { on: boolean; onClick: () => void; children: React.ReactNode }) {
  return (
    <button type="button" aria-pressed={on} onClick={onClick} className={cn("rounded-full border-2 px-3.5 py-1.5 text-sm font-medium transition", on ? "border-primary bg-primary text-primary-foreground" : "bg-card hover:border-primary/60")}>
      {children}
    </button>
  );
}
