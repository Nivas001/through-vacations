import Image from "@/components/ui/loading-image";
import Link from "next/link";
import {
  ArrowUpRight,
  CalendarDays,
  CheckCircle2,
  Clock,
  Compass,
  Layers,
  MapPin,
  Plane,
  Sparkles,
} from "lucide-react";
import { formatINR, monthName } from "@/lib/site";
import { shownPrice } from "@/lib/data/packages";
import type { TravelPackage } from "@/lib/types";
import { cn } from "@/lib/utils";
import { HeartButton } from "@/components/saved/heart-button";
import { GlareCard } from "@/components/fx/glare-card";

function formatBestMonths(months: number[]): string {
  if (!months?.length) return "Year-round";
  if (months.length >= 11) return "Year-round";
  const sorted = [...months].sort((a, b) => a - b);
  if (sorted.length <= 3) return sorted.map((m) => monthName(m).slice(0, 3)).join(", ");
  return `${monthName(sorted[0]).slice(0, 3)} – ${monthName(sorted[sorted.length - 1]).slice(0, 3)}`;
}

function getPlanSummary(pkg: TravelPackage) {
  const totalPlans = pkg.modes?.reduce((sum, m) => sum + m.plans.length, 0) ?? 0;
  if (!pkg.modes?.length || totalPlans === 0) return null;
  return pkg.modes.length > 1 ? `${totalPlans} Plans` : `${totalPlans} Durations`;
}

/** Scannable horizontal row layout for fast side-by-side comparison in List view. */
export function PackageListCard({ pkg, className }: { pkg: TravelPackage; className?: string }) {
  const price = shownPrice(pkg);
  const planBadge = getPlanSummary(pkg);
  const visibleStyles = pkg.styles.slice(0, 3);
  const topHighlights = pkg.highlights.slice(0, 2);

  return (
    <div className="relative min-w-0">
      <Link
        href={`/packages/${pkg.slug}`}
        className={cn(
          "group card-lift flex flex-col gap-3 rounded-[1.35rem] border border-border/80 bg-card/95 p-2.5 transition duration-300 hover:-translate-y-0.5 hover:border-primary/55 sm:flex-row sm:items-stretch sm:gap-4 sm:p-3",
          className,
        )}
      >
        {/* Thumbnail */}
        <div className="relative aspect-[16/10] w-full shrink-0 overflow-hidden rounded-[0.95rem] bg-secondary sm:aspect-auto sm:w-52 md:w-60">
          <Image
            src={pkg.image}
            alt={pkg.imageAlt}
            fill
            sizes="(min-width:768px) 240px, (min-width:640px) 208px, 100vw"
            quality={85}
            className="object-cover transition duration-700 group-hover:scale-105"
          />
          <div className="absolute top-2 left-2 flex flex-wrap items-center gap-1 pr-10">
            <span className="glass-tag rounded-full px-2.5 py-0.5 text-[0.6rem] font-bold tracking-wider uppercase">
              {pkg.region}
            </span>
            {pkg.isCombo && (
              <span className="inline-flex items-center gap-1 rounded-full bg-brand px-2 py-0.5 font-mono text-[0.58rem] font-extrabold tracking-wider text-white uppercase shadow-sm">
                <Layers className="size-2.5 shrink-0" />
                <span>Combo</span>
              </span>
            )}
          </div>
          {planBadge && (
            <span className="absolute bottom-2 left-2 rounded-full bg-sun px-2.5 py-0.5 font-mono text-[0.58rem] font-extrabold tracking-wider text-sun-foreground uppercase shadow-sm">
              {planBadge}
            </span>
          )}
        </div>

        {/* Middle content */}
        <div className="flex min-w-0 flex-1 flex-col justify-between py-0.5 pr-1">
          <div>
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
              <p className="flex items-center gap-1 font-mono text-[0.64rem] font-bold tracking-[0.12em] text-brand uppercase">
                <MapPin className="size-3 shrink-0" />
                <span>{pkg.destination}</span>
              </p>
              <span className="flex items-center gap-1 text-xs font-medium text-muted-foreground">
                <Clock className="size-3 shrink-0" />
                <span>{pkg.durationLabel}</span>
              </span>
              <span className="hidden items-center gap-1 text-xs font-medium text-muted-foreground md:flex">
                <CalendarDays className="size-3 shrink-0" />
                <span>{formatBestMonths(pkg.bestMonths)}</span>
              </span>
            </div>

            <h3 className="mt-1 font-display text-lg leading-tight font-bold text-foreground transition-colors group-hover:text-primary sm:text-xl">
              {pkg.title}
            </h3>
            <p className="font-editorial-italic mt-0.5 line-clamp-1 text-sm text-muted-foreground">
              {pkg.tagline}
            </p>

            {topHighlights.length > 0 && (
              <ul className="mt-2.5 hidden flex-wrap gap-x-4 gap-y-1 text-xs text-foreground/80 sm:flex">
                {topHighlights.map((h) => (
                  <li key={h} className="flex min-w-0 items-center gap-1.5">
                    <CheckCircle2 className="size-3.5 shrink-0 text-primary/80" />
                    <span className="line-clamp-1">{h}</span>
                  </li>
                ))}
              </ul>
            )}
          </div>

          <div className="mt-3 flex flex-wrap items-center gap-1.5">
            {visibleStyles.map((style) => (
              <span
                key={style}
                className="rounded-full border border-border/75 bg-muted/50 px-2.5 py-0.5 text-[0.68rem] font-semibold text-muted-foreground"
              >
                {style}
              </span>
            ))}
            {pkg.facts?.code && (
              <span className="hidden items-center gap-1 rounded-full border border-border/65 bg-background px-2 py-0.5 font-mono text-[0.65rem] font-semibold text-muted-foreground md:inline-flex">
                <Plane className="size-2.5" />
                {pkg.facts.code}
              </span>
            )}
          </div>
        </div>

        {/* Tariff & CTA column */}
        <div className="flex shrink-0 items-end justify-between gap-3 border-t border-border/65 pt-2.5 sm:w-44 sm:flex-col sm:items-end sm:justify-between sm:border-t-0 sm:border-l sm:pt-0 sm:pl-4">
          <div className="sm:text-right">
            {price ? (
              <>
                <span className="block font-mono text-[0.58rem] tracking-[0.14em] text-muted-foreground uppercase">
                  Starting from
                </span>
                <span className="font-display text-2xl leading-none font-extrabold text-foreground tabular-nums">
                  {formatINR(price)}
                </span>
                <span className="mt-0.5 block text-[0.68rem] text-muted-foreground">per person</span>
              </>
            ) : (
              <span className="text-sm font-bold text-brand">Quote on request</span>
            )}
          </div>

          <span className="inline-flex h-9 items-center gap-1.5 rounded-full bg-primary/10 px-3.5 text-xs font-bold text-primary transition group-hover:bg-primary group-hover:text-primary-foreground">
            <span>View trip</span>
            <ArrowUpRight className="size-3.5 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
          </span>
        </div>
      </Link>

      <HeartButton
        slug={pkg.slug}
        className="absolute top-4 right-4 z-10 size-8 sm:top-4.5 sm:left-43 sm:right-auto md:left-51 [&_svg]:size-3.5"
      />
    </div>
  );
}

/** Rich editorial showcase card with highlights, inclusions, best season, and route facts. */
export function PackageDetailedCard({ pkg, className }: { pkg: TravelPackage; className?: string }) {
  const price = shownPrice(pkg);
  const planBadge = getPlanSummary(pkg);
  const highlights = pkg.highlights.slice(0, 3);
  const inclusions = pkg.inclusions.slice(0, 3);
  const styles = pkg.styles.slice(0, 4);

  return (
    <GlareCard className="min-w-0">
      <div className="relative h-full min-w-0">
        <Link
          href={`/packages/${pkg.slug}`}
          className={cn(
            "group card-lift flex h-full flex-col overflow-hidden rounded-[1.5rem] border border-border/85 bg-card p-2.5 transition duration-300 hover:-translate-y-0.5 hover:border-primary/60 sm:p-3",
            className,
          )}
        >
          {/* Large editorial photo */}
          <div className="relative aspect-[16/9] overflow-hidden rounded-[1.1rem] bg-secondary">
            <Image
              src={pkg.image}
              alt={pkg.imageAlt}
              fill
              sizes="(min-width:1024px) 48vw, 100vw"
              quality={88}
              className="object-cover transition duration-700 group-hover:scale-105"
            />
            <div className="pointer-events-none absolute inset-x-0 bottom-0 h-24 bg-gradient-to-t from-[#070b24]/80 via-[#070b24]/30 to-transparent" />

            <div className="absolute top-3 left-3 flex max-w-[calc(100%-3.5rem)] flex-wrap items-center gap-1.5">
              <span className="glass-tag rounded-full px-2.5 py-0.5 text-[0.64rem] font-bold tracking-wider uppercase">
                {pkg.region}
              </span>
              {pkg.isCombo && (
                <span className="inline-flex items-center gap-1 rounded-full bg-brand px-2.5 py-0.5 font-mono text-[0.6rem] font-extrabold tracking-wider text-white uppercase shadow-sm">
                  <Layers className="size-3 shrink-0" />
                  <span>Combo</span>
                </span>
              )}
              {planBadge && (
                <span className="rounded-full bg-sun px-2.5 py-0.5 font-mono text-[0.6rem] font-extrabold tracking-wider text-sun-foreground uppercase shadow-sm">
                  {planBadge} · {pkg.planSelectorLabel ? "Slide Tiers" : "Slide Days"}
                </span>
              )}
            </div>

            <div className="absolute inset-x-3 bottom-3 flex items-end justify-between gap-2 text-white">
              <div className="min-w-0">
                <p className="flex items-center gap-1 font-mono text-[0.66rem] font-bold tracking-[0.14em] text-white/90 uppercase">
                  <MapPin className="size-3 shrink-0 text-sun" />
                  <span className="truncate">{pkg.destination}</span>
                </p>
                {pkg.facts?.gateway && (
                  <p className="mt-0.5 truncate text-[0.72rem] text-white/75">
                    Gateway: {pkg.facts.gateway} {pkg.facts.code ? `(${pkg.facts.code})` : ""}
                  </p>
                )}
              </div>
              <span className="glass-tag inline-flex shrink-0 items-center gap-1 rounded-full px-2.5 py-1 text-[0.68rem] font-semibold">
                <Clock className="size-3" />
                {pkg.durationLabel}
              </span>
            </div>
          </div>

          {/* Rich editorial body */}
          <div className="flex flex-1 flex-col p-2.5 pt-3.5 sm:p-3.5">
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <h3 className="font-display text-xl leading-tight font-bold text-foreground transition-colors group-hover:text-primary sm:text-2xl">
                  {pkg.title}
                </h3>
                <p className="font-editorial-italic mt-0.5 text-sm text-muted-foreground sm:text-[0.95rem]">
                  {pkg.tagline}
                </p>
              </div>
            </div>

            {pkg.summary && (
              <p className="mt-2.5 line-clamp-2 text-xs leading-relaxed text-foreground/80 sm:text-[0.84rem]">
                {pkg.summary}
              </p>
            )}

            {/* Quick metadata strip */}
            <div className="mt-3.5 grid grid-cols-2 gap-2 rounded-xl border border-border/65 bg-muted/35 p-2.5 text-xs sm:grid-cols-3">
              <div className="flex items-center gap-2">
                <CalendarDays className="size-3.5 shrink-0 text-primary" />
                <div className="min-w-0">
                  <span className="block text-[0.62rem] font-semibold tracking-wider text-muted-foreground uppercase">
                    Best Season
                  </span>
                  <span className="block truncate font-semibold text-foreground">
                    {formatBestMonths(pkg.bestMonths)}
                  </span>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <Compass className="size-3.5 shrink-0 text-primary" />
                <div className="min-w-0">
                  <span className="block text-[0.62rem] font-semibold tracking-wider text-muted-foreground uppercase">
                    Itinerary
                  </span>
                  <span className="block truncate font-semibold text-foreground">
                    {pkg.itinerary.length > 0 ? `${pkg.itinerary.length} curated days` : pkg.durationLabel}
                  </span>
                </div>
              </div>
              {pkg.facts?.fromChennai ? (
                <div className="col-span-2 flex items-center gap-2 sm:col-span-1">
                  <Plane className="size-3.5 shrink-0 text-primary" />
                  <div className="min-w-0">
                    <span className="block text-[0.62rem] font-semibold tracking-wider text-muted-foreground uppercase">
                      Travel Time
                    </span>
                    <span className="block truncate font-semibold text-foreground">{pkg.facts.fromChennai}</span>
                  </div>
                </div>
              ) : (
                <div className="col-span-2 flex items-center gap-2 sm:col-span-1">
                  <Sparkles className="size-3.5 shrink-0 text-primary" />
                  <div className="min-w-0">
                    <span className="block text-[0.62rem] font-semibold tracking-wider text-muted-foreground uppercase">
                      Ideal For
                    </span>
                    <span className="block truncate font-semibold text-foreground">
                      {styles.slice(0, 2).join(", ") || "All travellers"}
                    </span>
                  </div>
                </div>
              )}
            </div>

            {/* Highlights */}
            {highlights.length > 0 && (
              <div className="mt-3.5">
                <p className="font-mono text-[0.62rem] font-bold tracking-[0.14em] text-muted-foreground uppercase">
                  Trip Highlights
                </p>
                <ul className="mt-1.5 space-y-1">
                  {highlights.map((item) => (
                    <li key={item} className="flex items-start gap-2 text-xs text-foreground/85">
                      <CheckCircle2 className="mt-0.5 size-3.5 shrink-0 text-primary" />
                      <span className="line-clamp-1">{item}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {/* Inclusions & style chips */}
            {(inclusions.length > 0 || styles.length > 0) && (
              <div className="mt-3.5 flex flex-wrap items-center gap-1.5">
                {styles.map((style) => (
                  <span
                    key={style}
                    className="rounded-full border border-primary/20 bg-primary/8 px-2.5 py-0.5 text-[0.68rem] font-semibold text-primary"
                  >
                    {style}
                  </span>
                ))}
                {inclusions.slice(0, 2).map((inc) => (
                  <span
                    key={inc}
                    className="max-w-[190px] truncate rounded-full border border-border/75 bg-muted/50 px-2.5 py-0.5 text-[0.68rem] font-medium text-muted-foreground"
                  >
                    {inc}
                  </span>
                ))}
              </div>
            )}

            {/* Footer tariff + CTA */}
            <div className="mt-auto flex items-end justify-between gap-3 border-t border-border/65 pt-4">
              <div>
                {price ? (
                  <>
                    <span className="block font-mono text-[0.58rem] tracking-[0.14em] text-muted-foreground uppercase">
                      Starting from
                    </span>
                    <div className="flex items-baseline gap-1.5">
                      <span className="font-display text-2xl leading-none font-extrabold text-foreground tabular-nums sm:text-[1.65rem]">
                        {formatINR(price)}
                      </span>
                      <span className="text-[0.7rem] text-muted-foreground">/ person</span>
                    </div>
                  </>
                ) : (
                  <span className="text-sm font-bold text-brand">Custom quote on request</span>
                )}
              </div>

              <span className="inline-flex h-10 items-center gap-1.5 rounded-full bg-primary px-4 text-xs font-bold text-primary-foreground shadow-[0_8px_20px_-8px_rgba(30,75,230,0.75)] transition group-hover:bg-primary/90">
                <span>View Itinerary</span>
                <ArrowUpRight className="size-4 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
              </span>
            </div>
          </div>
        </Link>

        <HeartButton
          slug={pkg.slug}
          className="absolute top-5 right-5 z-10 size-9 [&_svg]:size-4"
        />
      </div>
    </GlareCard>
  );
}
