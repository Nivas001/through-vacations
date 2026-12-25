import type { Departure, TravelPackage, TravellerType } from "@/lib/types";
import { parseRupees } from "./booking";
import { packageTripPlan } from "./trip-plan";
import type { FloatingBannerConfig, PublishedDeparture } from "./types";

export const TRAVELLER_TYPES: TravellerType[] = ["Solo", "Couples", "Family", "Group"];

/** The most seats one person can block online; larger groups ask for a quote. */
export const MAX_ONLINE_SEATS = 10;

/** The rules a new trip starts with. */
export const USUAL_TRIP_RULES = [
  "Carry a valid government photo ID (Aadhaar / Passport) matching your booking name.",
  "Arrive at the reporting point 20 minutes before scheduled departure; coach leaves on time.",
  "50% advance payment confirms your blocked seats within 48 hours; balance is due 7 days before departure.",
  "Respect fellow solo travellers, couples, and families — zero tolerance for misconduct or nuisance.",
  "Itinerary timings may adjust slightly for mountain weather or local road conditions with coordinator guidance.",
];
const USUAL_CANCELLATION = "50% advance confirms blocked seats. Free date shift up to 14 days before departure; standard supplier cancellation applies thereafter.";

const DAY_MS = 86_400_000;
export const plusDays = (day: string, n: number) => new Date(Date.parse(day) + n * DAY_MS).toISOString().slice(0, 10);
export const nightsBetween = (start: string, end: string) => Math.round((Date.parse(end) - Date.parse(start)) / DAY_MS);

/** "3 nights, 4 days", or "1 day". */
export function tripLength(start: string, end: string): string {
  const nights = nightsBetween(start, end);
  if (!(nights > 0)) return "1 day";
  return `${nights} ${nights === 1 ? "night" : "nights"}, ${nights + 1} days`;
}

export const tripEnd = (trip: Pick<Departure, "startDate" | "endDate">, pkg?: Pick<TravelPackage, "nights"> | null) =>
  trip.endDate || plusDays(trip.startDate, pkg?.nights ?? 0);

export const isShown = (trip: Pick<Departure, "published" | "status">) => trip.published && trip.status !== "closed";

/** Visitors can open the trip's page: it is switched on and has not left yet. */
export const isLive = (trip: Pick<Departure, "published" | "status" | "startDate">, today: string) => isShown(trip) && trip.startDate >= today;

export const seatsTaken = (trip: PublishedDeparture) => trip.seatsBooked + trip.websiteSeats;
/** Seats nobody has taken, whatever the trip's status says. */
export const freeSeats = (trip: PublishedDeparture) => Math.max(0, trip.seatsTotal - seatsTaken(trip));
/** Seats visitors can block now. */
export const openSeats = (trip: PublishedDeparture) => (trip.status === "full" || trip.status === "closed" ? 0 : freeSeats(trip));

const BADGE_SEATS = /^\d+\s*\/\s*\d+ seats left$/i;
const TITLE_SEATS = /\s*—\s*\d+ seats? left!?$/i;

/**
 * The floating banner as visitors should see it. A banner about a group trip goes away with the trip, and the
 * seat numbers written when it was switched on are replaced with today's.
 */
export function bannerForVisitors(banner: FloatingBannerConfig, trip: PublishedDeparture | null, today: string): FloatingBannerConfig | null {
  if (!banner.departureId) return banner;
  if (!trip || !isLive(trip, today)) return null;
  const left = openSeats(trip);
  return {
    ...banner,
    badge: banner.badge && BADGE_SEATS.test(banner.badge) ? (left ? `${left}/${trip.seatsTotal} seats left` : "Sold out") : banner.badge,
    title: banner.title.replace(TITLE_SEATS, left ? ` — ${left} ${left === 1 ? "seat" : "seats"} left!` : ""),
  };
}

/** How the trip appears on the website: one choice instead of a switch and a separate status. */
export type TripShow = "hidden" | "open" | "filling" | "full";

/** The form as it is typed. Numbers stay text so a field can be emptied while typing. */
export type TripDraft = {
  packageSlug: string; title: string; startDate: string; endDate: string; from: string; meetingPoint: string;
  price: string; seatsTotal: string; seatsBooked: string; holdHours: string; show: TripShow;
  travellerTypes: TravellerType[]; note: string; rules: string[]; cancellationNote: string;
  ownPlan: boolean; customItinerary: NonNullable<Departure["customItinerary"]>; inclusions: string[]; exclusions: string[];
};

export function draftOf(trip: Departure, pkg?: TravelPackage | null): TripDraft {
  return {
    packageSlug: trip.packageSlug, title: trip.title, startDate: trip.startDate,
    endDate: trip.startDate ? tripEnd(trip, pkg) : "",
    from: trip.from, meetingPoint: trip.meetingPoint ?? "",
    price: trip.price ? String(trip.price) : "", seatsTotal: String(trip.seatsTotal), seatsBooked: String(trip.seatsBooked), holdHours: String(trip.holdHours ?? 48),
    show: isShown(trip) ? (trip.status as TripShow) : "hidden",
    travellerTypes: trip.travellerTypes?.length ? trip.travellerTypes : TRAVELLER_TYPES,
    note: trip.note, rules: trip.rules ?? [], cancellationNote: trip.cancellationNote ?? "",
    ownPlan: Boolean(trip.customItinerary?.length || trip.inclusions?.length || trip.exclusions?.length),
    customItinerary: trip.customItinerary ?? [], inclusions: trip.inclusions ?? [], exclusions: trip.exclusions ?? [],
  };
}

const lines = (list: string[]) => list.map((line) => line.trim()).filter(Boolean);

/** The trip to save. Call it only when `tripProblems` finds nothing. */
export function tripOf(id: string, draft: TripDraft): Departure {
  return {
    id, packageSlug: draft.packageSlug, title: draft.title.trim(), startDate: draft.startDate, endDate: draft.endDate,
    from: draft.from.trim(), meetingPoint: draft.meetingPoint.trim(),
    price: draft.price.trim() ? parseRupees(draft.price) : null,
    seatsTotal: Number(draft.seatsTotal), seatsBooked: Number(draft.seatsBooked || 0), holdHours: Number(draft.holdHours),
    published: draft.show !== "hidden", status: draft.show === "hidden" ? "open" : draft.show,
    travellerTypes: TRAVELLER_TYPES.filter((type) => draft.travellerTypes.includes(type)),
    note: draft.note.trim(), rules: lines(draft.rules), cancellationNote: draft.cancellationNote.trim(),
    customItinerary: draft.ownPlan ? draft.customItinerary.filter((day) => day.title.trim() || day.description.trim()) : [],
    inclusions: draft.ownPlan ? lines(draft.inclusions) : [], exclusions: draft.ownPlan ? lines(draft.exclusions) : [],
  };
}

export type TripProblems = Partial<Record<keyof TripDraft, string>>;

const whole = (value: string, min: number, max: number) => /^\d{1,6}$/.test(value.trim()) && Number(value) >= min && Number(value) <= max;

/** What stops this trip from being saved, by field. `saved` is the trip as it is now, or null for a new one. */
export function tripProblems(draft: TripDraft, today: string, saved: PublishedDeparture | null): TripProblems {
  const problems: TripProblems = {};
  if (!draft.packageSlug) problems.packageSlug = "Choose a tour package.";
  if (!draft.startDate) problems.startDate = "Choose the day the trip leaves.";
  else if (draft.startDate < today && draft.startDate !== saved?.startDate) problems.startDate = "This day has passed. Choose a later one.";
  if (!draft.endDate) problems.endDate = "Choose the day the trip returns.";
  else if (draft.startDate && draft.endDate < draft.startDate) problems.endDate = "The return day is before the trip leaves.";
  if (draft.price.trim() && !parseRupees(draft.price)) problems.price = "Enter whole rupees, or leave it empty.";
  if (!whole(draft.seatsTotal, 1, 500)) problems.seatsTotal = "Enter a number from 1 to 500.";
  if (draft.seatsBooked.trim() && !whole(draft.seatsBooked, 0, 500)) problems.seatsBooked = "Enter a number, or 0.";
  if (!problems.seatsTotal && !problems.seatsBooked) {
    const short = seatShortage(Number(draft.seatsTotal), Number(draft.seatsBooked || 0), saved?.websiteSeats ?? 0);
    if (short) problems.seatsTotal = short;
  }
  if (!whole(draft.holdHours, 1, 168)) problems.holdHours = "Enter hours from 1 to 168 (7 days).";
  if (!draft.travellerTypes.length) problems.travellerTypes = "Choose at least one.";
  if (draft.rules.some((rule) => rule.trim().length > 400)) problems.rules = "One rule is too long. Keep each under 400 characters.";
  else if (lines(draft.rules).length > 20) problems.rules = "You can add up to 20 rules.";
  if (draft.ownPlan) {
    const untitled = draft.customItinerary.findIndex((day) => !day.title.trim() && day.description.trim());
    if (untitled >= 0) problems.customItinerary = `Day ${untitled + 1} needs a title.`;
  }
  return problems;
}

/** Why the seats can't be saved, or "" when they add up. */
export function seatShortage(total: number, offline: number, online: number): string {
  if (offline + online <= total) return "";
  if (!online) return `That is fewer than the ${offline} booked by phone or in the office.`;
  return `${online} ${online === 1 ? "seat is" : "seats are"} booked on the website${offline ? ` and ${offline} by phone or in the office` : ""}, so the trip needs at least ${offline + online}.`;
}

export function newTrip(id: string): Departure {
  return {
    id, packageSlug: "", title: "", startDate: "", endDate: "", from: "Chennai", seatsTotal: 30, seatsBooked: 0, price: null,
    status: "open", note: "", published: false, travellerTypes: TRAVELLER_TYPES, holdHours: 48, meetingPoint: "",
    cancellationNote: USUAL_CANCELLATION, rules: USUAL_TRIP_RULES,
  };
}

/** The same trip for another date: hidden, with no dates and nobody booked. */
export function copyTrip(trip: Departure, id: string): Departure {
  return { ...trip, id, startDate: "", endDate: "", seatsBooked: 0, published: false, status: "open" };
}

/** Changing the leaving day keeps the trip's length. A new trip takes its length and price from its package. */
export function moveStart(draft: TripDraft, startDate: string, nights: number): Partial<TripDraft> {
  if (!startDate) return { startDate };
  const length = draft.startDate && draft.endDate >= draft.startDate ? nightsBetween(draft.startDate, draft.endDate) : nights;
  return { startDate, endDate: plusDays(startDate, length) };
}

/** Days in the plan visitors see, to compare with the dates. */
export function planDays(draft: TripDraft, pkg?: TravelPackage | null): number {
  if (draft.ownPlan && draft.customItinerary.length) return draft.customItinerary.length;
  return pkg && draft.startDate ? packageTripPlan(pkg, draft.startDate, draft.endDate).itinerary.length : 0;
}

/** Hours named in the rules that differ from how long seats are really kept. */
export function wrongHoursInRules(draft: TripDraft): string {
  for (const rule of [...draft.rules, draft.cancellationNote]) {
    const hours = /(\d+)\s*(?:hours|hrs|h)\b/i.exec(rule)?.[1];
    if (hours && /block|hold|held|confirm/i.test(rule) && Number(hours) !== Number(draft.holdHours)) return hours;
  }
  return "";
}

const FIELDS: Record<string, string> = {
  title: "Trip name", from: "Leaving from", meetingPoint: "Meeting point", note: "Short note", cancellationNote: "Payment and cancellation note",
  rules: "Trip rules", customItinerary: "Day plan", inclusions: "Included", exclusions: "Not included",
  startDate: "Leaves on", endDate: "Returns on", price: "Price", seatsTotal: "Seats in total", seatsBooked: "Booked by phone or in the office", holdHours: "Hours to keep blocked seats",
};

/** A saving problem in plain words, e.g. "Day plan, day 2: the title is too long." */
export function describeGroupTripIssue(issue?: { code?: string; path: PropertyKey[]; maximum?: unknown }): string {
  const [key, index, part] = issue?.path ?? [];
  const name = FIELDS[String(key)];
  if (!issue || !name) return "Some of these details can't be saved. Check them and try again.";
  const row = typeof index === "number";
  const where = row ? `${name}, ${key === "customItinerary" ? "day" : "line"} ${index + 1}` : name;
  if (issue.code === "too_big") {
    if (!row && Array.isArray(issue.path) && ["rules", "customItinerary", "inclusions", "exclusions"].includes(String(key))) return `${where}: you can add up to ${issue.maximum}.`;
    return `${where}: ${part ? `the ${String(part)}` : "this"} is too long or too large. The most is ${Number(issue.maximum).toLocaleString("en-IN")}.`;
  }
  return `${where}: ${part ? `check the ${String(part)}` : "check this"}.`;
}
