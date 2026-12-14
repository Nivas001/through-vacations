import Image from "@/components/ui/loading-image";
import Link from "next/link";
import { ArrowUpRight, Clock, Layers, MapPin } from "lucide-react";
import { formatINR } from "@/lib/site";
import { shownPrice } from "@/lib/data/packages";
import type { TravelPackage } from "@/lib/types";
import { cn } from "@/lib/utils";
import { HeartButton } from "@/components/saved/heart-button";
import { GlareCard } from "@/components/fx/glare-card";

/** Inset-photo card: compact, crisp proportions across mobile 2-col grids, horizontal swipe rails, and desktop grids. */
export function PackageCard({
  pkg,
  className,
  priority,
  compact = false,
}: {
  pkg: TravelPackage;
  className?: string;
  priority?: boolean;
  /** Tightens padding, image ratio, and typography for dense 2-column mobile grids. */
  compact?: boolean;
}) {
  const price = shownPrice(pkg);
  const totalPlans = pkg.modes?.reduce((sum, m) => sum + m.plans.length, 0) ?? 0;
  const modeBadge =
    pkg.modes && pkg.modes.length > 0
      ? pkg.modes.length > 1
        ? `${totalPlans} Plans`
        : `${totalPlans} Durations`
      : null;

  return (
    <GlareCard className="min-w-0">
      <div className="relative h-full min-w-0">
        <Link
          href={`/packages/${pkg.slug}`}
          className={cn(
            "group card-lift flex h-full flex-col rounded-[1.25rem] border bg-card p-1.5 transition duration-300 hover:-translate-y-0.5 hover:border-primary/60 sm:rounded-[1.4rem] sm:p-2",
            className,
          )}
        >
        <div
          className={cn(
            "relative overflow-hidden rounded-[0.95rem] bg-secondary sm:rounded-[1.05rem]",
            compact ? "aspect-[4/3] max-[540px]:aspect-[16/10]" : "aspect-[16/10] sm:aspect-[4/3]",
          )}
        >
          <Image
            src={pkg.image}
            alt={pkg.imageAlt}
            fill
            priority={priority}
            sizes={
              compact
                ? "(min-width:1280px) 25vw, (min-width:1024px) 33vw, (min-width:540px) 50vw, 95vw"
                : "(min-width:1280px) 25vw, (min-width:640px) 45vw, 75vw"
            }
            quality={85}
            className="object-cover transition duration-700 group-hover:scale-105"
          />
          <div className="absolute top-1.5 left-1.5 flex max-w-[calc(100%-2.6rem)] flex-wrap items-center gap-1 sm:top-2.5 sm:left-2.5 sm:max-w-[calc(100%-3.5rem)] sm:gap-1.5">
            <span className="glass-tag truncate rounded-full px-2 py-0.5 text-[0.55rem] font-bold tracking-wider uppercase sm:px-2.5 sm:text-[0.65rem]">
              {compact && pkg.region === "International" ? (
                <>
                  <span className="min-[400px]:hidden">Intl</span>
                  <span className="hidden min-[400px]:inline">{pkg.region}</span>
                </>
              ) : (
                pkg.region
              )}
            </span>
            {pkg.isCombo && (
              <span className="inline-flex items-center gap-1 rounded-full bg-brand px-2 py-0.5 font-mono text-[0.52rem] font-extrabold tracking-wider text-white uppercase shadow-sm sm:px-2.5 sm:text-[0.6rem]">
                <Layers className="size-2.5 shrink-0 sm:size-3" />
                <span>Combo</span>
              </span>
            )}
          </div>
          {modeBadge && (
            <span className="absolute bottom-2 left-2 rounded-full bg-sun px-2 py-0.5 font-mono text-[0.55rem] font-extrabold tracking-wider text-sun-foreground uppercase shadow-sm sm:bottom-2.5 sm:left-2.5 sm:px-2.5 sm:text-[0.6rem]">
              {modeBadge}
              <span className={cn(compact ? "hidden sm:inline" : "inline")}>
                {" "}· {pkg.planSelectorLabel ? "Slide Tiers" : "Slide Days"}
              </span>
            </span>
          )}
          <span className="glass-tag absolute right-2.5 bottom-2.5 hidden size-8 place-items-center rounded-full opacity-0 transition group-hover:opacity-100 sm:grid">
            <ArrowUpRight className="size-4" />
          </span>
        </div>

        <div className={cn("flex flex-1 flex-col", compact ? "p-2 pb-1.5 sm:p-3 sm:pb-2.5" : "p-2.5 pb-2 sm:p-3.5 sm:pb-3")}>
          <p className="flex items-center gap-1 truncate font-mono text-[0.58rem] font-bold tracking-[0.12em] text-brand uppercase sm:text-[0.64rem]">
            <MapPin className="size-3 shrink-0" />
            <span className="truncate">{pkg.destination}</span>
          </p>
          <h3
            className={cn(
              "mt-1 line-clamp-2 font-display leading-[1.12] font-bold text-foreground",
              compact ? "text-[0.92rem] sm:text-lg" : "text-base sm:text-xl",
            )}
          >
            {pkg.title}
          </h3>
          <p
            className={cn(
              "max-lg:hidden font-editorial-italic mt-0.5 line-clamp-1 text-xs leading-snug text-muted-foreground sm:line-clamp-2 sm:text-[0.9rem]",
              compact && "hidden sm:block",
            )}
          >
            {pkg.tagline}
          </p>

          <div
            className={cn(
              "mt-auto flex gap-1.5 pt-2 sm:flex-row sm:items-end sm:justify-between sm:gap-2 sm:pt-3.5",
              compact ? "flex-col items-start max-[540px]:flex-row max-[540px]:items-end max-[540px]:justify-between" : "items-end justify-between",
            )}
          >
            <span className="flex items-center gap-1 text-[0.66rem] font-medium text-muted-foreground sm:text-xs">
              <Clock className="size-3 shrink-0 sm:size-3.5" />
              <span className="truncate">{pkg.durationLabel}</span>
            </span>
            <span className={cn("tabular-nums", compact ? "text-left sm:text-right" : "text-right")}>
              {price ? (
                <>
                  <span className="block font-mono text-[0.52rem] tracking-[0.14em] text-muted-foreground uppercase sm:text-[0.6rem]">
                    From
                  </span>
                  <span className={cn("font-display leading-none font-extrabold text-foreground tabular-nums", compact ? "text-base sm:text-xl" : "text-lg sm:text-2xl")}>
                    {formatINR(price)}
                  </span>
                </>
              ) : (
                <span className="text-xs font-semibold text-brand">Quote on request</span>
              )}
            </span>
          </div>
        </div>
      </Link>
      <HeartButton
        slug={pkg.slug}
        className={cn(
          "absolute top-2 right-2 z-10 size-7 sm:top-3.5 sm:right-3.5 sm:size-9 [&_svg]:size-3.5 sm:[&_svg]:size-4",
        )}
      />
      </div>
    </GlareCard>
  );
}
