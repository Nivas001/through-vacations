"use client";

import Image from "next/image";
import { useState } from "react";
import { ChevronRight, Megaphone, Plus, RefreshCw, Search } from "lucide-react";
import { ListSkeleton } from "@/components/ui/loading-skeletons";
import { isRemoteImage } from "@/lib/image-src";
import { formatINR } from "@/lib/site";
import { formatDays } from "@/lib/travel/dates";
import { copyTrip, freeSeats, isLive, isShown, newTrip, nightsBetween, openSeats, seatsTaken, tripEnd } from "@/lib/travel/group-trips";
import { indiaDate, type FloatingBannerConfig, type PublishedDeparture, type TravelRequest } from "@/lib/travel/types";
import type { Departure, TravelPackage } from "@/lib/types";
import { cn } from "@/lib/utils";
import { FOCUS, Notice } from "./booking/parts";
import { Land, RiseTitle, StatusDot } from "./corbel/primitives";
import { GroupTripSheet } from "./group-trip-sheet";
import { useCan } from "./team/access";
import { TripManagerSheet } from "./trip-manager-sheet";
import { useTravelFeed } from "./use-travel-feed";

type View = "upcoming" | "website" | "hidden" | "past";
const VIEWS: Record<View, string> = { upcoming: "Upcoming", website: "On the website", hidden: "Hidden", past: "Past" };

/** Where a trip stands, in the words used on the list and in its panel. */
export function tripState(trip: PublishedDeparture, pkg: TravelPackage | undefined, today: string): { label: string; tone: "success" | "warn" | "danger" | "info" | "neutral" } {
  if (tripEnd(trip, pkg) < today) return { label: "Finished", tone: "neutral" };
  if (trip.startDate < today) return { label: "Travelling now", tone: "info" };
  if (!isShown(trip)) return { label: "Hidden", tone: "neutral" };
  if (!pkg?.published) return { label: "Not shown: package is hidden", tone: "danger" };
  if (!openSeats(trip)) return { label: "Sold out", tone: "warn" };
  return trip.status === "filling" ? { label: "Filling fast", tone: "success" } : { label: "Open", tone: "success" };
}

export function GroupTripsDesk({ packages, onOpenBanner }: { packages: TravelPackage[]; onOpenBanner: () => void }) {
  const { data: trips, setData, error, refresh } = useTravelFeed<PublishedDeparture[]>("schedule");
  const { data: bannerData, refresh: refreshBanner } = useTravelFeed<{ data: FloatingBannerConfig | null }>("cms?key=floating_banner");
  const can = useCan();
  const [query, setQuery] = useState("");
  const [view, setView] = useState<View>("upcoming");
  const [openId, setOpenId] = useState<string | null>(null);
  /** A trip being added: blank, or a copy of `from` that keeps its length. */
  const [adding, setAdding] = useState<{ trip: Departure; from: string; nights?: number } | null>(null);
  const [booking, setBooking] = useState<TravelRequest | null>(null);
  const today = indiaDate();
  const banner = bannerData?.data?.enabled ? bannerData.data : null;
  const packageOf = (trip: Departure) => packages.find((p) => p.slug === trip.packageSlug);
  const titleOf = (trip: Departure) => trip.title || packageOf(trip)?.title || "Group trip";

  const inView = (trip: PublishedDeparture, v: View) => {
    const past = tripEnd(trip, packageOf(trip)) < today;
    if (v === "past") return past;
    if (v === "website") return isLive(trip, today) && Boolean(packageOf(trip)?.published);
    return !past && (v === "upcoming" || !isShown(trip));
  };
  const words = query.trim().toLowerCase();
  const found = (trips ?? []).filter((t) => !words || `${titleOf(t)} ${packageOf(t)?.title ?? ""} ${packageOf(t)?.destination ?? ""} ${t.from}`.toLowerCase().includes(words));
  const list = found.filter((t) => inView(t, view)).sort((a, b) => (view === "past" ? b.startDate.localeCompare(a.startDate) : a.startDate.localeCompare(b.startDate)));
  const open = trips?.find((t) => t.id === openId) ?? null;
  const reload = () => { refresh(); refreshBanner(); };

  function saved(trip: PublishedDeparture, bannerStopped: boolean) {
    setData((rows) => [...(rows ?? []).filter((row) => row.id !== trip.id), trip].sort((a, b) => a.startDate.localeCompare(b.startDate)));
    setAdding(null);
    setOpenId(trip.id);
    if (bannerStopped) refreshBanner();
  }

  return (
    <section className="space-y-6">
      <RiseTitle
        title="Group trips"
        subtitle="Trips on a fixed date. Visitors block seats online."
        actions={
          <>
            <button type="button" onClick={() => setAdding({ trip: newTrip(crypto.randomUUID()), from: "" })} disabled={!trips || !packages.length} className="cb-btn cb-btn-ink cb-btn-sm disabled:opacity-50"><Plus className="size-4" /> Add group trip</button>
            {can("website") && <button type="button" onClick={onOpenBanner} className="cb-btn cb-btn-sm"><Megaphone className="size-3.5" /> Floating banner</button>}
            <button type="button" onClick={reload} className="cb-btn cb-btn-sm"><RefreshCw className="size-3.5" /> Refresh</button>
          </>
        }
      />
      {error && <div role="alert"><Notice tone="bad">The group trips could not be loaded. Check your internet connection and try again. <button type="button" onClick={reload} className="font-semibold underline">Try again</button></Notice></div>}
      {!trips && !error && <ListSkeleton label="Loading group trips…" />}

      {trips && (
        <>
          <Land delay={0.05} className="space-y-3">
            {trips.length > 0 && (
              <label className="relative block sm:max-w-md">
                <Search className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-[var(--cb-muted)]" />
                <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search trip, place or city" aria-label="Search group trips" className="h-10 w-full border pr-3 pl-10 text-sm" />
              </label>
            )}
            <div role="group" aria-label="Show" className="-mx-4 flex gap-1.5 overflow-x-auto px-4 py-1 [scrollbar-width:none] sm:mx-0 sm:flex-wrap sm:px-0">
              {(Object.keys(VIEWS) as View[]).map((v) => (
                <button key={v} type="button" aria-pressed={view === v} onClick={() => setView(v)} className={cn("h-9 shrink-0 rounded-full px-3.5 text-[13px] font-semibold transition", FOCUS, view === v ? "bg-[var(--cb-pill)] text-[var(--cb-on-pill)]" : "bg-[var(--cb-well)] text-[var(--cb-muted)] hover:text-[var(--cb-text)]")}>{VIEWS[v]} ({found.filter((t) => inView(t, v)).length})</button>
              ))}
            </div>
          </Land>

          {list.length === 0 ? (
            <p className="cb-pane p-8 text-center text-sm text-[var(--cb-muted)]">
              {!trips.length ? "No group trips yet. Add one. It stays hidden until you put it on the website." : words ? <>No trip matches. <button type="button" onClick={() => setQuery("")} className="font-semibold text-[var(--cb-text)] underline">Clear the search</button></> : view === "past" ? "No past trips." : view === "hidden" ? "No hidden trips." : view === "website" ? "No trip is on the website now." : "No upcoming trips."}
            </p>
          ) : (
            <ul className="cb-pane divide-y divide-[var(--cb-line)] overflow-hidden">
              {list.map((trip) => {
                const pkg = packageOf(trip);
                const state = tripState(trip, pkg, today);
                const taken = Math.min(trip.seatsTotal, seatsTaken(trip));
                return (
                  <li key={trip.id} className="cb-row relative flex items-center gap-4 px-4 py-4 sm:px-5">
                    <span className="relative hidden h-16 w-24 shrink-0 overflow-hidden rounded-xl bg-[var(--cb-well)] sm:block">{pkg?.image && <Image src={pkg.image} alt="" fill sizes="96px" unoptimized={isRemoteImage(pkg.image)} className="object-cover" />}</span>
                    <div className="grid min-w-0 flex-1 gap-x-6 gap-y-2 text-sm lg:grid-cols-[1.6fr_1.1fr_1fr] lg:items-center">
                      <div className="min-w-0">
                        <button type="button" onClick={() => setOpenId(trip.id)} className={cn("max-w-full rounded text-left text-base font-semibold break-words after:absolute after:inset-0", FOCUS)}><span className="sr-only">Open </span>{titleOf(trip)}</button>
                        <p className="text-[var(--cb-muted)]">{formatDays(trip.startDate, tripEnd(trip, pkg))}{trip.from && `, from ${trip.from}`}</p>
                      </div>
                      <div className="min-w-0">
                        <p className="font-medium">{taken} of {trip.seatsTotal} seats taken</p>
                        <span aria-hidden="true" className="mt-1.5 block h-1.5 max-w-52 overflow-hidden rounded-full bg-[var(--cb-line-2)]"><span className="block h-full rounded-full bg-[var(--cb-primary)]" style={{ width: `${(taken / trip.seatsTotal) * 100}%` }} /></span>
                        <p className="mt-1 text-[13px] text-[var(--cb-muted)]">{freeSeats(trip)} free</p>
                      </div>
                      <div className="flex min-w-0 flex-wrap items-center gap-2 lg:block lg:space-y-1.5">
                        <p className="font-medium max-lg:order-last">{trip.price ? `${formatINR(trip.price)} per person` : "Price on request"}</p>
                        <span className="flex flex-wrap gap-1.5"><StatusDot status={state.tone} label={state.label} />{banner?.departureId === trip.id && <StatusDot status="info" label="In the banner" />}</span>
                      </div>
                    </div>
                    <ChevronRight aria-hidden="true" className="size-5 shrink-0 text-[var(--cb-faint)]" />
                  </li>
                );
              })}
            </ul>
          )}
        </>
      )}

      <GroupTripSheet
        trip={adding?.trip ?? open}
        saved={adding ? null : open}
        nights={adding?.nights}
        draftKey={adding ? `new:${adding.from}` : (open?.id ?? "")}
        packages={packages}
        banner={banner}
        hidden={Boolean(booking)}
        onSaved={saved}
        onDeleted={(id) => { setData((rows) => rows?.filter((row) => row.id !== id) ?? []); setOpenId(null); refreshBanner(); }}
        onCopy={(trip) => setAdding({ trip: copyTrip(trip, crypto.randomUUID()), from: trip.id, nights: nightsBetween(trip.startDate, tripEnd(trip, packageOf(trip))) })}
        onBannerChanged={refreshBanner}
        onReload={reload}
        onOpenBooking={setBooking}
        onClose={() => { setAdding(null); setOpenId(null); }}
      />
      {/* Closing a booking goes back to the trip, with the seats counted again. */}
      <TripManagerSheet request={booking} packages={packages} onUpdated={setBooking} onClose={() => { setBooking(null); refresh(); }} />
    </section>
  );
}
