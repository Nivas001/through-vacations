"use client";
import Image from "@/components/ui/loading-image";
import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import {
  ArrowDown, ArrowUpRight, Check, ChevronRight, Clock, Compass, Heart, Images, Info, MapPin, Maximize2, Moon, Star,
  Sun, Sunrise, Sunset, Users, X,
} from "lucide-react";
import { PhotoLightbox, dedupePhotoUrls } from "@/components/ui/photo-lightbox";
import { SwipeRail } from "@/components/ui/swipe-rail";
import { ItineraryExplorer } from "@/components/packages/itinerary-explorer";
import { DestinationSignatureShowcase } from "@/components/packages/destination-signature";
import { PackageOverview, TieredPackageExplorer, type ActiveTierSelection } from "@/components/packages/tiered-package-explorer";
import { getRomance } from "@/lib/mock/romance";
import { useHydrated } from "@/lib/data/store";
import { usePageTitle } from "@/lib/use-page-title";
import { useLivePackage, useLivePackages } from "@/lib/data/live";
import type { TravelPackage } from "@/lib/types";
import { BookingWidget } from "@/components/packages/booking-widget";
import { PriceTicket } from "@/components/packages/price-ticket";
import { PackageCard } from "@/components/packages/package-card";
import { ShareActions } from "@/components/packages/share-actions";
import { RecentlyViewed } from "@/components/packages/recently-viewed";
import { SectionHeading } from "@/components/brand/section-heading";
import { LinkButton } from "@/components/brand/link-button";
import { Skeleton } from "@/components/ui/skeleton";
import { DepartureList } from "@/components/departures/departures";
import { PackageReviews } from "@/components/packages/package-reviews";
import { PackagePrintBrochure } from "@/components/packages/package-print-brochure";
import { DEFAULT_TESTIMONIALS, matchTestimonialsForPackage, type TestimonialItem } from "@/lib/data/testimonials";
import { monthName } from "@/lib/site";
import { formatPackageSeoTitle } from "@/lib/seo";
import "./package-detail.css";

const packageColumns = "mx-auto grid max-w-7xl gap-4 px-4 sm:gap-6 sm:px-6 lg:grid-cols-[minmax(0,1fr)_minmax(320px,360px)] lg:items-start lg:gap-7";
const galleryImage = "object-cover motion-safe:transition-transform motion-safe:duration-500 motion-safe:group-hover:scale-105";
const galleryButton = "group relative isolate overflow-hidden bg-secondary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring";

async function triggerBrochurePrint(coverUrls: string[], printTitle: string) {
  await Promise.race([
    Promise.all(
      coverUrls.map(
        (src) =>
          new Promise<void>((resolve) => {
            const img = new window.Image();
            img.onload = () => {
              if (typeof img.decode === "function") {
                img.decode().then(() => resolve(), () => resolve());
              } else {
                resolve();
              }
            };
            img.onerror = () => resolve();
            img.src = src;
          }),
      ),
    ),
    new Promise<void>((resolve) => setTimeout(resolve, 900)),
  ]);

  const prevTitle = document.title;
  document.title = printTitle;
  const restoreTitle = () => {
    document.title = prevTitle;
    window.removeEventListener("afterprint", restoreTitle);
  };
  window.addEventListener("afterprint", restoreTitle);
  window.print();
  setTimeout(restoreTitle, 1500);
}

export function PackageView({
  slug,
  initial,
  initialReviews,
}: {
  slug: string;
  initial: TravelPackage | null;
  initialReviews?: TestimonialItem[];
}) {
  const pkg = useLivePackage(slug, initial);
  const all = useLivePackages();
  const hydrated = useHydrated();
  const [selectedModeId, setSelectedModeId] = useState<string>("");
  const [selectedPlanIndex, setSelectedPlanIndex] = useState<number>(0);
  const [selectedOptionId, setSelectedOptionId] = useState<string>("mahabalipuram");
  const [lightboxIndex, setLightboxIndex] = useState<number | null>(null);
  const [allReviews, setAllReviews] = useState<TestimonialItem[]>(initialReviews ?? DEFAULT_TESTIMONIALS);

  useEffect(() => {
    const controller = new AbortController();
    fetch("/api/services?kind=testimonials", { signal: controller.signal })
      .then((r) => (r.ok ? r.json() : null))
      .then((d: { testimonials?: TestimonialItem[] } | null) => {
        if (!controller.signal.aborted && d?.testimonials && d.testimonials.length > 0) {
          setAllReviews(d.testimonials);
        }
      })
      .catch(() => {});
    return () => controller.abort();
  }, []);

  const packageReviews = useMemo(
    () => (pkg ? matchTestimonialsForPackage(allReviews, pkg) : []),
    [allReviews, pkg],
  );
  const avgRating = useMemo(
    () =>
      packageReviews.length
        ? (packageReviews.reduce((sum, r) => sum + r.rating, 0) / packageReviews.length).toFixed(1)
        : null,
    [packageReviews],
  );

  usePageTitle(pkg && (!initial || pkg.title !== initial.title || pkg.durationLabel !== initial.durationLabel) ? formatPackageSeoTitle(pkg) : null);
  if (!pkg) return hydrated || initial ? <Unavailable /> : <Loading />;

  const rom = getRomance(pkg.slug);
  const whenIcon = { Morning: Sunrise, Afternoon: Sun, Sunset: Sunset, Night: Moon, "All day": Heart } as const;
  const similar = all
    .filter((p) => p.slug !== pkg.slug && (p.region === pkg.region || p.styles.some((s) => pkg.styles.includes(s))))
    .slice(0, 6);

  const photos = dedupePhotoUrls([pkg.image, ...pkg.gallery]);
  const mosaic = photos.slice(0, 4);

  const modes = pkg.modes?.filter((mode) => mode.plans.length) ?? [];
  const activeMode = modes.find((mode) => mode.id === selectedModeId) ?? modes[0];
  const safePlanIdx = activeMode ? Math.min(activeMode.plans.length - 1, selectedPlanIndex) : 0;
  const activePlan = activeMode ? activeMode.plans[safePlanIdx] : null;
  const optionDay = activePlan?.itinerary.find((d) => d.options?.length);
  const activeOption = optionDay?.options?.find((o) => o.id === selectedOptionId) ?? optionDay?.options?.[0];
  const activeTier: ActiveTierSelection | undefined =
    activeMode && activePlan
      ? {
          mode: activeMode,
          plan: activePlan,
          optionId: activeOption?.id ?? "",
          optionLabel: activeOption?.label,
        }
      : undefined;

  function handlePrintBrochure() {
    if (!pkg) return;
    const durTag = (activePlan?.durationLabel ?? pkg.durationLabel ?? "").replace(/\//g, "-");
    const modeTag = activeMode ? ` - ${activeMode.shortLabel}` : "";
    const printTitle = `${pkg.title}${modeTag}${durTag ? ` (${durTag})` : ""} - Through Vacations`;
    void triggerBrochurePrint(photos.slice(0, 3), printTitle);
  }

  return (
    <>
      <div className="print:hidden">
      <header className="mx-auto max-w-7xl px-4 pt-4 sm:px-6 sm:pt-7">
        <div className="flex flex-wrap items-center justify-between gap-2.5">
          <nav aria-label="Breadcrumb" className="flex items-center gap-1.5 text-xs text-muted-foreground sm:text-sm">
            <Link href={pkg.region === "India" ? "/domestic" : "/international"} className="hover:text-foreground">
              {pkg.region === "India" ? "Domestic" : "International"}
            </Link>
            {pkg.isCombo && (
              <>
                <ChevronRight aria-hidden="true" className="size-3.5 shrink-0" />
                <Link href="/combos" className="hover:text-foreground">
                  Combos
                </Link>
              </>
            )}
            <ChevronRight aria-hidden="true" className="size-3.5 shrink-0" />
            <span aria-current="page" className="font-medium text-foreground">{pkg.destination}</span>
          </nav>
          <ShareActions slug={pkg.slug} title={pkg.title} onPrint={handlePrintBrochure} />
        </div>

        <div className="mt-3 sm:mt-6">
          <h1 className="font-display text-3xl leading-[1.05] font-extrabold text-balance sm:text-5xl lg:text-6xl">{pkg.title}</h1>
          {pkg.tagline && <p className="max-lg:hidden mt-1.5 text-sm leading-snug text-muted-foreground sm:mt-2 sm:text-lg lg:text-xl">{pkg.tagline}</p>}
          {avgRating && (
            <div className="mt-3 flex flex-wrap items-center gap-2">
              <a
                href="#reviews"
                onClick={(e) => {
                  const target = document.getElementById("reviews");
                  if (target) {
                    e.preventDefault();
                    target.scrollIntoView({ behavior: "smooth", block: "start" });
                  }
                }}
                className="inline-flex items-center gap-1.5 rounded-full border bg-card px-3.5 py-1.5 text-xs font-bold text-foreground shadow-2xs transition hover:border-brand/50 hover:text-brand"
              >
                <Star aria-hidden="true" className="size-3.5 fill-amber-400 text-amber-400" />
                <span>{avgRating}</span>
                <span className="text-muted-foreground">·</span>
                <span>
                  {packageReviews.length} {packageReviews.length === 1 ? "traveller review" : "traveller reviews"}
                </span>
                <ArrowDown aria-hidden="true" className="size-3 text-muted-foreground" />
              </a>
            </div>
          )}
        </div>
      </header>

      {!!mosaic.length && (
        <section className="mx-auto mt-4 max-w-7xl px-4 sm:mt-6 sm:px-6" aria-label="Destination photo gallery">
          {/* Mobile: swipeable horizontal photo strip showing all gallery photos */}
          <div className="sm:hidden">
            <div className="no-scrollbar -mx-4 flex snap-x snap-mandatory gap-2.5 overflow-x-auto px-4 pb-1">
              {photos.map((src, idx) => (
                <button
                  key={`${src}-${idx}`}
                  type="button"
                  onClick={() => setLightboxIndex(idx)}
                  aria-label={`View ${pkg.destination} photo ${idx + 1} of ${photos.length} fullscreen`}
                  className={`${galleryButton} aspect-[5/4] w-[89vw] shrink-0 snap-center rounded-2xl`}
                >
                  <Image
                    src={src}
                    alt={(idx === 0 && pkg.imageAlt) || `${pkg.title} photo ${idx + 1}`}
                    fill
                    preload={idx === 0}
                    sizes="86vw"
                    quality={85}
                    className={galleryImage}
                  />
                  <span className="absolute right-2.5 bottom-2.5 inline-flex items-center gap-1.5 rounded-full bg-card/95 px-2.5 py-1 text-xs font-semibold text-foreground shadow-sm backdrop-blur">
                    <Maximize2 aria-hidden="true" className="size-3.5 text-brand" /> {idx + 1}/{photos.length}
                  </span>
                </button>
              ))}
            </div>
          </div>

          {/* Tablet & Desktop: 4-photo mosaic */}
          <div className="package-gallery hidden gap-2 sm:grid sm:grid-cols-4 sm:grid-rows-2">
            <button
              type="button"
              onClick={() => setLightboxIndex(0)}
              aria-label={`Open ${pkg.title} photo 1 of ${photos.length} fullscreen`}
              className={`${galleryButton} rounded-3xl sm:row-span-2 sm:min-h-[300px] lg:min-h-[360px] ${mosaic.length === 1 ? "sm:col-span-4" : "sm:col-span-2"}`}
            >
              <Image
                src={mosaic[0]}
                alt={pkg.imageAlt || pkg.title}
                fill
                preload
                sizes={mosaic.length === 1 ? "100vw" : "(min-width: 1280px) 620px, 50vw"}
                quality={85}
                className={galleryImage}
              />
              <span className="absolute right-4 bottom-4 inline-flex min-h-10 items-center gap-2 rounded-full bg-card/95 px-3.5 text-sm font-semibold text-foreground shadow-md backdrop-blur transition group-hover:bg-card">
                <Maximize2 aria-hidden="true" className="size-4 text-brand" />{" "}
                {photos.length === 1 ? "View fullscreen" : `Fullscreen · ${photos.length} photos`}
              </span>
            </button>
            {mosaic.slice(1, 4).map((src, idx) => {
              const photoIdx = idx + 1;
              const remaining = photos.length - 4;
              return (
                <button
                  key={`${src}-${idx}`}
                  type="button"
                  onClick={() => setLightboxIndex(photoIdx)}
                  aria-label={`Open ${pkg.title} photo ${photoIdx + 1} of ${photos.length} fullscreen`}
                  className={`${galleryButton} rounded-2xl ${mosaic.length === 2 ? "sm:col-span-2 sm:row-span-2" : mosaic.length === 3 || idx === 2 ? "sm:col-span-2" : ""}`}
                >
                  <Image
                    src={src}
                    alt={`${pkg.title} photo ${photoIdx + 1}`}
                    fill
                    sizes={mosaic.length < 4 || idx === 2 ? "(min-width: 1280px) 620px, 50vw" : "(min-width: 1280px) 310px, 25vw"}
                    quality={85}
                    className={galleryImage}
                  />
                  {idx === 2 && remaining > 0 ? (
                    <span className="absolute inset-0 flex items-center justify-center bg-slate-950/45 text-sm font-extrabold text-white backdrop-blur-[2px] transition group-hover:bg-slate-950/55">
                      <span className="inline-flex items-center gap-1.5 rounded-full border border-white/25 bg-slate-950/70 px-3.5 py-1.5">
                        <Images aria-hidden="true" className="size-4 text-sun" /> +{remaining} more photos
                      </span>
                    </span>
                  ) : (
                    <span className="pointer-events-none absolute right-2.5 bottom-2.5 grid size-8 place-items-center rounded-full bg-slate-950/65 text-white opacity-0 backdrop-blur-sm transition group-hover:opacity-100">
                      <Maximize2 aria-hidden="true" className="size-3.5" />
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        </section>
      )}

      <div className={`${packageColumns} mt-5 sm:mt-8`}>
        <aside
          id="book-trip-panel"
          aria-label="Trip planning and booking"
          className="min-w-0 scroll-mt-24 lg:sticky lg:top-24 lg:col-start-2 lg:row-start-1 print:hidden"
        >
          <BookingWidget
            key={pkg.slug}
            pkg={pkg}
            modes={modes}
            activeTier={activeTier}
            planIndex={safePlanIdx}
            onSelectMode={setSelectedModeId}
            onSelectPlanIndex={setSelectedPlanIndex}
          />
        </aside>

        {/* Main Content Column: Overview, Unique Destination Showcase, Compare Rates, Day-by-Day Route & Details */}
        <div className="min-w-0 space-y-6 sm:space-y-8 lg:col-start-1 lg:row-start-1">
          {activeTier && <PackageOverview mode={activeTier.mode} plan={activeTier.plan} />}

          {pkg.destinationSignature && (
            <DestinationSignatureShowcase
              destination={pkg.destination}
              signature={pkg.destinationSignature}
              activePlan={activePlan}
            />
          )}

          {activeTier ? (
            <TieredPackageExplorer
              modes={modes}
              mode={activeTier.mode}
              plan={activeTier.plan}
              planIndex={safePlanIdx}
              onSelectMode={setSelectedModeId}
              onSelectPlanIndex={setSelectedPlanIndex}
              photos={photos}
              packageSlug={pkg.slug}
              selectedOptionId={selectedOptionId}
              onSelectOptionId={setSelectedOptionId}
              priceNotes={pkg.priceNotes}
              optionalSightseeing={pkg.optionalSightseeing}
            />
          ) : (
            <>
              <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4 sm:gap-3">
                <div className="rounded-2xl border bg-card p-3 sm:p-3.5">
                  <Clock className="size-4 text-brand sm:size-5" />
                  <p className="mt-1.5 text-xs font-bold sm:mt-2 sm:text-sm">{pkg.durationLabel}</p>
                </div>
                <div className="rounded-2xl border bg-card p-3 sm:p-3.5">
                  <Users className="size-4 text-brand sm:size-5" />
                  <p className="mt-1.5 text-xs font-bold sm:mt-2 sm:text-sm">Who it suits</p>
                  <p className="mt-0.5 text-xs leading-snug text-muted-foreground sm:text-sm">
                    {pkg.styles.filter((s) => ["Solo", "Couples", "Honeymoon", "Family", "Friends"].includes(s)).slice(0, 3).join(" · ") || "All travellers"}
                  </p>
                </div>
                <div className="rounded-2xl border bg-card p-3 sm:p-3.5">
                  <MapPin className="size-4 text-brand sm:size-5" />
                  <p className="mt-1.5 text-xs font-bold sm:mt-2 sm:text-sm">{pkg.facts?.gateway || pkg.destination}</p>
                  <p className="mt-0.5 text-xs leading-snug text-muted-foreground sm:text-sm">{pkg.facts?.code ? `Gateway ${pkg.facts.code}` : pkg.region}</p>
                </div>
                <div className="rounded-2xl border bg-card p-3 sm:p-3.5">
                  <Sun className="size-4 text-brand sm:size-5" />
                  <p className="mt-1.5 text-xs font-bold sm:mt-2 sm:text-sm">Best season</p>
                  <p className="mt-0.5 text-xs leading-snug text-muted-foreground sm:text-sm">
                    {pkg.bestMonths.length ? `${monthName(pkg.bestMonths[0]).slice(0, 3)} – ${monthName(pkg.bestMonths[pkg.bestMonths.length - 1]).slice(0, 3)}` : "Year-round"}
                  </p>
                </div>
              </div>

              {pkg.summary && (
                <p className="max-w-[64ch] text-sm leading-[1.7] text-muted-foreground sm:text-base">{pkg.summary}</p>
              )}

              {pkg.highlights.length > 0 && (
                <ul className="grid gap-x-6 gap-y-2 text-sm leading-relaxed sm:grid-cols-2 sm:text-base" aria-label="Highlights">
                  {pkg.highlights.map((x) => <li key={x} className="flex gap-2.5"><Check aria-hidden="true" className="mt-1 size-4 shrink-0 text-brand" />{x}</li>)}
                </ul>
              )}

              {pkg.itinerary.length > 0 && (
                <section>
                  <SectionHeading eyebrow="Itinerary" title="How the days *unfold*" />
                  <div className="mt-5"><ItineraryExplorer days={pkg.itinerary} /></div>
                </section>
              )}

              <section>
                <SectionHeading eyebrow="Included" title="Your *package*" />
                <PriceTicket pkg={pkg} className="mt-5" />
                {pkg.exclusions.length > 0 && (
                  <details className="mt-4 rounded-2xl border bg-card px-4 py-3 text-sm text-muted-foreground">
                    <summary className="cursor-pointer font-semibold text-foreground">Not included ({pkg.exclusions.length})</summary>
                    <ul className="mt-3 space-y-2 text-sm leading-relaxed">
                      {pkg.exclusions.map((x) => <li key={x} className="flex gap-2"><X className="mt-0.5 size-3.5 shrink-0" />{x}</li>)}
                    </ul>
                  </details>
                )}
                {!!pkg.optionalSightseeing?.length && (
                  <details className="mt-3 rounded-2xl border bg-card px-4 py-3 text-sm text-muted-foreground">
                    <summary className="cursor-pointer font-semibold text-foreground">Optional sightseeing ({pkg.optionalSightseeing.length})</summary>
                    <ul className="mt-3 space-y-2 leading-relaxed">
                      {pkg.optionalSightseeing.map((x) => <li key={x.title}><span className="font-semibold text-foreground">{x.title}</span>{x.note && `: ${x.note}`}</li>)}
                    </ul>
                  </details>
                )}
                {!!pkg.priceNotes?.length && (
                  <details className="mt-3 rounded-2xl border bg-card px-4 py-3 text-sm text-muted-foreground">
                    <summary className="cursor-pointer font-semibold text-foreground">Price notes ({pkg.priceNotes.length})</summary>
                    <ul className="mt-3 list-disc space-y-2 pl-5 leading-relaxed">{pkg.priceNotes.map((x) => <li key={x}>{x}</li>)}</ul>
                  </details>
                )}
              </section>
            </>
          )}

          {/* Optional Extra Details Block (Admin-controlled; renders ONLY when filled!) */}
          {pkg.extraDetailsBody?.trim() && (
            <section className="rounded-2xl border border-amber-500/35 bg-amber-500/[0.08] p-4 sm:p-6">
              <p className="inline-flex items-center gap-1.5 font-mono text-[0.65rem] font-extrabold tracking-[0.18em] text-amber-800 uppercase dark:text-amber-300">
                <Info className="size-3.5" /> {pkg.extraDetailsTitle?.trim() || "Good to know"}
              </p>
              <p className="mt-2 whitespace-pre-wrap text-sm leading-[1.7] text-foreground/90">
                {pkg.extraDetailsBody.trim()}
              </p>
            </section>
          )}

          {/* Compact Couples Date Ideas — swipeable on mobile, 2-col on tablet/desktop */}
          {rom && (
            <section>
              <SectionHeading variant="editorial" eyebrow="For couples" title="A day for *two*">{rom.line}</SectionHeading>
              <SwipeRail
                label="Romantic date ideas"
                className="mt-5"
                hint="Swipe ideas"
                desktopGridClassName="sm:grid sm:grid-cols-2 sm:gap-3 sm:overflow-visible"
              >
                {rom.dates.slice(0, 4).map((d) => {
                  const Icon = whenIcon[d.when];
                  return (
                    <div key={d.title} className="card-lift w-[74vw] max-w-[270px] shrink-0 snap-start rounded-2xl border bg-card p-3.5 sm:w-auto sm:max-w-none sm:p-4">
                      <p className="flex items-center gap-1.5 font-mono text-[0.62rem] font-bold tracking-[0.16em] text-brand uppercase">
                        <Icon className="size-3.5" /> {d.when}
                      </p>
                      <p className="mt-1 font-display text-sm font-bold sm:text-base">{d.title}</p>
                      <p className="mt-1 text-xs leading-relaxed text-muted-foreground sm:text-sm">{d.text}</p>
                    </div>
                  );
                })}
              </SwipeRail>
            </section>
          )}

          <DepartureList packageSlug={pkg.slug} heading />

          <PackageReviews reviews={packageReviews} packageTitle={pkg.title} />
        </div>
      </div>

      <RecentlyViewed exclude={pkg.slug} className="mx-auto mt-12 max-w-7xl px-4 sm:mt-16 sm:px-6" />

      {similar.length > 0 && (
        <section className="mx-auto mt-14 max-w-7xl px-4 pb-8 sm:mt-20 sm:px-6 print:hidden">
          <SectionHeading eyebrow="You might also like" title="More ways to *go*" />
          <SwipeRail label="Similar tour packages" className="mt-6" hint="Swipe packages">
            {similar.map((p) => (
              <div key={p.id} className="w-[68vw] max-w-[260px] shrink-0 snap-start sm:w-[260px] lg:w-[285px]">
                <PackageCard pkg={p} />
              </div>
            ))}
          </SwipeRail>
        </section>
      )}

      {/* Fullscreen Immersive Photo Lightbox */}
      <PhotoLightbox
        open={lightboxIndex !== null}
        initialIndex={lightboxIndex ?? 0}
        onOpenChange={(open) => {
          if (!open) setLightboxIndex(null);
        }}
        title={pkg.title}
        subtitle={`${pkg.destination} · ${pkg.durationLabel}`}
        photos={photos.map((src, i) => ({
          src,
          alt: (i === 0 && pkg.imageAlt) || `${pkg.title} photo ${i + 1}`,
          caption: pkg.title,
          subcaption: `${pkg.destination} · ${pkg.durationLabel}`,
        }))}
      />
      </div>

      {/* Dedicated A4 Print / PDF Holiday Dossier (shown only when printing) */}
      <PackagePrintBrochure
        pkg={pkg}
        photos={photos}
        modes={modes}
        activeTier={activeTier}
        selectedOptionId={selectedOptionId}
        packageReviews={packageReviews}
      />
    </>
  );
}

function Loading() {
  return (
    <div className="mx-auto max-w-7xl px-4 pt-10 sm:px-6" aria-busy="true">
      <Skeleton className="aspect-[16/9] w-full rounded-[1.75rem]" />
      <div className="mt-8 grid gap-6 lg:grid-cols-[1fr_360px]"><Skeleton className="h-64" /><Skeleton className="h-80" /></div>
    </div>
  );
}

function Unavailable() {
  return (
    <div className="mx-auto grid max-w-xl place-items-center px-4 py-28 text-center">
      <span className="grid size-14 place-items-center rounded-2xl bg-secondary text-brand"><Compass className="size-7" /></span>
      <h1 className="mt-6 text-3xl font-extrabold sm:text-4xl">This holiday isn&apos;t available</h1>
      <p className="mt-3 text-muted-foreground">It may have been renamed or taken off the website for now. Have a look at our other journeys, or tell us where you want to go.</p>
      <div className="mt-8 flex flex-wrap justify-center gap-3">
        <LinkButton href="/packages" className="h-11 px-6">See all holidays <ArrowUpRight /></LinkButton>
        <LinkButton href="/plan" variant="outline" className="h-11 border-2 px-6">Get a custom quote</LinkButton>
      </div>
    </div>
  );
}
