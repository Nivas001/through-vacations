import { COMPANY, siteDefaults } from "@/lib/site";
import { plusDays } from "@/lib/travel/group-trips";
import { indiaDate } from "@/lib/travel/types";
import type { DocumentCompany } from "./contents";
import type { Cover } from "./cover";

export const MEALS = ["Breakfast", "Lunch", "Dinner"] as const;
export const HOTEL_CATEGORIES = ["2", "3", "4", "5", "Resort"] as const;
export const SHARING = ["Single", "Double", "Triple", "Quad"] as const;
export const MEAL_PLANS = { EP: "EP, room only", CP: "CP, breakfast", MAP: "MAP, breakfast and dinner", AP: "AP, all meals" } as const;
export const ACTIVITY_CATEGORIES = [
  "Sightseeing", "Boating", "Scuba Diving", "Snorkelling", "Trekking", "Safari", "Water Sports", "Parasailing", "Zipline", "Adventure Activities",
  "Theme Parks", "Museums", "Local Experiences", "Cultural Activities", "Photography", "Candlelight Dinner", "Customized Experiences",
] as const;
export const VEHICLES = ["Sedan", "SUV", "Innova", "Innova Crysta", "Tempo Traveller", "Mini Bus", "Coach Bus", "Luxury Bus"] as const;

export const STATUSES = {
  draft: "Draft", pending: "Pending", sent: "Sent", viewed: "Viewed", accepted: "Accepted", confirmed: "Confirmed",
  rejected: "Rejected", expired: "Expired", amended: "Changed after sending", cancelled: "Cancelled",
} as const;
export type DocumentStatus = keyof typeof STATUSES;

export type TourDay = {
  id: string;
  /** Blank means its place in the list. */
  number: string;
  title: string;
  from: string;
  to: string;
  /** One activity a line. */
  activities: string;
  meals: (typeof MEALS)[number][];
  overnight: "" | "stay" | "travel";
  overnightText: string;
};

export type TourStay = {
  id: string;
  hotel: string;
  location: string;
  category: "" | (typeof HOTEL_CATEGORIES)[number];
  description: string;
  roomCategory: string;
  roomType: string;
  rooms: number | null;
  sharing: "" | (typeof SHARING)[number];
  extraBeds: number | null;
  childrenWithoutBed: number | null;
  mealPlan: "" | keyof typeof MEAL_PLANS;
  /** Used only while no day is given to this hotel; otherwise they follow the days. */
  checkIn: string;
  checkOut: string;
  nights: number | null;
  remarks: string;
  mapUrl: string;
  photos: string[];
};

/** One choice for the customer, with one price. It can hold several hotels, each covering some of the nights. */
export type TourOption = { id: string; name: string; stays: TourStay[]; /** Day id to stay id. */ nights: Record<string, string> };

export type TourActivity = {
  id: string; name: string; category: string; location: string; description: string; dayId: string; date: string;
  time: string; duration: string; provider: string; remarks: string;
};
export type TermsGroup = { heading: string; lines: string[] };
export type Amount = { kind: "₹" | "%"; value: number | null };
export type Bank = { holder: string; bank: string; account: string; ifsc: string; branch: string; upi: string; showQr: boolean };

/** Everything typed on the form that a customer may see. Costs are kept apart, in TourCosts. */
export type TourDetails = {
  clientId: string;
  guest: string;
  phone: string;
  whatsapp: string;
  email: string;
  consultant: { name: string; phone: string };
  title: string;
  destination: string;
  startDate: string;
  adults: number | null;
  children: number | null;
  childAges: string;
  infants: number | null;
  date: string;
  validUntil: string;
  days: TourDay[];
  options: TourOption[];
  transport: { vehicle: string; count: number | null; ac: "" | "AC" | "Non-AC"; pickup: string; drop: string; covers: string };
  activities: TourActivity[];
  payment: { advance: Amount; advanceDue: string; second: number | null; secondDue: string; balanceDue: string; perPerson: boolean };
  inclusions: string[];
  exclusions: string[];
  notes: string[];
  bank: Bank & { show: boolean };
  terms: TermsGroup[];
  signature: boolean;
  /** The cover photo. Blank follows the destination. */
  cover?: Cover;
};

export type StayCosts = { rate: number | null; extraBed: number | null; childWithoutBed: number | null; meals: number | null; guests: number | null; taxes: number | null; other: number | null };
export type OptionCosts = {
  /** The supplier's price for the whole option, typed as one amount in place of the lines. */
  lump: number | null;
  stays: Record<string, StayCosts>;
  service: number | null;
  markup: Amount;
  discount: Amount;
  /** A selling price typed by hand. */
  final: number | null;
};
export const SHARED_COSTS = { transport: "Transport", food: "Food", sightseeing: "Sightseeing", tickets: "Entry tickets", activities: "Activities", guide: "Guide", transfers: "Airport transfers", other: "Other" } as const;
/** For the team only. Never part of a customer's document. */
export type TourCosts = { shared: Record<keyof typeof SHARED_COSTS, number | null>; options: Record<string, OptionCosts>; note: string };

export type DocumentSettings = {
  company: Pick<DocumentCompany, "phone" | "email" | "website" | "address">;
  consultants: { name: string; phone: string }[];
  bank: Bank;
  notes: string[];
  inclusions: string[];
  exclusions: string[];
  terms: TermsGroup[];
  destinationTerms: { name: string; lines: string[] }[];
  hotelPolicies: TermsGroup[];
  hotelInstructions: string[];
  transportPolicies: TermsGroup[];
  transportInstructions: string[];
  activityPolicies: TermsGroup[];
  activityInstructions: string[];
  flightPolicies: TermsGroup[];
  flightInstructions: string[];
  trainPolicies: TermsGroup[];
  trainInstructions: string[];
  advancePercent: number;
  validDays: number;
  signature: { name: string; role: string };
};

export const DEFAULT_SETTINGS: DocumentSettings = {
  company: { phone: siteDefaults.phone, email: "throughvacations@gmail.com", website: COMPANY.website, address: COMPANY.address },
  consultants: [{ name: "Pagalavan", phone: siteDefaults.phone }],
  bank: { holder: "", bank: "", account: "", ifsc: "", branch: "", upi: "", showQr: true },
  notes: [],
  inclusions: ["Accommodation as specified", "Meals shown in the day plan", "Private AC transfers and sightseeing", "Travel support on WhatsApp"],
  exclusions: ["Flight and train tickets unless stated", "Personal expenses, tips and laundry", "Entry tickets and camera fees not mentioned", "Anything not listed as included"],
  terms: [{ heading: "Payment", lines: [COMPANY.bookingPolicy.advance, COMPANY.bookingPolicy.balance] }],
  destinationTerms: [],
  // Headings only: the policies themselves must come from the company.
  hotelPolicies: ["Check-in and check-out", "Children", "Extra bed", "Cancellation", "Refunds", "Payment", "Special instructions"].map((heading) => ({ heading, lines: [""] })),
  hotelInstructions: ["Show this voucher and a valid photo ID for every guest at reception."],
  // The client's own list of headings. Payment is with the general terms.
  transportPolicies: ["How kilometres are counted", "Office to office", "Extra kilometres", "Driver bata", "Night driving", "Toll and parking", "AC on hill roads", "Extra places to visit", "Cancellation"].map((heading) => ({ heading, lines: [""] })),
  activityPolicies: ["Age restrictions", "Safety", "Health and fitness", "Weather", "Reporting", "Cancellation", "Refunds"].map((heading) => ({ heading, lines: [""] })),
  activityInstructions: ["Show this voucher and a valid photo ID when you report."],
  flightPolicies: ["Fare and availability", "Cancellation", "Date and name changes", "Refunds", "Missed flight", "Baggage", "Travel documents"].map((heading) => ({ heading, lines: [""] })),
  flightInstructions: ["Carry this copy, your e-ticket and a valid photo ID for every passenger.", "Check that every name matches the ID exactly, and tell us at once if one does not."],
  trainPolicies: ["Fare and availability", "Cancellation", "Refunds", "Waiting list and RAC", "Changes"].map((heading) => ({ heading, lines: [""] })),
  trainInstructions: ["Carry this copy, your e-ticket and a valid photo ID for every passenger."],
  transportInstructions: ["Check the vehicle number before you get in."],
  advancePercent: COMPANY.bookingPolicy.advancePercent,
  validDays: 7,
  signature: { name: "", role: "" },
};

export const newId = () => crypto.randomUUID().slice(0, 8);
export const blankDay = (): TourDay => ({ id: newId(), number: "", title: "", from: "", to: "", activities: "", meals: [], overnight: "", overnightText: "" });
export const blankStay = (): TourStay => ({
  id: newId(), hotel: "", location: "", category: "", description: "", roomCategory: "", roomType: "", rooms: 1, sharing: "Double", extraBeds: null,
  childrenWithoutBed: null, mealPlan: "", checkIn: "", checkOut: "", nights: null, remarks: "", mapUrl: "", photos: [],
});
export const blankActivity = (): TourActivity => ({ id: newId(), name: "", category: "", location: "", description: "", dayId: "", date: "", time: "", duration: "", provider: "", remarks: "" });
export const blankStayCosts = (): StayCosts => ({ rate: null, extraBed: null, childWithoutBed: null, meals: null, guests: null, taxes: null, other: null });
export const blankOptionCosts = (): OptionCosts => ({ lump: null, stays: {}, service: null, markup: { kind: "%", value: null }, discount: { kind: "₹", value: null }, final: null });
export const blankCosts = (): TourCosts => ({ shared: { transport: null, food: null, sightseeing: null, tickets: null, activities: null, guide: null, transfers: null, other: null }, options: {}, note: "" });

/** The lowest unused "Hotel option 0N". */
export function nextOptionName(options: Pick<TourOption, "name">[]): string {
  for (let n = 1; ; n++) {
    const name = `Hotel option ${String(n).padStart(2, "0")}`;
    if (!options.some((o) => o.name === name)) return name;
  }
}
export const blankOption = (options: TourOption[] = []): TourOption => ({ id: newId(), name: nextOptionName(options), stays: [blankStay()], nights: {} });

export function blankTour(settings: DocumentSettings): TourDetails {
  const today = indiaDate();
  return {
    clientId: "", guest: "", phone: "", whatsapp: "", email: "", consultant: settings.consultants[0] ?? { name: "", phone: "" },
    title: "", destination: "", startDate: "", adults: 2, children: null, childAges: "", infants: null, date: today, validUntil: plusDays(today, settings.validDays),
    days: [blankDay()], options: [blankOption()],
    transport: { vehicle: "", count: 1, ac: "AC", pickup: "", drop: "", covers: "" }, activities: [],
    payment: { advance: { kind: "%", value: settings.advancePercent }, advanceDue: "", second: null, secondDue: "", balanceDue: "", perPerson: false },
    inclusions: [...settings.inclusions], exclusions: [...settings.exclusions], notes: [...settings.notes],
    bank: { ...settings.bank, show: Boolean(settings.bank.account || settings.bank.upi) },
    terms: structuredClone(settings.terms), signature: Boolean(settings.signature.name),
  };
}

export const dayNumber = (day: TourDay, index: number) => day.number.trim() || String(index + 1).padStart(2, "0");
export const dayDate = (tour: Pick<TourDetails, "startDate">, index: number) => (tour.startDate ? plusDays(tour.startDate, index) : "");
export const tourEnd = (tour: Pick<TourDetails, "startDate" | "days">) => (tour.startDate ? plusDays(tour.startDate, Math.max(0, tour.days.length - 1)) : "");
export const tourNights = (tour: Pick<TourDetails, "days">) => Math.max(0, tour.days.length - 1);

/** Which days a hotel covers, and from them its dates and nights. */
export function stayDates(tour: Pick<TourDetails, "startDate" | "days">, option: TourOption, stay: TourStay) {
  const covered = tour.days.map((day, i) => ({ day, i })).filter(({ day }) => option.nights[day.id] === stay.id);
  if (!covered.length) return { days: "", checkIn: stay.checkIn, checkOut: stay.checkOut, nights: stay.nights ?? 0, fromDays: false };
  const numbers = covered.map(({ day, i }) => String(Number(dayNumber(day, i)) || dayNumber(day, i)));
  return {
    days: numbers.length === 1 ? `Day ${numbers[0]}` : `Days ${numbers.slice(0, -1).join(", ")} and ${numbers.at(-1)}`,
    checkIn: dayDate(tour, covered[0].i),
    checkOut: tour.startDate ? plusDays(tour.startDate, covered.at(-1)!.i + 1) : "",
    nights: covered.length,
    fromDays: true,
  };
}

/** Meals that follow from the hotel's meal plan: dinner on the night itself, breakfast the next morning. */
export function mealsFromHotels(tour: TourDetails, option: TourOption): TourDay[] {
  const planOf = (day?: TourDay) => option.stays.find((stay) => day && stay.id === option.nights[day.id])?.mealPlan ?? "";
  return tour.days.map((day, i) => {
    const tonight = planOf(day);
    const lastNight = planOf(tour.days[i - 1]);
    const meals = MEALS.filter((meal) =>
      meal === "Breakfast" ? ["CP", "MAP", "AP"].includes(lastNight) : meal === "Lunch" ? tonight === "AP" : ["MAP", "AP"].includes(tonight));
    return tonight || lastNight ? { ...day, meals } : day;
  });
}
