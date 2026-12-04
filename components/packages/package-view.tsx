"use client";
import Image from "next/image";
import Link from "next/link";
import { useState } from "react";
import {
  ArrowUpRight, ChevronRight, Clock, Compass, Heart, Images, MapPin, Moon, Sparkles,
  Sun, Sunrise, Sunset, Users, X,
} from "lucide-react";
import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog";
import { ItineraryExplorer } from "@/components/packages/itinerary-explorer";
import { TieredPackageExplorer, type ActiveTierSelection } from "@/components/packages/tiered-package-explorer";
import { CustomInquiryCard } from "@/components/packages/custom-inquiry-card";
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
import { monthName } from "@/lib/site";

/**
 * Idea 1 — Visual-First Holiday Page:
 * Opens immediately with an Airbnb-style Photo Mosaic, keeps the left column pictorial and low-text
 * (4-icon strip, compact switcher, photo-backed day cards, optional Admin extra notes), and keeps
 * all Booking + WhatsApp/Email Customization cleanly on the sticky right column.
 */
export function PackageView({ slug, initial }: { slug: string; initial: TravelPackage | null }) {
  const pkg = useLivePackage(slug, initial);
  const all = useLivePackages();
  const hydrated = useHydrated();
  const [selectedModeId, setSelectedModeId] = useState<string>("");
  const [selectedPlanIndex, setSelectedPlanIndex] = useState<number>(0);
  const [selectedOptionId, setSelectedOptionId] = useState<string>("mahabalipuram");
  const [galleryOpen, setGalleryOpen] = useState(false);

  usePageTitle(pkg ? `${pkg.destination}: ${pkg.tagline || pkg.title}` : null);
  if (!pkg) return hydrated || initial ? <Unavailable /> : <Loading />;

  const rom = getRomance(pkg.slug);
  const whenIcon = { Morning: Sunrise, Afternoon: Sun, Sunset: Sunset, Night: Moon, "All day": Heart } as const;
  const similar = all
    .filter((p) => p.slug !== pkg.slug && (p.region === pkg.region || p.styles.some((s) => pkg.styles.includes(s))))
    .slice(0, 3);

  const photos = [pkg.image, ...pkg.gallery].filter(Boolean);
  const mosaic = photos.slice(0, 4);

  const modes = pkg.modes?.length ? pkg.modes : null;
  const activeMode = modes ? (modes.find((m) => m.id === selectedModeId) ?? modes[0]) : null;
  const safePlanIdx = activeMode ? Math.max(0, Math.min(activeMode.plans.length - 1, selectedPlanIndex)) : 0;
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

  return (
    <>
      {/* Breadcrumb + Compact Header */}
      <div className="mx-auto max-w-7xl px-4 pt-5 sm:px-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <nav aria-label="Breadcrumb" className="flex items-center gap-1.5 text-sm text-muted-foreground">
            <Link href={pkg.region === "India" ? "/domestic" : "/international"} className="hover:text-foreground">
              {pkg.region === "India" ? "Domestic" : "International"}
            </Link>
            <ChevronRight className="size-3.5" />
            <span className="font-medium text-foreground">{pkg.destination}</span>
          </nav>
          <ShareActions slug={pkg.slug} title={pkg.title} />
        </div>

        <div className="mt-4 flex flex-wrap items-end justify-between gap-3">
          <div>
            <p className="inline-flex items-center gap-1.5 rounded-full bg-sun px-3 py-1 font-mono text-[0.65rem] font-extrabold tracking-[0.16em] text-sun-foreground uppercase">
              <MapPin className="size-3" /> {pkg.destination} · {pkg.region === "India" ? "Domestic" : "International"}
            </p>
            <h1 className="mt-2.5 text-4xl leading-[0.98] font-extrabold sm:text-6xl">{pkg.title}</h1>
            <p className="font-editorial-italic mt-1 text-xl text-muted-foreground sm:text-2xl">{pkg.tagline}</p>
          </div>
          {photos.length > 1 && (
            <button
              type="button"
              onClick={() => setGalleryOpen(true)}
              className="inline-flex h-10 items-center gap-2 rounded-full border bg-card px-4 text-xs font-bold transition hover:border-brand hover:text-brand"
            >
              <Images className="size-4" /> View all {photos.length} photos
            </button>
          )}
        </div>
      </div>

      {/* Idea 1: Airbnb-Style 1+3 Photo Mosaic Hero */}
      <section className="mx-auto mt-5 max-w-7xl px-4 sm:px-6" aria-label="Destination photo gallery">
        {mosaic.length >= 3 ? (
          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-4 sm:grid-rows-2">
            <button
              type="button"
              onClick={() => setGalleryOpen(true)}
              className="group relative aspect-[16/10] overflow-hidden rounded-[1.5rem] bg-secondary sm:col-span-2 sm:row-span-2 sm:aspect-auto sm:min-h-[380px]"
            >
              <Image
                src={mosaic[0]}
                alt={pkg.imageAlt || pkg.title}
                fill
                priority
                sizes="(min-width:640px) 50vw, 100vw"
                quality={85}
                className="object-cover transition duration-700 group-hover:scale-105"
              />
            </button>
            {mosaic.slice(1, 4).map((src, idx) => (
              <button
                key={src}
                type="button"
                onClick={() => setGalleryOpen(true)}
                className={
                  idx === 2 && mosaic.length === 4
                    ? "group relative hidden overflow-hidden rounded-[1.25rem] bg-secondary sm:col-span-2 sm:block sm:min-h-[184px]"
                    : "group relative hidden overflow-hidden rounded-[1.25rem] bg-secondary sm:block sm:min-h-[184px]"
                }
              >
                <Image
                  src={src}
                  alt={`${pkg.destination} photo ${idx + 2}`}
                  fill
                  sizes="25vw"
                  quality={85}
                  className="object-cover transition duration-700 group-hover:scale-105"
                />
                {idx === mosaic.slice(1, 4).length - 1 && (
                  <span className="absolute right-3 bottom-3 inline-flex items-center gap-1.5 rounded-full bg-black/65 px-3 py-1 text-xs font-bold text-white backdrop-blur">
                    <Images className="size-3.5" /> {photos.length} photos
                  </span>
                )}
              </button>
            ))}
          </div>
        ) : (
          <div className="relative aspect-[16/9] overflow-hidden rounded-[1.75rem] bg-secondary sm:aspect-[21/9]">
            <Image src={pkg.image} alt={pkg.imageAlt || pkg.title} fill priority sizes="100vw" quality={85} className="object-cover" />
          </div>
        )}
      </section>

      {/* Main 2-Column Layout: Clean Visual Story Left · Booking & Customization Right */}
      <div className="mx-auto mt-8 grid max-w-7xl grid-cols-1 gap-10 px-4 sm:px-6 lg:grid-cols-[minmax(0,1fr)_370px]">
        <div className="min-w-0 space-y-10">
          {modes && activeMode ? (
            <TieredPackageExplorer
              modes={modes}
              photos={photos}
              activeModeId={activeMode.id}
              onSelectMode={(id) => setSelectedModeId(id)}
              activePlanIndex={safePlanIdx}
              onSelectPlanIndex={(idx) => setSelectedPlanIndex(idx)}
              selectedOptionId={selectedOptionId}
              onSelectOptionId={(id) => setSelectedOptionId(id)}
              priceNotes={pkg.priceNotes}
              optionalSightseeing={pkg.optionalSightseeing}
            />
          ) : (
            <>
              {/* Clean 4-Icon Quick Fact Strip for standard packages too */}
              <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
                <div className="rounded-2xl border bg-card p-3.5">
                  <Clock className="size-5 text-brand" />
                  <p className="mt-2 text-xs font-bold">{pkg.durationLabel}</p>
                  <p className="mt-0.5 text-[0.72rem] text-muted-foreground">Flexible pace</p>
                </div>
                <div className="rounded-2xl border bg-card p-3.5">
                  <Users className="size-5 text-brand" />
                  <p className="mt-2 text-xs font-bold">Who It Suits</p>
                  <p className="mt-0.5 truncate text-[0.72rem] text-muted-foreground">
                    {pkg.styles.filter((s) => ["Solo", "Couples", "Honeymoon", "Family", "Friends"].includes(s)).slice(0, 3).join(" · ") || "All travellers"}
                  </p>
                </div>
                <div className="rounded-2xl border bg-card p-3.5">
                  <MapPin className="size-5 text-brand" />
                  <p className="mt-2 text-xs font-bold">{pkg.facts?.gateway || pkg.destination}</p>
                  <p className="mt-0.5 truncate text-[0.72rem] text-muted-foreground">{pkg.facts?.code ? `Gateway ${pkg.facts.code}` : pkg.region}</p>
                </div>
                <div className="rounded-2xl border bg-card p-3.5">
                  <Sun className="size-5 text-brand" />
                  <p className="mt-2 text-xs font-bold">Best Season</p>
                  <p className="mt-0.5 truncate text-[0.72rem] text-muted-foreground">
                    {pkg.bestMonths.length ? `${monthName(pkg.bestMonths[0]).slice(0, 3)} – ${monthName(pkg.bestMonths[pkg.bestMonths.length - 1]).slice(0, 3)}` : "Year-round"}
                  </p>
                </div>
              </div>

              {pkg.summary && (
                <p className="max-w-[64ch] text-base leading-[1.7] text-muted-foreground">{pkg.summary}</p>
              )}

              {pkg.itinerary.length > 0 && (
                <section>
                  <SectionHeading eyebrow="Itinerary" title="How the days *unfold*" />
                  <div className="mt-6"><ItineraryExplorer days={pkg.itinerary} /></div>
                </section>
              )}

              <section>
                <SectionHeading eyebrow="Included" title="Your *package*" />
                <PriceTicket pkg={pkg} className="mt-6" />
                {pkg.exclusions.length > 0 && (
                  <details className="mt-4 rounded-2xl border bg-card px-4 py-3 text-sm text-muted-foreground">
                    <summary className="cursor-pointer font-semibold text-foreground">Not included ({pkg.exclusions.length})</summary>
                    <ul className="mt-3 space-y-1.5 text-xs">
                      {pkg.exclusions.map((x) => <li key={x} className="flex gap-2"><X className="mt-0.5 size-3.5 shrink-0" />{x}</li>)}
                    </ul>
                  </details>
                )}
              </section>
            </>
          )}

          {/* Optional Extra Details Block (Admin-controlled; renders ONLY when filled!) */}
          {pkg.extraDetailsBody?.trim() && (
            <section className="rounded-2xl border border-amber-500/35 bg-amber-500/[0.08] p-5 sm:p-6">
              <p className="inline-flex items-center gap-1.5 font-mono text-[0.65rem] font-extrabold tracking-[0.18em] text-amber-800 uppercase dark:text-amber-300">
                <Sparkles className="size-3.5" /> {pkg.extraDetailsTitle?.trim() || "Good to know"}
              </p>
              <p className="mt-2 whitespace-pre-wrap text-sm leading-[1.7] text-foreground/90">
                {pkg.extraDetailsBody.trim()}
              </p>
            </section>
          )}

          {/* Compact Couples Date Ideas (only if destination has romance data and not tiered clutter) */}
          {rom && (
            <section>
              <SectionHeading variant="editorial" eyebrow="For couples" title="A day for *two*">{rom.line}</SectionHeading>
              <ul className="mt-6 grid gap-3 sm:grid-cols-2">
                {rom.dates.slice(0, 4).map((d) => {
                  const Icon = whenIcon[d.when];
                  return (
                    <li key={d.title} className="card-lift rounded-2xl border bg-card p-4">
                      <p className="flex items-center gap-1.5 font-mono text-[0.62rem] font-bold tracking-[0.16em] text-brand uppercase">
                        <Icon className="size-3.5" /> {d.when}
                      </p>
                      <p className="mt-1 font-display text-base font-bold">{d.title}</p>
                      <p className="mt-1 text-xs leading-relaxed text-muted-foreground">{d.text}</p>
                    </li>
                  );
                })}
              </ul>
            </section>
          )}

          <DepartureList packageSlug={pkg.slug} heading />
        </div>

        {/* Sticky Right Column: ALL Booking & Direct Customization Here */}
        <aside className="space-y-4 lg:sticky lg:top-24 lg:self-start">
          <BookingWidget pkg={pkg} activeTier={activeTier} />
          <CustomInquiryCard
            destinationTitle={pkg.title}
            modeLabel={activeTier?.mode.label}
            durationLabel={activeTier?.plan.durationLabel ?? pkg.durationLabel}
            optionLabel={activeTier?.optionLabel}
            startingPrice={activeTier?.plan.pricePerPerson ?? pkg.price}
          />
        </aside>
      </div>

      <RecentlyViewed exclude={pkg.slug} className="mx-auto mt-16 max-w-7xl px-4 sm:px-6" />

      {similar.length > 0 && (
        <section className="mx-auto mt-20 max-w-7xl px-4 sm:px-6 print:hidden">
          <SectionHeading eyebrow="You might also like" title="More ways to *go*" />
          <div className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {similar.map((p) => <PackageCard key={p.id} pkg={p} />)}
          </div>
        </section>
      )}

      {/* Full Gallery Lightbox Modal */}
      <Dialog open={galleryOpen} onOpenChange={setGalleryOpen}>
        <DialogContent className="max-h-[90dvh] w-[calc(100%-2rem)] max-w-4xl overflow-y-auto p-5">
          <DialogTitle className="font-display text-2xl font-extrabold">{pkg.title} — Photo Gallery</DialogTitle>
          <div className="mt-4 grid gap-3 sm:grid-cols-2">
            {photos.map((src, i) => (
              <div key={`${src}-${i}`} className="relative aspect-[16/10] overflow-hidden rounded-2xl bg-secondary">
                <Image src={src} alt={`${pkg.title} photo ${i + 1}`} fill sizes="(min-width:640px) 45vw, 95vw" className="object-cover" />
              </div>
            ))}
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}

function Loading() {
  return (
    <div className="mx-auto max-w-7xl px-4 pt-10 sm:px-6" aria-busy="true">
      <Skeleton className="aspect-[16/9] w-full rounded-[1.75rem]" />
      <div className="mt-8 grid gap-6 lg:grid-cols-[1fr_370px]"><Skeleton className="h-64" /><Skeleton className="h-80" /></div>
    </div>
  );
}

function Unavailable() {
  return (
    <div className="mx-auto grid max-w-xl place-items-center px-4 py-28 text-center">
      <span className="grid size-14 place-items-center rounded-2xl bg-secondary text-brand"><Compass className="size-7" /></span>
      <h1 className="mt-6 text-4xl font-extrabold">This holiday isn&apos;t available</h1>
      <p className="mt-3 text-muted-foreground">It may have been renamed or taken off the website for now. Have a look at our other journeys, or tell us where you want to go.</p>
      <div className="mt-8 flex flex-wrap justify-center gap-3">
        <LinkButton href="/packages" className="h-11 px-6">See all holidays <ArrowUpRight /></LinkButton>
        <LinkButton href="/plan" variant="outline" className="h-11 border-2 px-6">Get a custom quote</LinkButton>
      </div>
    </div>
  );
}
