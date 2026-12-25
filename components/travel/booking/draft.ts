import { INDIA_PHONE_ERROR, isValidIndianMobile, toCanonicalIndianPhone, toWhatsAppDigits } from "@/lib/phone";
import { describeTripIssue, renumberDays } from "@/lib/travel/booking";
import { tripDetailsSchema } from "@/lib/travel/schemas";
import type { ConfirmedHotel, ConfirmedItineraryDay, ConfirmedTransport, ConfirmedTripDetails, ConfirmedVoucher } from "@/lib/travel/types";
import type { PaymentMethod } from "@/lib/types";

/** Trip details as they are edited: lists of rules and packing are plain text, one per line. */
export type TripDraft = Omit<ConfirmedTripDetails, "rulesAndNotes" | "packingChecklist" | "updatedAt"> & { rules: string; packing: string };

export type PaymentDraft = { amount: string; method: PaymentMethod; note: string | null };

/** Only what was changed and not saved, so everything else always follows the saved booking. */
export type Unsaved = { trip?: TripDraft; basedOn?: string; price?: string; note?: string; followUp?: string; payment?: PaymentDraft };

export const blankPayment = (): PaymentDraft => ({ amount: "", method: "upi", note: null });
export const blankHotel = (): ConfirmedHotel => ({ name: "", city: "", checkIn: "", checkOut: "", roomType: "", confirmationNo: "", mapUrl: "" });
export const blankTransport = (): ConfirmedTransport => ({ mode: "", pickupPoint: "", reportingTime: "", details: "", flightOrTrainNo: "" });
export const blankDay = (): ConfirmedItineraryDay => ({ day: 1, title: "", description: "", meals: "", overnight: "" });
export const blankVoucher = (): ConfirmedVoucher => ({ label: "", url: "", category: "ticket" });

/** A booking with nothing saved yet starts with "show to the customer" on, so filling it in is enough to share it. */
export function tripDraft(saved: ConfirmedTripDetails | null | undefined): TripDraft {
  return {
    welcomeNote: saved?.welcomeNote ?? "",
    hotels: (saved?.hotels ?? []).map((row) => ({ ...blankHotel(), ...row })),
    transport: (saved?.transport ?? []).map((row) => ({ ...blankTransport(), ...row })),
    finalItinerary: renumberDays((saved?.finalItinerary ?? []).map((row) => ({ ...blankDay(), ...row }))),
    coordinator: { name: saved?.coordinator?.name ?? "", role: saved?.coordinator?.role ?? "", phone: saved?.coordinator?.phone ?? "", whatsapp: saved?.coordinator?.whatsapp ?? "" },
    vouchers: (saved?.vouchers ?? []).map((row) => ({ ...blankVoucher(), ...row })),
    rules: (saved?.rulesAndNotes ?? []).join("\n"),
    packing: (saved?.packingChecklist ?? []).join("\n"),
    publishedToProfile: saved ? saved.publishedToProfile : true,
  };
}

const lines = (text: string) => text.split("\n").map((line) => line.trim()).filter(Boolean);

/** Whether a row has anything typed in it. A day's number and a document's type are filled in for you. */
export function isFilled(row: object): boolean {
  return Object.entries(row).some(([key, value]) => key !== "day" && key !== "category" && typeof value === "string" && value.trim() !== "");
}

/** Adds the https:// people leave out when they copy a link by hand. */
export function tidyLink(value: string): string {
  const link = value.trim();
  return /^[\w-]+(\.[\w-]+)+([/?#:]|$)/.test(link) ? `https://${link}` : link;
}

function allDetails(draft: TripDraft) {
  const { rules, packing, ...rest } = draft;
  return {
    ...rest,
    hotels: draft.hotels.map((h) => ({ ...h, mapUrl: tidyLink(h.mapUrl ?? "") })),
    vouchers: draft.vouchers.map((v) => ({ ...v, url: tidyLink(v.url) })),
    coordinator: {
      ...draft.coordinator,
      phone: draft.coordinator.phone.trim() ? toCanonicalIndianPhone(draft.coordinator.phone) : "",
      whatsapp: draft.coordinator.whatsapp.trim() ? toWhatsAppDigits(draft.coordinator.whatsapp) : "",
    },
    rulesAndNotes: lines(rules),
    packingChecklist: lines(packing),
  };
}

/** What is saved: rows left empty are dropped and days are numbered in order. */
export function tripPayload(draft: TripDraft): Omit<ConfirmedTripDetails, "updatedAt"> {
  const all = allDetails(draft);
  return {
    ...all,
    hotels: all.hotels.filter(isFilled),
    transport: all.transport.filter(isFilled),
    finalItinerary: renumberDays(all.finalItinerary.filter(isFilled)),
    vouchers: all.vouchers.filter(isFilled),
  };
}

export function sameTrip(a: TripDraft, b: TripDraft): boolean {
  return JSON.stringify(tripPayload(a)) === JSON.stringify(tripPayload(b));
}

/** The order of the sections on screen, so the first problem reported is the first one people see. */
const ORDER = ["welcomeNote", "hotels", "transport", "coordinator", "finalItinerary", "vouchers", "rulesAndNotes", "packingChecklist"];

/** Problems by field, e.g. { "hotels.1.name": "Hotel 2: add the hotel name." }, checked with the server's own rules. */
export function tripProblems(draft: TripDraft): Record<string, string> {
  const found: Record<string, string> = {};
  const { name, phone, whatsapp, role } = draft.coordinator;
  if (phone.trim() && !isValidIndianMobile(phone)) found["coordinator.phone"] = `Contact person, mobile: ${INDIA_PHONE_ERROR}`;
  if (whatsapp.trim() && !isValidIndianMobile(whatsapp)) found["coordinator.whatsapp"] = `Contact person, WhatsApp: ${INDIA_PHONE_ERROR}`;
  // The customer's page shows the contact person by name, so a number alone would never appear.
  if (!name.trim() && (phone.trim() || whatsapp.trim() || role?.trim())) found["coordinator.name"] = "Contact person: add the name, or the customer will not see the number.";

  const all = allDetails(draft);
  const result = tripDetailsSchema.safeParse(all);
  for (const issue of result.success ? [] : result.error.issues) {
    const [list, index] = issue.path;
    const rows = all[list as keyof typeof all];
    if (typeof index === "number" && Array.isArray(rows) && typeof rows[index] === "object" && !isFilled(rows[index] as object)) continue;
    const key = list === "rulesAndNotes" || list === "packingChecklist" ? String(list) : issue.path.join(".");
    found[key] ??= describeTripIssue(issue);
  }
  const place = (key: string) => ORDER.indexOf(key.split(".")[0]);
  return Object.fromEntries(Object.entries(found).sort(([a], [b]) => place(a) - place(b)));
}

const storageKey = (reference: string) => `tv-booking-unsaved:${reference}`;

/** Kept for this browser tab only, because it can hold customers' details. */
export function keepUnsaved(reference: string, value: Unsaved | null) {
  try {
    if (value) sessionStorage.setItem(storageKey(reference), JSON.stringify(value));
    else sessionStorage.removeItem(storageKey(reference));
  } catch {
    // Storage can be full or refused; the question asked before leaving still protects the changes.
  }
}

export function readUnsaved(reference: string): Unsaved {
  try {
    const value = JSON.parse(sessionStorage.getItem(storageKey(reference)) ?? "null") as Unsaved | null;
    return value && typeof value === "object" ? value : {};
  } catch {
    return {};
  }
}

/** The note the customer reads beside a payment, until the team writes its own. */
export function suggestedNote(amount: number | null, paid: number, balance: number | null): string {
  if (amount !== null && balance !== null && amount === balance) return paid > 0 ? "Balance payment" : "Full payment";
  return paid > 0 ? "Part payment" : "Advance payment";
}
