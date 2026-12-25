"use client";

import { useId } from "react";
import { Plus, Trash2, Users } from "lucide-react";
import { toast } from "sonner";
import {
  BERTHS, blankJourney, blankLeg, blankPassenger, CLASSES, GENDERS, journeyLabel, journeysOf, PASSENGER_TYPES, placeName, QUOTAS, trainDuration, TRIPS, waitBefore,
  type Journey, type Leg, type Passenger, type TicketMode, type TicketVoucherDetails,
} from "@/lib/documents/ticket";
import { nightsBetween, plusDays } from "@/lib/travel/group-trips";
import { Notice, Pane } from "../../travel/booking/parts";
import { NumberField, SelectField, TextField } from "../fields";
import { PartyFields } from "../person";
import { putBack } from "../tour/parts";

type Trip = Pick<TicketVoucherDetails, "tripType" | "journeys" | "passengers" | "seating" | "adults" | "children" | "childAges" | "infants">;
type Set = (change: Partial<Trip> | ((trip: Trip) => Partial<Trip>)) => void;

const AIRLINES = ["IndiGo", "Air India", "Air India Express", "Akasa Air", "SpiceJet", "Alliance Air", "Star Air", "Emirates", "Etihad Airways", "Qatar Airways", "Singapore Airlines", "Scoot", "Malaysia Airlines", "AirAsia", "Batik Air", "Thai Airways", "SriLankan Airlines", "flydubai", "Air Arabia", "Oman Air", "Gulf Air", "Kuwait Airways", "Saudia", "Vietnam Airlines", "VietJet Air", "Cathay Pacific", "British Airways", "Lufthansa"];

/** A new leg from where the last one ended, with what usually stays the same. */
const nextLeg = (last?: Leg): Leg => ({ ...blankLeg(), ...(last && { carrier: last.carrier, travelClass: last.travelClass, quota: last.quota, baggage: last.baggage, cabinBag: last.cabinBag, meal: last.meal, from: last.to }) });

function LegFields({ leg, mode, ticket, onChange }: { leg: Leg; mode: TicketMode; ticket?: boolean; onChange: (patch: Partial<Leg>) => void }) {
  const airlines = useId();
  const flight = mode === "flight";
  const pickDate = (date: string) => {
    // The arrival moves with the departure, and stays the same number of days after it.
    const later = leg.date && leg.arriveDate ? Math.max(0, nightsBetween(leg.date, leg.arriveDate)) : 0;
    onChange({ date, arriveDate: date && plusDays(date, later) });
  };
  return (
    <div className="mt-4 grid gap-4 sm:grid-cols-6">
      <TextField label={flight ? "Airline" : "Train name"} className="sm:col-span-3" value={leg.carrier} maxLength={120} list={flight ? airlines : undefined} placeholder={flight ? "IndiGo" : "Pandian Express"} onChange={(carrier) => onChange({ carrier })} />
      {flight && <datalist id={airlines}>{AIRLINES.map((name) => <option key={name} value={name} />)}</datalist>}
      <TextField label={flight ? "Flight number" : "Train number"} className={ticket ? "sm:col-span-1" : "sm:col-span-3"} value={leg.number} maxLength={40} placeholder={flight ? "6E 123" : "12637"} onChange={(number) => onChange({ number: flight ? number.toUpperCase() : number })} />
      {ticket && <TextField label="PNR" className="sm:col-span-2" value={leg.pnr} maxLength={40} autoComplete="off" onChange={(pnr) => onChange({ pnr: pnr.toUpperCase() })} />}
      <TextField label={flight ? "From (airport)" : "Boarding station"} className="sm:col-span-3" value={leg.from} maxLength={160} placeholder={flight ? "Chennai (MAA)" : "Chennai Egmore (MS)"} onChange={(from) => onChange({ from })} />
      <TextField label={flight ? "To (airport)" : "Destination station"} className="sm:col-span-3" value={leg.to} maxLength={160} placeholder={flight ? "Dubai (DXB)" : "Madurai (MDU)"} onChange={(to) => onChange({ to })} />
      <div className="grid grid-cols-2 gap-4 sm:col-span-6 sm:grid-cols-4">
        <TextField label="Leaves on" type="date" value={leg.date} onChange={pickDate} />
        <TextField label="Leaves at" type="time" value={leg.time} onChange={(time) => onChange({ time })} />
        <TextField label="Arrives on" type="date" value={leg.arriveDate} min={leg.date || undefined} onChange={(arriveDate) => onChange({ arriveDate })} />
        <TextField label="Arrives at" type="time" value={leg.arriveTime} onChange={(arriveTime) => onChange({ arriveTime })} />
      </div>
      <SelectField label={flight ? "Cabin class" : "Class"} className="sm:col-span-2" value={leg.travelClass} blank="Choose" choices={flight ? CLASSES.flight : CLASSES.train.map(([, name]) => name)} onChange={(travelClass) => onChange({ travelClass })} />
      <TextField label={flight ? "Flying time" : "Travel time"} optional className="sm:col-span-2" value={leg.duration} maxLength={40} placeholder={flight ? "4 h 10 min" : trainDuration(leg) || "Worked out from the times"} onChange={(duration) => onChange({ duration })} />
      {flight ? (
        <>
          <TextField label="Meal" optional className="sm:col-span-2" value={leg.meal} maxLength={160} placeholder="Included, or buy on board" onChange={(meal) => onChange({ meal })} />
          <TextField label="Check-in baggage" className="sm:col-span-3" value={leg.baggage} maxLength={120} placeholder="15 kg for each person" onChange={(baggage) => onChange({ baggage })} />
          <TextField label="Cabin baggage" optional className="sm:col-span-3" value={leg.cabinBag} maxLength={120} placeholder="7 kg" onChange={(cabinBag) => onChange({ cabinBag })} />
        </>
      ) : <SelectField label="Quota" optional className="sm:col-span-2" value={leg.quota} blank="Choose" choices={QUOTAS} onChange={(quota) => onChange({ quota })} />}
    </div>
  );
}

const inWords = (minutes: number) => `${minutes >= 60 ? `${Math.floor(minutes / 60)} h ` : ""}${minutes % 60 ? `${minutes % 60} min` : ""}`.trim();

/** One way, there and back, or several journeys. Each can have more than one flight or train. */
export function JourneysStep({ mode, trip, set, ticket }: { mode: TicketMode; trip: Trip; set: Set; ticket?: boolean }) {
  const shown = journeysOf(trip);
  const change = (id: string, make: (journey: Journey) => Partial<Journey>) => set((t) => ({ journeys: t.journeys.map((j) => (j.id === id ? { ...j, ...make(j) } : j)) }));
  const setType = (tripType: Trip["tripType"]) => set((t) => {
    if (tripType === "One way" || t.journeys.length > 1) return { tripType };
    const [first] = t.journeys;
    const last = first.legs.at(-1);
    return { tripType, journeys: [first, { ...blankJourney(), legs: [{ ...nextLeg(last), to: tripType === "Round trip" ? first.legs[0].from : "" }] }] };
  });
  const removeJourney = (journey: Journey, at: number) => {
    set((t) => ({ journeys: t.journeys.filter((j) => j.id !== journey.id) }));
    toast("Journey deleted.", { action: { label: "Undo", onClick: () => set((t) => ({ journeys: putBack(t.journeys, at, journey) })) } });
  };
  const removeLeg = (journey: Journey, leg: Leg, at: number) => {
    change(journey.id, (j) => ({ legs: j.legs.filter((l) => l.id !== leg.id) }));
    toast(`${mode === "flight" ? "Flight" : "Train"} deleted.`, { action: { label: "Undo", onClick: () => change(journey.id, (j) => ({ legs: putBack(j.legs, at, leg) })) } });
  };
  return (
    <div className="space-y-5">
      <Pane title="Trip"><SelectField label="Type of trip" className="mt-4 sm:w-64" value={trip.tripType} choices={TRIPS} onChange={(type) => setType(type as Trip["tripType"])} /></Pane>
      {shown.map((journey, at) => {
        const label = journeyLabel(trip.tripType, at, shown.length);
        return (
          <Pane key={journey.id} title={label} aside={trip.tripType === "Multi-city" && shown.length > 1 && <button type="button" aria-label={`Delete ${label.toLowerCase()}`} onClick={() => removeJourney(journey, at)} className="cb-btn cb-btn-sm"><Trash2 className="size-3.5" /></button>}>
            {journey.legs.map((leg, i) => {
              const wait = waitBefore(journey.legs[i - 1], leg);
              const name = `${mode === "flight" ? "Flight" : "Train"} ${i + 1}`;
              return (
                <div key={leg.id} role="group" aria-label={`${label}, ${name.toLowerCase()}`} className={i ? "mt-6 border-t border-[var(--cb-line)] pt-5" : ""}>
                  {journey.legs.length > 1 && (
                    <div className="mt-3 flex items-center justify-between gap-3">
                      <h3 className="text-sm font-bold">{name}{i > 0 && <span className="font-normal text-[var(--cb-muted)]">{wait === null ? "" : wait > 0 ? `, after ${inWords(wait)} at ${placeName(leg.from) || "the change"}` : ", leaves before the last one arrives"}</span>}</h3>
                      <button type="button" aria-label={`Delete ${name.toLowerCase()}`} onClick={() => removeLeg(journey, leg, i)} className="cb-btn cb-btn-sm"><Trash2 className="size-3.5" /></button>
                    </div>
                  )}
                  <LegFields leg={leg} mode={mode} ticket={ticket} onChange={(patch) => change(journey.id, (j) => ({ legs: j.legs.map((l) => (l.id === leg.id ? { ...l, ...patch } : l)) }))} />
                </div>
              );
            })}
            <button type="button" disabled={journey.legs.length >= 8} onClick={() => change(journey.id, (j) => { const last = j.legs.at(-1); const day = last?.arriveDate || last?.date || ""; return { legs: [...j.legs, { ...nextLeg(last), date: day, arriveDate: day, pnr: last?.pnr ?? "" }] }; })} className="cb-btn cb-btn-sm mt-4"><Plus className="size-3.5" /> Add a connecting {mode}</button>
          </Pane>
        );
      })}
      {trip.tripType === "Multi-city" && <button type="button" disabled={trip.journeys.length >= 12} onClick={() => set((t) => ({ journeys: [...t.journeys, { ...blankJourney(), legs: [nextLeg(t.journeys.at(-1)?.legs.at(-1))] }] }))} className="cb-btn cb-btn-ink"><Plus className="size-4" /> Add another journey</button>}
    </div>
  );
}

export function PassengersPane({ mode, trip, set, ticket }: { mode: TicketMode; trip: Trip; set: Set; ticket?: boolean }) {
  const total = (trip.adults ?? 0) + (trip.children ?? 0) + (trip.infants ?? 0);
  const update = (id: string, patch: Partial<Passenger>) => set((t) => ({ passengers: t.passengers.map((p) => (p.id === id ? { ...p, ...patch } : p)) }));
  const remove = (passenger: Passenger, at: number) => {
    set((t) => ({ passengers: t.passengers.filter((p) => p.id !== passenger.id) }));
    toast(`${passenger.name || "Passenger"} removed.`, { action: { label: "Undo", onClick: () => set((t) => ({ passengers: putBack(t.passengers, at, passenger) })) } });
  };
  /** A row for everyone counted above who has none yet. */
  const fill = () => set((t) => ({
    passengers: [...t.passengers, ...([["Adult", t.adults], ["Child", t.children], ["Infant", t.infants]] as const).flatMap(([type, count]) => Array.from({ length: Math.min(100, Math.max(0, (count ?? 0) - t.passengers.filter((p) => p.type === type).length)) }, () => blankPassenger(type)))].slice(0, 100),
  }));
  return (
    <Pane title="Passengers">
      <PartyFields value={trip} onChange={set} />
      <h3 className="mt-5 text-sm font-bold">Names {!ticket && <span className="font-normal text-[var(--cb-muted)]">(optional until you book)</span>}</h3>
      <p className="mt-1 text-sm text-[var(--cb-muted)]">Type each name exactly as it is on the {mode === "flight" ? "passport or photo ID" : "photo ID"}.</p>
      <ul className="mt-3 space-y-3">
        {trip.passengers.map((p, i) => (
          <li key={p.id} aria-label={`Passenger ${i + 1}`} className="rounded-2xl border border-[var(--cb-line)] p-4">
            <div className="grid gap-4 sm:grid-cols-6">
              <TextField label={`Passenger ${i + 1}, full name`} className="sm:col-span-3" value={p.name} maxLength={160} onChange={(name) => update(p.id, { name })} />
              <SelectField label="Type" className="sm:col-span-1" value={p.type} choices={PASSENGER_TYPES} onChange={(type) => update(p.id, { type: type as Passenger["type"] })} />
              <NumberField label="Age" className="sm:col-span-1" value={p.age} onChange={(age) => update(p.id, { age: age === null ? null : Math.min(120, age) })} />
              <SelectField label="Gender" className="sm:col-span-1" value={p.gender} blank="Choose" choices={GENDERS} onChange={(gender) => update(p.id, { gender: gender as Passenger["gender"] })} />
              {mode === "train" && <SelectField label="Berth they prefer" optional className="sm:col-span-2" value={p.berth} blank="No preference" choices={BERTHS} onChange={(berth) => update(p.id, { berth: berth as Passenger["berth"] })} />}
              {ticket && <TextField label={mode === "flight" ? "Seat" : "Coach and berth"} optional className="sm:col-span-2" value={p.seat} maxLength={120} placeholder={mode === "flight" ? "12A" : "S4, 23 or WL 12"} onChange={(seat) => update(p.id, { seat })} />}
              {ticket && <TextField label="Ticket number" optional className="sm:col-span-2" value={p.ticket} maxLength={80} onChange={(number) => update(p.id, { ticket: number })} />}
            </div>
            <button type="button" onClick={() => remove(p, i)} className="cb-btn cb-btn-sm mt-3"><Trash2 className="size-3.5" /> Remove<span className="sr-only"> passenger {i + 1}</span></button>
          </li>
        ))}
      </ul>
      <div className="mt-3 flex flex-wrap gap-2">
        {trip.passengers.length < total && <button type="button" onClick={fill} className="cb-btn cb-btn-ink cb-btn-sm"><Users className="size-3.5" /> {trip.passengers.length ? "Add the missing rows" : `Add ${total === 1 ? "a row" : `${total} rows`}`}</button>}
        <button type="button" disabled={trip.passengers.length >= 100} onClick={() => set((t) => ({ passengers: [...t.passengers, blankPassenger()] }))} className="cb-btn cb-btn-sm"><Plus className="size-3.5" /> Add passenger</button>
      </div>
      {trip.passengers.length > total && <Notice tone="warn" className="mt-3">There are {trip.passengers.length} rows but {total === 1 ? "1 passenger is" : `${total} passengers are`} counted above.</Notice>}
      <TextField label={mode === "flight" ? "Seats they would like" : "Berths they would like"} optional className="mt-5" value={trip.seating} maxLength={300} placeholder={mode === "flight" ? "Window seats, together" : "Lower berths, in the same coach"} onChange={(seating) => set({ seating })} />
    </Pane>
  );
}
