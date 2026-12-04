"use client";
import Image from "next/image";
import Link from "next/link";
import { useMemo, useState } from "react";
import { ArrowUpRight, CalendarRange, MapPin, Plane, Users } from "lucide-react";
import { motion, useReducedMotion } from "motion/react";
import { SectionHeading } from "@/components/brand/section-heading";
import { LinkButton } from "@/components/brand/link-button";
import { Skeleton } from "@/components/ui/skeleton";
import { useLiveDepartures, type LiveDeparture } from "@/lib/data/live";
import { formatINR } from "@/lib/site";
import type { TravellerType } from "@/lib/types";
import { cn } from "@/lib/utils";

const day = (iso: string) => new Date(`${iso}T00:00:00`);
const dd = (iso: string) => day(iso).toLocaleDateString("en-IN", { day: "2-digit" });
const mon = (iso: string) => day(iso).toLocaleDateString("en-IN", { month: "short" }).toUpperCase();
const range = (a: string, b: string) => `${day(a).toLocaleDateString("en-IN", { day: "numeric", month: "short" })} – ${day(b).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" })}`;

function seatsLine(d: LiveDeparture) {
  if (d.status === "full" || d.seatsLeft === 0) return { text: "Sold out", tone: "text-rose-600 dark:text-rose-400", bar: "bg-rose-500" };
  if (d.status === "filling" || d.seatsLeft <= 5) return { text: `${d.seatsLeft} seat${d.seatsLeft === 1 ? "" : "s"} left`, tone: "text-amber-600 dark:text-amber-400", bar: "bg-amber-500" };
  return { text: `${d.seatsLeft} of ${d.seatsTotal} open`, tone: "text-emerald-600 dark:text-emerald-400", bar: "bg-emerald-500" };
}

const DEFAULT_TYPES: TravellerType[] = ["Solo", "Couples", "Family", "Group"];

/** A departure as a boarding-pass card: photo stub on top, date, traveller types and live seats below the perforation. */
export function DepartureCard({ d, className }: { d: LiveDeparture; className?: string }) {
  const seat = seatsLine(d);
  const full = d.status === "full" || d.seatsLeft === 0;
  const pct = d.seatsTotal ? Math.min(100, ((d.seatsBooked + d.websiteSeats) / d.seatsTotal) * 100) : 0;
  const types = d.travellerTypes?.length ? d.travellerTypes : DEFAULT_TYPES;

  return (
    <article className={cn("group card-lift flex min-w-0 flex-col overflow-hidden rounded-[1.5rem] border bg-card", className)}>
      <Link href={`/upcoming/${d.id}`} className="relative block aspect-[16/10] overflow-hidden">
        <Image src={d.pkg.image} alt={d.pkg.imageAlt} fill sizes="(min-width:1024px) 25vw, (min-width:640px) 50vw, 90vw" className="object-cover transition duration-700 group-hover:scale-105" />
        <span className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/10 to-transparent" />
        <span className="absolute top-3 left-3 grid min-w-14 place-items-center rounded-2xl bg-white/95 px-2.5 py-1.5 text-center text-ink shadow-sm dark:bg-black/70 dark:text-white">
          <span className="font-display text-2xl leading-none font-extrabold">{dd(d.startDate)}</span>
          <span className="text-[0.62rem] font-bold tracking-[0.18em]">{mon(d.startDate)}</span>
        </span>
        <span className="absolute top-3 right-3 rounded-full bg-black/60 px-2.5 py-1 text-[0.62rem] font-extrabold tracking-wider text-sun uppercase backdrop-blur">
          {d.pkg.region === "India" ? "Domestic" : "International"}
        </span>
        <span className="absolute inset-x-4 bottom-3 text-white">
          <span className="block text-xs font-semibold text-white/80">{d.pkg.durationLabel}</span>
          <span className="block font-display text-xl leading-tight font-extrabold">{d.title || d.pkg.title}</span>
        </span>
      </Link>
      <div className="relative flex flex-1 flex-col p-4">
        {/* perforation */}
        <span aria-hidden className="absolute inset-x-4 top-0 border-t-2 border-dashed" />
        <p className="flex items-center gap-1.5 text-xs text-muted-foreground"><CalendarRange className="size-3.5" />{range(d.startDate, d.endDate)}</p>
        {d.from && <p className="mt-1 flex items-center gap-1.5 text-xs text-muted-foreground"><Plane className="size-3.5" />From {d.from}<MapPin className="ml-1 size-3.5" />{d.pkg.destination}</p>}

        {/* Traveller types */}
        <div className="mt-2.5 flex flex-wrap gap-1">
          {types.map((t) => (
            <span key={t} className="rounded-full bg-secondary px-2 py-0.5 text-[0.62rem] font-bold text-secondary-foreground">{t}</span>
          ))}
        </div>

        <div className="mt-3 flex items-center gap-2 text-xs">
          <Users className="size-3.5 text-muted-foreground" />
          <span className="h-1.5 flex-1 overflow-hidden rounded-full bg-muted"><span className={cn("block h-full rounded-full", seat.bar)} style={{ width: `${pct}%` }} /></span>
          <span className={cn("font-bold", seat.tone)}>{seat.text}</span>
        </div>
        {d.note && <p className="mt-2 line-clamp-2 text-xs text-muted-foreground">{d.note}</p>}
        <div className="mt-auto flex items-end justify-between gap-3 pt-4">
          <div>
            <p className="text-[0.7rem] text-muted-foreground">Per person</p>
            <p className="font-display text-xl font-extrabold text-brand">{d.price ? formatINR(d.price) : "On request"}</p>
          </div>
          <Link
            href={`/upcoming/${d.id}`}
            className={cn(
              "inline-flex h-10 shrink-0 items-center gap-1.5 rounded-full px-4 text-sm font-bold transition",
              full ? "border-2 border-foreground hover:bg-foreground hover:text-background" : "bg-primary text-primary-foreground hover:bg-sun hover:text-sun-foreground",
            )}
          >
            {full ? "View details" : "Itinerary & seats"} <ArrowUpRight className="size-4" />
          </Link>
        </div>
      </div>
    </article>
  );
}

/** Homepage strip of the next few upcoming stranger & group departures. */
export function UpcomingStrip() {
  const { departures, hydrated } = useLiveDepartures();
  const reduce = useReducedMotion();
  if (!hydrated) return null;

  return (
    <section className="mx-auto max-w-7xl px-4 pt-20 sm:px-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <SectionHeading eyebrow="Upcoming events · Stranger & group trips" title="Fixed departures, *seats open*">
          Inspect the full itinerary, rules, and live seats — then block your seats and finalize on WhatsApp. Open to Solo, Couples, Family &amp; Friends.
        </SectionHeading>
        <LinkButton href="/upcoming" variant="outline" className="h-11 border-2 border-foreground px-6">View all upcoming <ArrowUpRight /></LinkButton>
      </div>
      {departures.length ? (
        <div className="no-scrollbar -mx-4 mt-10 flex snap-x snap-mandatory gap-5 overflow-x-auto px-4 pb-2 sm:mx-0 sm:grid sm:grid-cols-2 sm:overflow-visible sm:px-0 lg:grid-cols-4">
          {departures.slice(0, 4).map((d, i) => (
            <motion.div key={d.id} className="w-[82%] shrink-0 snap-start sm:w-auto"
              initial={reduce ? false : { opacity: 0, y: 28 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true, margin: "-60px" }}
              transition={{ duration: 0.7, delay: i * 0.08, ease: [0.22, 1, 0.36, 1] }}>
              <DepartureCard d={d} className="h-full" />
            </motion.div>
          ))}
        </div>
      ) : (
        <div className="mt-8 flex flex-wrap items-center justify-between gap-4 rounded-[1.5rem] border border-dashed bg-card p-6 sm:p-8">
          <div>
            <p className="font-display text-2xl font-extrabold">Next stranger trip dates dropping soon</p>
            <p className="mt-1 text-sm text-muted-foreground">Want first access or a custom date for your group? Reach out on WhatsApp or explore our Domestic &amp; International tours.</p>
          </div>
          <LinkButton href="/upcoming" className="h-11 px-6">Check upcoming events <ArrowUpRight /></LinkButton>
        </div>
      )}
    </section>
  );
}

/** Dates for one holiday, on its package page. */
export function DepartureList({ packageSlug, heading }: { packageSlug: string; heading?: boolean }) {
  const { departures, hydrated } = useLiveDepartures(packageSlug);
  if (!hydrated || !departures.length) return null;
  return (
    <section>
      {heading && <SectionHeading eyebrow="Upcoming group dates" title="Join a *fixed departure*">Travel on one of these upcoming stranger &amp; group trip dates, or book your own private dates.</SectionHeading>}
      <ul className="mt-8 grid gap-3">
        {departures.map((d) => {
          const seat = seatsLine(d);
          const full = d.status === "full" || d.seatsLeft === 0;
          return (
            <li key={d.id} className="card-lift flex flex-wrap items-center gap-4 rounded-2xl border bg-card p-3 sm:flex-nowrap sm:p-4">
              <span className="grid size-16 shrink-0 place-items-center rounded-2xl bg-secondary text-center text-brand">
                <span><span className="block font-display text-2xl leading-none font-extrabold">{dd(d.startDate)}</span><span className="text-[0.62rem] font-bold tracking-[0.18em]">{mon(d.startDate)}</span></span>
              </span>
              <span className="min-w-0 flex-1">
                <span className="block font-semibold">{d.title || range(d.startDate, d.endDate)}</span>
                <span className="block text-xs text-muted-foreground">{range(d.startDate, d.endDate)}{d.from ? ` · from ${d.from}` : ""}</span>
                <span className={cn("text-xs font-bold", seat.tone)}>{seat.text}</span>
              </span>
              <span className="text-right">
                <span className="block font-display text-lg font-extrabold text-brand">{d.price ? formatINR(d.price) : "On request"}</span>
                <span className="text-[0.7rem] text-muted-foreground">per person</span>
              </span>
              <Link href={`/upcoming/${d.id}`} className={cn("inline-flex h-10 w-full items-center justify-center gap-1.5 rounded-full px-4 text-sm font-bold transition sm:w-auto", full ? "border-2 border-foreground hover:bg-foreground hover:text-background" : "bg-primary text-primary-foreground hover:bg-sun hover:text-sun-foreground")}>
                {full ? "View details" : "Block seats"}
              </Link>
            </li>
          );
        })}
      </ul>
    </section>
  );
}

/** The Upcoming trips page: every scheduled departure, grouped by month, with region & traveller type filters. */
export function UpcomingBoard() {
  const { departures, hydrated, error, retry } = useLiveDepartures();
  const [region, setRegion] = useState<"All" | "India" | "International">("All");
  const [travellerType, setTravellerType] = useState<"All" | TravellerType>("All");

  const groups = useMemo(() => {
    const map = new Map<string, LiveDeparture[]>();
    for (const d of departures.filter((x) => {
      if (region !== "All" && x.pkg.region !== region) return false;
      if (travellerType !== "All") {
        const types = x.travellerTypes?.length ? x.travellerTypes : DEFAULT_TYPES;
        if (!types.includes(travellerType)) return false;
      }
      return true;
    })) {
      const k = day(d.startDate).toLocaleDateString("en-IN", { month: "long", year: "numeric" });
      map.set(k, [...(map.get(k) ?? []), d]);
    }
    return [...map.entries()];
  }, [departures, region, travellerType]);

  if (!hydrated) return <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">{[0, 1, 2].map((i) => <Skeleton key={i} className="h-96 rounded-[1.5rem]" />)}</div>;
  if (error) return (
    <div className="rounded-2xl border bg-card p-6">
      <p role="alert">{error}</p>
      <div className="mt-4 flex flex-wrap items-center gap-4">
        <button type="button" className="font-bold text-brand underline" onClick={retry}>Try again</button>
        <Link href="/plan" className="font-bold text-brand underline">Request a custom trip</Link>
      </div>
    </div>
  );

  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex flex-wrap gap-2" role="group" aria-label="Region">
          {([["All", "All Regions"], ["India", "Domestic"], ["International", "International"]] as const).map(([v, label]) => (
            <button key={v} type="button" aria-pressed={region === v} onClick={() => setRegion(v)} className={cn("h-10 rounded-full border px-5 text-sm font-semibold transition", region === v ? "border-primary bg-primary text-primary-foreground" : "bg-card hover:border-primary/50")}>{label}</button>
          ))}
        </div>
        <div className="flex flex-wrap gap-1.5" role="group" aria-label="Traveller type">
          {(["All", "Solo", "Couples", "Family", "Group"] as const).map((t) => (
            <button key={t} type="button" aria-pressed={travellerType === t} onClick={() => setTravellerType(t)} className={cn("h-9 rounded-full border px-4 text-xs font-bold transition", travellerType === t ? "border-sun bg-sun text-sun-foreground" : "bg-card text-muted-foreground hover:text-foreground")}>
              {t === "All" ? "Any traveller" : t}
            </button>
          ))}
        </div>
      </div>

      {!groups.length ? (
        <div className="mt-8 rounded-[1.5rem] border border-dashed bg-card p-10 text-center">
          <CalendarRange className="mx-auto size-8 text-brand" />
          <p className="mt-3 text-xl font-extrabold">New dates are being planned</p>
          <p className="mt-1 text-sm text-muted-foreground">Tell us when you&apos;d like to travel or explore our Domestic &amp; International packages.</p>
          <div className="mt-6 flex flex-wrap justify-center gap-3">
            <LinkButton href="/domestic" className="h-11 px-6">Domestic tours <ArrowUpRight /></LinkButton>
            <LinkButton href="/international" variant="outline" className="h-11 px-6">International tours</LinkButton>
          </div>
        </div>
      ) : (
        groups.map(([month, list]) => (
          <section key={month} className="mt-12">
            <h2 className="flex items-center gap-3 text-2xl font-extrabold">{month}<span className="rounded-full bg-secondary px-2.5 py-0.5 text-xs font-bold text-secondary-foreground">{list.length}</span></h2>
            <div className="mt-5 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">{list.map((d) => <DepartureCard key={d.id} d={d} />)}</div>
          </section>
        ))
      )}
    </div>
  );
}
