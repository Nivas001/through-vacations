"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { BedDouble, CalendarDays, Car, Check, CheckCircle2, Clock, Compass, Download, Hotel, Info, Loader2, Luggage, MapPin, MessageCircle, Moon, Phone, Plane, Star, Ticket, TrainFront, UtensilsCrossed, Users, Wallet, X } from "lucide-react";
import { isCoverName } from "@/lib/documents/cover";
import { whatsappNumberIn } from "@/lib/documents/contact";
import type { ActivityQuotation, HotelQuotation, TicketQuotation, TourQuotation, TourStay, TransportQuotation } from "@/lib/documents/contents";
import { coverOf, offersOf, titleOf, type Acceptance, type Offer, type PageState, type SharedQuotation } from "@/lib/documents/offers";
import { COMPANY, formatINR, siteDefaults } from "@/lib/site";
import { formatDay, formatDayTime } from "@/lib/travel/dates";
import { cn } from "@/lib/utils";
import { AcceptForm, AskForm } from "./answer-forms";
import { BTN, Bullets, CARD, FOCUS, Fact, Section } from "./parts";

const plural = (n: number, one: string, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;

/** What to say at the top when the quotation can't be accepted, or already was. */
function StateNotice({ state, accepted, consultant, checks }: { state: PageState; accepted: Acceptance | null; consultant: string; /** What is checked before they pay. */ checks: string }) {
  if (state === "open") return null;
  const who = consultant || "Your consultant";
  const good = state === "accepted" || state === "booked";
  const [title, text] = {
    accepted: ["You accepted this quotation", accepted ? `${accepted.name} chose ${accepted.optionName} for ${formatINR(accepted.price)} on ${formatDayTime(accepted.at)}. ${who} will check the ${checks} and tell you how to pay.` : `${who} will check the ${checks} and tell you how to pay.`],
    booked: ["Your trip is being booked", `${who} is arranging everything and will send you the confirmation.`],
    changing: ["We are updating this quotation", `You can still read it, but the plan or price may change. ${who} will send you the new one.`],
    expired: ["This price has expired", "Rooms and prices change often. Ask us, and we will check today's price for you."],
    closed: ["This quotation is closed", "Message us if you would like a new one."],
  }[state];
  return (
    <div role="status" className={cn("mt-4 flex gap-3 rounded-2xl p-4 text-[15px]", good ? "bg-[#E4F4EA] text-[#0F4A2C]" : "bg-[#FBF0D6] text-[#5A4210]")}>
      {good ? <CheckCircle2 aria-hidden className="mt-0.5 size-5 shrink-0" /> : <Info aria-hidden className="mt-0.5 size-5 shrink-0" />}
      <div><p className="font-bold">{title}</p><p className="mt-0.5 leading-relaxed">{text}</p></div>
    </div>
  );
}

const PhotoRow = ({ photos, of }: { photos?: string[]; of: string }) => Boolean(photos?.length) && (
  <div className="-mx-1 mb-3 flex snap-x gap-2 overflow-x-auto px-1 pb-1">
    {/* eslint-disable-next-line @next/next/no-img-element */}
    {photos!.map((src, i) => <img key={src} src={src} alt={`${of}, photo ${i + 1}`} loading="lazy" className={cn("h-40 snap-start rounded-xl object-cover sm:h-48", photos!.length === 1 ? "w-full" : "w-[78%] shrink-0 sm:w-[48%]")} />)}
  </div>
);

function StayCard({ stay }: { stay: Omit<TourStay, "hotel"> & { hotel: string; address?: string } }) {
  const room = [stay.rooms && `${stay.rooms} ×`, stay.room, !stay.room && stay.rooms && (stay.rooms === 1 ? "room" : "rooms")].filter(Boolean).join(" ");
  return (
    <div className="border-t border-[#E3E6EF] pt-4 first:border-0 first:pt-0">
      <PhotoRow photos={stay.photos} of={stay.hotel} />
      <div className="flex flex-wrap items-start justify-between gap-x-4 gap-y-1">
        <div>
          <h4 className="font-display text-lg leading-snug font-bold">{stay.hotel}</h4>
          <p className="flex flex-wrap items-center gap-x-2 text-sm text-[#5B6275]">
            {typeof stay.category === "number" && <span className="flex items-center gap-0.5"><span className="sr-only">{stay.category} star</span>{Array.from({ length: stay.category }, (_, i) => <Star key={i} aria-hidden className="size-3.5 fill-[#C79A3B] text-[#C79A3B]" />)}</span>}
            {stay.category === "Resort" && <span>Resort</span>}
            {stay.location && <span>{stay.location}</span>}
          </p>
          {stay.address && <p className="mt-0.5 text-sm text-[#5B6275]">{stay.address}</p>}
        </div>
        {stay.mapUrl && <a href={stay.mapUrl} target="_blank" rel="noopener noreferrer" className={cn("-my-1 inline-flex min-h-11 items-center gap-1 text-sm font-semibold text-[#1E4BE6] underline underline-offset-4", FOCUS)}><MapPin className="size-4" /> Open map<span className="sr-only"> for {stay.hotel}</span></a>}
      </div>
      <dl className="mt-3 grid grid-cols-2 gap-x-4 gap-y-3 sm:grid-cols-3">
        <Fact icon={CalendarDays} label="Check-in" value={formatDay(stay.checkIn)} />
        <Fact icon={CalendarDays} label="Check-out" value={formatDay(stay.checkOut)} />
        <Fact icon={Moon} label="Stay" value={[stay.nights && plural(stay.nights, "night"), stay.days].filter(Boolean).join(", ")} />
        <Fact icon={BedDouble} label="Room" value={[room, stay.sharing && `${stay.sharing.toLowerCase()} sharing`].filter(Boolean).join(", ")} />
        <Fact icon={UtensilsCrossed} label="Meals" value={stay.mealPlan} />
        <Fact icon={Users} label="Also included" value={stay.extras?.join(", ")} />
      </dl>
      {stay.description && <p className="mt-3 text-[15px] leading-relaxed text-[#5B6275]">{stay.description}</p>}
      {stay.remarks && <p className="mt-2 text-[15px] leading-relaxed text-[#5B6275]">{stay.remarks}</p>}
    </div>
  );
}

const Price = ({ offer, note }: { offer: Offer; note?: string }) => (
  <div>
    {offer.price ? <p className="font-display text-3xl font-bold tabular-nums">{formatINR(offer.price)}</p> : <p className="font-display text-xl font-bold">Ask us for the price</p>}
    {offer.price && note && <p className="text-sm text-[#5B6275]">{note}</p>}
    {offer.payments.length > 0 && (
      <ul className="mt-3 divide-y divide-[#E3E6EF] text-[15px]">
        {offer.payments.map((p) => <li key={p.label} className="flex justify-between gap-4 py-2"><span>{p.label}{p.due && <span className="block text-sm text-[#5B6275]">by {formatDay(p.due)}</span>}</span><span className="font-bold tabular-nums">{formatINR(p.amount)}</span></li>)}
      </ul>
    )}
  </div>
);

function TourOptions({ q, offers, chosen, onChoose, fixed }: { q: TourQuotation; offers: Offer[]; chosen: number | null; onChoose: (i: number) => void; fixed: boolean }) {
  const several = offers.length > 1;
  return (
    <Section id="options" icon={Hotel} title={several ? "Choose your hotels" : "Your hotels and price"} text={several && !fixed ? "Tap the option you like. The day plan stays the same." : undefined}>
      <div role={several ? "group" : undefined} aria-label={several ? "Hotel options" : undefined} className="space-y-5">
        {q.options.map((option, i) => {
          const on = chosen === i;
          return (
            <article key={i} aria-label={option.name} className={cn(CARD, "overflow-hidden p-0 transition-shadow sm:p-0", several && on && "border-[#0B1739] ring-2 ring-[#0B1739]")}>
              {several && (
                <button
                  type="button" aria-pressed={on} disabled={fixed} onClick={() => onChoose(i)}
                  className={cn("flex min-h-14 w-full items-center justify-between gap-3 px-4 py-3 text-left transition-colors sm:px-5", FOCUS, "focus-visible:-outline-offset-4", on ? "bg-[#0B1739] text-white focus-visible:outline-white" : "bg-[#EDF0F8] enabled:hover:bg-[#E1E6F3]")}
                >
                  <span className="flex items-center gap-3 font-display text-lg font-bold">
                    <span aria-hidden className={cn("grid size-6 shrink-0 place-items-center rounded-full border-2", on ? "border-[#F6CE7C] bg-[#F6CE7C] text-[#0B1739]" : "border-[#8A93AB] bg-white")}>{on && <Check className="size-4" strokeWidth={3} />}</span>
                    {option.name}
                  </span>
                  {option.price && <span className={cn("font-bold tabular-nums", on && "text-[#F6CE7C]")}>{formatINR(option.price)}</span>}
                </button>
              )}
              <div className="space-y-4 p-4 sm:p-5">
                {option.stays.map((stay, k) => <StayCard key={k} stay={stay} />)}
                <div className="rounded-xl bg-[#FAF6EC] p-4"><Price offer={offers[i]} note={[option.priceFor && `Total ${option.priceFor}`, option.perPerson && `${formatINR(option.perPerson)} per person`].filter(Boolean).join(". ")} /></div>
              </div>
            </article>
          );
        })}
      </div>
    </Section>
  );
}

function TourPlan({ q }: { q: TourQuotation }) {
  if (!q.plan.length) return null;
  return (
    <Section icon={CalendarDays} title="Your day-by-day plan">
      <ol className="space-y-3">
        {q.plan.map((day, i) => (
          <li key={i} className={cn(CARD, "flex gap-4 p-4 sm:p-5")}>
            <div className="w-12 shrink-0 text-center">
              <p className="text-xs text-[#5B6275]">Day</p>
              <p className="font-display text-2xl leading-none font-bold text-[#8A6A1F]">{day.number}</p>
              {day.date && <p className="mt-1.5 text-xs font-semibold">{formatDay(day.date).split(" ").slice(0, 2).join(" ")}</p>}
            </div>
            <div className="min-w-0 flex-1">
              <h3 className="font-display text-lg leading-snug font-bold">{day.title}</h3>
              {(day.from || day.to) && <p className="mt-0.5 flex items-center gap-1 text-sm text-[#5B6275]"><MapPin aria-hidden className="size-3.5 shrink-0" />{[day.from, day.to].filter(Boolean).join(" to ")}</p>}
              <Bullets lines={day.activities} className="mt-2" />
              {(day.meals.length > 0 || day.overnight) && (
                <ul className="mt-3 flex flex-wrap gap-2 text-sm font-medium">
                  {day.meals.length > 0 && <li className="inline-flex items-center gap-1.5 rounded-full bg-[#FBF3E0] px-3 py-1"><UtensilsCrossed aria-hidden className="size-3.5" />{day.meals.join(", ")}</li>}
                  {day.overnight && <li className="inline-flex items-center gap-1.5 rounded-full bg-[#EDF0F8] px-3 py-1">{day.overnight.kind === "stay" ? <BedDouble aria-hidden className="size-3.5 shrink-0" /> : <Plane aria-hidden className="size-3.5 shrink-0" />}{day.overnight.text}</li>}
                </ul>
              )}
            </div>
          </li>
        ))}
      </ol>
    </Section>
  );
}

function TourExtras({ q }: { q: TourQuotation }) {
  return (
    <>
      {Boolean(q.transport?.length) && <Section icon={Car} title="Transport"><dl className={cn(CARD, "grid gap-3 sm:grid-cols-2")}>{q.transport!.map((t) => <Fact key={t.label} label={t.label} value={t.value} />)}</dl></Section>}
      {Boolean(q.activities?.length) && (
        <Section icon={Ticket} title="Activities and experiences">
          <ul className="space-y-3">
            {q.activities!.map((a, i) => (
              <li key={i} className={cn(CARD, "p-4")}>
                <p className="font-bold">{a.name}</p>
                <p className="text-sm text-[#5B6275]">{[a.location, a.day, a.date && formatDay(a.date), a.time, a.duration].filter(Boolean).join(" · ")}</p>
                {a.description && <p className="mt-1 text-[15px] leading-relaxed">{a.description}</p>}
              </li>
            ))}
          </ul>
        </Section>
      )}
    </>
  );
}

function HotelStay({ q, offer }: { q: HotelQuotation; offer: Offer }) {
  const { hotel, stay } = q;
  return (
    <Section id="options" icon={Hotel} title="Your hotel and price">
      <div className={cn(CARD, "space-y-4")}>
        <StayCard stay={{ hotel: hotel.name, address: hotel.address, location: hotel.city, category: hotel.category, photos: hotel.photos, mapUrl: hotel.mapUrl, description: hotel.description, checkIn: [formatDay(stay?.checkIn), stay?.checkInTime].filter(Boolean).join(", "), checkOut: [formatDay(stay?.checkOut), stay?.checkOutTime].filter(Boolean).join(", "), nights: stay?.nights }} />
        <ul className="space-y-2 border-t border-[#E3E6EF] pt-4">
          {q.rooms.map((room, i) => <li key={i}><p className="font-bold">{room.rooms} × {room.name}</p><p className="text-sm text-[#5B6275]">{[room.occupancy && `${room.occupancy} sharing`, room.mealPlan, ...room.extras].filter(Boolean).join(" · ")}</p></li>)}
        </ul>
        {q.mealRequests && <p className="text-[15px]"><span className="font-bold">Meal requests: </span>{q.mealRequests}</p>}
        <div className="rounded-xl bg-[#FAF6EC] p-4"><Price offer={offer} note={[q.people && `Total for ${q.people}`, ...q.rates.map((r) => `${r.label}: ${formatINR(r.amount)}`)].filter(Boolean).join(". ")} /></div>
      </div>
    </Section>
  );
}

/** The price before a discount and tax, when the team shows them. */
const Breakdown = ({ rows }: { rows: { label: string; amount: number }[] }) => rows.length > 0 && (
  <ul className="mb-3 space-y-1 border-b border-[#E3E6EF] pb-3 text-[15px]">{rows.map((row) => <li key={row.label} className="flex justify-between gap-4"><span>{row.label}</span><span className="tabular-nums">{row.amount < 0 ? `−${formatINR(-row.amount)}` : formatINR(row.amount)}</span></li>)}</ul>
);

function Activities({ q, offer }: { q: ActivityQuotation; offer: Offer }) {
  return (
    <>
      <Section icon={Ticket} title={q.activities.length === 1 ? "Your activity" : "Your activities"}>
        <ul className="space-y-3">
          {q.activities.map((a, i) => (
            <li key={i} className={CARD}>
              <PhotoRow photos={a.photos} of={a.name} />
              <div className="flex flex-wrap items-start justify-between gap-x-4 gap-y-1">
                <div className="min-w-0"><h3 className="font-display text-lg leading-snug font-bold break-words">{a.name}</h3><p className="text-sm text-[#5B6275]">{[a.category !== a.name && a.category, a.location].filter(Boolean).join(" · ")}</p></div>
                {a.mapUrl && <a href={a.mapUrl} target="_blank" rel="noopener noreferrer" className={cn("-my-1 inline-flex min-h-11 items-center gap-1 text-sm font-semibold text-[#1E4BE6] underline underline-offset-4", FOCUS)}><MapPin className="size-4" /> Open map<span className="sr-only"> for {a.name}</span></a>}
              </div>
              <dl className="mt-3 grid grid-cols-2 gap-x-4 gap-y-3 sm:grid-cols-3">
                <Fact icon={CalendarDays} label="Date" value={formatDay(a.date)} />
                <Fact icon={Clock} label="Time" value={[a.time, a.duration].filter(Boolean).join(", ")} />
                <Fact icon={MapPin} label="Report at" value={a.reporting} />
                <Fact icon={Users} label="Who joins" value={a.people} />
                <Fact icon={Info} label="Age limit" value={a.ageLimit} />
                <Fact icon={Info} label="Weight limit" value={a.weightLimit} />
              </dl>
              {a.description && <p className="mt-3 text-[15px] leading-relaxed whitespace-pre-line text-[#5B6275]">{a.description}</p>}
            </li>
          ))}
        </ul>
      </Section>
      <Section id="options" icon={Wallet} title="Your price">
        <div className={cn(CARD, "bg-[#FAF6EC]")}>
          <Breakdown rows={q.breakdown} />
          <Price offer={offer} note={[q.people ? `Total for ${q.people}` : "Total", q.perPerson && `${formatINR(q.perPerson)} for one person`].filter(Boolean).join(". ")} />
        </div>
      </Section>
    </>
  );
}

const Stop = ({ label, time, date, place, right }: { label: string; time?: string; date?: string; place: string; right?: boolean }) => (
  <div className={cn("min-w-0", right && "text-right")}>
    <p className="text-sm text-[#5B6275]">{label}</p>
    {time && <p className="font-display text-2xl leading-tight font-bold tabular-nums">{time}</p>}
    <p className="font-semibold break-words">{place}</p>
    {date && <p className="text-sm text-[#5B6275]">{formatDay(date)}</p>}
  </div>
);

function Tickets({ q, offer }: { q: TicketQuotation; offer: Offer }) {
  const Icon = q.mode === "flight" ? Plane : TrainFront;
  return (
    <>
      {q.journeys.map((journey, at) => (
        <Section key={at} icon={Icon} title={journey.label}>
          <ol className="space-y-3">
            {journey.legs.map((leg, i) => (
              <li key={i} className="space-y-3">
                {i > 0 && <p className="flex items-start gap-2 px-4 text-[15px]"><Clock aria-hidden className="mt-1 size-4 shrink-0 text-[#8A6A1F]" /><span className="min-w-0 break-words">Change at <strong>{leg.from}</strong>{leg.wait && `, ${leg.wait} to wait`}</span></p>}
                <div className={cn(CARD, "space-y-4")}>
                  <h3 className="font-display text-lg leading-snug font-bold break-words">{leg.carrier} {leg.number && <span className="font-sans text-base font-normal text-[#5B6275]">{leg.number}</span>}</h3>
                  <div className="grid grid-cols-[1fr_auto_1fr] items-start gap-3">
                    <Stop label="Departs" time={leg.time} date={leg.date} place={leg.from} />
                    <div className="flex w-16 flex-col items-center gap-1 pt-7 text-center sm:w-28"><span aria-hidden className="w-full border-t-2 border-dashed border-[#C79A3B]" />{leg.duration && <span className="text-xs font-semibold">{leg.duration}</span>}</div>
                    <Stop label="Arrives" time={leg.arriveTime} date={leg.arriveDate} place={leg.to} right />
                  </div>
                  <dl className="grid grid-cols-2 gap-x-4 gap-y-3 border-t border-[#E3E6EF] pt-4 empty:hidden sm:grid-cols-3">
                    <Fact icon={Ticket} label="Class" value={leg.travelClass} />
                    <Fact icon={Info} label="Quota" value={leg.quota} />
                    <Fact icon={Luggage} label="Check-in baggage" value={leg.baggage} />
                    <Fact icon={Luggage} label="Cabin baggage" value={leg.cabinBag} />
                    <Fact icon={UtensilsCrossed} label="Meal" value={leg.meal} />
                  </dl>
                </div>
              </li>
            ))}
          </ol>
        </Section>
      ))}
      {(q.passengers.length > 0 || q.seating) && (
        <Section icon={Users} title="Passengers">
          <div className={CARD}>
            <ul className="divide-y divide-[#E3E6EF]">{q.passengers.map((p, i) => <li key={i} className="py-2.5 first:pt-0"><p className="font-bold break-words">{p.name}</p><p className="text-sm text-[#5B6275]">{[p.type, p.age !== undefined && plural(p.age, "year"), p.gender, p.berth && `prefers ${p.berth.toLowerCase()}`].filter(Boolean).join(", ")}</p></li>)}</ul>
            {q.passengers.length > 0 && <p className="mt-2 text-sm text-[#5B6275]">Please check that each name matches the ID exactly.</p>}
            {q.seating && <p className="mt-2 text-[15px]"><span className="font-bold">You asked for: </span>{q.seating}</p>}
          </div>
        </Section>
      )}
      <Section id="options" icon={Wallet} title="Your price">
        <div className={cn(CARD, "bg-[#FAF6EC]")}>
          <Breakdown rows={q.breakdown} />
          <Price offer={offer} note={[q.people ? `Total for ${q.people}` : "Total", q.perPerson && `${formatINR(q.perPerson)} for one person`].filter(Boolean).join(". ")} />
        </div>
      </Section>
    </>
  );
}

const when = (date?: string, time?: string) => [formatDay(date), time].filter(Boolean).join(", ");

function TransportTrip({ q, offer }: { q: TransportQuotation; offer: Offer }) {
  const { trip } = q;
  const round = trip.type === "Round trip";
  const stops: [string, string | undefined][] = [["Pickup", trip.pickup], ...trip.via.map((stop): [string, string] => ["Via", stop]), [round ? "Going to" : "Drop", trip.drop]];
  return (
    <>
      <Section icon={MapPin} title="Your route">
        <div className={cn(CARD, "grid gap-5 sm:grid-cols-2")}>
          <ol className="space-y-3">
            {stops.filter(([, place]) => place).map(([label, place], i) => (
              <li key={i} className="flex gap-3">
                <span aria-hidden className={cn("mt-1.5 size-3 shrink-0 rounded-full border-[3px] border-[#0B1739]", label === "Via" ? "bg-white" : "bg-[#C79A3B]")} />
                <span className="min-w-0"><span className="block text-sm text-[#5B6275]">{label}</span><span className="block font-semibold break-words">{place}</span></span>
              </li>
            ))}
            {trip.pickupMap && <li><a href={trip.pickupMap} target="_blank" rel="noopener noreferrer" className={cn("inline-flex min-h-11 items-center gap-1 text-sm font-semibold text-[#1E4BE6] underline underline-offset-4", FOCUS)}><MapPin className="size-4" /> Open the pickup on a map</a></li>}
          </ol>
          <dl className="grid grid-cols-2 content-start gap-x-4 gap-y-3 sm:grid-cols-1">
            <Fact icon={Compass} label="Kilometres in the price" value={trip.km ? `${trip.km.toLocaleString("en-IN")} km` : ""} />
            <Fact icon={Clock} label="Daily limit" value={trip.kmPerDay ? `${trip.kmPerDay.toLocaleString("en-IN")} km a day` : ""} />
            <Fact icon={Luggage} label="Luggage" value={trip.luggage} />
          </dl>
        </div>
      </Section>
      {q.schedule.length > 0 && (
        <Section icon={CalendarDays} title="Trip schedule">
          <ol className="space-y-3">
            {q.schedule.map((day) => (
              <li key={day.number} className={cn(CARD, "flex gap-4")}>
                <div className="w-12 shrink-0 text-center">
                  <p className="text-xs text-[#5B6275]">Day</p>
                  <p className="font-display text-2xl leading-none font-bold text-[#8A6A1F]">{day.number}</p>
                  {day.date && <p className="mt-1.5 text-xs font-semibold">{formatDay(day.date).split(" ").slice(0, 2).join(" ")}</p>}
                </div>
                <div className="min-w-0 flex-1">{day.title && <h3 className="font-display text-lg leading-snug font-bold">{day.title}</h3>}<Bullets lines={day.plan} className="mt-2" /></div>
              </li>
            ))}
          </ol>
        </Section>
      )}
      <Section id="options" icon={Car} title="Your vehicle and price">
        <div className={cn(CARD, "space-y-4")}>
          <ul className="space-y-3">
            {q.vehicles.map((v, i) => <li key={i}><p className="font-display text-lg leading-snug font-bold">{v.count > 1 && `${v.count} × `}{v.name}</p><p className="text-sm text-[#5B6275]">{[v.seats, v.ac, v.luggage].filter(Boolean).join(" · ")}</p></li>)}
          </ul>
          <div className="rounded-xl bg-[#FAF6EC] p-4">
            <Breakdown rows={q.breakdown} />
            <Price offer={offer} note={[trip.days ? `Total for ${plural(trip.days, "day")}` : "Total for the trip", q.people].filter(Boolean).join(", ")} />
          </div>
        </div>
      </Section>
    </>
  );
}

const TermGroups = ({ title, groups }: { title: string; groups?: { heading?: string; lines: string[] }[] }) => Boolean(groups?.length) && (
  <details className={cn(CARD, "group p-0 sm:p-0")}>
    <summary className={cn("flex min-h-14 cursor-pointer list-none items-center justify-between gap-3 px-4 font-display text-lg font-bold sm:px-5 [&::-webkit-details-marker]:hidden", FOCUS)}>{title}<span aria-hidden className="text-2xl leading-none font-normal transition-transform group-open:rotate-45">+</span></summary>
    <div className="space-y-4 px-4 pb-5 sm:px-5">{groups!.map((g, i) => <div key={i}>{g.heading && <h3 className="mb-1 font-bold">{g.heading}</h3>}<Bullets lines={g.lines} /></div>)}</div>
  </details>
);

function BankCard({ bank }: { bank: NonNullable<TourQuotation["bank"]> }) {
  const [copied, setCopied] = useState("");
  const rows: [string, string | undefined, boolean?][] = [["Account holder", bank.holder], ["Bank", bank.bank], ["Account number", bank.account, true], ["IFSC code", bank.ifsc, true], ["Branch", bank.branch], ["UPI ID", bank.upi, true]];
  return (
    <div className="rounded-2xl bg-[#0B1739] p-5 text-white">
      <h3 className="font-display text-lg font-bold">Bank details</h3>
      <p className="mt-1 text-sm text-[#C5CCE0]">Please pay only after your consultant confirms the booking.</p>
      <dl className="mt-4 grid gap-3 sm:grid-cols-2">
        {rows.filter(([, value]) => value).map(([label, value, copy]) => (
          <div key={label} className="flex items-center justify-between gap-3">
            <div className="min-w-0"><dt className="text-sm text-[#C5CCE0]">{label}</dt><dd className="font-bold break-all">{value}</dd></div>
            {copy && <button type="button" onClick={() => void navigator.clipboard?.writeText(value!).then(() => setCopied(label), () => setCopied(""))} className={cn("min-h-11 shrink-0 rounded-full border border-white/30 px-4 text-sm font-semibold hover:bg-white/10 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white")}>{copied === label ? "Copied" : "Copy"}<span className="sr-only"> {label}</span></button>}
          </div>
        ))}
      </dl>
    </div>
  );
}

export function QuotationPage({ token, shared }: { token: string; shared: SharedQuotation }) {
  const { contents } = shared;
  const offers = offersOf(shared);
  const [state, setState] = useState(shared.state);
  const [accepted, setAccepted] = useState(shared.accepted);
  const [chosen, setChosen] = useState<number | null>(shared.accepted?.option ?? (offers.length === 1 ? 0 : null));
  const [pdf, setPdf] = useState<"" | "busy" | "failed">("");
  const [nearEnd, setNearEnd] = useState(false);
  const answer = useRef<HTMLDivElement>(null);
  const top = useRef<HTMLDivElement>(null);

  // Told to the server from the page itself, so a chat app fetching a preview never counts as the customer reading it.
  useEffect(() => {
    void fetch(`/api/quotation/${token}`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ action: "viewed" }), keepalive: true }).catch(() => undefined);
  }, [token]);

  // The bar at the bottom steps aside once the form it leads to is on the screen.
  useEffect(() => {
    if (!answer.current) return;
    const watcher = new IntersectionObserver(([entry]) => setNearEnd(entry.isIntersecting || entry.boundingClientRect.top < 0));
    watcher.observe(answer.current);
    return () => watcher.disconnect();
  }, [state]);

  async function download() {
    setPdf("busy");
    try {
      // The check keeps the large PDF tools out of the server's own code, which has to start quickly.
      const make = typeof window === "undefined" ? null : await import("../documents/pdf/make");
      if (!make) return;
      const blob = await (shared.kind === "tour" ? make.makeTourPdf(shared.contents) : shared.kind === "hotel" ? make.makeHotelQuotationPdf(shared.contents) : shared.kind === "transport" ? make.makeTransportQuotationPdf(shared.contents) : shared.kind === "activity" ? make.makeActivityQuotationPdf(shared.contents) : make.makeTicketQuotationPdf(shared.contents));
      make.downloadBlob(blob, make.pdfName("Through Vacations", contents.thvId, title));
      setPdf("");
    } catch (cause) {
      console.error("PDF failed", cause);
      setPdf("failed");
    }
  }

  const tour = shared.kind === "tour" ? shared.contents : null;
  const hotel = shared.kind === "hotel" ? shared.contents : null;
  const ride = shared.kind === "transport" ? shared.contents : null;
  const fun = shared.kind === "activity" ? shared.contents : null;
  const ticket = shared.kind === "flight" || shared.kind === "train" ? shared.contents : null;
  /** The kinds with one price, which say what is charged separately. */
  const single = ride ?? fun ?? ticket;
  const title = titleOf(shared);
  const cover = coverOf(shared);
  const checks = ride ? "vehicle" : fun ? "availability" : ticket ? "seats and fare" : "rooms";
  const days = (n: number, nights = 0) => [nights > 0 && plural(nights, "night"), plural(n, "day")].filter(Boolean).join(", ");
  const facts = tour ? {
    welcome: "Here is the plan for your trip.", startLabel: "Trip starts", start: formatDay(tour.startDate), endLabel: "Trip ends", end: formatDay(tour.endDate), length: days(tour.days, tour.nights),
    people: [tour.adults && plural(tour.adults, "adult"), tour.children && plural(tour.children, "child", "children"), tour.infants && plural(tour.infants, "infant")].filter(Boolean).join(", "),
  } : hotel ? {
    welcome: "Here is your hotel quotation.", startLabel: "Check-in", start: formatDay(hotel.stay?.checkIn), endLabel: "Check-out", end: formatDay(hotel.stay?.checkOut), length: hotel.stay?.nights ? plural(hotel.stay.nights, "night") : "", people: hotel.people,
  } : fun ? {
    welcome: "Here is your activity quotation.", startLabel: fun.endDate ? "First day" : "Date", start: formatDay(fun.startDate), endLabel: "Last day", end: formatDay(fun.endDate), length: fun.activities.length > 1 ? `${fun.activities.length} activities` : "", people: [fun.people, fun.childAges && `(${fun.childAges})`].filter(Boolean).join(" "),
  } : ticket ? {
    welcome: `Here is your ${ticket.mode} quotation.`, startLabel: "Departs", start: when(ticket.startDate, ticket.journeys[0]?.legs[0]?.time), endLabel: ticket.tripType === "Round trip" ? "Returns" : "Last journey", end: formatDay(ticket.endDate), length: ticket.tripType, people: [ticket.people, ticket.childAges && `(${ticket.childAges})`].filter(Boolean).join(" "),
  } : {
    welcome: "Here is your transport quotation.", startLabel: "Pickup", start: when(ride!.trip.startDate, ride!.trip.startTime), endLabel: "Return", end: formatDay(ride!.trip.endDate), length: ride!.trip.days ? days(ride!.trip.days) : "", people: ride!.people,
  };
  const { consultant, company } = contents;
  const chat = whatsappNumberIn(consultant.phone) || whatsappNumberIn(company.phone);
  const chatUrl = chat && `https://wa.me/${chat}?text=${encodeURIComponent(`Hello, about my quotation ${contents.thvId}`)}`;
  const offer = chosen === null ? null : offers[chosen];
  const canAccept = state === "open" && offers.some((o) => o.price);

  return (
    <div className="min-h-dvh bg-[#F5F6FA] font-sans text-[#0B1739] [color-scheme:light]">
      <header className="relative isolate overflow-hidden bg-[#0B1739] text-white">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={isCoverName(cover) ? `/media/covers/${cover}.jpg` : cover} alt="" className="absolute inset-0 -z-20 size-full object-cover" />
        <div aria-hidden className="absolute inset-0 -z-10 bg-gradient-to-b from-[#081230]/65 via-[#081230]/50 to-[#081230]/25" />
        <div className="mx-auto max-w-3xl px-4 pt-6 pb-32 sm:px-6 sm:pb-40">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/media/logo-full-white.png" alt={COMPANY.brand} className="h-11 w-auto" />
          <h1 className="mt-10 font-display text-4xl leading-tight font-bold break-words sm:text-5xl">Hello, {contents.guest}!</h1>
          <p className="mt-2 text-lg">{facts.welcome}</p>
        </div>
      </header>

      <main ref={top} className={cn("mx-auto max-w-3xl space-y-10 px-4 pb-16 sm:px-6", canAccept && "pb-32")}>
        <div className="relative -mt-24 sm:-mt-28">
          <div className={cn(CARD, "shadow-[0_18px_40px_-24px_rgb(11_23_57/.45)]")}>
            <h2 className="font-display text-2xl leading-tight font-bold break-words">{title}</h2>
            <dl className="mt-4 grid grid-cols-2 gap-x-4 gap-y-4 sm:grid-cols-3">
              <Fact icon={CalendarDays} label={facts.startLabel} value={facts.start} />
              <Fact icon={CalendarDays} label={facts.endLabel} value={facts.end} />
              <Fact icon={ticket ? (ticket.mode === "flight" ? Plane : TrainFront) : fun ? Ticket : ride ? Clock : Moon} label={ticket ? "Trip" : fun ? "Activities" : "Length"} value={facts.length} />
              <Fact icon={Users} label="Travellers" value={facts.people} />
              <Fact icon={Ticket} label="THV ID" value={contents.thvId} />
              {state === "open" && <Fact icon={Clock} label="Price valid until" value={formatDay(contents.validUntil)} />}
            </dl>
            <StateNotice state={state} accepted={accepted} consultant={consultant.name} checks={checks} />
            <div className="mt-5 flex flex-wrap gap-2">
              <button type="button" disabled={pdf === "busy"} onClick={() => void download()} className={cn(BTN, "border border-[#0B1739] bg-white")}>{pdf === "busy" ? <Loader2 className="size-4 animate-spin" /> : <Download className="size-4" />} {pdf === "busy" ? "Making the PDF…" : "Download PDF"}</button>
              {chatUrl && <a href={chatUrl} target="_blank" rel="noopener noreferrer" className={cn(BTN, "border border-[#0B1739] bg-white")}><MessageCircle className="size-4" /> WhatsApp</a>}
            </div>
            {pdf === "failed" && <p role="alert" className="mt-2 text-sm font-medium text-[#A02B2B]">The PDF could not be made. Check your internet and try again, or ask us to send it.</p>}
          </div>
        </div>

        {tour && <TourPlan q={tour} />}
        {tour ? <TourOptions q={tour} offers={offers} chosen={chosen} onChoose={setChosen} fixed={!canAccept} /> : hotel ? <HotelStay q={hotel} offer={offers[0]} /> : fun ? <Activities q={fun} offer={offers[0]} /> : ticket ? <Tickets q={ticket} offer={offers[0]} /> : <TransportTrip q={ride!} offer={offers[0]} />}
        {tour && <TourExtras q={tour} />}

        {(Boolean(contents.inclusions?.length) || Boolean(contents.exclusions?.length)) && (
          <Section icon={Check} title="What the price covers">
            <div className="grid gap-3 sm:grid-cols-2">
              <Covered title="Included" lines={contents.inclusions} yes />
              <Covered title="Not included" lines={contents.exclusions} />
            </div>
          </Section>
        )}
        {Boolean(single?.extras.length) && (
          <Section icon={Wallet} title="Charged separately">
            <dl className={cn(CARD, "divide-y divide-[#E3E6EF] py-1 sm:py-2")}>{single!.extras.map((row) => <div key={row.label} className="flex justify-between gap-4 py-2.5 text-[15px]"><dt>{row.label}</dt><dd className="text-right font-semibold">{row.rate}</dd></div>)}</dl>
          </Section>
        )}
        {Boolean(tour?.notes?.length) && <Section icon={Info} title="Important notes"><div className={CARD}><Bullets lines={tour!.notes!} /></div></Section>}

        <div className="space-y-3">
          <TermGroups title="Hotel policies" groups={hotel?.policies} />
          <TermGroups title="Transport policies" groups={ride?.policies} />
          <TermGroups title="Activity policies" groups={fun?.policies} />
          <TermGroups title="Important conditions" groups={ticket?.policies} />
          <TermGroups title="Terms and conditions" groups={contents.terms} />
          {contents.bank && <BankCard bank={contents.bank} />}
        </div>

        <div ref={answer} id="answer" className="scroll-mt-6 space-y-5">
          {canAccept && (
            <AcceptForm
              token={token} version={shared.version} offers={offers} chosen={chosen} consultant={consultant.name} checks={checks} hasTerms={Boolean(contents.terms?.length || hotel?.policies.length || single?.policies.length)}
              onDone={(yes) => { setAccepted(yes); setState("accepted"); top.current?.scrollIntoView({ block: "start" }); }}
            />
          )}
          <div className={CARD}>
            <h2 className="font-display text-xl font-bold">Questions or changes?</h2>
            <div className="mt-3 flex items-center gap-3">
              <span aria-hidden className="grid size-12 shrink-0 place-items-center rounded-full border-2 border-[#C79A3B] bg-[#0B1739] font-display text-lg font-bold text-white">{(consultant.name || COMPANY.brand)[0].toUpperCase()}</span>
              <div><p className="text-sm text-[#5B6275]">Your travel consultant</p><p className="font-bold">{consultant.name || COMPANY.brand}</p></div>
            </div>
            <div className="mt-4 flex flex-wrap gap-2">
              {chatUrl && <a href={chatUrl} target="_blank" rel="noopener noreferrer" className={cn(BTN, "bg-[#0B1739] text-white")}><MessageCircle className="size-4" /> WhatsApp</a>}
              {(consultant.phone || company.phone) && <a href={`tel:${(consultant.phone || company.phone).replace(/[^\d+]/g, "")}`} className={cn(BTN, "border border-[#0B1739] bg-white")}><Phone className="size-4" /> Call {consultant.phone || company.phone}</a>}
            </div>
            {state !== "closed" && <AskForm token={token} />}
          </div>
        </div>

        <footer className="text-center text-sm leading-relaxed text-[#5B6275]">
          <p className="font-bold text-[#0B1739]">{company.legalName}</p>
          <p>{company.address}</p>
          <p className="mt-1">This page is private. Share it only with people travelling with you.</p>
        </footer>
      </main>

      {canAccept && (
        <div className={cn("fixed inset-x-0 bottom-0 z-20 border-t border-[#D5DAE8] bg-white/95 px-4 pt-3 pb-[max(.75rem,env(safe-area-inset-bottom))] backdrop-blur transition-transform duration-200 motion-reduce:transition-none", nearEnd && "pointer-events-none invisible translate-y-full")}>
          <div className="mx-auto flex max-w-3xl items-center justify-between gap-3">
            <p className="min-w-0 text-sm leading-tight">{offer ? <><span className="block truncate text-[#5B6275]">{offer.name}</span><span className="font-display text-xl font-bold tabular-nums">{offer.price ? formatINR(offer.price) : "Ask for the price"}</span></> : <span className="font-medium">Choose the hotels you like</span>}</p>
            <a href={offer ? "#answer" : "#options"} className={cn(BTN, "shrink-0 bg-[#0B1739] text-white")}>{offer ? "Accept" : "See options"}</a>
          </div>
        </div>
      )}
    </div>
  );
}

const Covered = ({ title, lines, yes }: { title: string; lines?: string[]; yes?: boolean }) => Boolean(lines?.length) && (
  <div className={cn("rounded-2xl p-4 sm:p-5", yes ? "bg-[#E9F5EE]" : "bg-[#FBEFED]")}>
    <h3 className="font-display text-lg font-bold">{title}</h3>
    <ul className="mt-2 space-y-1.5 text-[15px] leading-relaxed">{lines!.map((line, i) => <li key={i} className="flex gap-2">{yes ? <Check aria-hidden className="mt-1 size-4 shrink-0 text-[#1F7A4D]" /> : <X aria-hidden className="mt-1 size-4 shrink-0 text-[#A33A3A]" />}<span>{line}</span></li>)}</ul>
  </div>
);

export function LinkGone(): ReactNode {
  const chat = whatsappNumberIn(siteDefaults.phone);
  return (
    <main className="grid min-h-dvh place-items-center bg-[#F5F6FA] p-6 text-[#0B1739] [color-scheme:light]">
      <div className={cn(CARD, "max-w-md text-center")}>
        <h1 className="font-display text-2xl font-bold">This link doesn&apos;t work</h1>
        <p className="mt-2 text-base leading-relaxed">It may have been switched off, or a part of it is missing. Try opening it again from our message, or ask us for a new one.</p>
        <div className="mt-5 flex flex-wrap justify-center gap-2">
          <a href={`https://wa.me/${chat}`} rel="noopener noreferrer" className={cn(BTN, "bg-[#0B1739] text-white")}><MessageCircle className="size-4" /> WhatsApp</a>
          <a href={`tel:${siteDefaults.phone.replace(/[^\d+]/g, "")}`} className={cn(BTN, "border border-[#0B1739] bg-white")}><Phone className="size-4" /> Call us</a>
        </div>
      </div>
    </main>
  );
}
