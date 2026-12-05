"use client";
import { ListSkeleton } from "@/components/ui/loading-skeletons";

import Image from "@/components/ui/loading-image";
import Link from "next/link";
import { useState } from "react";
import { ArrowUpRight, CalendarRange, ChevronDown, MapPin } from "lucide-react";
import { useLiveDepartures, type LiveDeparture } from "@/lib/data/live";
import { cn } from "@/lib/utils";

const day = (iso: string) => new Date(`${iso}T00:00:00`);
const dd = (iso: string) => day(iso).toLocaleDateString("en-IN", { day: "2-digit" });
const mon = (iso: string) => day(iso).toLocaleDateString("en-IN", { month: "short" }).toUpperCase();
const shortRange = (a: string, b: string) =>
  `${day(a).toLocaleDateString("en-IN", { day: "numeric", month: "short" })} – ${day(b).toLocaleDateString("en-IN", { day: "numeric", month: "short" })}`;

function seatsBadge(d: LiveDeparture) {
  if (d.status === "full" || d.seatsLeft === 0) return { label: "Sold out", cls: "bg-rose-500/15 text-rose-600 dark:text-rose-400" };
  if (d.status === "filling" || d.seatsLeft <= 10) return { label: `${d.seatsLeft}/${d.seatsTotal} left`, cls: "bg-amber-500/15 text-amber-700 dark:text-amber-300" };
  return { label: `${d.seatsLeft} open`, cls: "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300" };
}

/** Each departure the desk publishes, linking to its own event page. */
export function UpcomingList({ limit = 5, onNavigate, dark }: { limit?: number; onNavigate?: () => void; dark?: boolean }) {
  const { departures, hydrated } = useLiveDepartures();
  if (!hydrated) return <ListSkeleton count={2} label="Loading upcoming dates…" className="p-3" />;
  if (!departures.length) {
    return <p className={cn("px-3 py-3 text-xs leading-relaxed", dark ? "text-white/75" : "text-muted-foreground")}>New stranger trip dates are being planned. Ask us for your own dates.</p>;
  }
  return (
    <ul className="flex w-full min-w-0 flex-col gap-1.5">
      {departures.slice(0, limit).map((d) => {
        const seat = seatsBadge(d);
        return (
          <li key={d.id} className="w-full min-w-0">
            <Link
              href={`/upcoming/${d.id}`}
              onClick={onNavigate}
              className={cn(
                "group flex w-full min-w-0 items-center gap-3 overflow-hidden rounded-xl p-2 transition",
                dark ? "hover:bg-white/10" : "hover:bg-muted/70",
              )}
            >
              {/* Thumbnail + compact date pill */}
              <span className="relative size-12 shrink-0 overflow-hidden rounded-xl bg-muted">
                <Image src={d.pkg.image} alt="" fill sizes="48px" className="object-cover" />
                <span className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/25 to-transparent" />
                <span className="absolute inset-x-0 bottom-0.5 text-center leading-none text-white">
                  <span className="block font-display text-[0.75rem] font-extrabold">{dd(d.startDate)}</span>
                  <span className="block text-[0.48rem] font-bold tracking-[0.12em] opacity-90">{mon(d.startDate)}</span>
                </span>
              </span>

              {/* Clean truncated title + compact meta */}
              <span className="min-w-0 flex-1 overflow-hidden">
                <span className={cn("block truncate text-sm leading-snug font-bold", dark ? "text-white" : "text-foreground")}>
                  {d.title || d.pkg.title}
                </span>
                <span className="mt-1 flex min-w-0 items-center gap-1.5 text-[0.7rem]">
                  <span className={cn("truncate", dark ? "text-white/70" : "text-muted-foreground")}>
                    {shortRange(d.startDate, d.endDate)}
                    {d.from ? ` · ${d.from}` : ""}
                  </span>
                </span>
                <span className="mt-1 flex items-center gap-1.5">
                  <span className={cn("inline-flex rounded-full px-2 py-0.5 text-[0.62rem] font-extrabold", seat.cls)}>
                    {seat.label}
                  </span>
                  <span className={cn("inline-flex items-center gap-0.5 truncate text-[0.65rem] font-medium", dark ? "text-white/60" : "text-muted-foreground")}>
                    <MapPin className="size-2.5 shrink-0" /> {d.pkg.destination}
                  </span>
                </span>
              </span>

              <ArrowUpRight className={cn("size-4 shrink-0 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5", dark ? "text-sun" : "text-brand")} />
            </Link>
          </li>
        );
      })}
    </ul>
  );
}

/** Desktop navbar item: hover or focus opens the list of upcoming trips added from the travel desk. */
export function UpcomingMenu({ index, over, active }: { index: number; over: boolean; active: boolean }) {
  const [open, setOpen] = useState(false);
  const { departures, hydrated } = useLiveDepartures();
  const count = hydrated ? departures.length : 0;
  return (
    <div
      className="relative"
      onMouseEnter={() => setOpen(true)}
      onMouseLeave={() => setOpen(false)}
      onFocus={() => setOpen(true)}
      onBlur={(e) => { if (!e.currentTarget.contains(e.relatedTarget)) setOpen(false); }}
      onKeyDown={(e) => { if (e.key === "Escape") setOpen(false); }}
    >
      <Link
        href="/upcoming"
        aria-haspopup="true"
        aria-expanded={open}
        aria-current={active ? "page" : undefined}
        className={cn("flex flex-col items-center rounded-xl px-3.5 py-1.5 transition-colors xl:px-4", active ? "bg-secondary text-foreground" : over ? "text-white hover:bg-white/15" : "text-foreground/80 hover:bg-foreground/[.07] hover:text-foreground")}
      >
        <span className={cn("font-mono text-[0.58rem] font-extrabold tracking-[0.18em]", active ? "text-brand" : over ? "text-sun" : "text-foreground/60")}>{String(index).padStart(2, "0")}</span>
        <span className="flex items-center gap-1 text-[0.92rem] leading-tight font-bold">
          Upcoming
          {count > 0 && <span className="grid min-w-4 place-items-center rounded-full bg-sun px-1 text-[0.6rem] leading-4 font-extrabold text-sun-foreground">{count}</span>}
          <ChevronDown className={cn("size-3.5 transition-transform", open && "rotate-180")} />
        </span>
      </Link>
      {open && (
        <div className="absolute top-full left-1/2 z-50 w-[24rem] max-w-[calc(100vw-2rem)] -translate-x-1/2 pt-3">
          <div className="overflow-hidden rounded-2xl border bg-popover p-2.5 text-popover-foreground shadow-2xl">
            <div className="flex items-center justify-between px-2 pt-1 pb-2">
              <p className="flex items-center gap-1.5 text-[0.65rem] font-extrabold tracking-[0.18em] text-brand uppercase">
                <CalendarRange className="size-3.5" /> Stranger &amp; Group Drops
              </p>
              <span className="rounded-full bg-secondary px-2 py-0.5 text-[0.6rem] font-bold text-secondary-foreground">
                Limited seats
              </span>
            </div>
            <UpcomingList onNavigate={() => setOpen(false)} />
            <Link
              href="/upcoming"
              onClick={() => setOpen(false)}
              className="mt-2 flex items-center justify-between rounded-xl border-t px-2.5 pt-2.5 pb-1.5 text-xs font-bold text-brand transition hover:bg-muted/60"
            >
              <span>Explore all upcoming stranger trips &amp; rules</span>
              <ArrowUpRight className="size-4 shrink-0" />
            </Link>
          </div>
        </div>
      )}
    </div>
  );
}
