import type { Cover } from "./cover";

/**
 * What a customer's document can contain. Costs, profit and supplier details have no place in these types on
 * purpose, so a customer PDF has nothing internal to show. Anything left out is simply not printed.
 */
export type DocumentCompany = {
  name: string;
  legalName: string;
  tagline: string;
  phone: string;
  email: string;
  website: string;
  address: string;
};

export type DocumentPhoto = string;

export type TourDay = {
  number: string;
  date?: string;
  title: string;
  from?: string;
  to?: string;
  activities: string[];
  meals: ("Breakfast" | "Lunch" | "Dinner")[];
  /** One line at the foot of the day: where they sleep, or how they travel overnight. */
  overnight?: { kind: "stay" | "travel"; text: string };
};

export type TourStay = {
  hotel: string;
  location?: string;
  /** 2 to 5, or "Resort". */
  category?: number | "Resort";
  days?: string;
  checkIn?: string;
  checkOut?: string;
  nights?: number;
  room?: string;
  rooms?: number;
  sharing?: string;
  extras?: string[];
  mealPlan?: string;
  description?: string;
  remarks?: string;
  mapUrl?: string;
  photos?: DocumentPhoto[];
};

export type TourOption = {
  name: string;
  stays: TourStay[];
  price?: number;
  /** "for 2 adults" */
  priceFor?: string;
  perPerson?: number;
  payments?: { label: string; amount: number; due?: string }[];
};

export type TourActivity = { day?: string; date?: string; name: string; location?: string; time?: string; duration?: string; description?: string };

export type BankDetails = { holder: string; bank: string; account: string; ifsc: string; branch?: string; upi?: string; /** A picture, or a upi:// address that becomes one. */ qr?: string };

export type TourQuotation = {
  company: DocumentCompany;
  thvId: string;
  number: string;
  date: string;
  validUntil?: string;
  guest: string;
  consultant: { name: string; phone: string };
  title: string;
  destination: string;
  startDate?: string;
  endDate?: string;
  nights: number;
  days: number;
  adults: number;
  children?: number;
  childAges?: string;
  infants?: number;
  /** Places in order, with the nights at each. Drawn as the route on the first page. */
  route?: { place: string; nights?: number }[];
  plan: TourDay[];
  options: TourOption[];
  transport?: { label: string; value: string }[];
  activities?: TourActivity[];
  inclusions?: string[];
  exclusions?: string[];
  notes?: string[];
  bank?: BankDetails;
  terms?: { heading?: string; lines: string[] }[];
  /** The cover photo. Quotations sent before covers existed have none, and get one from the destination. */
  cover?: Cover;
  signature?: { name: string; role?: string; image?: string };
};

type Stay = { checkIn: string; checkInTime?: string; checkOut: string; checkOutTime?: string; nights?: number };
type Terms = { heading?: string; lines: string[] }[];

export type HotelQuotation = {
  company: DocumentCompany;
  thvId: string;
  number: string;
  date: string;
  validUntil?: string;
  guest: string;
  consultant: { name: string; phone: string };
  hotel: { name: string; category?: number | "Resort"; address?: string; city?: string; mapUrl?: string; photos?: DocumentPhoto[]; description?: string };
  stay?: Stay;
  people?: string;
  childAges?: string;
  rooms: { name: string; rooms: number; occupancy?: string; extras: string[]; mealPlan?: string }[];
  mealRequests?: string;
  price?: number;
  rates: { label: string; amount: number }[];
  payments: { label: string; amount: number; due?: string }[];
  inclusions: string[];
  exclusions: string[];
  policies: Terms;
  bank?: BankDetails;
  terms: Terms;
  cover?: Cover;
  signature?: { name: string; role?: string; image?: string };
};

export type HotelVoucher = {
  company: DocumentCompany;
  /** The hotel's copy says what to prepare. Left out, it is the guest's voucher. */
  audience?: "supplier";
  number: string;
  thvId?: string;
  date: string;
  status: string;
  bookingRef?: string;
  quotationRef?: string;
  place?: string;
  hotel: {
    name: string; category?: number | "Resort"; address?: string; phone?: string; reception?: string; email?: string; mapUrl?: string;
    confirmationNumber?: string; confirmedBy?: string; photos?: DocumentPhoto[];
  };
  guest: { name: string; phone?: string; nationality?: string; others?: string[]; people?: string; childAges?: string };
  /** A stay has a check-in and check-out. Day use has one or more short visits, such as refreshment stops. */
  stay?: Stay;
  /** What the hotel has agreed to, such as early check-in. */
  confirmed?: string[];
  visits?: { date: string; time: string; duration: string }[];
  rooms: { type: string; rooms: number; reference?: string; occupancy?: string; extras?: string[]; mealPlan?: string; guests?: string }[];
  inclusions?: string[];
  requests?: string[];
  instructions?: string[];
  terms?: Terms;
  payment?: string;
  emergency?: { name: string; phone: string };
};

export type TransportTrip = {
  name: string; type?: string; pickup?: string; pickupMap?: string; drop?: string; via: string[]; startDate?: string; startTime?: string; luggage?: string;
};
export type TransportScheduleDay = { number: number; date?: string; title?: string; plan: string[] };

export type TransportQuotation = {
  company: DocumentCompany;
  thvId: string;
  number: string;
  date: string;
  validUntil?: string;
  guest: string;
  consultant: { name: string; phone: string };
  trip: TransportTrip & { endDate?: string; days?: number; km?: number; kmPerDay?: number };
  people?: string;
  vehicles: { name: string; count: number; seats?: string; ac?: string; luggage?: string }[];
  schedule: TransportScheduleDay[];
  price?: number;
  /** The price before a discount and tax, when the team shows them. Adds up to `price`. */
  breakdown: { label: string; amount: number }[];
  payments: { label: string; amount: number; due?: string }[];
  inclusions: string[];
  /** Not in the price, and charged separately. */
  extras: { label: string; rate: string }[];
  exclusions: string[];
  policies: Terms;
  bank?: BankDetails;
  terms: Terms;
  cover?: Cover;
  signature?: { name: string; role?: string; image?: string };
};

export type TransportVoucher = {
  company: DocumentCompany;
  /** The operator's copy asks for the vehicle; the driver's is a trip sheet. Left out, it is the passenger's voucher. */
  audience?: "operator" | "driver";
  number: string;
  thvId?: string;
  date: string;
  status: string;
  bookingRef?: string;
  quotationRef?: string;
  guest: { name: string; phone?: string; people?: string };
  trip: TransportTrip;
  /** The journey back. */
  back?: { date?: string; time?: string; from?: string; to?: string };
  vehicles: { name: string; seats?: string; ac?: string; number?: string; colour?: string; driver?: string; driverPhone?: string; driverPhone2?: string; reportTime?: string; reportPlace?: string }[];
  schedule: TransportScheduleDay[];
  reporting?: string;
  instructions: string[];
  notes: string[];
  payment?: string;
  terms: Terms;
  emergency?: { name: string; phone: string };
};

export type ActivityInfo = {
  name: string; category?: string; location?: string; mapUrl?: string; description?: string; date?: string; time?: string; duration?: string; /** Where to report. */ reporting?: string; ageLimit?: string; weightLimit?: string; photos?: DocumentPhoto[];
};

export type ActivityQuotation = {
  company: DocumentCompany;
  thvId: string;
  number: string;
  date: string;
  validUntil?: string;
  guest: string;
  consultant: { name: string; phone: string };
  title: string;
  destination?: string;
  startDate?: string;
  /** Left out when everything is on one day. */
  endDate?: string;
  people?: string;
  childAges?: string;
  names: string[];
  activities: (ActivityInfo & { /** Who joins, when it is not everyone. */ people?: string })[];
  price?: number;
  perPerson?: number;
  breakdown: { label: string; amount: number }[];
  payments: { label: string; amount: number; due?: string }[];
  inclusions: string[];
  extras: { label: string; rate: string }[];
  exclusions: string[];
  policies: Terms;
  bank?: BankDetails;
  terms: Terms;
  cover?: Cover;
  signature?: { name: string; role?: string; image?: string };
};

export type ActivityVoucher = {
  company: DocumentCompany;
  /** The provider's copy says who is coming and what to prepare. Left out, it is the customer's voucher. */
  audience?: "provider";
  number: string;
  thvId?: string;
  date: string;
  status: string;
  bookingRef?: string;
  quotationRef?: string;
  guest: { name: string; phone?: string; people?: string; childAges?: string; names: string[] };
  activity: ActivityInfo & { reportTime?: string };
  provider?: string;
  contact?: { name: string; phone: string };
  confirmationNumber?: string;
  ticketRef?: string;
  tickets?: number;
  requests: string[];
  inclusions: string[];
  instructions: string[];
  terms: Terms;
  payment?: string;
  emergency?: { name: string; phone: string };
};

/** One flight or train. */
export type TicketLeg = {
  carrier: string; number?: string; from: string; to: string; date?: string; time?: string; arriveDate?: string; arriveTime?: string; duration?: string;
  travelClass?: string; quota?: string; baggage?: string; cabinBag?: string; meal?: string; pnr?: string; /** How long they wait to change to this one. */ wait?: string;
};
export type TicketJourney = { label: string; legs: TicketLeg[] };
export type TicketPassenger = { name: string; type: string; age?: number; gender?: string; berth?: string; seat?: string; ticket?: string };

export type TicketQuotation = {
  company: DocumentCompany;
  mode: "flight" | "train";
  thvId: string;
  number: string;
  date: string;
  validUntil?: string;
  guest: string;
  consultant: { name: string; phone: string };
  title: string;
  tripType: string;
  startDate?: string;
  /** The day the last journey starts, when there is more than one. */
  endDate?: string;
  people?: string;
  childAges?: string;
  journeys: TicketJourney[];
  passengers: TicketPassenger[];
  /** Seats or berths they asked for. */
  seating?: string;
  price?: number;
  perPerson?: number;
  breakdown: { label: string; amount: number }[];
  payments: { label: string; amount: number; due?: string }[];
  inclusions: string[];
  extras: { label: string; rate: string }[];
  exclusions: string[];
  policies: Terms;
  bank?: BankDetails;
  terms: Terms;
  cover?: Cover;
  signature?: { name: string; role?: string; image?: string };
};

export type TicketVoucher = {
  company: DocumentCompany;
  mode: "flight" | "train";
  number: string;
  thvId?: string;
  date: string;
  status: string;
  bookingRef?: string;
  quotationRef?: string;
  confirmationNumber?: string;
  title: string;
  guest: { name: string; phone?: string; people?: string };
  journeys: TicketJourney[];
  passengers: TicketPassenger[];
  seating?: string;
  instructions: string[];
  terms: Terms;
  payment?: string;
  emergency?: { name: string; phone: string };
};

/** The team's own copy. The only document that may show costs. */
export type InternalSheet = { title: string; thvId: string; number: string; guest: string; sections: { title: string; rows: [string, string][]; note?: string }[] };
