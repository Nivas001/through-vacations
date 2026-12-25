import type { Booking, Departure, PackageDurationPlan, TravelPackage } from "@/lib/types";
import { packageTripPlan } from "./trip-plan";
import type { ConfirmedItineraryDay, ConfirmedTripDetails, TravelRequest } from "./types";

/**
 * What has been paid and what is still owed. Once a booking has a price, only recorded payments make it
 * "paid in full"; the status alone is trusted only when there is no price to compare with.
 */
export function paymentSummary(trip: TravelRequest) {
  const paid = (trip.payments ?? []).reduce((sum, payment) => sum + payment.amount, 0);
  const agreed = trip.confirmedTotal ?? null;
  const total = agreed ?? (trip.kind === "booking" ? trip.row.estimate ?? null : null);
  const balance = total === null ? null : Math.max(0, total - paid);
  const paidInFull = total !== null && total > 0 ? paid >= total : ["paid", "completed"].includes(trip.row.status);
  const overpaid = total !== null && total > 0 ? Math.max(0, paid - total) : 0;
  return { paid, agreed, total, balance, paidInFull, overpaid };
}

export function hasTripDetails(details: ConfirmedTripDetails | null | undefined): details is ConfirmedTripDetails {
  if (!details) return false;
  return Boolean(
    details.welcomeNote?.trim() || details.coordinator?.name?.trim() || details.hotels?.length || details.transport?.length ||
    details.finalItinerary?.length || details.vouchers?.length || details.rulesAndNotes?.length || details.packingChecklist?.length,
  );
}

/** The trip details the customer can see, or null while they are hidden or still empty. */
export function sharedTripDetails(trip: TravelRequest): ConfirmedTripDetails | null {
  return trip.tripDetails?.publishedToProfile && hasTripDetails(trip.tripDetails) ? trip.tripDetails : null;
}

/** When blocked seats are given back. Older bookings have no time stored and get 48 hours. */
export function holdEndsAt(trip: TravelRequest): string | null {
  if (trip.kind !== "booking" || trip.row.status !== "held") return null;
  if (trip.row.holdExpiresAt) return trip.row.holdExpiresAt;
  const created = Date.parse(trip.row.createdAt);
  return Number.isNaN(created) ? null : new Date(created + 48 * 3_600_000).toISOString();
}

export function holdEnded(trip: TravelRequest, now = Date.now()): boolean {
  const end = holdEndsAt(trip);
  return end !== null && Date.parse(end) < now;
}

export function invoiceNumberOf(reference: string): string {
  return `INV-${reference.replace(/^TV-/, "")}`;
}

/** The booking behind an invoice number. Quote requests keep their "Q-", so "INV-Q-12" is "Q-12", not "TV-Q-12". */
export function referenceFromInvoice(code: string): string {
  if (!code.startsWith("INV-")) return code;
  const rest = code.slice(4);
  return rest.startsWith("Q-") ? rest : `TV-${rest}`;
}

/** "₹15,000" or "15000" as 15000; null for anything that is not whole rupees. */
export function parseRupees(value: string): number | null {
  const digits = value.replace(/[₹,\s]/g, "");
  return /^\d{1,9}$/.test(digits) && Number(digits) <= 100_000_000 ? Number(digits) : null;
}

/** The package option a customer picked, for packages sold in several versions. */
export function chosenPlan(pkg: TravelPackage, mode?: string, duration?: string): PackageDurationPlan | undefined {
  if (!mode || !duration) return undefined;
  return pkg.modes?.find((m) => m.label === mode || m.id === mode)?.plans.find((p) =>
    p.tabLabel ? duration === `${p.tabLabel} · ${p.durationLabel}` || duration === p.tabLabel : p.durationLabel === duration,
  );
}

/** The day plan this booking was sold with: the group trip's own, the option the customer chose, or the package's. */
export function bookedDayPlan(row: Booking, pkg: TravelPackage | null | undefined, departure?: Departure | null): ConfirmedItineraryDay[] {
  const plan = pkg && !departure ? chosenPlan(pkg, row.selectedMode, row.selectedDuration) : undefined;
  const days = departure?.customItinerary?.length ? departure.customItinerary
    : plan ? plan.itinerary.map(({ title, bullets, overnight }) => ({ title, description: bullets.join(" "), overnight }))
      : pkg ? packageTripPlan(pkg, row.startDate, departure?.endDate || undefined).itinerary : [];
  return days.map(({ title, description, overnight }, i) => ({ day: i + 1, title, description, meals: "", overnight: overnight ?? "" }));
}

/** Days are numbered by their position, so removing one never leaves a gap or two days with the same number. */
export function renumberDays(days: ConfirmedItineraryDay[]): ConfirmedItineraryDay[] {
  return days.map((day, i) => ({ ...day, day: i + 1 }));
}

const TRIP_FIELDS: Record<string, { row?: string; section: string; names?: Record<string, string> }> = {
  welcomeNote: { section: "Message" },
  hotels: { row: "Hotel", section: "Hotels", names: { name: "hotel name", city: "city or area", checkIn: "check-in", checkOut: "check-out", roomType: "room type", confirmationNo: "hotel booking number", mapUrl: "map link" } },
  transport: { row: "Transport", section: "Travel and pickup", names: { mode: "type of transport", flightOrTrainNo: "flight, train or vehicle number", pickupPoint: "pickup point", reportingTime: "time to be there", details: "notes" } },
  coordinator: { section: "Contact person", names: { name: "name", role: "role", phone: "mobile number", whatsapp: "WhatsApp number" } },
  finalItinerary: { row: "Day", section: "Day plan", names: { title: "title", description: "plan", meals: "meals", overnight: "overnight stay" } },
  vouchers: { row: "Document", section: "Tickets and documents", names: { label: "name", url: "link" } },
  rulesAndNotes: { row: "Line", section: "Trip rules" },
  packingChecklist: { row: "Line", section: "Packing list" },
};

/** A trip-details problem in plain words, e.g. "Hotel 2: add the hotel name." `path` starts at the trip details. */
export function describeTripIssue(issue: { code?: string; path: PropertyKey[]; maximum?: unknown }): string {
  const [list, index, key] = issue.path;
  const field = TRIP_FIELDS[String(list)];
  if (!field) return "Some of these trip details can't be saved. Check them and try again.";
  const inRow = typeof index === "number";
  const name = field.names?.[String(inRow ? key : index)];
  const where = inRow ? (field.names ? `${field.row} ${index + 1}` : `${field.section}, line ${index + 1}`) : field.section;
  if (issue.code === "too_big") {
    if (!inRow && !name && list !== "welcomeNote") return `${where}: you can add up to ${issue.maximum}.`;
    return `${where}: ${name ? `the ${name}` : "this"} is too long. Keep it under ${Number(issue.maximum).toLocaleString("en-IN")} characters.`;
  }
  if (issue.code === "too_small") return `${where}: add the ${name ?? "text"}.`;
  if (key === "url" || key === "mapUrl") return `${where}: the ${name} doesn't work. Copy the full web address and paste it again.`;
  return `${where}: check the ${name ?? "text"}.`;
}
