import { formatDay } from "@/lib/travel/dates";
import { indiaDate } from "@/lib/travel/types";
import { plusDays } from "@/lib/travel/group-trips";
import type { InternalSheet, TicketJourney, TicketLeg, TicketPassenger, TicketQuotation, TicketVoucher } from "./contents";
import { coverFor, type Cover, type CoverName } from "./cover";
import { bankOf, blankHotelVoucherCosts, BOOKING_STATES, clean, companyOf, groups, rupees, sum, type HotelVoucherCosts, type Problem, type VoucherSource } from "./hotel";
import { blankSale, paymentsOf, sell, type OnePayment, type SaleCosts } from "./sale";
import { newId, type Bank, type DocumentSettings, type TermsGroup } from "./tour";
import { peopleText } from "./tour-contents";

/** Flights and trains are the same document with a few different words and fields, so they share everything here. */
export type TicketMode = "flight" | "train";
export const TRIPS = ["One way", "Round trip", "Multi-city"] as const;
export const CLASSES = {
  flight: ["Economy", "Premium economy", "Business", "First"],
  train: [["1A", "1A, first AC"], ["2A", "2A, AC two tier"], ["3A", "3A, AC three tier"], ["3E", "3E, AC three tier economy"], ["SL", "SL, sleeper"], ["CC", "CC, AC chair car"], ["EC", "EC, executive chair car"], ["2S", "2S, second sitting"]],
} as const;
export const QUOTAS = ["General", "Tatkal", "Premium Tatkal", "Ladies", "Senior citizen or lower berth", "Foreign tourist"] as const;
export const BERTHS = ["Lower", "Middle", "Upper", "Side lower", "Side upper", "Window"] as const;
export const PASSENGER_TYPES = ["Adult", "Child", "Infant"] as const;
export const GENDERS = ["Female", "Male", "Other"] as const;

type Person = { clientId: string; guest: string; phone: string; whatsapp: string; email: string; consultant: { name: string; phone: string }; date: string };
type Party = { adults: number | null; children: number | null; childAges: string; infants: number | null };

/** One flight or one train. Times are local to each place, as on a ticket. */
export type Leg = {
  id: string; /** The airline, or the train's name. */ carrier: string; number: string; from: string; to: string; date: string; time: string; arriveDate: string; arriveTime: string;
  /** Typed for a flight, because its two ends can be in different time zones. */
  duration: string;
  travelClass: string; quota: string; baggage: string; cabinBag: string; meal: string;
  /** Only on a ticket. */
  pnr: string;
};
/** Everything from one place to another, with a leg for each flight or train on the way. */
export type Journey = { id: string; legs: Leg[] };
/** The seat and ticket number are only on a ticket. Passports and dates of birth are never here: see papers.ts. */
export type Passenger = { id: string; name: string; type: (typeof PASSENGER_TYPES)[number]; age: number | null; gender: "" | (typeof GENDERS)[number]; berth: "" | (typeof BERTHS)[number]; seat: string; ticket: string };
type Trip = { tripType: (typeof TRIPS)[number]; journeys: Journey[]; passengers: Passenger[]; /** Seats or berths they would like. */ seating: string };

export type TicketQuoteDetails = Person & Party & Trip & {
  enquiryRef: string; validUntil: string; title: string; payment: OnePayment; showBreakdown: boolean; showPerPerson: boolean;
  inclusions: string[]; exclusions: string[]; policies: TermsGroup[]; bank: Bank & { show: boolean }; terms: TermsGroup[]; signature: boolean; cover?: Cover;
};

/** Amounts for everyone together, beside the fare for each person. `fee` is the company's own; the rest is paid on. */
export const FARE_LINES = { taxes: "Airline taxes", reservation: "Reservation charges", baggage: "Extra baggage", seats: "Seat selection", fee: "Convenience fee", other: "Other charges" } as const;
export type FareLine = keyof typeof FARE_LINES;
export const LINES_OF: Record<TicketMode, FareLine[]> = { flight: ["taxes", "baggage", "seats", "fee", "other"], train: ["reservation", "fee", "other"] };
export const lineName = (mode: TicketMode, line: FareLine) => (mode === "train" && line === "fee" ? "Service fee" : FARE_LINES[line]);
/** `lump` is what the supplier charges for everything. Left blank, the fares and charges themselves are the cost. */
export type TicketQuoteCosts = SaleCosts & { adult: number | null; child: number | null; infant: number | null; lines: Record<FareLine, number | null> };

export type TicketVoucherDetails = Person & Party & Trip & {
  mode: TicketMode; quotationRef: string; bookingRef: string; bookingState: (typeof BOOKING_STATES)[number]; /** The airline's or agent's own reference. */ confirmationNumber: string;
  instructions: string[]; terms: TermsGroup[]; payment: string; emergency: { name: string; phone: string };
};

export const blankLeg = (): Leg => ({ id: newId(), carrier: "", number: "", from: "", to: "", date: "", time: "", arriveDate: "", arriveTime: "", duration: "", travelClass: "", quota: "", baggage: "", cabinBag: "", meal: "", pnr: "" });
export const blankJourney = (): Journey => ({ id: newId(), legs: [blankLeg()] });
export const blankPassenger = (type: Passenger["type"] = "Adult"): Passenger => ({ id: newId(), name: "", type, age: null, gender: "", berth: "", seat: "", ticket: "" });
const lines = (): TicketQuoteCosts["lines"] => ({ taxes: null, reservation: null, baggage: null, seats: null, fee: null, other: null });

const start = (settings: DocumentSettings): Person & Party & Trip => ({
  clientId: "", guest: "", phone: "", whatsapp: "", email: "", consultant: settings.consultants[0] ?? { name: "", phone: "" }, date: indiaDate(), adults: 1, children: null, childAges: "", infants: null,
  tripType: "One way", journeys: [blankJourney()], passengers: [], seating: "",
});
export const blankTicketQuote = (mode: TicketMode, settings: DocumentSettings): TicketQuoteDetails => ({
  ...start(settings), enquiryRef: "", validUntil: plusDays(indiaDate(), settings.validDays), title: "", payment: { advance: { kind: "%", value: 100 }, advanceDue: "", balanceDue: "" }, showBreakdown: true, showPerPerson: false,
  inclusions: [], exclusions: [], policies: structuredClone(mode === "flight" ? settings.flightPolicies : settings.trainPolicies),
  bank: { ...settings.bank, show: Boolean(settings.bank.account || settings.bank.upi) }, // The usual payment terms are about a package's advance. A ticket is paid as its own price says.
  terms: structuredClone(settings.terms.filter((g) => !/^payment/i.test(g.heading.trim()))), signature: Boolean(settings.signature.name),
});
export const blankTicketQuoteCosts = (): TicketQuoteCosts => ({ ...blankSale(), adult: null, child: null, infant: null, lines: lines() });
export const ticketInstructions = (mode: TicketMode, settings: DocumentSettings) => [...(mode === "flight" ? settings.flightInstructions : settings.trainInstructions)];
export function blankTicketVoucher(settings: DocumentSettings, mode: TicketMode = "flight"): TicketVoucherDetails {
  const base = start(settings);
  return {
    ...base, mode, quotationRef: "", bookingRef: "", bookingState: "Confirmed", confirmationNumber: "", instructions: ticketInstructions(mode, settings),
    terms: structuredClone(mode === "flight" ? settings.flightPolicies : settings.trainPolicies), payment: "", emergency: { ...base.consultant },
  };
}
export const blankTicketVoucherCosts = blankHotelVoucherCosts;

/** The journeys that count. Switching to "One way" keeps the return that was typed, in case it is switched back. */
export const journeysOf = <T,>({ tripType, journeys }: { tripType: Trip["tripType"]; journeys: T[] }): T[] => (tripType === "One way" ? journeys.slice(0, 1) : tripType === "Round trip" ? journeys.slice(0, 2) : journeys);
export const journeyLabel = (tripType: Trip["tripType"], at: number, of: number) => (tripType === "Round trip" ? ["Going", "Return"][at] : tripType === "Multi-city" && of > 1 ? `Journey ${at + 1}` : "Your journey");
const filled = (leg: Leg) => Boolean(leg.carrier.trim() || leg.number.trim() || leg.from.trim() || leg.to.trim());
const legsOf = (trip: Pick<Trip, "tripType" | "journeys">) => journeysOf(trip).flatMap((j) => j.legs).filter(filled);

const minutesAt = (date: string, time: string) => (/^\d{4}-\d{2}-\d{2}$/.test(date) && /^\d{2}:\d{2}$/.test(time) ? Date.parse(`${date}T${time}:00Z`) / 60_000 : null);
const spell = (minutes: number) => [minutes >= 60 && `${Math.floor(minutes / 60)} h`, minutes % 60 > 0 && `${minutes % 60} min`].filter(Boolean).join(" ");
/** Minutes between two moments on the same clock, or null when a date or time is missing. */
const between = (fromDate: string, fromTime: string, toDate: string, toTime: string) => {
  const from = minutesAt(fromDate, fromTime), to = minutesAt(toDate, toTime);
  return from === null || to === null ? null : to - from;
};
/** Only for trains: both ends of a flight can be in different time zones. */
export const trainDuration = (leg: Leg) => {
  const minutes = between(leg.date, leg.time, leg.arriveDate || leg.date, leg.arriveTime);
  return minutes !== null && minutes > 0 ? spell(minutes) : "";
};
/** The wait before this leg. Arriving and leaving are at the same place, so the times can be compared. */
export const waitBefore = (last: Leg | undefined, next: Leg) => (last ? between(last.arriveDate || last.date, last.arriveTime, next.date, next.time) : null);

/** "Chennai (MAA), Terminal 4" is "Chennai" in a title. */
export const placeName = (place: string) => place.replace(/\s*\(.*$/, "").split(",")[0].trim();
const ends = (journey?: Journey) => {
  const legs = journey?.legs.filter(filled) ?? [];
  return { from: placeName(legs[0]?.from ?? ""), to: placeName(legs.at(-1)?.to ?? "") };
};
export function ticketTitle(mode: TicketMode, trip: Pick<Trip, "tripType" | "journeys"> & { title?: string }): string {
  if (trip.title?.trim()) return trip.title.trim();
  const journeys = journeysOf(trip).map(ends).filter((e) => e.from || e.to);
  if (!journeys.length) return "";
  const stops = [journeys[0].from, ...journeys.map((j) => j.to)].filter(Boolean);
  if (trip.tripType === "Multi-city" && journeys.length > 1) return `${stops.slice(0, -1).join(", ")} and ${stops.at(-1)} ${mode}s`;
  const route = [journeys[0].from, journeys[0].to].filter(Boolean).join(" to ");
  return trip.tripType === "Round trip" ? `${route} ${mode}s, round trip` : `${route} ${mode}`;
}
export const ticketDestination = (trip: Pick<Trip, "tripType" | "journeys">) => ends(trip.journeys[0]).to;
/** The day it starts, the day the last journey starts, and the last day of all. */
export function ticketDates(trip: Pick<Trip, "tripType" | "journeys">) {
  const legs = legsOf(trip);
  const journeys = journeysOf(trip).map((j) => j.legs.filter(filled)[0]?.date ?? "").filter(Boolean);
  return { first: legs.find((l) => l.date)?.date ?? "", back: journeys.length > 1 ? journeys.at(-1)! : "", last: legs.flatMap((l) => [l.date, l.arriveDate]).filter(Boolean).sort().at(-1) ?? "" };
}
export const ticketCover = (mode: TicketMode, trip: Pick<Trip, "tripType" | "journeys"> & { title?: string }): CoverName => {
  const found = coverFor(ticketDestination(trip), trip.title);
  // The general photo is above the clouds, which no train is.
  return mode === "train" && found === "travel" ? "hills" : found;
};

export function priceTicket(mode: TicketMode, quote: Pick<TicketQuoteDetails, "adults" | "children" | "infants" | "payment">, costs: TicketQuoteCosts) {
  const adults = quote.adults ?? 0, children = quote.children ?? 0, infants = quote.infants ?? 0;
  const fares = (costs.adult ?? 0) * adults + (costs.child ?? 0) * children + (costs.infant ?? 0) * infants;
  const used = LINES_OF[mode].filter((line) => costs.lines[line]);
  const paidOn = fares + sum(used.filter((line) => line !== "fee").map((line) => costs.lines[line]));
  const fee = costs.lines.fee ?? 0;
  const sold = sell(paidOn, { ...costs, lump: null, service: (costs.service ?? 0) + fee }, quote.payment);
  // The price starts from the fares even when the supplier charges less for them. The difference is earned.
  const supplier = Math.round(costs.lump ?? paidOn);
  const profit = sold.profit + sold.supplier - supplier;
  return {
    ...sold, supplier, profit, belowCost: sold.price > 0 && profit < 0, fares, used, /** Only when everyone pays the same fare. A child's or infant's differs, so an average would mislead. */ perPerson: adults > 1 && !children && !infants ? Math.round(sold.price / adults) : 0,
    /** The fare as the customer pays it. Our markup is part of it, so it is never shown by itself. */
    fareShown: sold.before - sum(used.map((line) => costs.lines[line])),
  };
}

/** What makes up the price, for the customer. A typed price has no parts. */
export function fareBreakdown(mode: TicketMode, sold: ReturnType<typeof priceTicket>, costs: TicketQuoteCosts, show: boolean) {
  if (!show || !sold.price || costs.final !== null) return [];
  const rows = [
    ...(sold.fareShown ? [{ label: "Fare", amount: sold.fareShown }] : []), ...sold.used.map((line) => ({ label: lineName(mode, line), amount: costs.lines[line]! })),
    ...(sold.discount ? [{ label: "Discount", amount: -sold.discount }] : []), ...(sold.tax ? [{ label: "Tax", amount: sold.tax }] : []),
  ];
  return rows.length > 1 ? rows : [];
}

/** The same price for someone who may not see costs: only the parts the customer is shown. */
export function hiddenFare(mode: TicketMode, quote: TicketQuoteDetails, costs: TicketQuoteCosts): TicketQuoteCosts {
  const sold = priceTicket(mode, quote, costs);
  if (costs.final !== null) return { ...blankTicketQuoteCosts(), final: sold.price || null };
  const shown = quote.showBreakdown ? Object.fromEntries(sold.used.map((line) => [line, costs.lines[line]])) : {};
  return {
    ...blankTicketQuoteCosts(), service: (quote.showBreakdown ? sold.fareShown : sold.before) || null, lines: { ...lines(), ...shown },
    discount: { kind: "₹", value: sold.discount || null }, tax: { kind: "₹", value: sold.tax || null },
  };
}

const said = (text: string) => text.trim() || undefined;
function journeyContents(mode: TicketMode, trip: Trip, ticket: boolean): TicketJourney[] {
  const all = journeysOf(trip);
  return all.map((journey, at) => {
    const legs = journey.legs.filter(filled);
    return {
      label: journeyLabel(trip.tripType, at, all.length),
      legs: legs.map((leg, i): TicketLeg => {
        const wait = waitBefore(legs[i - 1], leg);
        return {
          carrier: leg.carrier.trim() || (mode === "flight" ? "Flight" : "Train"), number: said(leg.number), from: leg.from.trim(), to: leg.to.trim(), date: leg.date || undefined, time: leg.time || undefined,
          arriveDate: leg.arriveTime || leg.arriveDate ? leg.arriveDate || leg.date || undefined : undefined, arriveTime: leg.arriveTime || undefined,
          duration: said(leg.duration) ?? (mode === "train" ? trainDuration(leg) || undefined : undefined), travelClass: said(leg.travelClass), quota: mode === "train" ? said(leg.quota) : undefined,
          ...(mode === "flight" ? { baggage: said(leg.baggage), cabinBag: said(leg.cabinBag) } : {}), meal: said(leg.meal), pnr: ticket ? said(leg.pnr) : undefined, wait: wait !== null && wait > 0 ? spell(wait) : undefined,
        };
      }),
    };
  }).filter((journey) => journey.legs.length);
}
const passengerContents = (mode: TicketMode, { passengers }: Trip, ticket: boolean): TicketPassenger[] => passengers.filter((p) => p.name.trim()).map((p) => ({
  name: p.name.trim(), type: p.type, age: p.age ?? undefined, gender: p.gender || undefined, berth: mode === "train" ? p.berth || undefined : undefined, ...(ticket ? { seat: said(p.seat), ticket: said(p.ticket) } : {}),
}));
type Ids = { thvId: string; number: string };

/** The customer's quotation. The supplier, what they charge and our markup stay off it. */
export function ticketQuoteContents(mode: TicketMode, quote: TicketQuoteDetails, costs: TicketQuoteCosts, settings: Pick<DocumentSettings, "company" | "signature">, ids: Ids): TicketQuotation {
  const sold = priceTicket(mode, quote, costs);
  const { first, back } = ticketDates(quote);
  return {
    company: companyOf(settings), mode, thvId: ids.thvId, number: ids.number, date: quote.date, validUntil: quote.validUntil || undefined, guest: quote.guest.trim() || "Guest",
    consultant: { name: quote.consultant.name, phone: quote.consultant.phone }, title: ticketTitle(mode, quote) || (mode === "flight" ? "Flights" : "Trains"), tripType: quote.tripType, startDate: first || undefined, endDate: back || undefined,
    people: peopleText(quote) || undefined, childAges: quote.children ? said(quote.childAges) : undefined, journeys: journeyContents(mode, quote, false), passengers: passengerContents(mode, quote, false), seating: said(quote.seating),
    price: sold.price || undefined, perPerson: quote.showPerPerson && sold.price ? sold.perPerson || undefined : undefined, breakdown: fareBreakdown(mode, sold, costs, quote.showBreakdown),
    payments: paymentsOf(sold, quote.payment).map((p) => (sold.balance > 0 ? p : { ...p, label: "Pay to book" })),
    inclusions: clean(quote.inclusions), extras: [], exclusions: clean(quote.exclusions), policies: groups(quote.policies), bank: bankOf(quote.bank), terms: groups(quote.terms),
    signature: quote.signature && settings.signature.name ? { name: settings.signature.name, role: settings.signature.role || undefined } : undefined, cover: quote.cover || ticketCover(mode, quote),
  };
}

/** The customer's copy of the ticket. What it costs and the private note are not in it. */
export function ticketVoucherContents(v: TicketVoucherDetails, settings: Pick<DocumentSettings, "company">, ids: Ids): TicketVoucher {
  return {
    company: companyOf(settings), mode: v.mode, number: ids.number, thvId: ids.thvId || undefined, date: v.date, status: v.bookingState, bookingRef: v.bookingRef || undefined, quotationRef: v.quotationRef || undefined,
    confirmationNumber: said(v.confirmationNumber), title: ticketTitle(v.mode, v) || (v.mode === "flight" ? "Flight" : "Train"), guest: { name: v.guest.trim() || "Guest", phone: said(v.phone), people: peopleText(v) || undefined },
    journeys: journeyContents(v.mode, v, true), passengers: passengerContents(v.mode, v, true), seating: said(v.seating), instructions: clean(v.instructions), terms: groups(v.terms), payment: said(v.payment),
    emergency: v.emergency.name.trim() || v.emergency.phone.trim() ? { name: v.emergency.name, phone: v.emergency.phone } : undefined,
  };
}

export function voucherFromTicketQuote(mode: TicketMode, quote: TicketQuoteDetails, costs: TicketQuoteCosts, from: VoucherSource, settings: DocumentSettings): { details: TicketVoucherDetails; costs: HotelVoucherCosts } {
  const { clientId, guest, phone, whatsapp, email, consultant, adults, children, childAges, infants, tripType, journeys, passengers, seating } = quote;
  const { supplier, price } = priceTicket(mode, quote, costs);
  const policies = quote.policies.filter((p) => clean(p.lines).length);
  const blank = blankTicketVoucher(settings, mode);
  return {
    details: {
      ...blank, clientId, guest, phone, whatsapp, email, consultant, adults, children, childAges, infants, tripType, journeys: structuredClone(journeysOf({ tripType, journeys })), passengers: structuredClone(passengers), seating,
      quotationRef: from.number, bookingRef: from.bookingRef, bookingState: "On request", terms: policies.length ? policies : blank.terms, emergency: { ...consultant },
    },
    costs: { ...blankTicketVoucherCosts(), supplier: costs.supplier, supplierContact: costs.supplierContact, cost: supplier || null, price: price || null },
  };
}

const legName = (leg: Leg) => [leg.carrier, leg.number].map((s) => s.trim()).filter(Boolean).join(" ");
const row = (label: string, amount: number | null): [string, string][] => (amount ? [[label, rupees(amount)]] : []);
export function ticketQuoteInternal(mode: TicketMode, quote: TicketQuoteDetails, costs: TicketQuoteCosts, ids: Ids): InternalSheet {
  const p = priceTicket(mode, quote, costs);
  const each = (label: string, count: number | null, fare: number | null) => row(`${count ?? 0} × ${rupees(fare ?? 0)} for each ${label}`, (count ?? 0) * (fare ?? 0));
  return {
    title: ticketTitle(mode, quote) || "Ticket quotation", ...ids, guest: quote.guest,
    sections: [
      { title: "Price", rows: [["Supplier cost", rupees(p.supplier)], ["Selling price", rupees(p.price)], ...row("Discount given", p.discount), ["Profit", rupees(p.profit)], ["Advance", rupees(p.advance)], ["Balance", rupees(p.balance)]] },
      { title: "How the price is made up", rows: [...each("adult", quote.adults, costs.adult), ...each("child", quote.children, costs.child), ...each("infant", quote.infants, costs.infant), ...p.used.flatMap((line) => row(lineName(mode, line), costs.lines[line])), ...row("Markup in the fare", p.fareShown - Math.round(p.fares))] },
      { title: "Supplier", rows: [["Name", costs.supplier], ["Contact", costs.supplierContact]] },
      { title: "Private note", rows: [], note: costs.note },
    ],
  };
}
export function ticketVoucherInternal(v: TicketVoucherDetails, costs: HotelVoucherCosts, ids: Ids): InternalSheet {
  const money = (n: number | null) => (n === null ? "" : rupees(n));
  return {
    title: ticketTitle(v.mode, v) || "Ticket confirmation", ...ids, guest: v.guest,
    sections: [
      { title: "Money", rows: [["Supplier cost", money(costs.cost)], ["Selling price", money(costs.price)], ["Profit", costs.price !== null && costs.cost !== null ? rupees(costs.price - costs.cost) : ""], ["Paid by customer", money(costs.paid)], ["Balance from customer", costs.price !== null ? rupees(costs.price - (costs.paid ?? 0)) : ""]] },
      { title: "Supplier", rows: [["Name", costs.supplier], ["Contact", costs.supplierContact], ["Payment to supplier", costs.supplierPayment], ["Booking reference", v.confirmationNumber], ...legsOf(v).filter((l) => l.pnr.trim()).map((l): [string, string] => [`PNR, ${legName(l) || placeName(l.from)}`, l.pnr.trim()])] },
      { title: "Private note", rows: [], note: costs.note },
    ],
  };
}

/** What is missing or can't be right about the flights or trains themselves. */
function tripProblems(mode: TicketMode, trip: Trip & Party, today: string, at: { trip: number; people: number }): Problem[] {
  const list: Problem[] = [];
  const legs = legsOf(trip);
  const say = (text: string, serious?: boolean) => list.push({ step: at.trip, text, serious });
  if (!legs.length) say(`Add a ${mode}.`, true);
  if (trip.tripType !== "One way" && journeysOf(trip).filter((j) => j.legs.some(filled)).length < 2) say(trip.tripType === "Round trip" ? `Add the ${mode} back, or choose “One way”.` : "Add the next journey, or choose “One way”.", true);
  for (const leg of legs) {
    const name = legName(leg) || `The ${mode}${leg.from ? ` from ${placeName(leg.from)}` : ""}`;
    if (!leg.from.trim() || !leg.to.trim()) say(`${name}: say where it leaves from and where it goes.`, true);
    if (!leg.date) say(`${name}: choose the date.`, true);
    else if (leg.date < today) say(`${name}: the date is in the past.`);
    if (!leg.time || !leg.arriveTime) say(`${name}: add ${!leg.time ? "the departure time" : "the arrival time"}.`);
    const minutes = between(leg.date, leg.time, leg.arriveDate || leg.date, leg.arriveTime);
    // A flight east across the date line can land at an earlier local time, so for flights this is only a question.
    if (minutes !== null && minutes <= 0) say(`${name} arrives before it leaves. Check the arrival date.`, mode === "train");
  }
  const journeys = journeysOf(trip).map((j) => j.legs.filter(filled));
  for (const journey of journeys) journey.forEach((leg, i) => {
    const wait = waitBefore(journey[i - 1], leg);
    const name = legName(leg) || `The next ${mode}`;
    if (wait !== null && wait <= 0) say(`${name} leaves before the one before it arrives.`, true);
    else if (wait !== null && wait < 60) say(`There are only ${wait} minutes to change for ${name}.`);
    if (i && journey[i - 1].to.trim() && leg.from.trim() && placeName(journey[i - 1].to).toLowerCase() !== placeName(leg.from).toLowerCase()) say(`${name} leaves from ${placeName(leg.from)}, but the one before it arrives at ${placeName(journey[i - 1].to)}.`);
  });
  const next = (journeys[1] ?? [])[0]?.date, last = (journeys[0] ?? []).at(-1);
  if (trip.tripType === "Round trip" && next && last && next < (last.arriveDate || last.date)) say("The return is before the journey there. Check the dates.", true);
  const people = (trip.adults ?? 0) + (trip.children ?? 0) + (trip.infants ?? 0);
  const names = trip.passengers.filter((p) => p.name.trim()).length;
  if (!people) list.push({ step: at.people, text: "Add how many people are travelling.", serious: true });
  else if (names && names !== people) list.push({ step: at.people, text: `There ${names === 1 ? "is 1 name" : `are ${names} names`} for ${people === 1 ? "1 passenger" : `${people} passengers`}.` });
  if (mode === "flight" && (trip.infants ?? 0) > (trip.adults ?? 0)) list.push({ step: at.people, text: "There are more infants than adults. Airlines allow one infant on the lap of each adult." });
  return list;
}

export function ticketQuoteProblems(mode: TicketMode, quote: TicketQuoteDetails, costs: TicketQuoteCosts, today: string): Problem[] {
  const { price, belowCost } = priceTicket(mode, quote, costs);
  const list: Problem[] = [];
  if (!quote.guest.trim()) list.push({ step: 0, text: "Add the customer's name.", serious: true });
  if (!quote.phone.trim() && !quote.email.trim()) list.push({ step: 0, text: "Add a phone number or email for the customer." });
  if (quote.validUntil && quote.validUntil < today) list.push({ step: 0, text: "The “valid until” date has passed.", serious: true });
  list.push(...tripProblems(mode, quote, today, { trip: 1, people: 2 }));
  if (!price) list.push({ step: 3, text: "There is no price.", serious: true });
  if (belowCost) list.push({ step: 3, text: "The price is below what it costs you.", serious: true });
  if (![...quote.policies, ...quote.terms].some((g) => /cancel/i.test(g.heading) && clean(g.lines).length)) list.push({ step: 4, text: "Nothing says what happens on cancellation." });
  return list;
}

export function ticketVoucherProblems(v: TicketVoucherDetails, today: string): Problem[] {
  const list: Problem[] = [];
  if (!v.guest.trim()) list.push({ step: 0, text: "Add the customer's name.", serious: true });
  list.push(...tripProblems(v.mode, v, today, { trip: 1, people: 2 }));
  const legs = legsOf(v);
  const missing = legs.filter((l) => !l.pnr.trim());
  if (v.bookingState === "Confirmed" && legs.length && missing.length) list.push({ step: 1, text: missing.length === legs.length ? "It says Confirmed, but there is no PNR." : `There is no PNR for ${missing.map((l) => legName(l) || placeName(l.from)).join(", ")}.`, serious: missing.length === legs.length });
  if (v.bookingState === "On request" && legs.length && !missing.length) list.push({ step: 0, text: "It still says “On request”, but you have the PNR. Change the booking status to Confirmed." });
  if (!v.passengers.some((p) => p.name.trim())) list.push({ step: 2, text: "Add the passengers' names as they are on their ID.", serious: true });
  if (!v.emergency.phone.trim()) list.push({ step: 3, text: "Add a number the customer can call for help." });
  return list;
}

/** One line for each flight or train, for a message. */
export const legText = (leg: Leg) => `${legName(leg) || "Journey"}: ${placeName(leg.from)} to ${placeName(leg.to)}, ${[formatDay(leg.date), leg.time].filter(Boolean).join(", ")}${leg.pnr.trim() ? `. PNR ${leg.pnr.trim()}` : ""}`;
export const legsText = (trip: Pick<Trip, "tripType" | "journeys">) => legsOf(trip).map(legText);
