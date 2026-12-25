import { branchForCity, formatINR } from "@/lib/site";
import { toCanonicalIndianPhone, isValidIndianMobile } from "@/lib/phone";
import { normalizeContact, type TravelDb } from "@/lib/travel/db";
import { formatDay } from "@/lib/travel/dates";
import { emptyTripDetails, type ConfirmedTripDetails } from "@/lib/travel/types";
import type { Booking } from "@/lib/types";
import { activityDates } from "./activity";
import { isQuotation, offersOf, titleOf, type Quotation } from "./offers";
import { RULES, type Rules } from "./rules";
import type { SavedDocument } from "./store";
import { ticketDates } from "./ticket";
import type { DocumentSettings } from "./tour";

const cut = (text: string | undefined, length: number) => (text ?? "").trim().slice(0, length);

/** What the booking's trip page is filled with, from the option the customer chose. It stays hidden from them until the team shares it. */
export function tripFrom(q: Quotation, option: number): ConfirmedTripDetails {
  const { consultant } = q.contents;
  const trip: ConfirmedTripDetails = {
    ...emptyTripDetails(),
    coordinator: { name: cut(consultant.name, 120), phone: cut(consultant.phone, 40), whatsapp: cut(consultant.phone, 40), role: consultant.name ? "Travel consultant" : "" },
  };
  if (q.kind === "hotel") {
    const { hotel, stay, rooms } = q.contents;
    trip.hotels = [{ name: cut(hotel.name, 200), city: cut(hotel.city, 120), checkIn: stay?.checkIn ?? "", checkOut: stay?.checkOut ?? "", roomType: cut(rooms.map((r) => `${r.rooms} × ${r.name}`).join(", "), 120), mapUrl: cut(hotel.mapUrl, 500) }];
    return trip;
  }
  if (q.kind === "transport") {
    const { trip: journey, vehicles, schedule } = q.contents;
    trip.finalItinerary = schedule.slice(0, 40).map((day, i) => ({ day: i + 1, title: cut(day.title, 200) || `Day ${day.number}`, description: cut(day.plan.join("\n"), 2000) }));
    trip.transport = vehicles.slice(0, 20).map((v) => ({
      mode: cut(`${v.count > 1 ? `${v.count} × ` : ""}${v.name}`, 80), pickupPoint: cut(journey.pickup, 240), reportingTime: cut(journey.startTime, 100),
      details: cut([journey.via.length && `Via: ${journey.via.join(", ")}`, journey.drop && `Drop: ${journey.drop}`, v.seats, v.ac].filter(Boolean).join("\n"), 1000),
    }));
    return trip;
  }
  if (q.kind === "flight" || q.kind === "train") {
    trip.transport = q.contents.journeys.flatMap((j) => j.legs).slice(0, 20).map((leg) => ({
      mode: cut([leg.carrier, leg.number].filter(Boolean).join(" "), 80), pickupPoint: cut(leg.from, 240), reportingTime: cut([leg.date && formatDay(leg.date), leg.time && `leaves ${leg.time}`].filter(Boolean).join(", "), 100),
      details: cut([leg.to && `To: ${leg.to}`, leg.arriveTime && `Arrives: ${leg.arriveDate ? `${formatDay(leg.arriveDate)}, ` : ""}${leg.arriveTime}`, leg.travelClass, leg.baggage && `Baggage: ${leg.baggage}`].filter(Boolean).join("\n"), 1000),
    }));
    return trip;
  }
  if (q.kind === "activity") {
    const { activities } = q.contents;
    // One day for each date, in order. Anything without a date comes last.
    const dates = [...new Set(activities.map((a) => a.date ?? ""))].sort((a, b) => (a || "9").localeCompare(b || "9"));
    trip.finalItinerary = dates.slice(0, 40).map((date, i) => {
      const today = activities.filter((a) => (a.date ?? "") === date);
      return {
        day: i + 1, title: cut(today.map((a) => a.name).join(", "), 200),
        description: cut(today.map((a) => [`${a.name}${date ? `, ${formatDay(date)}` : ""}${a.time ? `, ${a.time}` : ""}`, a.duration, a.reporting && `Report at ${a.reporting}`].filter(Boolean).join("\n")).join("\n\n"), 2000),
      };
    });
    return trip;
  }
  const { plan, options, transport, notes } = q.contents;
  return {
    ...trip,
    finalItinerary: plan.slice(0, 40).map((day, i) => ({
      day: i + 1, title: cut(day.title, 200), description: cut([[day.from, day.to].filter(Boolean).join(" to "), ...day.activities].filter(Boolean).join("\n"), 2000),
      meals: cut(day.meals.join(", "), 160), overnight: cut(day.overnight?.text, 160),
    })),
    hotels: (options[option]?.stays ?? []).slice(0, 20).map((stay) => ({
      name: cut(stay.hotel, 200), city: cut(stay.location, 120), checkIn: stay.checkIn ?? "", checkOut: stay.checkOut ?? "",
      roomType: cut([stay.rooms && `${stay.rooms} ×`, stay.room ?? (stay.rooms ? "room" : "")].filter(Boolean).join(" "), 120), mapUrl: cut(stay.mapUrl, 500),
    })),
    transport: transport?.length ? [{
      mode: cut(transport.find((t) => t.label === "Vehicle")?.value, 80) || "Vehicle", pickupPoint: cut(transport.find((t) => t.label === "Pickup")?.value, 240), reportingTime: "",
      details: cut(transport.filter((t) => t.label === "Drop" || t.label === "Covers").map((t) => `${t.label}: ${t.value}`).join("\n"), 1000),
    }] : [],
    rulesAndNotes: (notes ?? []).slice(0, 30).map((line) => cut(line, 400)),
  };
}

export type BookingResult = { reference: string; made: boolean } | { problem: string };

/**
 * Makes one booking from a quotation, in the existing Bookings page. The booking's key is the quotation itself, so
 * pressing twice, or two people pressing at once, still makes one.
 */
export async function bookQuotation(db: TravelDb, doc: SavedDocument, option: number, settings: DocumentSettings, who: string): Promise<BookingResult> {
  if (!isQuotation(doc.kind)) return { problem: "Only a quotation can become a booking." };
  const { details } = doc as SavedDocument<"tour"> | SavedDocument<"hotel"> | SavedDocument<"transport"> | SavedDocument<"activity"> | SavedDocument<"flight"> | SavedDocument<"train">;
  const q = { kind: doc.kind, contents: (RULES[doc.kind] as Rules).contents(doc, settings, { thvId: doc.thvId, number: doc.number }) } as Quotation;
  const offer = offersOf(q)[option];
  const startDate = "journeys" in details ? ticketDates(details).first : "startDate" in details ? details.startDate : "activities" in details && !("days" in details) ? activityDates(details).first : "checkIn" in details ? details.checkIn : "";
  if (!offer?.price) return { problem: "Add a price for this option first. The booking needs it to follow the payments." };
  if (!details.guest.trim()) return { problem: "Add the customer's name first." };
  if (!startDate) return { problem: q.kind === "hotel" ? "Choose the check-in day first." : q.kind === "activity" ? "Choose the date of an activity first." : q.kind === "flight" || q.kind === "train" ? "Choose the travel date first." : "Choose the day the trip starts first." };
  if (!details.phone.trim() && !details.email.trim()) return { problem: "Add the customer's phone number or email first." };

  const id = crypto.randomUUID();
  const reference = `TV-${id.replaceAll("-", "").slice(0, 12).toUpperCase()}`;
  const now = new Date().toISOString();
  const adults = Math.max(1, ("vehicles" in details ? details.passengers : details.adults) ?? 1);
  const children = "vehicles" in details ? 0 : (details.children ?? 0) + (details.infants ?? 0);
  const phone = isValidIndianMobile(details.phone) ? toCanonicalIndianPhone(details.phone) : details.phone.trim();
  const rooms = q.kind === "tour" ? Math.max(1, ...q.contents.options[option].stays.map((s) => s.rooms ?? 1)) : q.kind === "hotel" ? Math.max(1, q.contents.rooms.reduce((n, r) => n + r.rooms, 0)) : 0;
  const several = offersOf(q).length > 1;
  const title = titleOf(q);
  const row: Booking = {
    id, reference, packageSlug: "", packageTitle: title, startDate, adults, children, rooms, addOns: [], lead: { name: details.guest.trim(), email: details.email.trim(), phone, city: "", country: "India" },
    notes: "", estimate: offer.price, status: "contacted", internalNotes: "", createdAt: now, branch: branchForCity(""), ...(several ? { selectedOption: offer.name } : {}),
  };
  const note = [
    `Made from quotation ${doc.number} (${doc.thvId})${several ? `, ${offer.name}` : ""}.`,
    ...offer.payments.map((p) => `${p.label}: ${formatINR(p.amount)}${p.due ? ` by ${formatDay(p.due)}` : ""}`),
  ].join("\n");
  const key = `quotation:${doc.id}`;
  const mine = "EXISTS (SELECT 1 FROM travel_requests WHERE reference = ?1)";
  const [added] = await db.batch([
    // An account is matched only by an email address its owner has proved is theirs.
    db.prepare(`
      INSERT INTO travel_requests (reference, request_key, traveler_id, kind, departure_id, party_size, status, email, phone, created_at, details)
      SELECT ?1, ?2, (SELECT id FROM user WHERE ?3 <> '' AND lower(email) = ?3 AND email_verified = 1), 'booking', NULL, ?4, 'contacted', ?3, ?5, ?6, ?7
      WHERE EXISTS (SELECT 1 FROM travel_documents WHERE id = ?8 AND saved_at = ?9 AND deleted_at IS NULL) ON CONFLICT(request_key) DO NOTHING
    `).bind(reference, key, details.email.trim().toLowerCase(), adults + children, normalizeContact(phone), now, JSON.stringify(row), doc.id, doc.savedAt),
    db.prepare(`INSERT INTO travel_request_meta (reference, workflow_stage, branch, internal_notes, confirmed_total, trip_details_json, updated_at) SELECT ?1, 'confirmed', 'pondicherry', ?2, ?3, ?4, ?5 WHERE ${mine}`)
      .bind(reference, note, offer.price, JSON.stringify(tripFrom(q, option)), now),
    db.prepare(`UPDATE travel_documents SET status = 'confirmed', booking_ref = ?1 WHERE id = ?2 AND ${mine}`).bind(reference, doc.id),
    db.prepare(`INSERT INTO travel_document_events (document_id, at, who, what) SELECT ?2, ?3, ?4, ?5 WHERE ${mine}`).bind(reference, doc.id, now, who, `Booking ${reference} made${several ? ` for ${offer.name}` : ""}`),
  ]);
  if (added.meta.changes > 0) return { reference, made: true };
  const before = await db.prepare("SELECT reference FROM travel_requests WHERE request_key = ?").bind(key).first<{ reference: string }>();
  return before ? { reference: before.reference, made: false } : { problem: "This quotation was changed by someone else. Open it again, then make the booking." };
}
