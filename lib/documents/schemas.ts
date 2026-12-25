import { z } from "zod";
import { MEDIA_ID, MEDIA_PATH } from "@/lib/travel/media";
import { BOOKING_STATES, SUPPLIER_PAYMENTS, type HotelQuoteCosts, type HotelQuoteDetails, type HotelVoucherCosts, type HotelVoucherDetails } from "./hotel";
import { KINDS } from "./kinds";
import { isCoverName } from "./cover";
import { ACTIVITY_COSTS, INCLUDES, type ActivityQuoteCosts, type ActivityQuoteDetails, type ActivityVoucherDetails } from "./activity";
import type { SaleCosts } from "./sale";
import { CHARGES, TRIP_COSTS, TRIP_TYPES, type TransportQuoteCosts, type TransportQuoteDetails, type TransportVoucherDetails } from "./transport";
import { BERTHS, FARE_LINES, GENDERS, PASSENGER_TYPES, TRIPS, type TicketQuoteCosts, type TicketQuoteDetails, type TicketVoucherDetails } from "./ticket";
import type { Papers } from "./papers";
import { HOTEL_CATEGORIES, MEAL_PLANS, MEALS, SHARED_COSTS, SHARING, STATUSES, type DocumentSettings, type DocumentStatus, type TourCosts, type TourDetails } from "./tour";

const text = (max: number) => z.string().trim().max(max);
const id = z.string().min(1).max(100);
const day = z.string().date().or(z.literal(""));
const whole = (max: number) => z.number().int().min(0).max(max).nullable();
const money = whole(100_000_000);
const amount = z.object({ kind: z.enum(["₹", "%"]), value: z.number().min(0).max(100_000_000).nullable() })
  .refine((a) => a.kind !== "%" || (a.value ?? 0) <= 100, "A percentage can't be more than 100.");
const line = text(1000);
const list = z.array(line).max(100);
const terms = z.array(z.object({ heading: text(160), lines: list })).max(40);
const bank = { holder: text(160), bank: text(160), account: text(40), ifsc: text(20), branch: text(160), upi: text(100), showQr: z.boolean() };
const consultant = z.object({ name: text(100), phone: text(40) });
const oneOf = <T extends string>(values: readonly T[]) => z.enum(["", ...values] as ["", ...T[]]);
const isPhoto = (url: string) => url.startsWith(MEDIA_PATH) && MEDIA_ID.test(url.slice(MEDIA_PATH.length));
const photo = z.string().refine(isPhoto, "Add the photo again.");
const cover = z.string().refine((value) => !value || isCoverName(value) || isPhoto(value), "Choose the cover photo again.").optional();
export const isMapLink = (url: string) => {
  try {
    return new URL(url).protocol === "https:";
  } catch {
    return false;
  }
};

const tourDetails = z.object({
  clientId: text(100), guest: text(160), phone: text(40), whatsapp: text(40), email: z.string().trim().email().max(254).or(z.literal("")),
  consultant, title: text(160), destination: text(200), startDate: day,
  adults: whole(999), children: whole(999), childAges: text(100), infants: whole(99), date: day, validUntil: day,
  days: z.array(z.object({
    id, number: text(20), title: text(200), from: text(120), to: text(120), activities: text(6000), meals: z.array(z.enum(MEALS)).max(3),
    overnight: z.enum(["", "stay", "travel"]), overnightText: text(200),
  })).min(1).max(120),
  options: z.array(z.object({
    id, name: text(80), nights: z.record(id, id),
    stays: z.array(z.object({
      id, hotel: text(200), location: text(200), category: oneOf(HOTEL_CATEGORIES), description: text(1200), roomCategory: text(120), roomType: text(120),
      rooms: whole(500), sharing: oneOf(SHARING), extraBeds: whole(100), childrenWithoutBed: whole(100), mealPlan: oneOf(Object.keys(MEAL_PLANS) as (keyof typeof MEAL_PLANS)[]),
      checkIn: day, checkOut: day, nights: whole(365), remarks: text(600),
      mapUrl: text(1000).refine((url) => !url || isMapLink(url), "Paste the full map link, starting with https://"), photos: z.array(photo).max(3),
    })).max(40),
  })).max(20),
  transport: z.object({ vehicle: text(400), count: whole(100), ac: z.enum(["", "AC", "Non-AC"]), pickup: text(200), drop: text(200), covers: text(400) }),
  activities: z.array(z.object({
    id, name: text(200), category: text(100), location: text(200), description: text(1000), dayId: text(100), date: day,
    time: text(60), duration: text(60), provider: text(160), remarks: text(600),
  })).max(100),
  payment: z.object({ advance: amount, advanceDue: day, second: money, secondDue: day, balanceDue: day, perPerson: z.boolean() }),
  inclusions: list, exclusions: list, notes: list,
  bank: z.object({ ...bank, show: z.boolean() }), terms, signature: z.boolean(), cover,
}) satisfies z.ZodType<TourDetails>;

const stayCosts = z.object({ rate: money, extraBed: money, childWithoutBed: money, meals: money, guests: money, taxes: money, other: money });
const tourCosts = z.object({
  shared: z.object(Object.fromEntries(Object.keys(SHARED_COSTS).map((key) => [key, money])) as Record<keyof typeof SHARED_COSTS, typeof money>),
  options: z.record(id, z.object({ lump: money, stays: z.record(id, stayCosts), service: money, markup: amount, discount: amount, final: money })),
  note: text(6000),
}) satisfies z.ZodType<TourCosts>;

const email = z.string().trim().email().max(254).or(z.literal(""));
const mapUrl = text(1000).refine((url) => !url || isMapLink(url), "Paste the full map link, starting with https://");
const person = { clientId: text(100), guest: text(160), phone: text(40), whatsapp: text(40), email, consultant, date: day, adults: whole(999), children: whole(999), childAges: text(100), infants: whole(99) };
const stayTimes = { checkIn: day, checkInTime: text(40), checkOut: day, checkOutTime: text(40) };
const hotel = z.object({
  name: text(200), category: oneOf(HOTEL_CATEGORIES), address: text(400), city: text(200), phone: text(60), reception: text(60), email, website: text(200), mapUrl, photos: z.array(photo).max(3), description: text(1200),
});
const rooms = z.array(z.object({
  id, category: text(120), type: text(120), occupancy: oneOf(SHARING), rooms: whole(500), extraBeds: whole(100), childrenWithoutBed: whole(100), mealPlan: oneOf(Object.keys(MEAL_PLANS) as (keyof typeof MEAL_PLANS)[]),
  reference: text(80), guests: text(400),
})).min(1).max(60);

const hotelQuoteDetails = z.object({
  ...person, ...stayTimes, enquiryRef: text(80), validUntil: day, hotel, rooms, mealRequests: text(600),
  payment: z.object({ advance: amount, advanceDue: day, balanceDue: day }), showRates: z.boolean(),
  inclusions: list, exclusions: list, policies: terms, bank: z.object({ ...bank, show: z.boolean() }), terms, signature: z.boolean(), cover,
}) satisfies z.ZodType<HotelQuoteDetails>;
const hotelQuoteCosts = z.object({
  rates: z.record(id, money), lump: money, extraBed: money, meals: money, guests: money, taxes: money, other: money, service: money, markup: amount, discount: amount, final: money,
  supplier: text(200), supplierContact: text(200), note: text(6000),
}) satisfies z.ZodType<HotelQuoteCosts>;

const hotelVoucherDetails = z.object({
  ...person, ...stayTimes, quotationRef: text(40), bookingRef: text(40), bookingState: z.enum(BOOKING_STATES), nationality: text(80), otherGuests: list,
  hotel, confirmationNumber: text(120), confirmedBy: text(120), use: z.enum(["stay", "day"]),
  visits: z.array(z.object({ id, date: day, time: text(40), duration: text(60) })).max(20), earlyCheckIn: z.boolean(), lateCheckOut: z.boolean(),
  rooms, inclusions: list, requests: list, breakfast: text(120), instructions: list, terms, payment: text(300), emergency: consultant,
}) satisfies z.ZodType<HotelVoucherDetails>;
const hotelVoucherCosts = z.object({
  supplier: text(200), supplierContact: text(200), cost: money, price: money, paid: money, supplierPayment: oneOf(SUPPLIER_PAYMENTS), note: text(6000),
}) satisfies z.ZodType<HotelVoucherCosts>;

const { adults: _a, children: _c, childAges: _g, infants: _i, ...traveller } = person;
void _a; void _c; void _g; void _i;
const ac = z.enum(["", "AC", "Non-AC"]);
const trip = {
  tripName: text(200), tripType: oneOf(TRIP_TYPES), pickup: text(300), pickupMap: mapUrl, drop: text(300), via: z.array(text(200)).max(40), startDate: day, startTime: text(40), endDate: day,
  passengers: whole(2000), luggage: text(300), schedule: z.array(z.object({ id, title: text(200), plan: text(6000) })).max(120),
};
const onePayment = z.object({ advance: amount, advanceDue: day, balanceDue: day });
const sale = { lump: money, service: money, markup: amount, discount: amount, tax: amount, final: money, supplier: text(200), supplierContact: text(200), note: text(6000) } satisfies Record<keyof SaleCosts, z.ZodTypeAny>;
/** One amount for each name in a list of them. */
const amounts = <K extends string>(names: Record<K, string>) => z.object(Object.fromEntries(Object.keys(names).map((key) => [key, money])) as Record<K, typeof money>);
const chargeTerm = z.object({ is: z.enum(["", "included", "extra"]), rate: text(120) });
const coversFor = <K extends string>(names: Record<K, string>) => z.object(Object.fromEntries(Object.keys(names).map((key) => [key, chargeTerm])) as Record<K, typeof chargeTerm>);
const transportQuoteDetails = z.object({
  ...traveller, ...trip, enquiryRef: text(80), validUntil: day, days: whole(365), km: whole(100_000), kmPerDay: whole(5000), extraKm: whole(10_000),
  vehicles: z.array(z.object({ id, type: text(80), model: text(120), seats: whole(100), ac, count: whole(100), luggage: text(120) })).min(1).max(40),
  covers: coversFor(CHARGES), payment: onePayment, showBreakdown: z.boolean(),
  inclusions: list, exclusions: list, policies: terms, bank: z.object({ ...bank, show: z.boolean() }), terms, signature: z.boolean(), cover,
}) satisfies z.ZodType<TransportQuoteDetails>;
const transportQuoteCosts = z.object({
  vehicles: z.record(id, z.object({ by: z.enum(["package", "day", "km"]), rate: money, minKm: whole(5000) })), extraKm: whole(100_000), extraKmRate: money, bata: money, trip: amounts(TRIP_COSTS), ...sale,
}) satisfies z.ZodType<TransportQuoteCosts>;
const transportVoucherDetails = z.object({
  ...traveller, ...trip, quotationRef: text(40), bookingRef: text(40), bookingState: z.enum(BOOKING_STATES),
  vehicles: z.array(z.object({
    id, type: text(80), model: text(120), seats: whole(100), ac, number: text(40), colour: text(60), driver: text(120), driverPhone: text(40), driverPhone2: text(40), reportTime: text(60), reportPlace: text(300),
  })).min(1).max(40),
  returnTime: text(40), returnFrom: text(300), returnTo: text(300), reporting: text(1000), instructions: list, notes: list, payment: text(300), terms, emergency: consultant,
}) satisfies z.ZodType<TransportVoucherDetails>;

const names = z.array(text(160)).max(200);
const activity = {
  id, name: text(200), category: text(100), location: text(300), mapUrl, description: text(1500), date: day, time: text(60), duration: text(60), reporting: text(300), provider: text(160), ageLimit: text(200), weightLimit: text(200), photos: z.array(photo).max(3),
};
const activityQuoteDetails = z.object({
  ...person, names, enquiryRef: text(80), validUntil: day, title: text(200), destination: text(200), activities: z.array(z.object({ ...activity, adults: whole(999), children: whole(999) })).min(1).max(60),
  covers: coversFor(INCLUDES), payment: onePayment, showBreakdown: z.boolean(), showPerPerson: z.boolean(), inclusions: list, exclusions: list, policies: terms, bank: z.object({ ...bank, show: z.boolean() }), terms, signature: z.boolean(), cover,
}) satisfies z.ZodType<ActivityQuoteDetails>;
const activityQuoteCosts = z.object({ activities: z.record(id, amounts(ACTIVITY_COSTS).extend({ adult: money, child: money })), ...sale }) satisfies z.ZodType<ActivityQuoteCosts>;
const activityVoucherDetails = z.object({
  ...person, names, quotationRef: text(40), bookingRef: text(40), bookingState: z.enum(BOOKING_STATES), activity: z.object(activity), reportTime: text(60), contact: text(120), contactPhone: text(60),
  confirmationNumber: text(120), ticketRef: text(200), tickets: whole(9999), requests: list, inclusions: list, instructions: list, terms, payment: text(300), emergency: consultant,
}) satisfies z.ZodType<ActivityVoucherDetails>;

const clock = z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/, "Type the time as hours and minutes.").or(z.literal(""));
const ticketTrip = {
  tripType: z.enum(TRIPS), seating: text(300),
  journeys: z.array(z.object({
    id, legs: z.array(z.object({
      id, carrier: text(120), number: text(40), from: text(160), to: text(160), date: day, time: clock, arriveDate: day, arriveTime: clock, duration: text(40),
      travelClass: text(80), quota: text(60), baggage: text(120), cabinBag: text(120), meal: text(160), pnr: text(40),
    })).min(1).max(8),
  })).min(1).max(12),
  passengers: z.array(z.object({ id, name: text(160), type: z.enum(PASSENGER_TYPES), age: whole(120), gender: oneOf(GENDERS), berth: oneOf(BERTHS), seat: text(120), ticket: text(80) })).max(100),
};
const ticketQuoteDetails = z.object({
  ...person, ...ticketTrip, enquiryRef: text(80), validUntil: day, title: text(200), payment: onePayment, showBreakdown: z.boolean(), showPerPerson: z.boolean(),
  inclusions: list, exclusions: list, policies: terms, bank: z.object({ ...bank, show: z.boolean() }), terms, signature: z.boolean(), cover,
}) satisfies z.ZodType<TicketQuoteDetails>;
const ticketQuoteCosts = z.object({ adult: money, child: money, infant: money, lines: amounts(FARE_LINES), ...sale }) satisfies z.ZodType<TicketQuoteCosts>;
const ticketVoucherDetails = z.object({
  ...person, ...ticketTrip, mode: z.enum(["flight", "train"]), quotationRef: text(40), bookingRef: text(40), bookingState: z.enum(BOOKING_STATES), confirmationNumber: text(120), instructions: list, terms, payment: text(300), emergency: consultant,
}) satisfies z.ZodType<TicketVoucherDetails>;
export const papersInput = z.object({
  document: id, papers: z.array(z.object({ id, born: day, passport: text(20).regex(/^[A-Za-z0-9 ]*$/, "Use only letters and numbers in a passport number."), expires: day, country: text(60) })).max(100),
}) satisfies z.ZodType<{ document: string; papers: Papers[] }>;

const base = {
  id, savedAt: z.string().max(40).nullable(), parentId: z.string().max(100).nullable().default(null),
  /** The form was filled in without seeing the costs, so what is stored must not be replaced by its blanks. */
  costsHidden: z.boolean().default(false),
  /** The document this one was copied from, to carry over costs the person could not see. */
  copyOf: z.string().max(100).nullable().default(null),
};
const named = (d: { guest: string; hotel: { name: string } }) => Boolean(d.guest || d.hotel.name);
const going = (d: { guest: string; pickup: string; tripName: string }) => Boolean(d.guest || d.pickup || d.tripName);
const ticketQuote = z.object({ ...base, details: ticketQuoteDetails.refine((d) => d.guest || d.title || d.journeys.some((j) => j.legs.some((l) => l.from || l.to || l.carrier)), "Add the customer's name or where they are going first, so you can find this quotation again."), costs: ticketQuoteCosts });
export const saveInputs = {
  flight: ticketQuote,
  train: ticketQuote,
  "ticket-voucher": z.object({ ...base, details: ticketVoucherDetails.refine((d) => d.guest || d.journeys.some((j) => j.legs.some((l) => l.from || l.to || l.carrier)), "Add the customer's name or where they are going first, so you can find this ticket again."), costs: hotelVoucherCosts }),
  tour: z.object({ ...base, details: tourDetails.refine((d) => d.guest || d.destination || d.title, "Add the customer's name or a destination first, so you can find this quotation again."), costs: tourCosts }),
  hotel: z.object({ ...base, details: hotelQuoteDetails.refine(named, "Add the customer's name or the hotel first, so you can find this quotation again."), costs: hotelQuoteCosts }),
  transport: z.object({ ...base, details: transportQuoteDetails.refine(going, "Add the customer's name or the pickup place first, so you can find this quotation again."), costs: transportQuoteCosts }),
  "transport-voucher": z.object({ ...base, details: transportVoucherDetails.refine(going, "Add the passenger's name or the pickup place first, so you can find this voucher again."), costs: hotelVoucherCosts }),
  activity: z.object({ ...base, details: activityQuoteDetails.refine((d) => d.guest || d.title || d.activities.some((a) => a.name), "Add the customer's name or an activity first, so you can find this quotation again."), costs: activityQuoteCosts }),
  "activity-voucher": z.object({ ...base, details: activityVoucherDetails.refine((d) => d.guest || d.activity.name, "Add the customer's name or the activity first, so you can find this voucher again."), costs: hotelVoucherCosts }),
  "hotel-voucher": z.object({ ...base, details: hotelVoucherDetails.refine(named, "Add the guest's name or the hotel first, so you can find this voucher again."), costs: hotelVoucherCosts }),
};
export const statusInput = z.object({ id, status: z.enum(Object.keys(STATUSES) as [DocumentStatus, ...DocumentStatus[]]) });
export const linkInput = z.object({ id, savedAt: z.string().max(40), on: z.boolean() });
export const bookInput = z.object({ id, savedAt: z.string().max(40), option: z.number().int().min(0).max(100) });

/** What a customer sends from their private page. */
const customerName = z.string().trim().min(2, "Type your name.").max(120, "Use a shorter name.");
export const customerInput = z.discriminatedUnion("action", [
  z.object({ action: z.literal("viewed") }),
  z.object({ action: z.literal("accept"), version: z.number().int().min(1), option: z.number().int().min(0).max(100), name: customerName, agreed: z.boolean().refine((yes) => yes, "Tick the box to agree to the terms.") }),
  z.object({ action: z.literal("ask"), name: customerName, message: z.string().trim().min(3, "Type your question.").max(1000, "Keep your question under 1,000 characters.") }),
]);

export const sentInput = z.object({ id, savedAt: z.string().max(40), how: z.enum(["WhatsApp", "download"]) });
export const emailInput = z.object({
  id, savedAt: z.string().max(40), to: z.string().trim().email("Check the customer's email address.").max(254), message: text(2000),
  /** Files kept with a ticket, such as the e-ticket itself. */
  files: z.array(id).max(10).default([]),
  // About 7 MB of PDF once decoded.
  pdf: z.string().max(10_000_000, "This PDF is too large to email. Remove some photos.").regex(/^JVBERi[A-Za-z0-9+/]+=*$/, "The PDF could not be read. Try again."),
});

export const settingsInput = z.object({
  savedAt: z.string().max(40).nullable(),
  settings: z.object({
    company: z.object({ phone: text(40).min(1), email: z.string().trim().email().max(254), website: text(120).regex(/^[a-z0-9.-]+\.[a-z]{2,}$/i, "Type the website without https://"), address: text(300) }),
    consultants: z.array(consultant.refine((c) => c.name, "Add the consultant's name.")).min(1, "Keep at least one consultant.").max(30),
    bank: z.object(bank), notes: list, inclusions: list, exclusions: list, terms,
    destinationTerms: z.array(z.object({ name: text(100).min(1, "Name each set of destination terms."), lines: list })).max(60), hotelPolicies: terms, hotelInstructions: list, transportPolicies: terms, transportInstructions: list, activityPolicies: terms, activityInstructions: list, flightPolicies: terms, flightInstructions: list, trainPolicies: terms, trainInstructions: list,
    advancePercent: z.number().min(0).max(100), validDays: z.number().int().min(1).max(365), signature: z.object({ name: text(100), role: text(100) }),
  }) satisfies z.ZodType<DocumentSettings>,
  series: z.array(z.object({ name: z.enum(["thv", ...KINDS]), prefix: text(12).regex(/^[A-Za-z0-9/-]*$/, "Use only letters, numbers, - and / before a number."), next: z.number().int().min(1).max(99_999_999) })).max(1 + KINDS.length),
});

const NAMES: Record<string, string> = {
  guest: "customer name", phone: "phone number", whatsapp: "WhatsApp number", email: "email address", title: "title", destination: "destination", startDate: "start date",
  adults: "adults", children: "children", childAges: "child ages", infants: "infants", validUntil: "valid until", from: "from", to: "to", activities: "activities", overnightText: "overnight place",
  hotel: "hotel name", location: "location", description: "description", roomCategory: "room category", roomType: "room type", rooms: "rooms", checkIn: "check-in", checkOut: "check-out",
  nights: "nights", remarks: "remarks", mapUrl: "map link", photos: "photos", vehicle: "vehicle", pickup: "pickup", drop: "drop", covers: "what transport covers", name: "name", time: "time",
  duration: "duration", provider: "provider", date: "date", advance: "advance", second: "second payment", inclusions: "included", exclusions: "not included", notes: "important notes",
  holder: "account holder", bank: "bank", account: "account number", ifsc: "IFSC code", branch: "branch", upi: "UPI ID", heading: "heading", lines: "terms", note: "team note",
  rate: "room rate", markup: "markup", discount: "discount", final: "final price", lump: "supplier price", website: "website", address: "address", prefix: "number prefix", next: "next number", checkInTime: "check-in time", checkOutTime: "check-out time", city: "city", reception: "reception number", category: "category", type: "room type",
  confirmationNumber: "confirmation number", confirmedBy: "confirmed by", nationality: "nationality", otherGuests: "other guests", requests: "special requests", instructions: "instructions", payment: "payment",
  reference: "room reference", guests: "guests", breakfast: "breakfast", supplier: "supplier", supplierContact: "supplier contact", cost: "supplier cost", price: "selling price", paid: "paid by customer", mealRequests: "meal requests",
  hotelInstructions: "voucher instructions", transportInstructions: "transport voucher instructions", activityInstructions: "activity voucher instructions", names: "participant names", reporting: "where to report", ageLimit: "age limit", weightLimit: "weight limit", contact: "contact person", contactPhone: "contact's phone", ticketRef: "ticket reference", tickets: "number of tickets", adult: "adult rate", child: "child rate", tripName: "trip name", pickupMap: "map link", via: "places on the way", startTime: "pickup time", endDate: "return date", passengers: "passengers", luggage: "luggage",
  plan: "plan", days: "days", km: "kilometres", kmPerDay: "kilometres a day", extraKm: "extra kilometres", extraKmRate: "extra kilometre rate", minKm: "least kilometres a day", bata: "driver bata", model: "model", seats: "seats", count: "number of vehicles",
  number: "vehicle number", colour: "colour", driver: "driver's name", driverPhone: "driver's phone", driverPhone2: "driver's other phone", reportTime: "reporting time", reportPlace: "reporting place", returnTime: "return time", returnFrom: "return pickup", returnTo: "return drop", tax: "tax",
  carrier: "airline or train", arriveDate: "arrival date", arriveTime: "arrival time", travelClass: "class", quota: "quota", baggage: "baggage", cabinBag: "cabin bag", meal: "meal", pnr: "PNR", seat: "seat", ticket: "ticket number", seating: "seats they would like", age: "age", infant: "infant fare",
  flightInstructions: "flight ticket instructions", trainInstructions: "train ticket instructions", born: "date of birth", passport: "passport number", expires: "passport expiry", country: "country",
};
const ROWS: Record<string, string> = { days: "Day", options: "Hotel option", stays: "hotel", activities: "Activity", terms: "Terms", consultants: "Consultant", destinationTerms: "Destination terms", rooms: "Room", visits: "Visit", policies: "Policy", hotelPolicies: "Hotel policy", transportPolicies: "Transport policy", activityPolicies: "Activity policy", vehicles: "Vehicle", schedule: "Day", flightPolicies: "Flight condition", trainPolicies: "Train condition", journeys: "Journey", legs: "flight or train", passengers: "Passenger", papers: "Passenger" };

/** A saving problem in plain words, e.g. "Hotel option 1, hotel 2, map link: paste the full map link…". */
export function describeIssue(issue?: { path: PropertyKey[]; message: string; code?: string }): string {
  if (!issue) return "Some of these details can't be saved. Check each part and try again.";
  const parts = issue.path.flatMap((part, i) => {
    const before = String(issue.path[i - 1]);
    if (typeof part === "number") return ROWS[before] ? [`${ROWS[before]} ${part + 1}`] : [`line ${part + 1}`];
    const isRow = typeof issue.path[i + 1] === "number" && ROWS[String(part)];
    return NAMES[String(part)] && !isRow ? [NAMES[String(part)]] : [];
  });
  const where = parts.join(", ").replace(/^./, (c) => c.toUpperCase());
  const why = issue.code === "too_big" ? "this is too long or too large" : ["invalid_type", "invalid_enum_value", "invalid_union"].includes(issue.code ?? "") || /^Invalid/.test(issue.message) ? "check this" : issue.message;
  if (!where) return why.replace(/^./, (c) => c.toUpperCase());
  return `${where}: ${why}${/[.!?]$/.test(why) ? "" : "."}`;
}

