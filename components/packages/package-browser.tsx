"use client";
import { CardGridSkeleton } from "@/components/ui/loading-skeletons";

import { Suspense, useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";
import {
  ArrowUpDown,
  CalendarDays,
  Check,
  ChevronDown,
  GalleryHorizontalEnd,
  Layers,
  LayoutGrid,
  Search,
  SlidersHorizontal,
  Sparkles,
  Timer,
  X,
} from "lucide-react";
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
const sortOptions: { v: NonNullable<PackageFilters["sort"]>; label: string }[] = [
  { v: "featured", label: "Featured first" },
  { v: "price-asc", label: "Price: low to high" },
  { v: "price-desc", label: "Price: high to low" },
  { v: "duration", label: "Shortest first" },
];
const MAX_NIGHTS = 10;

type State = { q: string; region: Region | ""; style: TravelStyle | ""; combo: boolean; maxNights: number; maxPrice: number; month: number; sort: NonNullable<PackageFilters["sort"]> };
const empty: State = { q: "", region: "", style: "", combo: false, maxNights: 0, maxPrice: 0, month: 0, sort: "featured" };

export function PackageBrowser({
  packages: published,
  initial = {},
  lockedRegion,
  lockedCombo = false,
}: {
  packages: TravelPackage[];
  initial?: Partial<State>;
  lockedRegion?: Region;
  lockedCombo?: boolean;
}) {
  return (
    <Suspense fallback={<CardGridSkeleton count={6} />}>
      <PackageBrowserInner packages={published} initial={initial} lockedRegion={lockedRegion} lockedCombo={lockedCombo} />
    </Suspense>
  );
}

function PackageBrowserInner({
  packages: published,
  initial,
  lockedRegion,
  lockedCombo,
}: {
  packages: TravelPackage[];
  initial: Partial<State>;
  lockedRegion?: Region;
  lockedCombo: boolean;
}) {
  const packages = useLivePackages(published);
  const sp = useSearchParams();
  const [s, setS] = useState<State>(() => ({
    ...empty,
    q: sp.get("q") ?? initial.q ?? "",
    style: ((sp.get("style") as TravelStyle | null) ?? initial.style ?? "") as TravelStyle | "",
    combo: lockedCombo || sp.get("combo") === "1" || Boolean(initial.combo),
    maxNights: Number(sp.get("maxNights")) || initial.maxNights || 0,
    maxPrice: Number(sp.get("maxPrice")) || initial.maxPrice || 0,
    month: Number(sp.get("month")) || initial.month || 0,
    region: lockedRegion ?? ((sp.get("region") as Region | null) ?? initial.region ?? ""),
    sort: initial.sort ?? "featured",
  }));
  const [view, setView] = useState<"grid" | "swipe">("grid");

  const effectiveRegion = lockedRegion ?? s.region;
  const effectiveCombo = lockedCombo || s.combo;

  const results = useMemo(
    () =>
      filterPackages(packages, {
        q: s.q,
        region: effectiveRegion || undefined,
        style: s.style || undefined,
        comboOnly: effectiveCombo || undefined,
        maxNights: s.maxNights || undefined,
        maxPrice: s.maxPrice || undefined,
        month: s.month || undefined,
        sort: s.sort,
      }),
    [packages, s, effectiveRegion, effectiveCombo],
  );

  function set<K extends keyof State>(k: K, v: State[K]) {
    const next = { ...s, [k]: v };
    setS(next);
    const p = new URLSearchParams();
    (["q", "style", "maxNights", "maxPrice", "month"] as const).forEach((key) => next[key] && p.set(key, String(next[key])));
    if (!lockedRegion && next.region) p.set("region", next.region);
    if (!lockedCombo && next.combo) p.set("combo", "1");
    window.history.replaceState(null, "", p.size ? `?${p}` : window.location.pathname);
  }

  const reset = () => {
    setS({ ...empty, ...(lockedRegion ? { region: lockedRegion } : {}), ...(lockedCombo ? { combo: true } : {}) });
    window.history.replaceState(null, "", window.location.pathname);
  };

  const chips: { key: keyof State; label: string }[] = [
    !lockedCombo && s.combo && { key: "combo" as const, label: "Combo packages" },
    s.style && { key: "style" as const, label: s.style },
    s.maxNights && { key: "maxNights" as const, label: `Up to ${s.maxNights} nights` },
    s.month && { key: "month" as const, label: `Best in ${monthName(s.month)}` },
    s.maxPrice && { key: "maxPrice" as const, label: `Under ₹${s.maxPrice / 1000}k` },
  ].filter(Boolean) as { key: keyof State; label: string }[];
  const clearChip = (k: keyof State) =>
    set(k, (typeof empty[k] === "number" ? 0 : typeof empty[k] === "boolean" ? false : "") as never);
  const hasAnyFilter = chips.length > 0 || (!lockedRegion && Boolean(s.region)) || Boolean(s.q);

  const stylePicker = (
    <div className="flex max-w-xs flex-wrap gap-1.5">
      {styleOptions.map((t) => (
        <Chip key={t} on={s.style === t} onClick={() => set("style", s.style === t ? "" : t)}>
          {t}
        </Chip>
      ))}
    </div>
  );
  const nightsPicker = (
    <div className="w-64">
      <p className="font-display text-2xl leading-none font-extrabold">
        {s.maxNights ? `Up to ${s.maxNights}` : "Any"}{" "}
        <span className="serif-i text-lg text-muted-foreground">nights</span>
      </p>
      <Slider
        className="mt-4"
        min={2}
        max={MAX_NIGHTS}
        step={1}
        value={[s.maxNights || MAX_NIGHTS]}
        onValueChange={(v) => {
          const n = Array.isArray(v) ? v[0] : v;
          set("maxNights", n >= MAX_NIGHTS ? 0 : n);
        }}
        aria-label="Maximum nights"
      />
      <div className="mt-2 flex justify-between text-xs text-muted-foreground">
        <span>2 nights</span>
        <span>Any length</span>
      </div>
    </div>
  );
  const monthPicker = (
    <div className="grid w-64 grid-cols-4 gap-1.5">
      {Array.from({ length: 12 }, (_, i) => i + 1).map((m) => (
        <button
          key={m}
          type="button"
          aria-pressed={s.month === m}
          onClick={() => set("month", s.month === m ? 0 : m)}
          className={cn(
            "h-9 rounded-lg text-xs font-bold transition",
            s.month === m
              ? "bg-primary text-primary-foreground shadow-xs"
              : "bg-muted/70 text-foreground/85 hover:bg-secondary hover:text-secondary-foreground",
          )}
        >
          {monthName(m).slice(0, 3)}
        </button>
      ))}
    </div>
  );

  return (
    <div>
      {/* Quick traveller type filter tabs */}
      <div
        className="no-scrollbar -mx-4 mb-3.5 flex flex-nowrap items-center gap-1.5 overflow-x-auto px-4 pb-1 sm:mx-0 sm:flex-wrap sm:gap-2 sm:overflow-visible sm:px-0"
        role="group"
        aria-label="Filter by traveller type"
      >
        {travellerPills.map((t) => {
          const active = s.style === t.v;
          return (
            <button
              key={t.label}
              type="button"
              aria-pressed={active}
              onClick={() => set("style", active ? "" : t.v)}
              className={cn(
                "h-8.5 shrink-0 rounded-full border px-3.5 text-xs font-semibold whitespace-nowrap transition sm:h-9 sm:px-4 sm:text-[0.84rem]",
                active
                  ? "border-primary bg-primary text-primary-foreground shadow-[0_6px_16px_-8px_rgba(30,75,230,0.75)]"
                  : "border-border/80 bg-card/85 text-muted-foreground hover:border-primary/40 hover:bg-card hover:text-foreground",
              )}
            >
              {t.label}
            </button>
          );
        })}
        {!lockedCombo && (
          <button
            type="button"
            aria-pressed={s.combo}
            onClick={() => set("combo", !s.combo)}
            className={cn(
              "inline-flex h-8.5 shrink-0 items-center gap-1.5 rounded-full border px-3.5 text-xs font-semibold whitespace-nowrap transition sm:h-9 sm:px-4 sm:text-[0.84rem]",
              s.combo
                ? "border-brand bg-brand text-white shadow-[0_6px_16px_-8px_rgba(30,75,230,0.75)]"
                : "border-brand/35 bg-brand/8 text-brand hover:border-brand/60 hover:bg-brand/14",
            )}
          >
            <Layers className="size-3.5 shrink-0" />
            <span>Combo Packages</span>
          </button>
        )}
      </div>

      {/* Unified sticky search & filter console */}
      <div className="sticky top-[60px] z-30 sm:top-[66px] lg:top-[84px]">
        <div className="overflow-hidden rounded-2xl border border-border/85 bg-card/92 shadow-[0_12px_34px_-18px_rgba(7,11,36,0.2)] backdrop-blur-xl dark:bg-card/88 dark:shadow-[0_14px_38px_-16px_rgba(0,0,0,0.7)]">
          {/* Primary row: Search + Scope + Inline Filter Popovers (single crisp row on desktop) */}
          <div className="flex flex-wrap items-center gap-2 p-2 sm:flex-nowrap sm:gap-2.5 sm:px-3 sm:py-2.5">
            {/* Search input */}
            <div className="relative flex min-w-0 flex-1 basis-full items-center sm:basis-auto">
              <Search className="pointer-events-none absolute left-3 size-4 text-muted-foreground" />
              <input
                value={s.q}
                onChange={(e) => set("q", e.target.value)}
                placeholder={
                  lockedCombo
                    ? "Search Singapore–Malaysia, Munnar–Alleppey, Da Nang–Hoi An…"
                    : lockedRegion === "India"
                      ? "Search Ooty, Coorg, Kodaikanal, Kashmir…"
                      : lockedRegion === "International"
                        ? "Search Thailand, Malaysia, Bali, Dubai…"
                        : "Search destinations, places, activities…"
                }
                aria-label="Search tour packages"
                className="h-10 w-full rounded-xl bg-muted/55 pr-9 pl-9.5 text-sm text-foreground outline-none transition placeholder:text-muted-foreground/80 focus-visible:bg-background focus-visible:ring-2 focus-visible:ring-primary/50"
              />
              {s.q && (
                <button
                  type="button"
                  onClick={() => set("q", "")}
                  aria-label="Clear search"
                  className="absolute right-2 grid size-6 place-items-center rounded-md text-muted-foreground transition hover:bg-muted hover:text-foreground"
                >
                  <X className="size-3.5" />
                </button>
              )}
            </div>

            {/* Region segmented control */}
            {!lockedRegion && (
              <>
                <span aria-hidden className="hidden h-6 w-px shrink-0 bg-border/80 md:block" />
                <div
                  className="relative hidden shrink-0 grid-cols-3 rounded-xl bg-muted/75 p-1 md:grid"
                  role="tablist"
                  aria-label="Region"
                >
                  <span
                    aria-hidden
                    className="absolute inset-y-1 left-1 w-[calc((100%-0.5rem)/3)] rounded-lg bg-card shadow-xs ring-1 ring-black/5 transition-transform duration-300 dark:bg-primary dark:ring-white/10"
                    style={{ transform: `translateX(${regions.findIndex((r) => r.v === s.region) * 100}%)` }}
                  />
                  {regions.map((r) => (
                    <button
                      key={r.label}
                      role="tab"
                      aria-selected={s.region === r.v}
                      type="button"
                      onClick={() => set("region", r.v)}
                      className={cn(
                        "relative z-10 h-8 rounded-lg px-3 text-xs font-semibold transition-colors",
                        s.region === r.v
                          ? "text-foreground dark:text-primary-foreground"
                          : "text-muted-foreground hover:text-foreground",
                      )}
                    >
                      {r.label}
                    </button>
                  ))}
                </div>
              </>
            )}

            {/* Desktop filter popovers */}
            <span aria-hidden className="hidden h-6 w-px shrink-0 bg-border/80 lg:block" />
            <div className="hidden shrink-0 items-center gap-1.5 lg:flex">
              <Pop icon={<Sparkles className="size-3.5" />} label="Style" value={s.style}>
                {stylePicker}
              </Pop>
              <Pop icon={<Timer className="size-3.5" />} label="Length" value={s.maxNights ? `≤ ${s.maxNights}N` : ""}>
                {nightsPicker}
              </Pop>
              <Pop icon={<CalendarDays className="size-3.5" />} label="Month" value={s.month ? monthName(s.month).slice(0, 3) : ""}>
                {monthPicker}
              </Pop>
            </div>

            {/* Mobile / tablet filter sheet trigger */}
            <div className="flex w-full items-center gap-2 sm:w-auto lg:hidden">
              <Sheet>
                <SheetTrigger
                  render={
                    <button
                      type="button"
                      className={cn(
                        "inline-flex h-9 flex-1 items-center justify-center gap-2 rounded-xl border px-3 text-xs font-semibold transition sm:h-10 sm:flex-none sm:px-3.5 sm:text-sm",
                        chips.length > 0
                          ? "border-primary/35 bg-primary/10 text-primary"
                          : "border-border/80 bg-background/80 text-foreground hover:bg-muted/70",
                      )}
                    />
                  }
                >
                  <SlidersHorizontal className="size-3.5" />
                  <span>Filters</span>
                  {chips.length > 0 && (
                    <span className="grid size-4.5 place-items-center rounded-full bg-primary text-[0.65rem] font-bold text-primary-foreground">
                      {chips.length}
                    </span>
                  )}
                </SheetTrigger>
                <SheetContent side="bottom" className="max-h-[85dvh] overflow-y-auto rounded-t-[1.75rem] p-6">
                  <SheetTitle className="font-display text-2xl font-extrabold sm:text-3xl">Filters</SheetTitle>
                  <div className="mt-4 space-y-6">
                    {!lockedRegion && (
                      <div>
                        <p className="mb-3 text-xs font-bold tracking-[0.16em] text-muted-foreground uppercase">Where</p>
                        <div className="flex flex-wrap gap-2">
                          {regions.map((r) => (
                            <Chip key={r.label} on={s.region === r.v} onClick={() => set("region", r.v)}>
                              {r.label}
                            </Chip>
                          ))}
                        </div>
                      </div>
                    )}
                    <div>
                      <p className="mb-3 text-xs font-bold tracking-[0.16em] text-muted-foreground uppercase">Traveller &amp; Style</p>
                      {stylePicker}
                    </div>
                    <div>
                      <p className="mb-3 text-xs font-bold tracking-[0.16em] text-muted-foreground uppercase">Length</p>
                      {nightsPicker}
                    </div>
                    <div>
                      <p className="mb-3 text-xs font-bold tracking-[0.16em] text-muted-foreground uppercase">Best month</p>
                      {monthPicker}
                    </div>
                    {hasAnyFilter && (
                      <Button variant="ghost" onClick={reset}>
                        <X className="size-4" /> Clear all filters
                      </Button>
                    )}
                  </div>
                </SheetContent>
              </Sheet>
            </div>
          </div>

          {/* Secondary utility bar: Results count + active chips on left, Sort + View toggle on right */}
          <div
            className="flex flex-wrap items-center justify-between gap-2 border-t border-border/65 bg-muted/30 px-3 py-2 sm:px-3.5"
            aria-live="polite"
          >
            <div className="flex min-w-0 flex-wrap items-center gap-1.5 text-xs sm:text-[0.8rem]">
              <span key={results.length} className="word-swap mr-1 font-medium text-muted-foreground">
                <strong className="font-bold text-foreground tabular-nums">{results.length}</strong>{" "}
                {results.length === 1 ? "tour package" : "tour packages"}
              </span>

              {chips.map((c) => (
                <button
                  key={c.key}
                  type="button"
                  onClick={() => clearChip(c.key)}
                  className="inline-flex items-center gap-1 rounded-full border border-primary/20 bg-primary/10 px-2.5 py-0.5 text-[0.72rem] font-semibold text-primary transition hover:bg-primary/18"
                >
                  {c.label}
                  <X className="size-3 opacity-80" />
                </button>
              ))}

              {hasAnyFilter && (
                <button
                  type="button"
                  onClick={reset}
                  className="ml-0.5 rounded-full px-2 py-0.5 text-[0.72rem] font-medium text-muted-foreground transition hover:bg-muted hover:text-foreground"
                >
                  Clear all
                </button>
              )}
            </div>

            <div className="flex w-full items-center justify-between gap-2 sm:ml-auto sm:w-auto sm:justify-end">
              <Popover>
                <PopoverTrigger
                  aria-label="Sort packages"
                  className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-border/75 bg-card px-2.5 text-xs font-semibold text-foreground transition outline-none hover:border-border hover:bg-muted/50 focus-visible:ring-2 focus-visible:ring-primary/50"
                >
                  <ArrowUpDown className="size-3.5 text-muted-foreground" />
                  <span>{sortOptions.find((o) => o.v === s.sort)?.label ?? "Featured first"}</span>
                  <ChevronDown className="size-3.5 text-muted-foreground" />
                </PopoverTrigger>
                <PopoverContent align="end" className="w-48 rounded-xl border-border/80 p-1.5 shadow-lg">
                  <div role="listbox" aria-label="Sort packages" className="flex flex-col gap-0.5">
                    {sortOptions.map((o) => {
                      const selected = s.sort === o.v;
                      return (
                        <button
                          key={o.v}
                          type="button"
                          role="option"
                          aria-selected={selected}
                          onClick={() => set("sort", o.v)}
                          className={cn(
                            "flex w-full items-center justify-between gap-2 rounded-lg px-2.5 py-2 text-left text-xs font-semibold transition",
                            selected
                              ? "bg-primary/10 text-primary"
                              : "text-foreground/85 hover:bg-muted/70 hover:text-foreground",
                          )}
                        >
                          <span>{o.label}</span>
                          {selected && <Check className="size-3.5 shrink-0" />}
                        </button>
                      );
                    })}
                  </div>
                </PopoverContent>
              </Popover>

              <div
                className="flex shrink-0 items-center gap-0.5 rounded-lg border border-border/70 bg-muted/75 p-0.5"
                role="group"
                aria-label="Card layout"
              >
                <button
                  type="button"
                  aria-pressed={view === "grid"}
                  aria-label="Compact grid view"
                  onClick={() => setView("grid")}
                  className={cn(
                    "inline-flex h-7 items-center gap-1.5 rounded-md px-2.5 text-xs font-semibold transition",
                    view === "grid"
                      ? "bg-card text-foreground shadow-xs dark:bg-primary dark:text-primary-foreground"
                      : "text-muted-foreground hover:text-foreground",
                  )}
                >
                  <LayoutGrid className="size-3.5" />
                  <span className="hidden sm:inline">Grid</span>
                </button>
                <button
                  type="button"
                  aria-pressed={view === "swipe"}
                  aria-label="Left to right swipe view"
                  onClick={() => setView("swipe")}
                  className={cn(
                    "inline-flex h-7 items-center gap-1.5 rounded-md px-2.5 text-xs font-semibold transition",
                    view === "swipe"
                      ? "bg-card text-foreground shadow-xs dark:bg-primary dark:text-primary-foreground"
                      : "text-muted-foreground hover:text-foreground",
                  )}
                >
                  <GalleryHorizontalEnd className="size-3.5" />
                  <span className="hidden sm:inline">Swipe</span>
                </button>
              </div>
            </div>
          </div>
        </div>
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
            {results.map((p) => (
              <PackageCard key={p.id} pkg={p} compact />
            ))}
          </div>
        )
      ) : (
        <div className="mt-8 rounded-[1.5rem] border border-dashed bg-card p-8 text-center sm:p-12">
          <h2 className="text-2xl font-extrabold sm:text-3xl">Nothing matches just yet</h2>
          <p className="mx-auto mt-2 max-w-md text-sm text-muted-foreground sm:text-base">
            We plan far more trips than we list. Tell us what you have in mind and we will build it.
          </p>
          <div className="mt-6 flex flex-wrap justify-center gap-3">
            <Button variant="outline" onClick={reset}>
              Clear filters
            </Button>
            <LinkButton href="/plan">Request a custom quote</LinkButton>
          </div>
        </div>
      )}
    </div>
  );
}

function Pop({
  icon,
  label,
  value,
  children,
}: {
  icon: React.ReactNode;
  label: string;
  value: string;
  children: React.ReactNode;
}) {
  const active = Boolean(value);
  return (
    <Popover>
      <PopoverTrigger
        className={cn(
          "inline-flex h-9 items-center gap-1.5 rounded-xl border px-3 text-xs font-semibold transition outline-none focus-visible:ring-2 focus-visible:ring-primary/50",
          active
            ? "border-primary/25 bg-primary/10 text-primary hover:bg-primary/15"
            : "border-border/75 bg-background/70 text-foreground/85 hover:border-border hover:bg-muted/70 hover:text-foreground",
        )}
      >
        <span className={cn("opacity-75", active && "opacity-100")}>{icon}</span>
        <span>{value || label}</span>
        <ChevronDown className="size-3.5 opacity-60" />
      </PopoverTrigger>
      <PopoverContent align="start" className="w-auto rounded-2xl border-border/80 p-4 shadow-lg">
        {children}
      </PopoverContent>
    </Popover>
  );
}

function Chip({ on, onClick, children }: { on: boolean; onClick: () => void; children: React.ReactNode }) {
  return (
    <button
      type="button"
      aria-pressed={on}
      onClick={onClick}
      className={cn(
        "rounded-full border px-3 py-1.5 text-xs font-semibold transition",
        on
          ? "border-primary bg-primary text-primary-foreground shadow-xs"
          : "border-border/80 bg-card text-foreground/85 hover:border-primary/50 hover:text-foreground",
      )}
    >
      {children}
    </button>
  );
}
