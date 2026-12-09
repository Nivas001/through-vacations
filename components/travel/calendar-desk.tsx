"use client";

import { useMemo, useState } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { PageSkeleton } from "@/components/ui/loading-skeletons";
import { indiaDate, requestStatusLabels, type PublishedDeparture, type TravelRequest } from "@/lib/travel/types";
import { cn } from "@/lib/utils";
import { Land, RiseTitle, StatusDot } from "./corbel/primitives";
import { useTravelFeed } from "./use-travel-feed";

type CalendarItem = {
  id: string;
  date: string;
  title: string;
  sub: string;
  kind: "event" | "hold" | "booking";
};

export function CalendarDesk() {
  const { data: schedule, error: scheduleError, refresh: refreshSchedule } = useTravelFeed<PublishedDeparture[]>("schedule");
  const { data: reqFeed, error: requestsError, refresh: refreshRequests } = useTravelFeed<{ requests: TravelRequest[]; hasMore: boolean }>("requests?offset=0");
  const [cursor, setCursor] = useState(() => {
    const d = new Date();
    return new Date(d.getFullYear(), d.getMonth(), 1);
  });

  const today = indiaDate();
  const year = cursor.getFullYear();
  const month = cursor.getMonth();
  const monthLabel = cursor.toLocaleDateString("en-IN", { month: "long", year: "numeric" });

  const itemsByDate = useMemo(() => {
    const map = new Map<string, CalendarItem[]>();
    const add = (item: CalendarItem) => {
      map.set(item.date, [...(map.get(item.date) ?? []), item]);
    };

    for (const d of schedule ?? []) {
      const left = Math.max(0, d.seatsTotal - d.seatsBooked - d.websiteSeats);
      add({
        id: `dep-${d.id}`,
        date: d.startDate,
        title: d.title || d.packageSlug,
        sub: `Event · ${left}/${d.seatsTotal} open`,
        kind: "event",
      });
    }

    for (const r of reqFeed?.requests ?? []) {
      if (r.kind !== "booking" || r.row.status === "cancelled") continue;
      add({
        id: `req-${r.row.reference}`,
        date: r.row.startDate,
        title: `${r.row.packageTitle} (${r.row.lead.name.split(" ")[0]})`,
        sub: `${requestStatusLabels[r.row.status]} · ${r.row.adults + r.row.children} pax`,
        kind: r.row.status === "held" ? "hold" : "booking",
      });
    }
    return map;
  }, [schedule, reqFeed]);

  const firstWeekday = new Date(year, month, 1).getDay();
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const cells: Array<{ day: number | null; iso?: string }> = [];
  for (let i = 0; i < firstWeekday; i++) cells.push({ day: null });
  for (let d = 1; d <= daysInMonth; d++) {
    const iso = `${year}-${String(month + 1).padStart(2, "0")}-${String(d).padStart(2, "0")}`;
    cells.push({ day: d, iso });
  }

  const loadError = scheduleError || requestsError;
  if (loadError && (!schedule || !reqFeed)) {
    return (
      <div role="alert" className="cb-pane space-y-3 p-6">
        <p className="text-sm">{loadError}</p>
        <Button onClick={() => { refreshSchedule(); refreshRequests(); }}>Try again</Button>
      </div>
    );
  }
  if (!schedule || !reqFeed) return <PageSkeleton variant="calendar" contained />;

  return (
    <section className="space-y-6">
      <RiseTitle
        title={monthLabel}
        subtitle="Unified monthly view of Upcoming Stranger Trips, active seat holds, and confirmed bookings."
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => {
                const now = new Date();
                setCursor(new Date(now.getFullYear(), now.getMonth(), 1));
              }}
              className="cb-btn cb-btn-sm"
            >
              Today
            </button>
            <div className="inline-flex items-center gap-1 rounded-full bg-[var(--cb-well)] p-1">
              <button
                type="button"
                onClick={() => setCursor(new Date(year, month - 1, 1))}
                aria-label="Previous month"
                className="grid size-7 place-items-center rounded-full text-[var(--cb-text)] transition hover:bg-[var(--cb-glass-3)]"
              >
                <ChevronLeft className="size-4" />
              </button>
              <button
                type="button"
                onClick={() => setCursor(new Date(year, month + 1, 1))}
                aria-label="Next month"
                className="grid size-7 place-items-center rounded-full text-[var(--cb-text)] transition hover:bg-[var(--cb-glass-3)]"
              >
                <ChevronRight className="size-4" />
              </button>
            </div>
          </div>
        }
      />

      <Land delay={0.05} className="flex flex-wrap items-center gap-2">
        <StatusDot status="info" label="Upcoming Event" />
        <StatusDot status="warn" label="Seat Hold" />
        <StatusDot status="success" label="Tour Booking" />
      </Land>

      <Land delay={0.1}>
        <div className="cb-pane overflow-x-auto">
          <div className="min-w-[680px]">
            <div className="grid grid-cols-7 border-b border-[var(--cb-line)] bg-[var(--cb-well)] text-center text-[11px] font-bold uppercase tracking-wider text-[var(--cb-muted)]">
              {["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].map((w) => (
                <div key={w} className="py-3">{w}</div>
              ))}
            </div>
            <div className="grid grid-cols-7 divide-x divide-y divide-[var(--cb-line)]">
              {cells.map((c, idx) => {
                const items = c.iso ? (itemsByDate.get(c.iso) ?? []) : [];
                const isToday = c.iso === today;
                return (
                  <div
                    key={idx}
                    className={cn(
                      "min-h-28 p-2.5 transition-colors",
                      !c.day && "bg-[var(--cb-well)]/40",
                      isToday && "bg-[var(--cb-primary-soft)]/50",
                    )}
                  >
                    {c.day && (
                      <span
                        className={cn(
                          "inline-flex size-6 items-center justify-center rounded-full text-xs font-bold",
                          isToday
                            ? "bg-[var(--cb-pill)] text-[var(--cb-on-pill)]"
                            : "text-[var(--cb-muted)]",
                        )}
                      >
                        {c.day}
                      </span>
                    )}
                    <ul className="mt-1.5 space-y-1">
                      {items.map((item) => (
                        <li
                          key={item.id}
                          className={cn(
                            "rounded-xl px-2 py-1 text-[0.68rem] leading-tight",
                            item.kind === "event"
                              ? "bg-[var(--cb-primary-soft)] text-[var(--cb-primary-ink)]"
                              : item.kind === "hold"
                                ? "bg-[var(--cb-warn-soft)] text-[var(--cb-warn)]"
                                : "bg-[var(--cb-up-soft)] text-[var(--cb-up)]",
                          )}
                        >
                          <p className="truncate font-bold">{item.title}</p>
                          <p className="truncate opacity-80">{item.sub}</p>
                        </li>
                      ))}
                    </ul>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </Land>
    </section>
  );
}
