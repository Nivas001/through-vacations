"use client";

import { CalendarPlus, Plus, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { dayDate } from "@/lib/documents/tour";
import { blankTransportDay, tripDays, TRIP_TYPES, VEHICLE_TYPES, type TransportDay } from "@/lib/documents/transport";
import { formatDay } from "@/lib/travel/dates";
import { Pane } from "../../travel/booking/parts";
import { AreaField, Lines, NumberField, SelectField, TextField } from "../fields";
import { isBadMapLink, mapHelp } from "../photos";
import { change, putBack } from "../tour/parts";

type Trip = {
  tripName: string; tripType: "" | (typeof TRIP_TYPES)[number]; pickup: string; pickupMap: string; drop: string; via: string[];
  startDate: string; startTime: string; endDate: string; days?: number | null; passengers: number | null; luggage: string; schedule: TransportDay[];
};
type Props = { trip: Trip; set: (change: Partial<Trip> | ((trip: Trip) => Partial<Trip>)) => void };

/** Where, when and who. A quotation can also be priced from a number of days, before the dates are fixed. */
export function TripPane({ trip, set, voucher }: Props & { voucher?: boolean }) {
  const bad = isBadMapLink(trip.pickupMap);
  const wrong = Boolean(trip.startDate && trip.endDate && trip.endDate < trip.startDate);
  const dated = Boolean(trip.startDate && trip.endDate);
  const days = tripDays({ ...trip, days: trip.days ?? null });
  return (
    <>
      <Pane title="Trip">
        <div className="mt-4 grid gap-4 sm:grid-cols-6">
          <TextField label="Trip name" optional className="sm:col-span-4" value={trip.tripName} maxLength={200} placeholder={trip.pickup && trip.drop ? `${trip.pickup} to ${trip.drop}` : "Ooty weekend trip"} onChange={(tripName) => set({ tripName })} />
          <SelectField label="Trip type" className="sm:col-span-2" value={trip.tripType} blank="Not shown" choices={TRIP_TYPES} onChange={(tripType) => set({ tripType: tripType as Trip["tripType"] })} />
          <TextField label={voucher ? "Pickup address" : "Pickup place"} className="sm:col-span-3" value={trip.pickup} maxLength={300} placeholder="Puducherry" onChange={(pickup) => set({ pickup })} />
          <TextField label={trip.tripType === "Round trip" ? "Going to" : voucher ? "Drop address" : "Drop place"} className="sm:col-span-3" value={trip.drop} maxLength={300} placeholder="Ooty" onChange={(drop) => set({ drop })} />
          <div className="sm:col-span-6">
            <TextField label="Google Maps link for the pickup" optional type="url" value={trip.pickupMap} maxLength={1000} placeholder="https://maps.app.goo.gl/…" aria-invalid={bad} onChange={(pickupMap) => set({ pickupMap })} />
            {mapHelp(bad)}
          </div>
          <TextField label="Pickup date" type="date" className="sm:col-span-2" value={trip.startDate} onChange={(startDate) => set({ startDate })} />
          <TextField label="Pickup time" className="sm:col-span-2" value={trip.startTime} maxLength={40} placeholder="5:30 am" onChange={(startTime) => set({ startTime })} />
          <TextField label="Return or last date" optional type="date" className="sm:col-span-2" value={trip.endDate} min={trip.startDate} aria-invalid={wrong} onChange={(endDate) => set({ endDate })} />
          {trip.days !== undefined && !dated && <NumberField label="Number of days" className="sm:col-span-2" value={trip.days} onChange={(n) => set({ days: n })} />}
          <NumberField label="Passengers" className="sm:col-span-2" value={trip.passengers} onChange={(passengers) => set({ passengers })} />
          <TextField label="Luggage" optional className="sm:col-span-2" value={trip.luggage} maxLength={300} placeholder="8 medium bags" onChange={(luggage) => set({ luggage })} />
        </div>
        <p className={`mt-3 text-sm ${wrong ? "font-medium text-[var(--cb-down)]" : "text-[var(--cb-muted)]"}`}>{wrong ? "The return date is before the pickup date." : `${days} ${days === 1 ? "day" : "days"}${dated ? ", counting the first and the last" : ""}.`}</p>
      </Pane>
      <Pane title="Places on the way">
        <div className="mt-4"><Lines label="Places on the way" lines={trip.via} onChange={(via) => set({ via: via.slice(0, 40) })} addLabel="Add place" placeholder="Villupuram" /></div>
      </Pane>
    </>
  );
}

export function SchedulePane({ trip, set }: Props) {
  const days = Math.min(120, tripDays({ ...trip, days: trip.days ?? null }));
  const missing = days - trip.schedule.length;
  function remove(day: TransportDay, at: number) {
    set((t) => ({ schedule: t.schedule.filter((d) => d.id !== day.id) }));
    toast(`Day ${at + 1} deleted.`, { action: { label: "Undo", onClick: () => set((t) => ({ schedule: putBack(t.schedule, at, day) })) } });
  }
  return (
    <Pane title="Day-by-day schedule">
      <p className="mt-1 text-sm text-[var(--cb-muted)]">Optional. Add the sightseeing stops for each day, one on each line.</p>
      <div className="mt-4 space-y-4">
        {trip.schedule.map((day, i) => {
          const update = (patch: Partial<TransportDay>) => set((t) => ({ schedule: change(t.schedule, day.id, patch) }));
          const date = dayDate(trip, i);
          return (
            <div key={day.id} role="group" aria-label={`Day ${i + 1}`} className="rounded-2xl border border-[var(--cb-line)] p-4">
              <div className="flex items-center justify-between gap-2">
                <h3 className="text-sm font-bold">Day {i + 1}{date && <span className="ml-2 text-[13px] font-normal text-[var(--cb-muted)]">{formatDay(date)}</span>}</h3>
                <button type="button" aria-label={`Delete day ${i + 1}`} onClick={() => remove(day, i)} className="cb-btn cb-btn-sm"><Trash2 className="size-3.5" /></button>
              </div>
              <div className="mt-3 grid gap-4">
                <TextField label="Title" optional value={day.title} maxLength={200} placeholder="Puducherry to Ooty" onChange={(title) => update({ title })} />
                <AreaField label="Plan and stops, one on each line" optional value={day.plan} maxLength={6000} rows={4} placeholder={"Breakfast stop at Villupuram\nReach Ooty by evening"} onChange={(plan) => update({ plan })} />
              </div>
            </div>
          );
        })}
      </div>
      <div className="mt-4 flex flex-wrap gap-2">
        {missing > 1 && <button type="button" onClick={() => set((t) => ({ schedule: [...t.schedule, ...Array.from({ length: missing }, blankTransportDay)] }))} className="cb-btn"><CalendarPlus className="size-4" /> Add all {trip.schedule.length ? `${missing} other` : missing} days</button>}
        <button type="button" disabled={trip.schedule.length >= 120} onClick={() => set((t) => ({ schedule: [...t.schedule, blankTransportDay()] }))} className="cb-btn"><Plus className="size-4" /> Add day</button>
      </div>
    </Pane>
  );
}

const OTHER = "other";
type Kind = { type: string; model: string; seats: number | null; ac: "" | "AC" | "Non-AC" };
/** What kind of vehicle it is. Anything not in the list can be typed. */
export function VehicleKindFields({ value, onChange }: { value: Kind; onChange: (patch: Partial<Kind>) => void }) {
  const own = Boolean(value.type) && !(VEHICLE_TYPES as readonly string[]).includes(value.type);
  return (
    <>
      <SelectField label="Vehicle" value={own ? OTHER : value.type} blank="Choose" choices={[...VEHICLE_TYPES, [OTHER, "Something else"]]} onChange={(type) => onChange({ type: type === OTHER ? "Other vehicle" : type })} />
      {own && <TextField label="Your own vehicle type" value={value.type} maxLength={80} onChange={(type) => onChange({ type: type || "Other vehicle" })} />}
      <TextField label="Model" optional value={value.model} maxLength={120} placeholder="Swift Dzire" onChange={(model) => onChange({ model })} />
      <NumberField label="Seats" value={value.seats} onChange={(seats) => onChange({ seats })} />
      <SelectField label="AC" value={value.ac} blank="Not shown" choices={["AC", "Non-AC"]} onChange={(ac) => onChange({ ac: ac as Kind["ac"] })} />
    </>
  );
}
