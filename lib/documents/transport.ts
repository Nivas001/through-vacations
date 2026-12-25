import { formatINR } from "@/lib/site";
import { indiaDate } from "@/lib/travel/types";
import { plusDays } from "@/lib/travel/group-trips";
import type { InternalSheet, TransportQuotation, TransportVoucher } from "./contents";
import { coverFor, type Cover, type CoverName } from "./cover";
import { amountOf, bankOf, blankHotelVoucherCosts, BOOKING_STATES, clean, companyOf, groups, nightsBetween, rupees, sum, type HotelVoucherCosts, type Problem, type VoucherSource } from "./hotel";
import { dayDate, newId, type Amount, type Bank, type DocumentSettings, type TermsGroup, type TourDetails } from "./tour";

export const TRIP_TYPES = ["One way", "Round trip", "Multi-day", "Local"] as const;
export const VEHICLE_TYPES = ["Sedan", "SUV", "Innova", "Innova Crysta", "Tempo Traveller", "Mini Bus", "Coach Bus", "Luxury Bus", "Bike Rental"] as const;

type Person = { clientId: string; guest: string; phone: string; whatsapp: string; email: string; consultant: { name: string; phone: string }; date: string };
/** What happens on one day, one stop or activity a line. Its date follows from the first day of the trip. */
export type TransportDay = { id: string; title: string; plan: string };
type Trip = {
  tripName: string; tripType: "" | (typeof TRIP_TYPES)[number]; pickup: string; pickupMap: string; drop: string; via: string[];
  startDate: string; startTime: string; endDate: string; passengers: number | null; luggage: string; schedule: TransportDay[];
};

/** One kind of vehicle in a quotation. */
export type TransportVehicle = { id: string; type: string; model: string; seats: number | null; ac: "" | "AC" | "Non-AC"; count: number | null; luggage: string };

/** What can be part of the price, or charged separately once it is known. */
export const CHARGES = {
  fuel: "Fuel", bata: "Driver bata", toll: "Toll", parking: "Parking", state: "State permit", interstate: "Interstate permit", night: "Night driving", hill: "Hill station charge", waiting: "Extra waiting time",
} as const;
export type Charge = keyof typeof CHARGES;
/** `rate` is how an extra is worded, for example "₹500 a day". */
export type ChargeTerm = { is: "" | "included" | "extra"; rate: string };

export type TransportQuoteDetails = Person & Trip & {
  enquiryRef: string; validUntil: string;
  /** Used only while the dates don't say how long the trip is. */
  days: number | null;
  /** Kilometres in the price, the daily limit, and what each one beyond that costs the customer. */
  km: number | null; kmPerDay: number | null; extraKm: number | null;
  vehicles: TransportVehicle[]; covers: Record<Charge, ChargeTerm>;
  payment: { advance: Amount; advanceDue: string; balanceDue: string };
  /** Whether a discount and tax print as their own lines. */
  showBreakdown: boolean;
  inclusions: string[]; exclusions: string[]; policies: TermsGroup[]; bank: Bank & { show: boolean }; terms: TermsGroup[]; signature: boolean; cover?: Cover;
};

export type VehicleRate = { by: "package" | "day" | "km"; rate: number | null; /** The least that is charged for each day, when paying by kilometre. */ minKm: number | null };
/** Amounts for the whole trip, except driver bata, which is for one driver for one day. */
export const TRIP_COSTS = { night: "Night charges", toll: "Toll", parking: "Parking", state: "State permit", interstate: "Interstate permit", hill: "Hill station charges", waiting: "Waiting charges", other: "Other charges" } as const;
export type TransportQuoteCosts = {
  vehicles: Record<string, VehicleRate>; lump: number | null; extraKm: number | null; extraKmRate: number | null; bata: number | null; trip: Record<keyof typeof TRIP_COSTS, number | null>;
  service: number | null; markup: Amount; discount: Amount; tax: Amount; final: number | null; supplier: string; supplierContact: string; note: string;
};

/** One actual vehicle on a voucher, with the person driving it. */
export type VoucherVehicle = {
  id: string; type: string; model: string; seats: number | null; ac: "" | "AC" | "Non-AC"; number: string; colour: string;
  driver: string; driverPhone: string; driverPhone2: string; reportTime: string; reportPlace: string;
};
export type TransportVoucherDetails = Person & Trip & {
  quotationRef: string; bookingRef: string; bookingState: (typeof BOOKING_STATES)[number]; vehicles: VoucherVehicle[];
  returnTime: string; returnFrom: string; returnTo: string;
  reporting: string; instructions: string[]; notes: string[]; payment: string; terms: TermsGroup[]; emergency: { name: string; phone: string };
};

export const blankTransportDay = (): TransportDay => ({ id: newId(), title: "", plan: "" });
export const blankVehicle = (): TransportVehicle => ({ id: newId(), type: "", model: "", seats: null, ac: "AC", count: 1, luggage: "" });
export const blankVoucherVehicle = (): VoucherVehicle => ({ id: newId(), type: "", model: "", seats: null, ac: "AC", number: "", colour: "", driver: "", driverPhone: "", driverPhone2: "", reportTime: "", reportPlace: "" });
export const blankRate = (): VehicleRate => ({ by: "package", rate: null, minKm: null });

const person = (settings: DocumentSettings): Person => ({ clientId: "", guest: "", phone: "", whatsapp: "", email: "", consultant: settings.consultants[0] ?? { name: "", phone: "" }, date: indiaDate() });
const blankTrip = (): Trip => ({ tripName: "", tripType: "", pickup: "", pickupMap: "", drop: "", via: [], startDate: "", startTime: "", endDate: "", passengers: null, luggage: "", schedule: [] });
const blankCovers = () => Object.fromEntries(Object.keys(CHARGES).map((key) => [key, { is: "", rate: "" }])) as Record<Charge, ChargeTerm>;

export const blankTransportQuote = (settings: DocumentSettings): TransportQuoteDetails => ({
  ...person(settings), ...blankTrip(), enquiryRef: "", validUntil: plusDays(indiaDate(), settings.validDays), days: null, km: null, kmPerDay: null, extraKm: null, vehicles: [blankVehicle()], covers: blankCovers(),
  payment: { advance: { kind: "%", value: settings.advancePercent }, advanceDue: "", balanceDue: "" }, showBreakdown: true, inclusions: [], exclusions: [], policies: structuredClone(settings.transportPolicies),
  bank: { ...settings.bank, show: Boolean(settings.bank.account || settings.bank.upi) }, terms: structuredClone(settings.terms), signature: Boolean(settings.signature.name),
});
export const blankTransportQuoteCosts = (): TransportQuoteCosts => ({
  vehicles: {}, lump: null, extraKm: null, extraKmRate: null, bata: null, trip: { night: null, toll: null, parking: null, state: null, interstate: null, hill: null, waiting: null, other: null },
  service: null, markup: { kind: "%", value: null }, discount: { kind: "₹", value: null }, tax: { kind: "%", value: null }, final: null, supplier: "", supplierContact: "", note: "",
});
export function blankTransportVoucher(settings: DocumentSettings): TransportVoucherDetails {
  const base = person(settings);
  return {
    ...base, ...blankTrip(), quotationRef: "", bookingRef: "", bookingState: "Confirmed", vehicles: [blankVoucherVehicle()], returnTime: "", returnFrom: "", returnTo: "",
    reporting: "", instructions: [...settings.transportInstructions], notes: [], payment: "", terms: [], emergency: { ...base.consultant },
  };
}
export const blankTransportVoucherCosts = blankHotelVoucherCosts;

/** Days from the dates, both ends counted. Without a last day, the number typed, or one. */
export const tripDays = (trip: Pick<TransportQuoteDetails, "startDate" | "endDate" | "days">) =>
  trip.startDate && trip.endDate >= trip.startDate ? nightsBetween(trip.startDate, trip.endDate) + 1 : Math.max(1, trip.days ?? 1);
/** The last day, also when only the number of days is known. */
const lastDay = (trip: Pick<TransportQuoteDetails, "startDate" | "endDate" | "days">) => trip.endDate || (trip.startDate && (trip.days ?? 0) > 1 ? plusDays(trip.startDate, trip.days! - 1) : "");

/** Whole rupees. Each line a customer may see is rounded by itself, so the lines always add up to the total. */
export function priceTransport(quote: TransportQuoteDetails, costs: TransportQuoteCosts) {
  const days = tripDays(quote);
  const vehicles = quote.vehicles.map((vehicle) => {
    const { by, rate, minKm } = costs.vehicles[vehicle.id] ?? blankRate();
    const units = by === "package" ? 1 : by === "day" ? days : Math.max(quote.km ?? 0, (minKm ?? 0) * days);
    return { id: vehicle.id, by, units, total: (rate ?? 0) * units * (vehicle.count ?? 0) };
  });
  const count = sum(quote.vehicles.map((v) => v.count));
  const extraKm = (costs.extraKm ?? 0) * (costs.extraKmRate ?? 0);
  const bata = (costs.bata ?? 0) * days * count;
  const supplier = Math.round(costs.lump ?? sum(vehicles.map((v) => v.total)) + extraKm + bata + sum(Object.values(costs.trip)));
  const before = Math.round(supplier + (costs.service ?? 0) + amountOf(costs.markup, supplier));
  const discount = Math.min(before, Math.round(amountOf(costs.discount, before)));
  const tax = Math.round(amountOf(costs.tax, before - discount));
  const worked = before - discount + tax;
  const price = costs.final ?? worked;
  // Tax is collected for the government, so it is never profit.
  const earned = price - (costs.final === null ? tax : 0);
  const advance = Math.min(price, Math.max(0, Math.round(amountOf(quote.payment.advance, price))));
  return { days, vehicles, count, extraKm, bata, supplier, before, discount, tax, worked, price, profit: earned - supplier, belowCost: price > 0 && earned < supplier, advance, balance: price - advance };
}

export const vehicleName = (v: Pick<TransportVehicle, "type" | "model">) => [v.type, v.model].map((s) => s.trim()).filter(Boolean).join(", ") || "Vehicle";
const seatsOf = (seats: number | null) => (seats ? `${seats} seats` : undefined);
const people = (n: number | null) => (n ? `${n} ${n === 1 ? "passenger" : "passengers"}` : undefined);
const scheduleOf = (trip: Trip) => trip.schedule.filter((day) => day.title.trim() || day.plan.trim()).map((day) => ({
  // Its own place in the full list, so a blank day in between doesn't move the dates.
  date: dayDate(trip, trip.schedule.indexOf(day)) || undefined, number: trip.schedule.indexOf(day) + 1, title: day.title.trim() || undefined, plan: clean(day.plan.split("\n").map((line) => line.replace(/^\s*[-•*]\s*/, ""))),
}));
export const tripName = (trip: Pick<Trip, "tripName" | "pickup" | "drop" | "tripType">) =>
  trip.tripName.trim() || (trip.pickup.trim() && trip.drop.trim() ? `${trip.pickup.trim()} to ${trip.drop.trim()}` : trip.drop.trim() || trip.pickup.trim() || (trip.tripType ? `${trip.tripType} trip` : ""));
export const transportCover = (trip: Pick<Trip, "tripName" | "pickup" | "drop" | "via">): CoverName => coverFor(trip.tripName, trip.drop, ...trip.via, trip.pickup);
const tripOf = (trip: Trip) => ({
  name: tripName(trip) || "Transport", type: trip.tripType || undefined, pickup: trip.pickup.trim() || undefined, pickupMap: trip.pickupMap.trim() || undefined, drop: trip.drop.trim() || undefined, via: clean(trip.via),
  startDate: trip.startDate || undefined, startTime: trip.startTime.trim() || undefined, luggage: trip.luggage.trim() || undefined,
});

type Ids = { thvId: string; number: string };

export function transportQuoteContents(quote: TransportQuoteDetails, costs: TransportQuoteCosts, settings: Pick<DocumentSettings, "company" | "signature">, ids: Ids): TransportQuotation {
  const { price, before, discount, tax, days, advance, balance } = priceTransport(quote, costs);
  const charges = (Object.keys(CHARGES) as Charge[]).map((key) => ({ label: CHARGES[key], ...quote.covers[key] }));
  const known = Boolean(quote.endDate || quote.days);
  return {
    company: companyOf(settings), thvId: ids.thvId, number: ids.number, date: quote.date, validUntil: quote.validUntil || undefined, guest: quote.guest.trim() || "Guest",
    consultant: { name: quote.consultant.name, phone: quote.consultant.phone },
    trip: { ...tripOf(quote), endDate: lastDay(quote) || undefined, days: known ? days : undefined, km: quote.km || undefined, kmPerDay: quote.kmPerDay || undefined }, people: people(quote.passengers),
    vehicles: quote.vehicles.filter((v) => v.count && (v.type.trim() || v.model.trim())).map((v) => ({ name: vehicleName(v), count: v.count!, seats: seatsOf(v.seats), ac: v.ac || undefined, luggage: v.luggage.trim() || undefined })),
    schedule: scheduleOf(quote), price: price || undefined,
    breakdown: price && quote.showBreakdown && costs.final === null && (discount || tax) ? [
      { label: "Trip price", amount: before }, ...(discount ? [{ label: "Discount", amount: -discount }] : []), ...(tax ? [{ label: "Tax", amount: tax }] : []),
    ] : [],
    payments: price ? [{ label: "Advance to book", amount: advance, due: quote.payment.advanceDue || undefined }, { label: "Balance", amount: balance, due: quote.payment.balanceDue || undefined }].filter((p) => p.amount > 0) : [],
    inclusions: [...charges.filter((c) => c.is === "included").map((c) => c.label), ...clean(quote.inclusions)],
    extras: [
      ...(quote.extraKm ? [{ label: "Each extra kilometre", rate: formatINR(quote.extraKm) }] : []),
      ...charges.filter((c) => c.is === "extra").map((c) => ({ label: c.label, rate: c.rate.trim() || "As charged on the trip" })),
    ],
    exclusions: clean(quote.exclusions), policies: groups(quote.policies), bank: bankOf(quote.bank), terms: groups(quote.terms),
    signature: quote.signature && settings.signature.name ? { name: settings.signature.name, role: settings.signature.role || undefined } : undefined, cover: quote.cover || transportCover(quote),
  };
}

/** The passenger's voucher. The operator, costs and private note are not in it. */
export function transportVoucherContents(v: TransportVoucherDetails, settings: Pick<DocumentSettings, "company">, ids: Ids): TransportVoucher {
  const back = { date: v.endDate, time: v.returnTime.trim(), from: v.returnFrom.trim(), to: v.returnTo.trim() };
  return {
    company: companyOf(settings), number: ids.number, thvId: ids.thvId || undefined, date: v.date, status: v.bookingState, bookingRef: v.bookingRef || undefined, quotationRef: v.quotationRef || undefined,
    guest: { name: v.guest.trim() || "Guest", phone: v.phone.trim() || undefined, people: people(v.passengers) }, trip: tripOf(v),
    back: Object.values(back).some(Boolean) ? { date: back.date || undefined, time: back.time || undefined, from: back.from || undefined, to: back.to || undefined } : undefined,
    vehicles: v.vehicles.filter((x) => x.type.trim() || x.model.trim() || x.number.trim() || x.driver.trim()).map((x) => ({
      name: vehicleName(x), seats: seatsOf(x.seats), ac: x.ac || undefined, number: x.number.trim().toUpperCase() || undefined, colour: x.colour.trim() || undefined,
      driver: x.driver.trim() || undefined, driverPhone: x.driverPhone.trim() || undefined, driverPhone2: x.driverPhone2.trim() || undefined, reportTime: x.reportTime.trim() || undefined, reportPlace: x.reportPlace.trim() || undefined,
    })),
    schedule: scheduleOf(v), reporting: v.reporting.trim() || undefined, instructions: clean(v.instructions), notes: clean(v.notes), payment: v.payment.trim() || undefined, terms: groups(v.terms),
    emergency: v.emergency.name.trim() || v.emergency.phone.trim() ? { name: v.emergency.name, phone: v.emergency.phone } : undefined,
  };
}

/**
 * The copies for the other side, without money. The operator's asks for the vehicle and leaves out the customer's
 * phone number. The driver's is a trip sheet for the day itself, and has it, because they need to find each other.
 */
export function transportSupplierContents(source: { quote: TransportQuoteDetails } | { voucher: TransportVoucherDetails }, audience: "operator" | "driver", settings: Pick<DocumentSettings, "company">, ids: Ids): TransportVoucher {
  const v = "voucher" in source ? source.voucher : voucherDetails(source.quote, { number: "", bookingRef: "" });
  const { quotationRef: _quotation, bookingRef: _booking, guest, ...rest } = transportVoucherContents(v, settings, ids);
  void _quotation; void _booking;
  return {
    ...rest, audience, guest: audience === "driver" ? guest : { ...guest, phone: undefined }, instructions: [], terms: [], payment: undefined,
    emergency: { name: v.consultant.name, phone: v.consultant.phone },
  };
}

/** One card for each vehicle, because each has its own number and driver. */
const VEHICLES_AT_MOST = 40;
function voucherDetails(quote: TransportQuoteDetails, from: VoucherSource, settings?: DocumentSettings): TransportVoucherDetails {
  const { clientId, guest, phone, whatsapp, email, consultant, tripName, tripType, pickup, pickupMap, drop, via, startDate, startTime, passengers, luggage, schedule } = quote;
  const vehicles = quote.vehicles.flatMap((v) => Array.from({ length: Math.min(v.count ?? 0, VEHICLES_AT_MOST) }, () => ({ ...blankVoucherVehicle(), type: v.type, model: v.model, seats: v.seats, ac: v.ac, reportTime: startTime }))).slice(0, VEHICLES_AT_MOST);
  const blank: Pick<TransportVoucherDetails, "instructions" | "date"> = { instructions: [...(settings?.transportInstructions ?? [])], date: indiaDate() };
  return {
    clientId, guest, phone, whatsapp, email, consultant, ...blank, tripName, tripType, pickup, pickupMap, drop, via, startDate, startTime, endDate: lastDay(quote), passengers, luggage, schedule,
    quotationRef: from.number, bookingRef: from.bookingRef, bookingState: "On request", vehicles: vehicles.length ? vehicles : [blankVoucherVehicle()],
    returnTime: "", returnFrom: "", returnTo: tripType === "Round trip" ? pickup : "", reporting: "", notes: [], payment: "", terms: quote.policies.filter((p) => clean(p.lines).length), emergency: { ...consultant },
  };
}

/** A voucher filled in from an accepted transport quotation. */
export function voucherFromTransportQuote(quote: TransportQuoteDetails, costs: TransportQuoteCosts, from: VoucherSource, settings: DocumentSettings): { details: TransportVoucherDetails; costs: HotelVoucherCosts } {
  const { supplier, price } = priceTransport(quote, costs);
  return { details: voucherDetails(quote, from, settings), costs: { ...blankTransportVoucherCosts(), supplier: costs.supplier, supplierContact: costs.supplierContact, cost: supplier || null, price: price || null } };
}

/** The vehicle for a whole tour. The tour's price covers more than transport, so no money is copied. */
export function transportVoucherFromTour(tour: TourDetails, from: VoucherSource, settings: DocumentSettings): { details: TransportVoucherDetails; costs: HotelVoucherCosts } {
  const { clientId, guest, phone, whatsapp, email, consultant, transport, startDate, days } = tour;
  const passengers = (tour.adults ?? 0) + (tour.children ?? 0) + (tour.infants ?? 0);
  return {
    details: voucherDetails({
      ...blankTransportQuote(settings), clientId, guest, phone, whatsapp, email, consultant, tripName: tour.title, tripType: days.length > 1 ? "Multi-day" : "", pickup: transport.pickup, drop: transport.drop,
      startDate, endDate: startDate ? dayDate(tour, days.length - 1) : "", passengers: passengers || null, policies: [], vehicles: [{ ...blankVehicle(), type: transport.vehicle.slice(0, 80), ac: transport.ac, count: transport.count ?? 1 }],
      schedule: days.map((day) => ({ id: day.id, title: day.title || [day.from, day.to].filter(Boolean).join(" to "), plan: day.activities })),
    }, from, settings),
    costs: blankTransportVoucherCosts(),
  };
}

const COUNT = { package: "for the trip", day: "days", km: "km" } as const;
export function transportQuoteInternal(quote: TransportQuoteDetails, costs: TransportQuoteCosts, ids: Ids): InternalSheet {
  const p = priceTransport(quote, costs);
  const line = (label: string, amount: number): [string, string][] => (amount ? [[label, rupees(amount)]] : []);
  return {
    title: tripName(quote) || "Transport quotation", ...{ thvId: ids.thvId, number: ids.number }, guest: quote.guest,
    sections: [
      { title: "Price", rows: [["Supplier cost", rupees(p.supplier)], ["Selling price", rupees(p.price)], ...line("Discount given", p.discount), ...(costs.final === null ? line("Tax in the price", p.tax) : []), ["Profit", rupees(p.profit)], ["Advance", rupees(p.advance)], ["Balance", rupees(p.balance)]] },
      { title: "How the cost is made up", rows: costs.lump !== null ? [["One price from the supplier", rupees(costs.lump)]] : [
        ...quote.vehicles.map((v, i): [string, string] => {
          const { by, units, total } = p.vehicles[i];
          return [`${vehicleName(v)}, ${v.count ?? 0} × ${by === "package" ? COUNT.package : `${units} ${COUNT[by]}`} × ${rupees(costs.vehicles[v.id]?.rate ?? 0)}`, rupees(total)];
        }),
        ...line("Extra kilometres", p.extraKm), ...line("Driver bata", p.bata), ...(Object.keys(TRIP_COSTS) as (keyof typeof TRIP_COSTS)[]).flatMap((key) => line(TRIP_COSTS[key], costs.trip[key] ?? 0)),
      ] },
      { title: "Supplier", rows: [["Name", costs.supplier], ["Contact", costs.supplierContact]] },
      { title: "Private note", rows: [], note: costs.note },
    ],
  };
}
export function transportVoucherInternal(v: TransportVoucherDetails, costs: HotelVoucherCosts, ids: Ids): InternalSheet {
  const money = (n: number | null) => (n === null ? "" : rupees(n));
  return {
    title: tripName(v) || "Transport voucher", thvId: ids.thvId, number: ids.number, guest: v.guest,
    sections: [
      { title: "Money", rows: [["Supplier cost", money(costs.cost)], ["Selling price", money(costs.price)], ["Profit", costs.price !== null && costs.cost !== null ? rupees(costs.price - costs.cost) : ""], ["Paid by customer", money(costs.paid)], ["Balance from customer", costs.price !== null ? rupees(costs.price - (costs.paid ?? 0)) : ""]] },
      { title: "Supplier", rows: [["Name", costs.supplier], ["Contact", costs.supplierContact], ["Payment to supplier", costs.supplierPayment]] },
      { title: "Vehicles", rows: v.vehicles.map((x): [string, string] => [vehicleName(x), [x.number, x.driver, x.driverPhone].filter(Boolean).join(", ") || "Not given yet"]) },
      { title: "Private note", rows: [], note: costs.note },
    ],
  };
}

const wrongWay = (trip: Pick<Trip, "startDate" | "endDate">) => Boolean(trip.startDate && trip.endDate && trip.endDate < trip.startDate);
export function transportQuoteProblems(quote: TransportQuoteDetails, costs: TransportQuoteCosts, today: string): Problem[] {
  const list: Problem[] = [];
  const { price, belowCost } = priceTransport(quote, costs);
  const seats = sum(quote.vehicles.map((v) => (v.seats ?? 0) * (v.count ?? 0)));
  if (!quote.guest.trim()) list.push({ step: 0, text: "Add the customer's name.", serious: true });
  if (!quote.phone.trim() && !quote.email.trim()) list.push({ step: 0, text: "Add a phone number or email for the customer." });
  if (quote.validUntil && quote.validUntil < today) list.push({ step: 0, text: "The “valid until” date has passed.", serious: true });
  if (!quote.pickup.trim()) list.push({ step: 1, text: "Add the pickup place.", serious: true });
  if (!quote.drop.trim() && quote.tripType !== "Local") list.push({ step: 1, text: "Add the drop place." });
  if (!quote.startDate) list.push({ step: 1, text: "Choose the pickup date.", serious: true });
  else if (quote.startDate < today) list.push({ step: 1, text: "The pickup date is in the past." });
  if (wrongWay(quote)) list.push({ step: 1, text: "The return date is before the pickup date.", serious: true });
  if (!quote.vehicles.some((v) => v.count && (v.type.trim() || v.model.trim()))) list.push({ step: 2, text: "Choose a vehicle.", serious: true });
  if (quote.passengers && seats && quote.vehicles.every((v) => v.seats) && seats < quote.passengers) list.push({ step: 2, text: `The vehicles have ${seats} seats for ${quote.passengers} passengers.`, serious: true });
  if (!price) list.push({ step: 3, text: "There is no price.", serious: true });
  if (belowCost) list.push({ step: 3, text: "The price is below what it costs you.", serious: true });
  if (Object.values(quote.covers).every((c) => !c.is)) list.push({ step: 3, text: "Nothing says whether fuel, driver bata, toll and permits are in the price." });
  if (![...quote.policies, ...quote.terms].some((g) => /cancel/i.test(g.heading) && clean(g.lines).length)) list.push({ step: 4, text: "Nothing says what happens on cancellation." });
  return list;
}

export function transportVoucherProblems(v: TransportVoucherDetails, today: string): Problem[] {
  const list: Problem[] = [];
  const missing = v.vehicles.filter((x) => !x.number.trim() || !x.driver.trim() || !x.driverPhone.trim()).length;
  if (!v.guest.trim()) list.push({ step: 0, text: "Add the passenger's name.", serious: true });
  if (!v.pickup.trim()) list.push({ step: 1, text: "Add the pickup address.", serious: true });
  if (!v.startDate) list.push({ step: 1, text: "Choose the pickup date.", serious: true });
  else if (v.startDate < today) list.push({ step: 1, text: "The pickup date is in the past." });
  if (!v.startTime.trim()) list.push({ step: 1, text: "Add the pickup time.", serious: true });
  if (wrongWay(v)) list.push({ step: 1, text: "The return date is before the pickup date.", serious: true });
  if (missing) list.push({ step: 2, text: `${v.vehicles.length === 1 ? "The vehicle number, driver's name or driver's phone is" : `Driver or vehicle details are`} missing${v.vehicles.length > 1 ? ` for ${missing} of ${v.vehicles.length} vehicles` : ""}. The voucher says they will follow, so send it again once you have them.` });
  if (!missing && v.bookingState === "On request") list.push({ step: 0, text: "It still says “On request”. Change the booking status to Confirmed once the operator agrees." });
  if (!v.emergency.phone.trim()) list.push({ step: 3, text: "Add a number the passenger can call for help." });
  return list;
}
