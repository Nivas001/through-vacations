"use client";
import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import { ArrowRight, PlaneTakeoff, X } from "lucide-react";
import { liveNotices } from "@/lib/data/store";
import { useLiveAnnouncement, useLiveDepartures } from "@/lib/data/live";
import type { Notice } from "@/lib/types";
import { cn } from "@/lib/utils";

const DISMISS = "tv-ticker-dismissed";
const MONTHS = ["JAN", "FEB", "MAR", "APR", "MAY", "JUN", "JUL", "AUG", "SEP", "OCT", "NOV", "DEC"];

/** "2026-11-08" -> ["08", "NOV"] */
export function flapDate(iso: string): [string, string] | null {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso);
  return m ? [m[3], MONTHS[Number(m[2]) - 1] ?? ""] : null;
}

function Flaps({ text, className }: { text: string; className?: string }) {
  return (
    <span className={cn("flex gap-[2px]", className)} aria-hidden>
      {text.split("").map((c, i) => <span key={i} className="rounded-[4px] bg-[#1a2042] px-[5px] py-[3px] leading-none">{c}</span>)}
    </span>
  );
}

/**
 * Departures ticker above the navbar. Shows the notices switched on from the travel desk
 * (Settings > Departures ticker), one at a time, flipping to the next every few seconds.
 * Publishes its height as --banner-h so the header spacer and scroll offsets stay right.
 */
export function DeparturesTicker() {
  const announcement = useLiveAnnouncement();
  const { departures } = useLiveDepartures();
  const notices = useMemo<Notice[]>(() => {
    const liveEvents: Notice[] = departures.slice(0, 6).map((d) => ({
      id: `dep-${d.id}`,
      active: true,
      date: d.startDate,
      title: `Coming soon: ${d.title || d.pkg.title}`,
      detail: d.seatsLeft > 0 ? `${d.seatsLeft} seats open` : "Full",
      cta: "View event",
      href: `/upcoming/${d.id}`,
    }));
    if (liveEvents.length > 0) return liveEvents;
    return liveNotices(announcement);
  }, [announcement, departures]);
  const signature = notices.map((n) => n.id + n.title).join("|");
  const ref = useRef<HTMLDivElement>(null);
  const [dismissed, setDismissed] = useState<string | null>(null);
  const [i, setI] = useState(0);
  const [paused, setPaused] = useState(false);

  useEffect(() => {
    try {
      // Reading the dismissed state from sessionStorage on mount syncs with the browser.
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setDismissed(sessionStorage.getItem(DISMISS));
    } catch {}
  }, []);

  const show = notices.length > 0 && dismissed !== signature;

  useEffect(() => {
    if (!show || paused || notices.length < 2) return;
    const id = window.setInterval(() => setI((x) => (x + 1) % notices.length), 6000);
    return () => window.clearInterval(id);
  }, [show, paused, notices.length]);

  useEffect(() => {
    const root = document.documentElement;
    root.style.setProperty("--banner-h", `${show ? ref.current?.offsetHeight ?? 0 : 0}px`);
    return () => root.style.setProperty("--banner-h", "0px");
  }, [show, signature]);

  if (!show) return null;
  const n: Notice = notices[i % notices.length];
  const date = flapDate(n.date);
  const external = /^https?:/.test(n.href);

  return (
    <div
      ref={ref}
      role="region"
      aria-label="Trips and offers"
      aria-live="polite"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onFocus={() => setPaused(true)}
      onBlur={() => setPaused(false)}
      className="pointer-events-auto bg-[#0b0f22] font-mono text-[0.66rem] font-extrabold tracking-[0.05em] text-sun uppercase sm:text-[0.75rem] lg:text-[0.8rem]"
    >
      <div className="mx-auto flex h-8 max-w-7xl items-center gap-2 px-2.5 sm:h-9 sm:gap-3 sm:px-6 lg:h-11">
        <span className="hidden items-center gap-1.5 text-[0.68rem] text-[#9aa3c7] md:inline-flex"><PlaneTakeoff className="size-4" />Departures</span>
        <div key={n.id + i} className="board-row flex min-w-0 flex-1 items-center gap-2 sm:gap-3">
          {date && (
            <span className="flex shrink-0 gap-1">
              <span className="sr-only">{`${date[0]} ${date[1]}`}</span>
              <Flaps text={date[0]} />
              <Flaps text={date[1]} className="hidden sm:flex" />
              <span aria-hidden className="rounded-[4px] bg-[#1a2042] px-1 py-[2px] leading-none sm:hidden">{date[1]}</span>
            </span>
          )}
          <span className="truncate text-white">
            <span className="lg:hidden">{n.title === "18+ curated Domestic & International itineraries now live" ? "India & abroad" : n.title.replace(/^Coming soon: /i, "").replace(/ [–—-] Stranger Trip$/i, "")}</span>
            <span className="hidden lg:inline">{n.title}</span>
          </span>
          {n.detail && <span className="hidden shrink-0 rounded-[4px] bg-[#1a2042] px-2 py-[3px] leading-none text-[#7ee2a8] sm:inline">{n.detail}</span>}
        </div>
        {notices.length > 1 && (
          <button type="button" onClick={() => setI((x) => (x + 1) % notices.length)} className="hidden shrink-0 text-[0.68rem] text-[#9aa3c7] hover:text-white sm:block" aria-label={`Next notice (${(i % notices.length) + 1} of ${notices.length})`}>
            {(i % notices.length) + 1}/{notices.length}
          </button>
        )}
        {n.href && (
          external ? (
            <a href={n.href} target="_blank" rel="noreferrer" className="inline-flex h-6 shrink-0 items-center gap-1 rounded-md bg-sun px-2 text-[0.62rem] text-sun-foreground transition hover:bg-white sm:h-7 sm:px-2.5 sm:text-[0.68rem] lg:h-8 lg:px-3 lg:text-[0.72rem]">{n.cta || "Book now"} <ArrowRight className="size-3 sm:size-3.5" /></a>
          ) : (
            <Link href={n.href} className="inline-flex h-6 shrink-0 items-center gap-1 rounded-md bg-sun px-2 text-[0.62rem] text-sun-foreground transition hover:bg-white sm:h-7 sm:px-2.5 sm:text-[0.68rem] lg:h-8 lg:px-3 lg:text-[0.72rem]">{n.cta || "Book now"} <ArrowRight className="size-3 sm:size-3.5" /></Link>
          )
        )}
        <button
          type="button"
          aria-label="Hide these notices"
          onClick={() => { setDismissed(signature); try { sessionStorage.setItem(DISMISS, signature); } catch {} }}
          className="grid size-6 shrink-0 place-items-center rounded-full text-[#9aa3c7] transition hover:bg-white/10 hover:text-white lg:size-7"
        >
          <X className="size-3.5 lg:size-4" />
        </button>
      </div>
    </div>
  );
}
