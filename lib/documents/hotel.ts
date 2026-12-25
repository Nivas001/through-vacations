import { COMPANY } from "@/lib/site";
import { indiaDate } from "@/lib/travel/types";
import { plusDays } from "@/lib/travel/group-trips";
import type { HotelQuotation, HotelVoucher, InternalSheet } from "./contents";
import { coverFor, type Cover, type CoverName } from "./cover";
import { peopleText } from "./tour-contents";
import {
  HOTEL_CATEGORIES, MEAL_PLANS, newId, SHARING, stayDates, type Amount, type Bank, type DocumentSettings, type TermsGroup, type TourDetails, type TourOption, type TourStay,
} from "./tour";

export const SUPPLIER_PAYMENTS = ["Not paid", "Part paid", "Paid"] as const;
export const BOOKING_STATES = ["Confirmed", "On request", "Cancelled"] as const;

export type HotelInfo = {
  name: string; category: "" | (typeof HOTEL_CATEGORIES)[number]; address: string; city: string; phone: string; reception: string; email: string; website: string;
  mapUrl: string; photos: string[]; description: string;
};
export type HotelRoom = {
  id: string; category: string; type: string; occupancy: "" | (typeof SHARING)[number]; rooms: number | null; extraBeds: number | null; childrenWithoutBed: number | null;
  mealPlan: "" | keyof typeof MEAL_PLANS;
  /** Voucher only: the room's own number or reference, and who sleeps there. */
  reference: string; guests: string;
};
type Person = { clientId: string; guest: string; phone: string; whatsapp: string; email: string; consultant: { name: string; phone: string }; date: string };
type Party = { adults: number | null; children: number | null; childAges: string; infants: number | null };
type StayTimes = { checkIn: string; checkInTime: string; checkOut: string; checkOutTime: string };

export type HotelQuoteDetails = Person & Party & StayTimes & {
  enquiryRef: string; validUntil: string; hotel: HotelInfo; rooms: HotelRoom[]; mealRequests: string;
  payment: { advance: Amount; advanceDue: string; balanceDue: string }; showRates: boolean;
  inclusions: string[]; exclusions: string[]; policies: TermsGroup[]; bank: Bank & { show: boolean }; terms: TermsGroup[]; signature: boolean; cover?: Cover;
};
export type HotelQuoteCosts = {
  rates: Record<string, number | null>; lump: number | null; extraBed: number | null; meals: number | null; guests: number | null; taxes: number | null; other: number | null;
  service: number | null; markup: Amount; discount: Amount; final: number | null; supplier: string; supplierContact: string; note: string;
};

export type VoucherVisit = { id: string; date: string; time: string; duration: string };
export type HotelVoucherDetails = Person & Party & StayTimes & {
  quotationRef: string; bookingRef: string; bookingState: (typeof BOOKING_STATES)[number]; nationality: string; otherGuests: string[];
  hotel: HotelInfo; confirmationNumber: string; confirmedBy: string;
  /** Day use has short visits, such as a refreshment stop, in place of nights. */
  use: "stay" | "day"; visits: VoucherVisit[]; earlyCheckIn: boolean; lateCheckOut: boolean;
  rooms: HotelRoom[]; inclusions: string[]; requests: string[]; breakfast: string; instructions: string[]; terms: TermsGroup[]; payment: string; emergency: { name: string; phone: string };
};
export type HotelVoucherCosts = { supplier: string; supplierContact: string; cost: number | null; price: number | null; paid: number | null; supplierPayment: "" | (typeof SUPPLIER_PAYMENTS)[number]; note: string };

export const blankHotel = (): HotelInfo => ({ name: "", category: "", address: "", city: "", phone: "", reception: "", email: "", website: "", mapUrl: "", photos: [], description: "" });
export const blankRoom = (): HotelRoom => ({ id: newId(), category: "", type: "", occupancy: "Double", rooms: 1, extraBeds: null, childrenWithoutBed: null, mealPlan: "", reference: "", guests: "" });
export const blankVisit = (): VoucherVisit => ({ id: newId(), date: "", time: "", duration: "" });

const person = (settings: DocumentSettings): Person & Party & StayTimes => ({
  clientId: "", guest: "", phone: "", whatsapp: "", email: "", consultant: settings.consultants[0] ?? { name: "", phone: "" }, date: indiaDate(),
  adults: 2, children: null, childAges: "", infants: null, checkIn: "", checkInTime: "", checkOut: "", checkOutTime: "",
});

export const blankHotelQuote = (settings: DocumentSettings): HotelQuoteDetails => ({
  ...person(settings), enquiryRef: "", validUntil: plusDays(indiaDate(), settings.validDays), hotel: blankHotel(), rooms: [blankRoom()], mealRequests: "",
  payment: { advance: { kind: "%", value: settings.advancePercent }, advanceDue: "", balanceDue: "" }, showRates: true,
  inclusions: [], exclusions: [], policies: structuredClone(settings.hotelPolicies), bank: { ...settings.bank, show: Boolean(settings.bank.account || settings.bank.upi) },
  terms: structuredClone(settings.terms), signature: Boolean(settings.signature.name),
});
export const blankHotelQuoteCosts = (): HotelQuoteCosts => ({
  rates: {}, lump: null, extraBed: null, meals: null, guests: null, taxes: null, other: null, service: null, markup: { kind: "%", value: null }, discount: { kind: "₹", value: null }, final: null,
  supplier: "", supplierContact: "", note: "",
});
export function blankHotelVoucher(settings: DocumentSettings): HotelVoucherDetails {
  const base = person(settings);
  return {
    ...base, quotationRef: "", bookingRef: "", bookingState: "Confirmed", nationality: "", otherGuests: [], hotel: blankHotel(), confirmationNumber: "", confirmedBy: "",
    use: "stay", visits: [], earlyCheckIn: false, lateCheckOut: false, rooms: [blankRoom()], inclusions: [], requests: [], breakfast: "",
    instructions: [...settings.hotelInstructions], terms: [], payment: "", emergency: { ...base.consultant },
  };
}
export const blankHotelVoucherCosts = (): HotelVoucherCosts => ({ supplier: "", supplierContact: "", cost: null, price: null, paid: null, supplierPayment: "", note: "" });

export const nightsBetween = (from: string, to: string) => (from && to > from ? Math.round((Date.parse(to) - Date.parse(from)) / 86_400_000) : 0);
export const sum = (values: (number | null | undefined)[]) => values.reduce<number>((total, value) => total + (value ?? 0), 0);
export const amountOf = (amount: Amount, base: number) => (amount.kind === "%" ? (base * (amount.value ?? 0)) / 100 : amount.value ?? 0);

/** Whole rupees, rounded once at the end. */
export function priceHotel(quote: HotelQuoteDetails, costs: HotelQuoteCosts) {
  const nights = nightsBetween(quote.checkIn, quote.checkOut);
  const rooms = quote.rooms.map((room) => ({ id: room.id, total: (costs.rates[room.id] ?? 0) * (room.rooms ?? 0) * nights }));
  const supplier = costs.lump ?? sum(rooms.map((r) => r.total)) + sum([costs.extraBed, costs.meals, costs.guests, costs.taxes, costs.other]);
  const markup = amountOf(costs.markup, supplier);
  const before = supplier + (costs.service ?? 0) + markup;
  const discount = amountOf(costs.discount, before);
  const worked = Math.max(0, Math.round(before - discount));
  const price = costs.final ?? worked;
  const count = sum(quote.rooms.map((room) => room.rooms));
  const advance = Math.min(price, Math.max(0, Math.round(amountOf(quote.payment.advance, price))));
  return {
    nights, rooms, count, supplier, worked, price, profit: price - supplier, belowCost: price > 0 && price < supplier,
    perNight: nights ? Math.round(price / nights) : 0, perRoom: nights && count ? Math.round(price / nights / count) : 0, advance, balance: price - advance,
  };
}

export const clean = (lines: string[]) => lines.map((line) => line.trim()).filter(Boolean);
export const groups = (all: TermsGroup[]) => all.map(({ heading, lines }) => ({ heading: heading.trim() || undefined, lines: clean(lines) })).filter((g) => g.lines.length);
const starOf = (category: HotelInfo["category"]) => (category === "Resort" ? "Resort" as const : category ? Number(category) : undefined);
export const companyOf = ({ company }: Pick<DocumentSettings, "company">) => ({ name: COMPANY.brand, legalName: COMPANY.legalName, tagline: COMPANY.tagline, phone: company.phone, email: company.email, website: company.website, address: company.address });
const roomName = (room: HotelRoom) => [room.category, room.type].map((s) => s.trim()).filter(Boolean).join(", ") || "Room";
const extrasOf = (room: HotelRoom) => [
  room.extraBeds && `${room.extraBeds} extra ${room.extraBeds === 1 ? "bed" : "beds"}`,
  room.childrenWithoutBed && `${room.childrenWithoutBed} ${room.childrenWithoutBed === 1 ? "child" : "children"} without bed`,
].filter((s): s is string => Boolean(s));

export const hotelCover = (hotel: Pick<HotelInfo, "name" | "city" | "address">): CoverName => coverFor(hotel.city, hotel.name, hotel.address);

type Ids = { thvId: string; number: string };

/** The customer's quotation. The hotel's phone, email and website stay off it: they are the team's contacts, and go on the voucher once booked. */
export function hotelQuoteContents(quote: HotelQuoteDetails, costs: HotelQuoteCosts, settings: Pick<DocumentSettings, "company" | "signature">, ids: Ids): HotelQuotation {
  const { price, perNight, perRoom, nights, advance, balance } = priceHotel(quote, costs);
  const rooms = quote.rooms.filter((room) => room.rooms);
  return {
    company: companyOf(settings), thvId: ids.thvId, number: ids.number, date: quote.date, validUntil: quote.validUntil || undefined,
    guest: quote.guest.trim() || "Guest", consultant: { name: quote.consultant.name, phone: quote.consultant.phone },
    hotel: {
      name: quote.hotel.name.trim() || "Hotel", category: starOf(quote.hotel.category), address: quote.hotel.address.trim() || undefined, city: quote.hotel.city.trim() || undefined,
      mapUrl: quote.hotel.mapUrl.trim() || undefined, photos: quote.hotel.photos.slice(0, 3), description: quote.hotel.description.trim() || undefined,
    },
    stay: quote.checkIn && quote.checkOut ? { checkIn: quote.checkIn, checkInTime: quote.checkInTime || undefined, checkOut: quote.checkOut, checkOutTime: quote.checkOutTime || undefined, nights: nights || undefined } : undefined,
    people: peopleText(quote) || undefined,
    childAges: quote.children ? quote.childAges.trim() || undefined : undefined,
    rooms: rooms.map((room) => ({ name: roomName(room), rooms: room.rooms ?? 0, occupancy: room.occupancy || undefined, extras: extrasOf(room), mealPlan: room.mealPlan ? MEAL_PLANS[room.mealPlan] : undefined })),
    mealRequests: quote.mealRequests.trim() || undefined,
    price: price || undefined,
    // An average means little across different kinds of room, so the room price shows only when there is one kind.
    rates: price && quote.showRates && nights ? [{ label: "For one night", amount: perNight }, ...(rooms.length === 1 && (rooms[0].rooms ?? 0) > 1 ? [{ label: "One room, one night", amount: perRoom }] : [])] : [],
    payments: price ? [{ label: "Advance to book", amount: advance, due: quote.payment.advanceDue || undefined }, { label: "Balance", amount: balance, due: quote.payment.balanceDue || undefined }].filter((p) => p.amount > 0) : [],
    inclusions: clean(quote.inclusions), exclusions: clean(quote.exclusions), policies: groups(quote.policies),
    bank: bankOf(quote.bank), terms: groups(quote.terms),
    signature: quote.signature && settings.signature.name ? { name: settings.signature.name, role: settings.signature.role || undefined } : undefined,
    cover: quote.cover || hotelCover(quote.hotel),
  };
}

export function bankOf(bank: Bank & { show: boolean }): HotelQuotation["bank"] {
  if (!bank.show || (!bank.account.trim() && !bank.upi.trim())) return undefined;
  return {
    holder: bank.holder, bank: bank.bank, account: bank.account, ifsc: bank.ifsc, branch: bank.branch || undefined, upi: bank.upi || undefined,
    qr: bank.showQr && bank.upi.trim() ? `upi://pay?pa=${encodeURIComponent(bank.upi.trim())}&pn=${encodeURIComponent(bank.holder.trim() || COMPANY.legalName)}&cu=INR` : undefined,
  };
}

/** The guest's voucher. The supplier, costs and team note are not in it. */
export function hotelVoucherContents(v: HotelVoucherDetails, settings: Pick<DocumentSettings, "company">, ids: Ids): HotelVoucher {
  const { hotel } = v;
  return {
    company: companyOf(settings), number: ids.number, thvId: ids.thvId || undefined, date: v.date, status: v.bookingState,
    bookingRef: v.bookingRef || undefined, quotationRef: v.quotationRef || undefined, place: hotel.city.trim() || undefined,
    hotel: {
      name: hotel.name.trim() || "Hotel", category: starOf(hotel.category), address: hotel.address.trim() || undefined, phone: hotel.phone.trim() || undefined, reception: hotel.reception.trim() || undefined,
      email: hotel.email.trim() || undefined, mapUrl: hotel.mapUrl.trim() || undefined, confirmationNumber: v.confirmationNumber.trim() || undefined, confirmedBy: v.confirmedBy.trim() || undefined, photos: hotel.photos.slice(0, 3),
    },
    guest: {
      name: v.guest.trim() || "Guest", phone: v.phone.trim() || undefined, nationality: v.nationality.trim() || undefined, others: clean(v.otherGuests),
      people: peopleText(v) || undefined, childAges: v.children ? v.childAges.trim() || undefined : undefined,
    },
    stay: v.use === "stay" && v.checkIn && v.checkOut ? { checkIn: v.checkIn, checkInTime: v.checkInTime || undefined, checkOut: v.checkOut, checkOutTime: v.checkOutTime || undefined, nights: nightsBetween(v.checkIn, v.checkOut) || undefined } : undefined,
    confirmed: v.use === "stay" ? [v.earlyCheckIn && "Early check-in", v.lateCheckOut && "Late check-out"].filter((s): s is string => Boolean(s)) : [],
    visits: v.use === "day" ? v.visits.filter((visit) => visit.date).map(({ date, time, duration }) => ({ date, time, duration })) : undefined,
    rooms: v.rooms.filter((room) => room.rooms).map((room) => ({
      type: roomName(room), rooms: room.rooms ?? 0, reference: room.reference.trim() || undefined, occupancy: room.occupancy || undefined, extras: extrasOf(room),
      mealPlan: room.mealPlan ? MEAL_PLANS[room.mealPlan] : undefined, guests: room.guests.trim() || undefined,
    })),
    inclusions: clean(v.inclusions), requests: clean(v.requests),
    instructions: [...(v.breakfast.trim() ? [`Breakfast: ${v.breakfast.trim()}`] : []), ...clean(v.instructions)],
    terms: groups(v.terms), payment: v.payment.trim() || undefined,
    emergency: v.emergency.name.trim() || v.emergency.phone.trim() ? { name: v.emergency.name, phone: v.emergency.phone } : undefined,
  };
}

/** What the hotel needs to prepare, and nothing about money or the guest's phone number. */
export function supplierContents(source: { quote: HotelQuoteDetails } | { voucher: HotelVoucherDetails }, settings: Pick<DocumentSettings, "company">, ids: Ids): HotelVoucher {
  const v: HotelVoucherDetails = "voucher" in source ? source.voucher : {
    ...source.quote, quotationRef: "", bookingRef: "", bookingState: "On request", nationality: "", otherGuests: [], confirmationNumber: "", confirmedBy: "", use: "stay", visits: [],
    earlyCheckIn: false, lateCheckOut: false, inclusions: [], requests: source.quote.mealRequests ? [source.quote.mealRequests] : [], breakfast: "", instructions: [], terms: [], payment: "", emergency: { name: "", phone: "" },
  };
  const { quotationRef: _ref, bookingRef: _booking, hotel, guest, ...rest } = hotelVoucherContents(v, settings, ids);
  void _ref; void _booking;
  return {
    ...rest, audience: "supplier", hotel: { ...hotel, photos: [], mapUrl: undefined }, guest: { ...guest, phone: undefined },
    instructions: [], terms: [], payment: undefined, emergency: { name: v.consultant.name, phone: v.consultant.phone },
  };
}

export const rupees = (n: number) => `${n < 0 ? "−" : ""}₹${Math.abs(n).toLocaleString("en-IN")}`;

export function hotelQuoteInternal(quote: HotelQuoteDetails, costs: HotelQuoteCosts, ids: Ids): InternalSheet {
  const p = priceHotel(quote, costs);
  return {
    title: quote.hotel.name || "Hotel quotation", ...{ thvId: ids.thvId, number: ids.number }, guest: quote.guest,
    sections: [
      { title: "Price", rows: [["Supplier cost", rupees(p.supplier)], ["Selling price", rupees(p.price)], ["Profit", rupees(p.profit)], ["Advance", rupees(p.advance)], ["Balance", rupees(p.balance)]] },
      { title: "How the cost is made up", rows: costs.lump !== null ? [["One price from the supplier", rupees(costs.lump)]] : [
        ...quote.rooms.map((room, i): [string, string] => [`${roomName(room)}, ${room.rooms ?? 0} × ${p.nights} nights × ${rupees(costs.rates[room.id] ?? 0)}`, rupees(p.rooms[i].total)]),
        ...([["Extra beds", costs.extraBed], ["Meals", costs.meals], ["Extra guests", costs.guests], ["Hotel taxes", costs.taxes], ["Other", costs.other]] as const).flatMap(([label, value]): [string, string][] => (value ? [[label, rupees(value)]] : [])),
      ] },
      { title: "Supplier", rows: [["Name", costs.supplier], ["Contact", costs.supplierContact]] },
      { title: "Team note", rows: [], note: costs.note },
    ],
  };
}

export function hotelVoucherInternal(v: HotelVoucherDetails, costs: HotelVoucherCosts, ids: Ids): InternalSheet {
  const money = (n: number | null) => (n === null ? "" : rupees(n));
  return {
    title: v.hotel.name || "Hotel voucher", thvId: ids.thvId, number: ids.number, guest: v.guest,
    sections: [
      { title: "Money", rows: [["Supplier cost", money(costs.cost)], ["Selling price", money(costs.price)], ["Profit", costs.price !== null && costs.cost !== null ? rupees(costs.price - costs.cost) : ""], ["Paid by customer", money(costs.paid)], ["Balance from customer", costs.price !== null ? rupees(costs.price - (costs.paid ?? 0)) : ""]] },
      { title: "Supplier", rows: [["Name", costs.supplier], ["Contact", costs.supplierContact], ["Payment to supplier", costs.supplierPayment], ["Hotel confirmation number", v.confirmationNumber], ["Confirmed by", v.confirmedBy]] },
      { title: "Team note", rows: [], note: costs.note },
    ],
  };
}

export type Problem = { step: number; text: string; serious?: boolean };

export function hotelQuoteProblems(quote: HotelQuoteDetails, costs: HotelQuoteCosts, today: string): Problem[] {
  const list: Problem[] = [];
  const { price, belowCost, nights } = priceHotel(quote, costs);
  if (!quote.guest.trim()) list.push({ step: 0, text: "Add the customer's name.", serious: true });
  if (!quote.phone.trim() && !quote.email.trim()) list.push({ step: 0, text: "Add a phone number or email for the customer." });
  if (quote.validUntil && quote.validUntil < today) list.push({ step: 0, text: "The “valid until” date has passed.", serious: true });
  if (!quote.hotel.name.trim()) list.push({ step: 1, text: "Add the hotel's name.", serious: true });
  if (!nights) list.push({ step: 2, text: "Choose the check-in and check-out dates.", serious: true });
  else if (quote.checkIn < today) list.push({ step: 2, text: "Check-in is in the past." });
  if (!quote.rooms.some((room) => room.rooms)) list.push({ step: 2, text: "Add at least one room.", serious: true });
  if (!price) list.push({ step: 3, text: "There is no price.", serious: true });
  if (belowCost) list.push({ step: 3, text: "The price is below what it costs you.", serious: true });
  if (![...quote.policies, ...quote.terms].some((g) => /cancel/i.test(g.heading) && clean(g.lines).length)) list.push({ step: 4, text: "Nothing says what happens on cancellation." });
  return list;
}

export function hotelVoucherProblems(v: HotelVoucherDetails, today: string): Problem[] {
  const list: Problem[] = [];
  if (!v.guest.trim()) list.push({ step: 0, text: "Add the lead guest's name.", serious: true });
  if (!v.hotel.name.trim()) list.push({ step: 1, text: "Add the hotel's name.", serious: true });
  if (!v.hotel.address.trim()) list.push({ step: 1, text: "Add the hotel's address, so the guest can find it." });
  if (!v.hotel.phone.trim() && !v.hotel.reception.trim()) list.push({ step: 1, text: "Add a phone number for the hotel." });
  if (v.bookingState === "Confirmed" && !v.confirmationNumber.trim() && !v.confirmedBy.trim()) list.push({ step: 1, text: "It says Confirmed, but there is no confirmation number or name of who confirmed it.", serious: true });
  if (v.use === "stay" && !nightsBetween(v.checkIn, v.checkOut)) list.push({ step: 2, text: "Choose the check-in and check-out dates.", serious: true });
  if (v.use === "stay" && v.checkIn && v.checkIn < today) list.push({ step: 2, text: "Check-in is in the past." });
  if (v.use === "day" && !v.visits.some((visit) => visit.date)) list.push({ step: 2, text: "Add the day and time of the visit.", serious: true });
  if (!v.rooms.some((room) => room.rooms)) list.push({ step: 2, text: "Add at least one room.", serious: true });
  if (!v.payment.trim()) list.push({ step: 3, text: "Say how the hotel is paid, for example Prepaid." });
  if (!v.emergency.phone.trim()) list.push({ step: 3, text: "Add a number the guest can call for help." });
  return list;
}

/** The quotation a voucher is made from, and its booking once there is one. */
export type VoucherSource = { number: string; bookingRef: string };

/** A voucher filled in from an accepted hotel quotation. */
export function voucherFromHotelQuote(quote: HotelQuoteDetails, costs: HotelQuoteCosts, from: VoucherSource, settings: DocumentSettings): { details: HotelVoucherDetails; costs: HotelVoucherCosts } {
  const { clientId, guest, phone, whatsapp, email, consultant, adults, children, childAges, infants, checkIn, checkInTime, checkOut, checkOutTime, hotel, rooms, inclusions, mealRequests, policies } = quote;
  const { supplier, price } = priceHotel(quote, costs);
  return {
    details: {
      ...blankHotelVoucher(settings), clientId, guest, phone, whatsapp, email, consultant, adults, children, childAges, infants, checkIn, checkInTime, checkOut, checkOutTime, hotel, rooms, inclusions,
      quotationRef: from.number, bookingRef: from.bookingRef, bookingState: "On request", requests: mealRequests ? [mealRequests] : [], terms: policies.filter((p) => clean(p.lines).length), emergency: { ...consultant },
    },
    costs: { ...blankHotelVoucherCosts(), supplier: costs.supplier, supplierContact: costs.supplierContact, cost: supplier || null, price: price || null },
  };
}

/** A voucher for one hotel of a tour. The tour's price covers the whole trip, so no money is copied. */
export function voucherFromTour(tour: TourDetails, option: TourOption, stay: TourStay, from: VoucherSource, settings: DocumentSettings): { details: HotelVoucherDetails; costs: HotelVoucherCosts } {
  const when = stayDates(tour, option, stay);
  const { clientId, guest, phone, whatsapp, email, consultant, adults, children, childAges, infants } = tour;
  return {
    details: {
      ...blankHotelVoucher(settings), clientId, guest, phone, whatsapp, email, consultant, adults, children, childAges, infants, checkIn: when.checkIn, checkOut: when.checkOut,
      hotel: { ...blankHotel(), name: stay.hotel, city: stay.location, category: stay.category, description: stay.description, mapUrl: stay.mapUrl, photos: stay.photos },
      rooms: [{ ...blankRoom(), category: stay.roomCategory, type: stay.roomType, occupancy: stay.sharing, rooms: stay.rooms, extraBeds: stay.extraBeds, childrenWithoutBed: stay.childrenWithoutBed, mealPlan: stay.mealPlan }],
      quotationRef: from.number, bookingRef: from.bookingRef, bookingState: "On request", emergency: { ...consultant },
    },
    costs: blankHotelVoucherCosts(),
  };
}
