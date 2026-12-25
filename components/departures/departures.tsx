"use client";
import { CardGridSkeleton, ListSkeleton } from "@/components/ui/loading-skeletons";

import Image from "@/components/ui/loading-image";
import Link from "next/link";
import { useMemo, useState } from "react";
import { ArrowUpRight, Bell, CalendarRange, CheckCircle2, MapPin, MessageCircle, Plane, Users } from "lucide-react";
import { motion, useReducedMotion } from "motion/react";
import { toast } from "sonner";
import { SectionHeading } from "@/components/brand/section-heading";
import { ExternalButton, LinkButton } from "@/components/brand/link-button";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { SwipeRail } from "@/components/ui/swipe-rail";
import { HoloTicket } from "@/components/fx/holo-ticket";
import { useLiveDepartures, type LiveDeparture } from "@/lib/data/live";
import { formatINR, whatsappLink } from "@/lib/site";
import { emailSchema } from "@/lib/validation";
import type { TravellerType } from "@/lib/types";
import { cn } from "@/lib/utils";

const day = (iso: string) => new Date(`${iso}T00:00:00`);
const dd = (iso: string) => day(iso).toLocaleDateString("en-IN", { day: "2-digit" });
const mon = (iso: string) => day(iso).toLocaleDateString("en-IN", { month: "short" }).toUpperCase();
const range = (a: string, b: string) => `${day(a).toLocaleDateString("en-IN", { day: "numeric", month: "short" })} – ${day(b).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" })}`;

function seatsLine(d: LiveDeparture) {
  if (d.status === "full" || d.seatsLeft === 0) return { text: "Sold out", tone: "text-rose-600 dark:text-rose-400", bar: "bg-rose-500" };
  if (d.status === "filling" || d.seatsLeft <= 10) return { text: `${d.seatsLeft} of ${d.seatsTotal} left`, tone: "text-amber-600 dark:text-amber-400", bar: "bg-amber-500" };
  return { text: `${d.seatsLeft} of ${d.seatsTotal} open`, tone: "text-emerald-600 dark:text-emerald-400", bar: "bg-emerald-500" };
}

const DEFAULT_TYPES: TravellerType[] = ["Solo", "Couples", "Family", "Group"];

/** A departure as a boarding-pass card: Holo tilt + Star Border on filling-fast batches, photo stub on top, date, traveller types and live seats below the perforation. */
export function DepartureCard({ d, className }: { d: LiveDeparture; className?: string }) {
  const seat = seatsLine(d);
  const reduce = useReducedMotion();
  const full = d.status === "full" || d.seatsLeft === 0;
  const hot = !full && (d.status === "filling" || d.seatsLeft <= 5);
  const pct = d.seatsTotal ? Math.min(100, ((d.seatsBooked + d.websiteSeats) / d.seatsTotal) * 100) : 0;
  const types = d.travellerTypes?.length ? d.travellerTypes : DEFAULT_TYPES;

  return (
    <HoloTicket hot={hot} className={className}>
      <article className="group relative flex h-full min-w-0 cursor-pointer flex-col overflow-hidden rounded-[1.35rem] border bg-card sm:rounded-[1.5rem]">
        <Link href={`/upcoming/${d.id}`} aria-label={`View ${d.title || d.pkg.title}`} className="absolute inset-0 z-10 rounded-[inherit] focus-visible:outline-2 focus-visible:outline-offset-[-4px] focus-visible:outline-brand" />
        <div className="relative block aspect-[16/9] overflow-hidden bg-muted sm:aspect-[16/10]">
          <Image src={d.pkg.image} alt={d.pkg.imageAlt} fill sizes="(min-width:1024px) 30vw, (min-width:640px) 50vw, 76vw" className="object-cover transition duration-700 group-hover:scale-105" />
          <span className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/25 to-transparent" />
          <span className="absolute top-2.5 left-2.5 grid min-w-11 place-items-center rounded-xl bg-white/95 px-2 py-1 text-center text-ink shadow-sm sm:top-3 sm:left-3 sm:min-w-13 sm:rounded-2xl sm:px-2.5 sm:py-1.5 dark:bg-black/75 dark:text-white">
            <span className="font-display text-base leading-none font-extrabold sm:text-xl">{dd(d.startDate)}</span>
            <span className="mt-0.5 text-[0.55rem] font-bold tracking-[0.16em] sm:text-[0.6rem]">{mon(d.startDate)}</span>
          </span>
          <span className={cn(
            "absolute top-2.5 right-2.5 rounded-full px-2 py-0.5 text-[0.58rem] font-extrabold tracking-wider uppercase shadow-sm sm:top-3 sm:right-3 sm:px-2.5 sm:py-1 sm:text-[0.62rem]",
            hot ? "bg-sun text-sun-foreground" : "bg-black/65 text-sun backdrop-blur-sm",
          )}>
            {hot ? `${d.seatsLeft} of ${d.seatsTotal} left` : d.pkg.region === "India" ? "Domestic" : "International"}
          </span>
          <span className="absolute inset-x-3 bottom-2.5 text-white sm:inset-x-4 sm:bottom-3">
            <span className="block text-[0.65rem] font-semibold text-white/85 sm:text-[0.72rem]">{d.pkg.durationLabel} · Stranger Trip</span>
            <span className="mt-0.5 block line-clamp-1 font-display text-base leading-snug font-extrabold sm:line-clamp-none sm:text-xl">{d.title || d.pkg.title}</span>
          </span>
        </div>
        <div className="relative flex flex-1 flex-col p-3 sm:p-4 lg:p-5">
          {/* perforation */}
          <span aria-hidden className="absolute inset-x-3 top-0 border-t-2 border-dashed border-border sm:inset-x-4" />
          <div className="space-y-0.5 text-[0.68rem] text-muted-foreground sm:space-y-1 sm:text-xs">
            <p className="flex items-center gap-1.5 font-medium text-foreground/85">
              <CalendarRange className="size-3 shrink-0 text-brand sm:size-3.5" />
              <span className="truncate">{range(d.startDate, d.endDate)}</span>
            </p>
            <p className="flex flex-wrap items-center justify-between gap-x-2 gap-y-0.5">
              {d.from && <span className="inline-flex items-center gap-1"><Plane className="size-3 shrink-0 sm:size-3.5" /> From {d.from}</span>}
              <span className="inline-flex items-center gap-1"><MapPin className="size-3 shrink-0 text-brand sm:size-3.5" /> {d.pkg.destination}</span>
            </p>
          </div>

          <div className="mt-2.5 rounded-xl border border-border/70 bg-muted/30 px-2.5 py-2 sm:mt-4 sm:px-3 sm:py-3">
            <div className="flex items-center justify-between gap-2 text-[0.68rem] sm:text-xs">
              <span className="flex items-center gap-1 font-semibold text-foreground/80 sm:gap-1.5"><Users className="size-3 text-brand sm:size-3.5" /> Live seats</span>
              <span className={cn("font-extrabold tabular-nums", seat.tone)}>{seat.text}</span>
            </div>
            <div
              className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-foreground/10 sm:mt-2.5 sm:h-2"
              role="progressbar"
              aria-label="Seats booked"
              aria-valuemin={0}
              aria-valuemax={d.seatsTotal}
              aria-valuenow={Math.min(d.seatsTotal, d.seatsBooked + d.websiteSeats)}
            >
              <motion.span
                className={cn("block h-full origin-left rounded-full", seat.bar)}
                initial={reduce ? false : { scaleX: 0 }}
                animate={{ scaleX: pct / 100 }}
                transition={reduce ? { duration: 0 } : { duration: 0.9, ease: [0.22, 1, 0.36, 1] }}
              />
            </div>
          </div>

          {d.note && <p className="mt-2.5 mb-3 hidden line-clamp-2 text-xs leading-relaxed text-muted-foreground sm:mt-3 sm:mb-4 sm:block">{d.note}</p>}

          <div className="mt-auto flex flex-wrap gap-1 py-2 sm:gap-1.5 sm:py-3">
            {types.map((t) => <span key={t} className="rounded-full bg-secondary px-2 py-0.5 text-[0.6rem] font-bold text-secondary-foreground sm:px-2.5 sm:py-1 sm:text-[0.65rem]">{t}</span>)}
          </div>

          <div className="mt-auto flex items-end justify-between gap-2 border-t pt-2.5 sm:gap-3 sm:pt-4">
            <div>
              <p className="text-[0.58rem] font-medium text-muted-foreground sm:text-[0.68rem]">Per person</p>
              <p className="font-display text-lg leading-none font-extrabold text-brand sm:text-2xl">{d.price ? formatINR(d.price) : "On request"}</p>
            </div>
            <Link
              href={`/upcoming/${d.id}`}
              className={cn(
                "relative z-20 inline-flex h-8 shrink-0 items-center gap-1 rounded-full px-3 text-[0.7rem] font-extrabold transition sm:h-10 sm:gap-1.5 sm:px-4 sm:text-sm",
                full ? "border-2 border-foreground hover:bg-foreground hover:text-background" : "bg-primary text-primary-foreground hover:bg-sun hover:text-sun-foreground",
              )}
            >
              {full ? "View details" : "Rules & seats"} <ArrowUpRight className="size-3 sm:size-4" />
            </Link>
          </div>
        </div>
      </article>
    </HoloTicket>
  );
}

/** Homepage strip of the next few upcoming stranger & group departures. */
export function UpcomingStrip() {
  const { departures, hydrated } = useLiveDepartures();
  const reduce = useReducedMotion();
  if (!hydrated) return <CardGridSkeleton gridClassName="grid-cols-1 sm:grid-cols-2" label="Loading upcoming trips…" className="mx-auto max-w-7xl px-4 pt-14 sm:px-6 sm:pt-20" />;

  return (
    <section className="mx-auto max-w-7xl px-4 pt-8 sm:px-6 sm:pt-14 lg:pt-20">
      <div className="flex flex-wrap items-end justify-between gap-2.5 lg:gap-4">
        <SectionHeading compactTitle="Group trips" eyebrow="Upcoming events · Stranger & group trips" title="Fixed departures, *seats open*">
          Inspect the full itinerary, rules, and live seats — then block your seats and finalize on WhatsApp. Open to Solo, Couples, Family &amp; Friends.
        </SectionHeading>
        <LinkButton href="/upcoming" variant="outline" className="h-8 border-2 border-foreground px-3.5 text-[0.72rem] sm:h-10 sm:px-5 sm:text-xs lg:h-11 lg:px-6 lg:text-sm"><span className="lg:hidden">View all</span><span className="hidden lg:inline">View all upcoming</span> <ArrowUpRight /></LinkButton>
      </div>
      {departures.length > 0 ? (
        <>
          <SwipeRail
            label="Upcoming fixed departures"
            className="mt-4 sm:mt-6 lg:mt-8"
            hint="Swipe trips"
            desktopGridClassName="sm:grid sm:grid-cols-2 sm:gap-5 sm:overflow-visible lg:grid-cols-3"
          >
            {departures.slice(0, 3).map((d, i) => (
              <motion.div
                key={d.id}
                className="w-[76vw] max-w-[275px] shrink-0 snap-start sm:w-auto sm:max-w-none"
                initial={reduce ? false : { opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, margin: "-40px" }}
                transition={{ duration: 0.5, delay: i * 0.06, ease: [0.22, 1, 0.36, 1] }}
              >
                <DepartureCard d={d} className="h-full" />
              </motion.div>
            ))}
          </SwipeRail>
        </>
      ) : (
        <div className="mt-8 space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-4 rounded-[1.5rem] border border-dashed bg-card p-6 sm:p-8">
            <div>
              <p className="font-display text-2xl font-extrabold">Next stranger trip dates dropping soon</p>
              <p className="mt-1 text-sm text-muted-foreground">Want first access or a custom date for your group? Reach out on WhatsApp or explore our Domestic &amp; International tours.</p>
            </div>
            <LinkButton href="/upcoming" className="h-11 px-6">Check upcoming events <ArrowUpRight /></LinkButton>
          </div>
        </div>
      )}
    </section>
  );
}

/** Dates for one holiday, on its package page. */
export function DepartureList({ packageSlug, heading }: { packageSlug: string; heading?: boolean }) {
  const { departures, hydrated } = useLiveDepartures(packageSlug);
  if (!hydrated) return <ListSkeleton label="Loading departure dates…" className="mt-8" />;
  if (!departures.length) return null;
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

  if (!hydrated) return <CardGridSkeleton gridClassName="grid-cols-1 sm:grid-cols-2" label="Loading upcoming trips…" />;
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
            <button key={v} type="button" aria-pressed={region === v} onClick={() => setRegion(v)} className={cn("h-10 rounded-full border px-5 text-sm font-semibold transition max-sm:px-2 max-sm:text-xs", region === v ? "border-primary bg-primary text-primary-foreground" : "bg-card hover:border-primary/50")}>{label}</button>
          ))}
        </div>
        <div className="no-scrollbar flex max-w-full gap-1.5 overflow-x-auto sm:flex-wrap" role="group" aria-label="Traveller type">
          {(["All", "Solo", "Couples", "Family", "Group"] as const).map((t) => (
            <button key={t} type="button" aria-pressed={travellerType === t} onClick={() => setTravellerType(t)} className={cn("h-9 shrink-0 rounded-full border px-4 text-xs font-bold transition max-sm:px-2", travellerType === t ? "border-sun bg-sun text-sun-foreground" : "bg-card text-muted-foreground hover:text-foreground")}>
              {t === "All" ? "Any traveller" : t}
            </button>
          ))}
        </div>
      </div>

      {!groups.length ? (
        <StrangerWaitlistCard hasAnyDepartures={departures.length > 0} onResetFilters={() => { setRegion("All"); setTravellerType("All"); }} />
      ) : (
        groups.map(([month, list]) => (
          <section key={month} className="mt-6 sm:mt-12">
            <h2 className="flex items-center gap-3 text-xl font-extrabold sm:text-2xl">{month}<span className="rounded-full bg-secondary px-2.5 py-0.5 text-xs font-bold text-secondary-foreground">{list.length}</span></h2>
            <SwipeRail
              label={`${month} departures`}
              className="mt-4 sm:mt-5"
              hint="Swipe trips"
              desktopGridClassName="sm:grid sm:grid-cols-2 sm:gap-5 sm:overflow-visible lg:grid-cols-3"
            >
              {list.map((d) => (
                <div key={d.id} className={cn(list.length === 1 ? "w-full" : "w-[74vw] max-w-[285px] shrink-0 snap-start", "sm:w-auto sm:max-w-none")}>
                  <DepartureCard d={d} className="h-full" />
                </div>
              ))}
            </SwipeRail>
          </section>
        ))
      )}
    </div>
  );
}

function StrangerWaitlistCard({ hasAnyDepartures, onResetFilters }: { hasAnyDepartures: boolean; onResetFilters: () => void }) {
  const [email, setEmail] = useState("");
  const [emailError, setEmailError] = useState("");
  const [busy, setBusy] = useState(false);
  const [joined, setJoined] = useState(false);

  async function joinWaitlist(e: React.FormEvent) {
    e.preventDefault();
    if (busy) return;
    const parsed = emailSchema.safeParse(email.trim());
    if (!parsed.success) {
      setEmailError(parsed.error.issues[0]?.message || "Enter a valid email address.");
      return;
    }
    setEmailError("");
    setBusy(true);
    try {
      const res = await fetch("/api/services", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ kind: "subscribe", email: parsed.data }),
      });
      const data = (await res.json().catch(() => ({}))) as { error?: string };
      if (!res.ok) throw new Error(data.error || "Enter a valid email address.");
      setJoined(true);
      setEmail("");
      toast.success("You're on the Upcoming Stranger Trips alert list!");
    } catch (cause) {
      setEmailError(cause instanceof Error ? cause.message : "Could not save your email right now.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="mt-8 rounded-[1.75rem] border bg-card p-8 text-center sm:p-12">
      <span className="mx-auto grid size-12 place-items-center rounded-2xl bg-sun text-sun-foreground">
        <Bell className="size-6" />
      </span>
      <h2 className="mt-4 font-display text-2xl font-extrabold sm:text-3xl">
        {hasAnyDepartures ? "No events match those filters" : "Next stranger trip dates dropping soon"}
      </h2>
      <p className="mx-auto mt-2 max-w-lg text-sm leading-relaxed text-muted-foreground sm:text-base">
        {hasAnyDepartures
          ? "Reset your filters to see all open departures, or drop your email for priority access to the next batch."
          : "Drop your email to get first access to upcoming Solo, Couples & Friends fixed departures before seats fill up — or ask our Puducherry desk on WhatsApp."}
      </p>

      {hasAnyDepartures && (
        <div className="mt-5">
          <Button variant="outline" className="rounded-full" onClick={onResetFilters}>Show all upcoming events</Button>
        </div>
      )}

      {joined ? (
        <p className="mx-auto mt-6 inline-flex items-center gap-2 rounded-full bg-emerald-500/15 px-5 py-2.5 text-sm font-bold text-emerald-700 dark:text-emerald-300">
          <CheckCircle2 className="size-4" /> You&apos;re on the first-access list! We&apos;ll notify you as soon as dates open.
        </p>
      ) : (
        <form onSubmit={joinWaitlist} noValidate className="mx-auto mt-6 max-w-md space-y-2">
          <div className="flex flex-col gap-2.5 sm:flex-row">
            <Input
              type="email"
              required
              value={email}
              onChange={(e) => { setEmail(e.target.value); if (emailError) setEmailError(""); }}
              placeholder="you@example.com"
              aria-label="Email address for upcoming trip alerts"
              aria-invalid={Boolean(emailError)}
              className={cn("h-11 rounded-full bg-background px-4", emailError && "border-destructive ring-2 ring-destructive/20")}
            />
            <Button type="submit" disabled={busy} className="h-11 shrink-0 rounded-full px-6 font-bold">
              {busy ? "Joining…" : "Notify me first"}
            </Button>
          </div>
          {emailError && <p role="alert" className="text-xs font-medium text-destructive">{emailError}</p>}
        </form>
      )}

      <div className="mt-7 flex flex-wrap justify-center gap-3 border-t pt-6">
        <ExternalButton
          href={whatsappLink("Hi Through Vacations! Please let me know when the next Upcoming Stranger / Group Trip dates open.")}
          className="h-11 bg-[#25D366] px-6 text-white hover:bg-[#1fb85a]"
        >
          <MessageCircle className="size-4" /> Ask on WhatsApp
        </ExternalButton>
        <LinkButton href="/domestic" variant="outline" className="h-11 px-6">Domestic tours <ArrowUpRight /></LinkButton>
        <LinkButton href="/international" variant="outline" className="h-11 px-6">International tours</LinkButton>
      </div>
    </div>
  );
}
