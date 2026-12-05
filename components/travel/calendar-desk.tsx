"use client";
import { PageSkeleton } from "@/components/ui/loading-skeletons";

import { useMemo, useState } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useTravelFeed } from "./use-travel-feed";
import { requestStatusLabels, type PublishedDeparture, type TravelRequest } from "@/lib/travel/types";
import { cn } from "@/lib/utils";

type CalendarItem = {
  id: string;
  date: string;
  title: string;
  sub: string;
  tone: string;
};

export function CalendarDesk() {
  const { data: schedule, error: scheduleError, refresh: refreshSchedule } = useTravelFeed<PublishedDeparture[]>("schedule");
  const { data: reqFeed, error: requestsError, refresh: refreshRequests } = useTravelFeed<{ requests: TravelRequest[]; hasMore: boolean }>("requests?offset=0");
  const [cursor, setCursor] = useState(() => {
    const d = new Date();
    return new Date(d.getFullYear(), d.getMonth(), 1);
  });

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
        tone: "bg-sun/25 text-foreground border-sun/60",
      });
    }

    for (const r of reqFeed?.requests ?? []) {
      if (r.kind !== "booking" || r.row.status === "cancelled") continue;
      add({
        id: `req-${r.row.reference}`,
        date: r.row.startDate,
        title: `${r.row.packageTitle} (${r.row.lead.name.split(" ")[0]})`,
        sub: `${requestStatusLabels[r.row.status]} · ${r.row.adults + r.row.children} pax`,
        tone: r.row.status === "held"
          ? "bg-amber-500/15 text-amber-900 dark:text-amber-200 border-amber-500/35"
          : "bg-primary/10 text-brand border-primary/25",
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
  if (loadError && (!schedule || !reqFeed)) return <div role="alert" className="space-y-3 rounded-2xl border p-6"><p>{loadError}</p><Button onClick={() => { refreshSchedule(); refreshRequests(); }}>Try again</Button></div>;
  if (!schedule || !reqFeed) return <PageSkeleton variant="calendar" contained />;

  return (
    <section className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <Button variant="outline" size="icon-sm" onClick={() => setCursor(new Date(year, month - 1, 1))} aria-label="Previous month">
            <ChevronLeft className="size-4" />
          </Button>
          <h2 className="min-w-44 text-center font-display text-2xl font-extrabold">{monthLabel}</h2>
          <Button variant="outline" size="icon-sm" onClick={() => setCursor(new Date(year, month + 1, 1))} aria-label="Next month">
            <ChevronRight className="size-4" />
          </Button>
        </div>
        <div className="flex flex-wrap items-center gap-3 text-xs">
          <span className="inline-flex items-center gap-1.5"><span className="size-3 rounded bg-sun/60" /> Upcoming Event</span>
          <span className="inline-flex items-center gap-1.5"><span className="size-3 rounded bg-amber-500/40" /> Seat Hold</span>
          <span className="inline-flex items-center gap-1.5"><span className="size-3 rounded bg-primary/30" /> Tour Booking</span>
        </div>
      </div>

      <div className="overflow-x-auto">
        <div className="min-w-[680px] rounded-2xl border bg-card">
          <div className="grid grid-cols-7 border-b text-center text-xs font-bold uppercase text-muted-foreground">
            {["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].map((w) => (
              <div key={w} className="py-2.5">{w}</div>
            ))}
          </div>
          <div className="grid grid-cols-7 divide-x divide-y">
            {cells.map((c, idx) => {
              const items = c.iso ? (itemsByDate.get(c.iso) ?? []) : [];
              return (
                <div key={idx} className={cn("min-h-28 p-2", !c.day && "bg-muted/30")}>
                  {c.day && <p className="text-xs font-bold text-muted-foreground">{c.day}</p>}
                  <ul className="mt-1 space-y-1">
                    {items.map((item) => (
                      <li key={item.id} className={cn("rounded-lg border px-2 py-1 text-[0.68rem] leading-tight", item.tone)}>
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
    </section>
  );
}
