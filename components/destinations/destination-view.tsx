"use client";
import { useState } from "react";
import Image from "@/components/ui/loading-image";
import { ArrowUpRight, CalendarDays, Compass, FileCheck2, Maximize2, Plane, Timer } from "lucide-react";
import { groupDestinations, type Destination } from "@/lib/data/packages";
import { useDb, useHydrated } from "@/lib/data/store";
import { monthName } from "@/lib/site";
import { PackageCard } from "@/components/packages/package-card";
import { LinkButton } from "@/components/brand/link-button";
import { SectionHeading } from "@/components/brand/section-heading";
import { Reveal } from "@/components/fx/reveal";
import { Skeleton } from "@/components/ui/skeleton";
import { PhotoLightbox, dedupePhotoUrls } from "@/components/ui/photo-lightbox";

/** A destination page, following the travel desk's holiday edits. */
export function DestinationView({ slug, initial }: { slug: string; initial: Destination | null }) {
  const edited = useDb().packages;
  const hydrated = useHydrated();
  const [lightboxIndex, setLightboxIndex] = useState<number | null>(null);
  const d = edited ? groupDestinations(edited.filter((x) => x.published)).find((x) => x.slug === slug) ?? null : initial;
  if (!d) {
    if (!hydrated) return <div className="mx-4"><Skeleton className="h-[60svh] rounded-[1.75rem]" /></div>;
    return (
      <div className="mx-auto grid max-w-xl place-items-center px-4 py-28 text-center">
        <span className="grid size-14 place-items-center rounded-2xl bg-secondary text-brand"><Compass className="size-7" /></span>
        <h1 className="mt-6 text-4xl font-extrabold">No trips here right now</h1>
        <p className="mt-3 text-muted-foreground">We don&apos;t have a published holiday for this place at the moment, but we can still plan one for you.</p>
        <div className="mt-8 flex flex-wrap justify-center gap-3"><LinkButton href="/destinations" className="h-11 px-6">All destinations</LinkButton><LinkButton href="/plan" variant="outline" className="h-11 border-2 px-6">Custom quote</LinkButton></div>
      </div>
    );
  }
  const p = d.packages[0];
  const f = p.facts;
  const firstDay = p.itinerary[0];
  const allPhotos = dedupePhotoUrls(d.packages.flatMap((pkg) => [pkg.image, ...pkg.gallery]));
  const secondaryPhotos = allPhotos.filter((src) => src !== p.image).slice(0, 3);
  const facts = [
    { icon: Plane, k: "From Chennai", v: f ? `${f.fromChennai}` : "Confirmed in your quote", sub: f ? `Arrive at ${f.gateway} (${f.code})` : "" },
    { icon: CalendarDays, k: "Best months", v: p.bestMonths.map((m) => monthName(m).slice(0, 3)).join(", "), sub: "When the trip is at its best" },
    { icon: Timer, k: "Nights", v: f ? `${f.nights[0]} to ${f.nights[1]}` : `${p.nights}`, sub: "A comfortable range for this route" },
    { icon: FileCheck2, k: "Paperwork", v: f?.international ? "Passport needed" : "Photo ID", sub: f?.paperwork ?? "" },
  ];
  return (
    <>
      <section className="mx-2 sm:mx-4">
        <div className="relative isolate overflow-hidden rounded-[1.75rem] bg-ink text-white" style={{ minHeight: "min(78svh, 680px)" }}>
          <Image src={p.image} alt={p.imageAlt} fill priority sizes="100vw" quality={85} className="object-cover" />
          <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/10 to-black/20" />
          <div className="relative flex min-h-[inherit] flex-col justify-end p-6 sm:p-12">
            {allPhotos.length > 0 && (
              <button
                type="button"
                onClick={() => setLightboxIndex(0)}
                className="absolute top-4 right-4 inline-flex h-10 cursor-pointer items-center gap-2 rounded-full border border-white/25 bg-slate-950/65 px-4 text-xs font-bold text-white backdrop-blur-md transition hover:bg-slate-950/85 sm:top-6 sm:right-6 sm:text-sm"
              >
                <Maximize2 className="size-3.5 text-sun sm:size-4" />
                <span>{allPhotos.length === 1 ? "View photo" : `View all ${allPhotos.length} photos`}</span>
              </button>
            )}
            <p className="inline-flex w-fit rounded-full bg-sun px-3.5 py-1.5 text-[0.7rem] font-bold tracking-[0.18em] text-sun-foreground uppercase">{d.region}</p>
            <h1 className="serif mt-4 text-[3.2rem] leading-[0.95] sm:text-[7.5rem]">{d.name}</h1>
            <p className="mt-3 max-w-xl text-lg text-white/85">{p.summary}</p>
          </div>
        </div>
      </section>

      <div className="mx-auto max-w-7xl px-4 sm:px-6">
        <ul className="-mt-8 grid grid-cols-2 gap-2.5 sm:-mt-10 sm:gap-3 lg:grid-cols-4">
          {facts.map(({ icon: Icon, k, v, sub }) => (
            <li key={k} className="card-lift relative z-10 rounded-2xl border bg-card p-3.5 sm:rounded-[1.25rem] sm:p-5">
              <span className="grid size-9 place-items-center rounded-xl bg-secondary text-brand sm:size-10"><Icon className="size-4 sm:size-5" /></span>
              <p className="mt-3 text-[0.6rem] font-bold tracking-[0.18em] text-muted-foreground uppercase sm:mt-4 sm:text-[0.65rem]">{k}</p>
              <p className="font-display text-sm leading-tight font-extrabold sm:text-xl">{v}</p>
              {sub && <p className="mt-1 line-clamp-2 text-[0.7rem] text-muted-foreground sm:text-xs">{sub}</p>}
            </li>
          ))}
        </ul>

        {secondaryPhotos.length > 0 && (
          <div className="no-scrollbar -mx-4 mt-10 flex snap-x gap-3 overflow-x-auto px-4 pb-1 sm:mx-0 sm:mt-14 sm:grid sm:auto-rows-[220px] sm:grid-cols-3 sm:overflow-visible sm:px-0">
            {secondaryPhotos.map((g, i) => {
              const photoIndex = allPhotos.indexOf(g);
              return (
                <Reveal key={g} delay={i * 80} className={i === 0 ? "w-[82vw] shrink-0 snap-start sm:col-span-2 sm:row-span-2 sm:w-auto" : "w-[74vw] shrink-0 snap-start sm:w-auto"}>
                  <button
                    type="button"
                    onClick={() => setLightboxIndex(photoIndex >= 0 ? photoIndex : 0)}
                    aria-label={`View ${d.name} photo fullscreen`}
                    className="group relative block aspect-[16/10] h-full w-full cursor-pointer overflow-hidden rounded-2xl bg-secondary text-left sm:aspect-auto sm:min-h-[200px] sm:rounded-[1.5rem]"
                  >
                    <Image src={g} alt={`${d.name} photo ${i + 2}`} fill sizes="(min-width:640px) 40vw, 85vw" quality={85} className="object-cover transition duration-500 group-hover:scale-105" />
                    <span className="pointer-events-none absolute right-3 bottom-3 grid size-9 place-items-center rounded-full bg-slate-950/65 text-white opacity-0 backdrop-blur-sm transition group-hover:opacity-100">
                      <Maximize2 className="size-4" />
                    </span>
                  </button>
                </Reveal>
              );
            })}
          </div>
        )}

        {firstDay && (
          <section className="mt-14 grid items-center gap-6 sm:mt-20 sm:gap-8 lg:grid-cols-[0.8fr_1.2fr]">
            <SectionHeading eyebrow="Day one" title={`How it *begins*`} />
            <div className="card-lift rounded-2xl border bg-card p-5 sm:rounded-[1.5rem] sm:p-8">
              <p className="serif text-2xl leading-none sm:text-3xl">{firstDay.title}</p>
              <p className="mt-3 text-sm text-muted-foreground sm:mt-4 sm:text-base">{firstDay.description}</p>
              {firstDay.tip && <p className="mt-4 rounded-xl bg-accent p-3.5 text-xs text-accent-foreground ring-1 ring-sun/60 sm:p-4 sm:text-sm"><b>Planner&apos;s note.</b> {firstDay.tip}</p>}
            </div>
          </section>
        )}

        <section className="mt-16 sm:mt-24">
          <SectionHeading eyebrow="Journeys" title={`${d.name}, *planned*`} />
          <div className="mt-6 grid grid-cols-2 gap-2.5 sm:mt-8 sm:gap-4 md:grid-cols-3 xl:grid-cols-4">{d.packages.map((x) => <PackageCard key={x.id} pkg={x} compact />)}</div>
          <div className="mt-10 flex flex-wrap gap-3">
            <LinkButton href={`/trip-shaper?trip=${p.slug}`} size="lg" className="h-12 px-6">Shape this trip <ArrowUpRight /></LinkButton>
            <LinkButton href={`/plan?trip=${p.slug}`} variant="outline" size="lg" className="h-12 border-2 border-foreground px-6">Want something different in {d.name}?</LinkButton>
          </div>
        </section>
      </div>

      <PhotoLightbox
        open={lightboxIndex !== null}
        initialIndex={lightboxIndex ?? 0}
        onOpenChange={(open) => {
          if (!open) setLightboxIndex(null);
        }}
        title={d.name}
        subtitle={`${d.region} · ${d.packages.length} ${d.packages.length === 1 ? "package" : "packages"}`}
        photos={allPhotos.map((src, i) => ({
          src,
          alt: `${d.name} photo ${i + 1}`,
          caption: d.name,
          subcaption: `${d.region} collection`,
        }))}
      />
    </>
  );
}
