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
import { cn } from "@/lib/utils";

const day = (iso: string) => new Date(`${iso}T00:00:00`);
const dd = (iso: string) => day(iso).toLocaleDateString("en-IN", { day: "2-digit" });
const mon = (iso: string) => day(iso).toLocaleDateString("en-IN", { month: "short" }).toUpperCase();
const range = (a: string, b: string) => `${day(a).toLocaleDateString("en-IN", { day: "numeric", month: "short" })} – ${day(b).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" })}`;

function seatsLine(d: LiveDeparture) {
  if (d.status === "full" || d.seatsLeft === 0) return { text: "Full · join the waitlist", tone: "text-rose-600 dark:text-rose-400", bar: "bg-rose-500" };
  if (d.status === "filling" || d.seatsLeft <= 5) return { text: `${d.seatsLeft} seat${d.seatsLeft === 1 ? "" : "s"} left`, tone: "text-amber-600 dark:text-amber-400", bar: "bg-amber-500" };
  return { text: `${d.seatsLeft} seats open`, tone: "text-emerald-600 dark:text-emerald-400", bar: "bg-emerald-500" };
}

/** A departure as a boarding-pass card: photo stub on top, date and seats below the perforation. */
export function DepartureCard({ d, className }: { d: LiveDeparture; className?: string }) {
  const seat = seatsLine(d);
  const full = d.status === "full" || d.seatsLeft === 0;
  const pct = d.seatsTotal ? Math.min(100, (d.seatsBooked / d.seatsTotal) * 100) : 0;
  const href = full ? `/plan?trip=${d.pkg.slug}` : `/book/${d.pkg.slug}?date=${d.startDate}`;
  return (
    <article className={cn("group card-lift flex min-w-0 flex-col overflow-hidden rounded-[1.5rem] border bg-card", className)}>
      <Link href={`/packages/${d.pkg.slug}`} className="relative block aspect-[16/10] overflow-hidden">
        <Image src={d.pkg.image} alt={d.pkg.imageAlt} fill sizes="(min-width:1024px) 25vw, (min-width:640px) 50vw, 90vw" className="object-cover transition duration-700 group-hover:scale-105" />
        <span className="absolute inset-0 bg-gradient-to-t from-black/65 via-black/5 to-transparent" />
        <span className="absolute top-3 left-3 grid min-w-14 place-items-center rounded-2xl bg-white/95 px-2.5 py-1.5 text-center text-ink shadow-sm dark:bg-black/70 dark:text-white">
          <span className="font-display text-2xl leading-none font-extrabold">{dd(d.startDate)}</span>
          <span className="text-[0.62rem] font-bold tracking-[0.18em]">{mon(d.startDate)}</span>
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
          <Link href={href} className={cn("inline-flex h-10 shrink-0 items-center gap-1.5 rounded-full px-4 text-sm font-bold transition", full ? "border-2 border-foreground hover:bg-foreground hover:text-background" : "bg-primary text-primary-foreground hover:bg-sun hover:text-sun-foreground")}>
            {full ? "Waitlist" : "Reserve"} <ArrowUpRight className="size-4" />
          </Link>
        </div>
      </div>
    </article>
  );
}

/** Homepage strip of the next few group departures. Hidden when nothing is scheduled. */
export function UpcomingStrip() {
  const { departures, hydrated } = useLiveDepartures();
  const reduce = useReducedMotion();
  if (!hydrated || !departures.length) return null;
  return (
    <section className="mx-auto max-w-7xl px-4 pt-28 sm:px-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <SectionHeading eyebrow="Upcoming trips" title="Group departures, *seats open*">Fixed dates with fellow travellers. Reserve a seat and we confirm the details with you.</SectionHeading>
        <LinkButton href="/upcoming" variant="outline" className="h-11 border-2 border-foreground px-6">All dates <ArrowUpRight /></LinkButton>
      </div>
      <div className="no-scrollbar -mx-4 mt-10 flex snap-x snap-mandatory gap-5 overflow-x-auto px-4 pb-2 sm:mx-0 sm:grid sm:grid-cols-2 sm:overflow-visible sm:px-0 lg:grid-cols-4">
        {departures.slice(0, 4).map((d, i) => (
          <motion.div key={d.id} className="w-[82%] shrink-0 snap-start sm:w-auto"
            initial={reduce ? false : { opacity: 0, y: 28 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true, margin: "-60px" }}
            transition={{ duration: 0.7, delay: i * 0.08, ease: [0.22, 1, 0.36, 1] }}>
            <DepartureCard d={d} className="h-full" />
          </motion.div>
        ))}
      </div>
    </section>
  );
}

/** Dates for one holiday, on its page. */
export function DepartureList({ packageSlug, heading }: { packageSlug: string; heading?: boolean }) {
  const { departures, hydrated } = useLiveDepartures(packageSlug);
  if (!hydrated || !departures.length) return null;
  return (
    <section>
      {heading && <SectionHeading eyebrow="Group departures" title="Travel on a *fixed date*">Join a group on one of these dates, or pick your own and we plan it just for you.</SectionHeading>}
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
              <Link href={full ? `/plan?trip=${d.pkg.slug}` : `/book/${d.pkg.slug}?date=${d.startDate}`} className={cn("inline-flex h-10 w-full items-center justify-center gap-1.5 rounded-full px-4 text-sm font-bold transition sm:w-auto", full ? "border-2 border-foreground hover:bg-foreground hover:text-background" : "bg-primary text-primary-foreground hover:bg-sun hover:text-sun-foreground")}>
                {full ? "Join waitlist" : "Reserve this date"}
              </Link>
            </li>
          );
        })}
      </ul>
    </section>
  );
}

/** The Upcoming trips page: every scheduled departure, grouped by month, with a region filter. */
export function UpcomingBoard() {
  const { departures, hydrated } = useLiveDepartures();
  const [region, setRegion] = useState<"All" | "India" | "International">("All");
  const groups = useMemo(() => {
    const map = new Map<string, LiveDeparture[]>();
    for (const d of departures.filter((x) => region === "All" || x.pkg.region === region)) {
      const k = day(d.startDate).toLocaleDateString("en-IN", { month: "long", year: "numeric" });
      map.set(k, [...(map.get(k) ?? []), d]);
    }
    return [...map.entries()];
  }, [departures, region]);

  if (!hydrated) return <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">{[0, 1, 2].map((i) => <Skeleton key={i} className="h-96 rounded-[1.5rem]" />)}</div>;
  return (
    <div>
      <div className="flex flex-wrap gap-2" role="group" aria-label="Region">
        {(["All", "India", "International"] as const).map((r) => (
          <button key={r} type="button" aria-pressed={region === r} onClick={() => setRegion(r)} className={cn("h-10 rounded-full border px-5 text-sm font-semibold transition", region === r ? "border-primary bg-primary text-primary-foreground" : "bg-card hover:border-primary/50")}>{r}</button>
        ))}
      </div>
      {!groups.length ? (
        <div className="mt-8 rounded-[1.5rem] border border-dashed bg-card p-10 text-center">
          <CalendarRange className="mx-auto size-8 text-brand" />
          <p className="mt-3 text-xl font-extrabold">New dates are being planned</p>
          <p className="mt-1 text-sm text-muted-foreground">Every holiday can still run on dates you choose. Ask us for a custom quote.</p>
          <LinkButton href="/plan" className="mt-6 h-11 px-6">Plan my dates <ArrowUpRight /></LinkButton>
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
