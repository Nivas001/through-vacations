import { formatDay } from "./dates";

export const ENQUIRY_STATUSES = ["new", "contacted", "quoted", "confirmed", "closed", "archived"] as const;
export type EnquiryStatus = (typeof ENQUIRY_STATUSES)[number];
export type EnquiryKind = "flight" | "passport" | "b2b" | "contact" | "callback";

export type ServiceEnquiry = {
  id: string;
  reference: string;
  kind: EnquiryKind;
  status: EnquiryStatus;
  branch: string;
  name: string;
  email: string;
  phone: string;
  summary: string;
  details: Record<string, unknown>;
  internal_notes: string;
  follow_up: string | null;
  created_at: string;
};

export const ENQUIRY_STATUS_NAMES: Record<EnquiryStatus, string> = { new: "New", contacted: "Contacted", quoted: "Quoted", confirmed: "Confirmed", closed: "Closed", archived: "Archived" };
export const ENQUIRY_KIND_NAMES: Record<EnquiryKind, string> = { contact: "Message", callback: "Call back", flight: "Flight", passport: "Passport", b2b: "Travel agent" };

/** Still waiting for something from the team. */
export const isOpenEnquiry = (e: Pick<ServiceEnquiry, "status">) => e.status === "new" || e.status === "contacted" || e.status === "quoted";

/** `today` is the India date, as in "2026-12-25". */
export const isFollowUpDue = (e: Pick<ServiceEnquiry, "status" | "follow_up">, today: string) => Boolean(e.follow_up && e.follow_up <= today && isOpenEnquiry(e));

const text = (value: unknown) => (typeof value === "string" ? value.trim() : typeof value === "number" ? String(value) : "");
const people = (value: unknown) => (text(value) ? `${text(value)} ${text(value) === "1" ? "person" : "people"}` : "");
const TRIP_TYPES: Record<string, string> = { "one-way": "One way", "round-trip": "Return", "multi-city": "Several cities", group: "Group" };
const BRANCHES: Record<string, string> = { pondicherry: "Puducherry", chennai: "Chennai" };

/** What they want, in one line for the list. */
export function enquiryHeadline({ kind, details: d, summary }: ServiceEnquiry): string {
  const join = (...parts: string[]) => parts.filter(Boolean).join(", ");
  const line = kind === "flight" ? join(`Flight from ${text(d.fromCity)} to ${text(d.toCity)}`, people(d.passengers), text(d.departDate) && `leaving ${formatDay(text(d.departDate))}`)
    : kind === "passport" ? join(text(d.serviceType), text(d.urgency) === "Tatkaal" ? "urgent (Tatkaal)" : "", text(d.city))
      : kind === "b2b" ? join(text(d.destination), people(d.passengers), formatDay(text(d.travelDates)))
        : kind === "callback" ? join(text(d.topic) || "Wants a call back", text(d.when) && `best time: ${text(d.when).toLowerCase()}`)
          : text(d.message).replace(/\s+/g, " ") || text(d.subject);
  return line || summary;
}

/** The words they typed themselves, shown in full. */
export function enquiryMessage({ kind, details: d }: ServiceEnquiry): string {
  return kind === "contact" ? text(d.message) : kind === "b2b" ? text(d.sightseeing) : text(d.notes);
}

/** What an enquiry already says about the trip, to start a quotation with. */
export const enquiryTrip = ({ name, phone, email, details: d }: Pick<ServiceEnquiry, "name" | "phone" | "email" | "details">) => ({
  guest: name, phone, email, destination: text(d.destination), startDate: text(d.travelDates), adults: Number.parseInt(text(d.passengers), 10) || undefined,
});

/** Their other answers, as label and value. */
export function enquiryAnswers({ kind, details: d, branch, reference }: ServiceEnquiry): [string, string][] {
  const byKind: Record<EnquiryKind, [string, string][]> = {
    contact: [["About", text(d.subject)]],
    callback: [["About", text(d.topic)], ["Best time", text(d.when)]],
    flight: [["From", text(d.fromCity)], ["To", text(d.toCity)], ["Trip", TRIP_TYPES[text(d.tripType)] ?? text(d.tripType)], ["Leaving", formatDay(text(d.departDate))], ["Coming back", formatDay(text(d.returnDate))], ["People", text(d.passengers)], ["Class", text(d.cabin)]],
    passport: [["Service", text(d.serviceType)], ["Speed", text(d.urgency)], ["City", text(d.city)]],
    b2b: [["Agency", text(d.agencyName)], ["Contact person", text(d.contactPerson)], ["Destination", text(d.destination)], ["Travel dates", formatDay(text(d.travelDates))], ["People", text(d.passengers)], ["Pickup and drop", text(d.pickupDrop)], ["Hotels", text(d.hotelCategory)], ["Rooms", text(d.roomConfig)], ["Vehicle", text(d.vehicle)], ["Meals", text(d.mealPlan)], ["Budget", text(d.budget)]],
  };
  const rows: [string, string][] = [...(byKind[kind] ?? []), ["Office", BRANCHES[branch] ?? branch], ["Reference", reference]];
  return rows.filter(([, value]) => value);
}
