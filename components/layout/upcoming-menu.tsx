"use client";
import Link from "next/link";
import { useState } from "react";
import { ArrowUpRight, CalendarRange, ChevronDown } from "lucide-react";
import { useLiveDepartures, type LiveDeparture } from "@/lib/data/live";
import { cn } from "@/lib/utils";

const day = (iso: string) => new Date(`${iso}T00:00:00`);
const dd = (iso: string) => day(iso).toLocaleDateString("en-IN", { day: "2-digit" });
const mon = (iso: string) => day(iso).toLocaleDateString("en-IN", { month: "short" }).toUpperCase();

function seatsText(d: LiveDeparture) {
  if (d.status === "full" || d.seatsLeft === 0) return "Full";
  return `${d.seatsLeft} seat${d.seatsLeft === 1 ? "" : "s"} left`;
}

/** Each departure the desk publishes, linking to its own event page. */
export function UpcomingList({ limit = 5, onNavigate, dark }: { limit?: number; onNavigate?: () => void; dark?: boolean }) {
  const { departures, hydrated } = useLiveDepartures();
  if (!hydrated) return <p className={cn("px-3 py-3 text-xs", dark ? "text-white/70" : "text-muted-foreground")}>Loading dates…</p>;
  if (!departures.length) {
    return <p className={cn("px-3 py-3 text-xs leading-relaxed", dark ? "text-white/75" : "text-muted-foreground")}>New group dates are being planned. Ask us for your own dates.</p>;
  }
  return (
    <ul className="grid gap-1">
      {departures.slice(0, limit).map((d) => (
        <li key={d.id}>
          <Link
            href={`/upcoming/${d.id}`}
            onClick={onNavigate}
            className={cn("flex items-center gap-3 rounded-xl px-2.5 py-2 transition", dark ? "hover:bg-white/10" : "hover:bg-foreground/[.06]")}
          >
            <span className="grid size-11 shrink-0 place-items-center rounded-xl bg-primary/10 text-center text-brand">
              <span>
                <span className="block font-display text-base leading-none font-extrabold">{dd(d.startDate)}</span>
                <span className="text-[0.55rem] font-bold tracking-[0.16em]">{mon(d.startDate)}</span>
              </span>
            </span>
            <span className="min-w-0 flex-1">
              <span className={cn("block truncate text-sm font-bold", dark ? "text-white" : "text-foreground")}>{d.title || d.pkg.title}</span>
              <span className={cn("block truncate text-xs", dark ? "text-white/65" : "text-muted-foreground")}>
                {d.pkg.durationLabel}{d.from ? ` · from ${d.from}` : ""} · {seatsText(d)}
              </span>
            </span>
            <ArrowUpRight className={cn("size-4 shrink-0", dark ? "text-sun" : "text-brand")} />
          </Link>
        </li>
      ))}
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
        <div className="absolute top-full left-1/2 z-50 w-[22rem] -translate-x-1/2 pt-3">
          <div className="rounded-2xl border bg-popover p-2 text-popover-foreground shadow-xl">
            <p className="flex items-center gap-2 px-3 pt-2 pb-1.5 text-[0.65rem] font-extrabold tracking-[0.18em] text-brand uppercase">
              <CalendarRange className="size-3.5" /> Coming soon
            </p>
            <UpcomingList onNavigate={() => setOpen(false)} />
            <Link href="/upcoming" onClick={() => setOpen(false)} className="mt-1 flex items-center justify-between rounded-xl border-t px-3 py-2.5 text-sm font-bold text-brand hover:bg-foreground/[.05]">
              All upcoming trips <ArrowUpRight className="size-4" />
            </Link>
          </div>
        </div>
      )}
    </div>
  );
}
