"use client";

import { formatDay } from "@/lib/travel/dates";
import { plusDays } from "@/lib/travel/group-trips";
import { blankDay, tourEnd, tourNights } from "@/lib/documents/tour";
import { Pane } from "../../travel/booking/parts";
import { TextField } from "../fields";
import { PartyFields, PersonPane } from "../person";
import type { StepProps } from "./parts";

export function CustomerStep({ tour, set, settings, ask }: StepProps) {
  const nights = tourNights(tour);

  /** The number of days follows the dates. A day with something written on it is never dropped without asking. */
  function setDayCount(count: number) {
    if (count < 1 || count > 120) return;
    if (count >= tour.days.length) {
      set((t) => ({ days: [...t.days, ...Array.from({ length: count - t.days.length }, blankDay)] }));
      return;
    }
    const cut = () => set((t) => ({ days: t.days.slice(0, count) }));
    const written = tour.days.slice(count).filter((d) => d.title || d.activities).length;
    if (!written) return cut();
    ask({
      title: "Make the trip shorter?",
      text: `This removes ${written === 1 ? "a day" : `${written} days`} you have already written.`,
      confirm: "Remove and shorten",
      run: cut,
    });
  }

  return (
    <div className="space-y-5">
      <PersonPane value={tour} settings={settings} onChange={set}>
        <TextField label="Valid until" type="date" value={tour.validUntil} onChange={(validUntil) => set({ validUntil })} />
      </PersonPane>

      <Pane title="Trip">
        <div className="mt-4 grid gap-4 sm:grid-cols-2">
          <TextField label="Destination or country" value={tour.destination} maxLength={200} placeholder="Kerala, India" onChange={(destination) => set({ destination })} />
          <TextField label="Trip title" optional value={tour.title} maxLength={160} placeholder={tour.destination ? `${tour.destination} tour` : "Kerala hills and backwaters"} onChange={(title) => set({ title })} />
          <TextField label="Trip starts" type="date" value={tour.startDate} onChange={(startDate) => set({ startDate })} />
          <TextField
            label="Trip ends" type="date" value={tourEnd(tour)} min={tour.startDate} max={tour.startDate && plusDays(tour.startDate, 119)} disabled={!tour.startDate}
            onChange={(end) => { if (end && end >= tour.startDate) setDayCount(Math.round((Date.parse(end) - Date.parse(tour.startDate)) / 86_400_000) + 1); }}
          />
        </div>
        <p className="mt-3 text-sm text-[var(--cb-muted)]">
          {nights} {nights === 1 ? "night" : "nights"}, {tour.days.length} {tour.days.length === 1 ? "day" : "days"}
          {tour.startDate ? `, ${formatDay(tour.startDate)} to ${formatDay(tourEnd(tour))}.` : ". Choose the start date to put a date on each day."}
        </p>
        <PartyFields value={tour} onChange={set} />
      </Pane>
    </div>
  );
}
