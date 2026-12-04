"use client";

import { useState } from "react";
import { Compass, Flame, Globe2, Lightbulb, MapPin, Mountain, Sparkles, Sun, UtensilsCrossed } from "lucide-react";
import type { DestinationSignature, PackageDurationPlan } from "@/lib/types";
import { cn } from "@/lib/utils";

const ACCENT_STYLES: Record<
  DestinationSignature["accent"],
  { pill: string; bar: string; activeBorder: string; tipBg: string; icon: string }
> = {
  emerald: {
    pill: "bg-emerald-500/12 text-emerald-800 border-emerald-500/25 dark:text-emerald-300",
    bar: "from-emerald-600 to-teal-400",
    activeBorder: "border-emerald-500/50 bg-emerald-500/[0.06]",
    tipBg: "border-emerald-500/25 bg-emerald-500/[0.06]",
    icon: "text-emerald-600 dark:text-emerald-400",
  },
  teal: {
    pill: "bg-teal-500/12 text-teal-800 border-teal-500/25 dark:text-teal-300",
    bar: "from-teal-600 to-cyan-400",
    activeBorder: "border-teal-500/50 bg-teal-500/[0.06]",
    tipBg: "border-teal-500/25 bg-teal-500/[0.06]",
    icon: "text-teal-600 dark:text-teal-400",
  },
  amber: {
    pill: "bg-amber-500/15 text-amber-900 border-amber-500/30 dark:text-amber-300",
    bar: "from-amber-500 to-orange-400",
    activeBorder: "border-amber-500/55 bg-amber-500/[0.08]",
    tipBg: "border-amber-500/30 bg-amber-500/[0.07]",
    icon: "text-amber-600 dark:text-amber-400",
  },
  sky: {
    pill: "bg-sky-500/12 text-sky-800 border-sky-500/25 dark:text-sky-300",
    bar: "from-sky-600 to-blue-400",
    activeBorder: "border-sky-500/50 bg-sky-500/[0.06]",
    tipBg: "border-sky-500/25 bg-sky-500/[0.06]",
    icon: "text-sky-600 dark:text-sky-400",
  },
  indigo: {
    pill: "bg-indigo-500/12 text-indigo-800 border-indigo-500/25 dark:text-indigo-300",
    bar: "from-indigo-600 to-violet-400",
    activeBorder: "border-indigo-500/50 bg-indigo-500/[0.06]",
    tipBg: "border-indigo-500/25 bg-indigo-500/[0.06]",
    icon: "text-indigo-600 dark:text-indigo-400",
  },
  rose: {
    pill: "bg-rose-500/12 text-rose-800 border-rose-500/25 dark:text-rose-300",
    bar: "from-rose-600 to-amber-400",
    activeBorder: "border-rose-500/50 bg-rose-500/[0.06]",
    tipBg: "border-rose-500/25 bg-rose-500/[0.06]",
    icon: "text-rose-600 dark:text-rose-400",
  },
};

function parseTwinSplit(stayBreakdown?: string): { label: string; nights: number }[] | null {
  if (!stayBreakdown || !stayBreakdown.includes("+")) return null;
  const parts = stayBreakdown.split("+").map((part) => part.trim());
  const parsed: { label: string; nights: number }[] = [];
  for (const part of parts) {
    const match = part.match(/^(\d+)\s*N\s+(.+)$/i);
    if (!match) return null;
    parsed.push({ nights: Number(match[1]), label: match[2].trim() });
  }
  return parsed.length >= 2 ? parsed : null;
}

export function DestinationSignatureShowcase({
  destination,
  signature,
  activePlan,
}: {
  destination: string;
  signature: DestinationSignature;
  activePlan?: PackageDurationPlan | null;
}) {
  const palette = ACCENT_STYLES[signature.accent];
  const [selectedIdx, setSelectedIdx] = useState(
    signature.visual.kind === "elevation" ? signature.visual.stops.length - 1 : 0,
  );

  return (
    <section
      className="card-lift min-w-0 overflow-hidden rounded-2xl border bg-card p-4 sm:rounded-3xl sm:p-7"
      aria-labelledby="destination-signature-heading"
    >
      {/* Header stamp */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className={cn("inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 font-mono text-[0.6rem] font-extrabold tracking-[0.12em] uppercase sm:px-3 sm:text-[0.65rem]", palette.pill)}>
          <Sparkles aria-hidden="true" className="size-3.5" />
          {signature.epithet}
        </span>
        <span className="font-mono text-[0.62rem] font-semibold tracking-[0.06em] text-muted-foreground uppercase sm:text-[0.68rem]">
          {signature.telemetry}
        </span>
      </div>

      <h2 id="destination-signature-heading" className="mt-2.5 font-display text-xl leading-tight font-extrabold sm:mt-3 sm:text-3xl">
        Only in {destination}
      </h2>
      <p className="mt-1.5 max-w-[65ch] text-xs leading-relaxed text-muted-foreground sm:mt-2 sm:text-base">
        {signature.lead}
      </p>

      {/* Bespoke Geography / Place Visual */}
      <div className="mt-4 rounded-2xl border bg-background p-3.5 sm:mt-6 sm:p-5">
        {signature.visual.kind === "elevation" && (
          <ElevationProfile
            title={signature.visual.title}
            subtitle={signature.visual.subtitle}
            stops={signature.visual.stops}
            selectedIdx={Math.min(selectedIdx, signature.visual.stops.length - 1)}
            onSelect={setSelectedIdx}
            palette={palette}
          />
        )}

        {signature.visual.kind === "coastal-zones" && (
          <CoastalZonesExplorer
            title={signature.visual.title}
            subtitle={signature.visual.subtitle}
            zones={signature.visual.zones}
            selectedIdx={Math.min(selectedIdx, signature.visual.zones.length - 1)}
            onSelect={setSelectedIdx}
            palette={palette}
          />
        )}

        {signature.visual.kind === "wildlife-heritage" && (
          <KodaguPillarsGrid
            title={signature.visual.title}
            subtitle={signature.visual.subtitle}
            pillars={signature.visual.pillars}
            palette={palette}
          />
        )}

        {signature.visual.kind === "twin-city" && (
          <TwinCitySplitVisual
            title={signature.visual.title}
            subtitle={signature.visual.subtitle}
            hubs={signature.visual.hubs}
            activePlan={activePlan}
            palette={palette}
          />
        )}
      </div>

      {/* Local Flavours Strip — horizontal swipe on mobile, 3-col on desktop */}
      <div className="mt-5 sm:mt-6">
        <p className="flex items-center justify-between gap-1.5 font-mono text-[0.64rem] font-extrabold tracking-[0.14em] text-brand uppercase sm:justify-start sm:text-[0.66rem]">
          <span className="inline-flex items-center gap-1.5">
            <UtensilsCrossed aria-hidden="true" className="size-3.5" /> Local flavours &amp; must-try
          </span>
          <span className="text-[0.6rem] text-muted-foreground sm:hidden">Swipe →</span>
        </p>
        <div className="no-scrollbar -mx-1 mt-2.5 flex snap-x gap-2.5 overflow-x-auto px-1 pb-1 sm:mx-0 sm:mt-3 sm:grid sm:grid-cols-3 sm:gap-3 sm:overflow-visible sm:px-0 sm:pb-0">
          {signature.localFlavours.map((item) => (
            <div key={item.name} className="w-[68vw] max-w-[240px] shrink-0 snap-start rounded-2xl border bg-background p-3 sm:w-auto sm:max-w-none sm:p-3.5">
              <p className="font-display text-sm font-extrabold leading-snug text-foreground">{item.name}</p>
              <p className="mt-1 text-xs leading-relaxed text-muted-foreground">{item.detail}</p>
            </div>
          ))}
        </div>
      </div>

      {/* Planner Insider Tip */}
      <div className={cn("mt-5 flex items-start gap-3 rounded-2xl border p-4", palette.tipBg)}>
        <Lightbulb aria-hidden="true" className={cn("mt-0.5 size-5 shrink-0", palette.icon)} />
        <div className="min-w-0">
          <p className="text-sm font-bold text-foreground">{signature.insiderTip.title}</p>
          <p className="mt-1 text-sm leading-relaxed text-muted-foreground">{signature.insiderTip.body}</p>
        </div>
      </div>
    </section>
  );
}

function ElevationProfile({
  title,
  subtitle,
  stops,
  selectedIdx,
  onSelect,
  palette,
}: {
  title: string;
  subtitle: string;
  stops: { name: string; elevationM: number; tag: string }[];
  selectedIdx: number;
  onSelect: (index: number) => void;
  palette: (typeof ACCENT_STYLES)[DestinationSignature["accent"]];
}) {
  const maxElev = Math.max(...stops.map((s) => s.elevationM), 1);
  const active = stops[selectedIdx] ?? stops[0];

  return (
    <div>
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <div>
          <p className="flex items-center gap-1.5 text-sm font-bold text-foreground">
            <Mountain aria-hidden="true" className={cn("size-4", palette.icon)} /> {title}
          </p>
          <p className="mt-0.5 text-xs text-muted-foreground">{subtitle}</p>
        </div>
        <span className="font-mono text-xs font-extrabold tabular-nums text-brand">
          Peak {maxElev.toLocaleString("en-IN")} m
        </span>
      </div>

      <div className="no-scrollbar -mx-1 mt-3.5 flex snap-x gap-2 overflow-x-auto px-1 pb-1 sm:mx-0 sm:mt-4 sm:grid sm:grid-cols-5 sm:overflow-visible sm:px-0 sm:pb-0" role="group" aria-label={title}>
        {stops.map((stop, idx) => {
          const pct = Math.max(24, Math.round((stop.elevationM / maxElev) * 100));
          const isSelected = idx === selectedIdx;
          return (
            <button
              key={stop.name}
              type="button"
              aria-pressed={isSelected}
              onClick={() => onSelect(idx)}
              className={cn(
                "group flex w-28 shrink-0 snap-start flex-col justify-end rounded-xl border p-2.5 text-left transition-all focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring sm:w-auto",
                isSelected ? palette.activeBorder : "bg-card hover:border-primary/40",
              )}
            >
              <div className="flex h-20 w-full items-end">
                <div
                  className={cn(
                    "w-full rounded-t-lg bg-gradient-to-t transition-all duration-300",
                    isSelected ? palette.bar : "from-primary/30 to-primary/10 group-hover:from-primary/50",
                  )}
                  style={{ height: `${pct}%` }}
                />
              </div>
              <p className="mt-2 font-mono text-xs font-extrabold tabular-nums text-foreground">
                {stop.elevationM.toLocaleString("en-IN")} m
              </p>
              <p className="mt-0.5 line-clamp-2 text-[0.72rem] font-semibold leading-tight text-muted-foreground wrap-break-word">
                {stop.name}
              </p>
            </button>
          );
        })}
      </div>

      {active && (
        <div className="mt-3 flex flex-wrap items-center justify-between gap-2 rounded-xl bg-secondary/65 px-3.5 py-2.5 text-sm">
          <span className="font-semibold text-foreground">{active.name}</span>
          <span className="text-muted-foreground">{active.tag}</span>
        </div>
      )}
    </div>
  );
}

function CoastalZonesExplorer({
  title,
  subtitle,
  zones,
  selectedIdx,
  onSelect,
  palette,
}: {
  title: string;
  subtitle: string;
  zones: { name: string; vibe: string; timing: string; highlight: string }[];
  selectedIdx: number;
  onSelect: (index: number) => void;
  palette: (typeof ACCENT_STYLES)[DestinationSignature["accent"]];
}) {
  const active = zones[selectedIdx] ?? zones[0];
  return (
    <div>
      <p className="flex items-center gap-1.5 text-sm font-bold text-foreground">
        <Sun aria-hidden="true" className={cn("size-4", palette.icon)} /> {title}
      </p>
      <p className="mt-0.5 text-xs text-muted-foreground">{subtitle}</p>

      <div className="no-scrollbar -mx-1 mt-3 flex snap-x gap-2 overflow-x-auto px-1 pb-1 sm:mx-0 sm:mt-3.5 sm:grid sm:grid-cols-3 sm:overflow-visible sm:px-0 sm:pb-0" role="group" aria-label={title}>
        {zones.map((zone, idx) => {
          const isSelected = idx === selectedIdx;
          return (
            <button
              key={zone.name}
              type="button"
              aria-pressed={isSelected}
              onClick={() => onSelect(idx)}
              className={cn(
                "w-[66vw] max-w-[235px] shrink-0 snap-start rounded-xl border p-3 text-left transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring sm:w-auto sm:max-w-none",
                isSelected ? palette.activeBorder : "bg-card hover:border-primary/45",
              )}
            >
              <p className="font-display text-sm font-extrabold text-foreground">{zone.name}</p>
              <p className="mt-0.5 text-xs text-muted-foreground">{zone.vibe}</p>
            </button>
          );
        })}
      </div>

      {active && (
        <div className="mt-3 rounded-xl bg-secondary/65 p-3.5 text-sm">
          <p className="font-mono text-[0.65rem] font-extrabold tracking-[0.14em] text-brand uppercase">
            Best window · {active.timing}
          </p>
          <p className="mt-1 leading-relaxed text-foreground">{active.highlight}</p>
        </div>
      )}
    </div>
  );
}

function KodaguPillarsGrid({
  title,
  subtitle,
  pillars,
  palette,
}: {
  title: string;
  subtitle: string;
  pillars: { name: string; area: string; note: string; tag: string }[];
  palette: (typeof ACCENT_STYLES)[DestinationSignature["accent"]];
}) {
  return (
    <div>
      <p className="flex items-center gap-1.5 text-sm font-bold text-foreground">
        <Compass aria-hidden="true" className={cn("size-4", palette.icon)} /> {title}
      </p>
      <p className="mt-0.5 text-xs text-muted-foreground">{subtitle}</p>

      <div className="no-scrollbar -mx-1 mt-3.5 flex snap-x gap-2.5 overflow-x-auto px-1 pb-1 sm:mx-0 sm:mt-4 sm:grid sm:grid-cols-2 sm:gap-3 sm:overflow-visible sm:px-0 sm:pb-0">
        {pillars.map((pillar) => (
          <div key={pillar.name} className="w-[70vw] max-w-[255px] shrink-0 snap-start rounded-xl border bg-card p-3 sm:w-auto sm:max-w-none sm:p-3.5">
            <div className="flex flex-wrap items-center justify-between gap-1.5">
              <span className={cn("rounded-full border px-2 py-0.5 font-mono text-[0.6rem] font-bold uppercase", palette.pill)}>
                {pillar.tag}
              </span>
              <span className="font-mono text-[0.65rem] text-muted-foreground">{pillar.area}</span>
            </div>
            <p className="mt-2 font-display text-base font-extrabold text-foreground">{pillar.name}</p>
            <p className="mt-1 text-xs leading-relaxed text-muted-foreground">{pillar.note}</p>
          </div>
        ))}
      </div>
    </div>
  );
}

function TwinCitySplitVisual({
  title,
  subtitle,
  hubs,
  activePlan,
  palette,
}: {
  title: string;
  subtitle: string;
  hubs: { name: string; role: string; tag: string; highlights: string[] }[];
  activePlan?: PackageDurationPlan | null;
  palette: (typeof ACCENT_STYLES)[DestinationSignature["accent"]];
}) {
  const split = parseTwinSplit(activePlan?.stayBreakdown);

  return (
    <div>
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <div>
          <p className="flex items-center gap-1.5 text-sm font-bold text-foreground">
            <Globe2 aria-hidden="true" className={cn("size-4", palette.icon)} /> {title}
          </p>
          <p className="mt-0.5 text-xs text-muted-foreground">{subtitle}</p>
        </div>
        {activePlan?.stayBreakdown && (
          <span className="rounded-full bg-secondary px-2.5 py-1 font-mono text-[0.66rem] font-extrabold text-secondary-foreground">
            Selected: {activePlan.stayBreakdown}
          </span>
        )}
      </div>

      {/* Live proportional stay-split bar synced to duration slider */}
      {split ? (
        <div className="mt-4">
          <div className="flex min-h-9 w-full overflow-hidden rounded-xl border bg-card">
            {split.map((seg, i) => (
              <div
                key={seg.label}
                style={{ flexGrow: seg.nights, flexBasis: 0 }}
                className={cn(
                  "flex min-w-fit items-center justify-center px-3 py-1.5 text-xs font-extrabold whitespace-nowrap transition-all duration-300",
                  i === 0 ? "bg-primary text-primary-foreground" : "bg-sun text-sun-foreground",
                )}
              >
                {seg.nights}N {seg.label}
              </div>
            ))}
          </div>
        </div>
      ) : activePlan?.stayBreakdown ? (
        <div className="mt-4 flex h-9 w-full items-center justify-between rounded-xl bg-primary px-3.5 text-xs font-extrabold text-primary-foreground">
          <span>{activePlan.stayBreakdown}</span>
          <span className="rounded-full bg-white/15 px-2 py-0.5 text-[0.68rem]">+ Highland Excursion Included</span>
        </div>
      ) : null}

      <div className="no-scrollbar -mx-1 mt-3.5 flex snap-x gap-2.5 overflow-x-auto px-1 pb-1 sm:mx-0 sm:mt-4 sm:grid sm:grid-cols-2 sm:gap-3 sm:overflow-visible sm:px-0 sm:pb-0">
        {hubs.map((hub, idx) => (
          <div key={hub.name} className="w-[74vw] max-w-[270px] shrink-0 snap-start rounded-xl border bg-card p-3 sm:w-auto sm:max-w-none sm:p-3.5">
            <div className="flex items-center justify-between gap-2">
              <p className="flex items-center gap-1.5 font-display text-base font-extrabold text-foreground">
                {idx === 0 ? (
                  <MapPin aria-hidden="true" className="size-4 text-brand" />
                ) : (
                  <Flame aria-hidden="true" className={cn("size-4", palette.icon)} />
                )}
                {hub.name}
              </p>
            </div>
            <p className="mt-0.5 text-xs font-semibold text-brand">{hub.tag}</p>
            <p className="mt-1 text-xs text-muted-foreground">{hub.role}</p>
            <ul className="mt-2.5 space-y-1 text-xs text-foreground/90">
              {hub.highlights.map((h) => (
                <li key={h} className="flex items-start gap-1.5">
                  <span className="mt-1.5 size-1 shrink-0 rounded-full bg-brand" />
                  <span>{h}</span>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>
    </div>
  );
}
