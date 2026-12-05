import { COMPANY, siteDefaults, siteUrl } from "@/lib/site";

function escapeIcs(value: string) {
  return value
    .replace(/\\/g, "\\\\")
    .replace(/;/g, "\\;")
    .replace(/,/g, "\\,")
    .replace(/\r\n|\r|\n/g, "\\n");
}

function isoToYmd(iso: string) {
  return iso.slice(0, 10).replaceAll("-", "");
}

function addDaysYmd(iso: string, days: number) {
  const dt = new Date(`${iso.slice(0, 10)}T00:00:00Z`);
  dt.setUTCDate(dt.getUTCDate() + Math.max(1, days));
  return dt.toISOString().slice(0, 10).replaceAll("-", "");
}

/**
 * Generates and downloads a standards-compliant RFC-5545 .ics calendar file
 * compatible with Apple Calendar, Google Calendar, and Outlook.
 */
export function downloadTripIcs(input: {
  reference: string;
  title: string;
  startDate: string;
  nights?: number;
  location?: string;
  pickupInfo?: string;
  coordinator?: string;
  notes?: string;
}) {
  const dtStamp = new Date().toISOString().replace(/[-:]/g, "").replace(/\.\d{3}Z$/, "Z");
  const dtStart = isoToYmd(input.startDate);
  // All-day DTEND in ICS is exclusive, so a 3-night / 4-day trip spans startDate + (nights + 1)
  const dtEnd = addDaysYmd(input.startDate, (input.nights ?? 3) + 1);

  const lines = [
    `Booking Reference: ${input.reference}`,
    input.pickupInfo ? `Pickup / Reporting: ${input.pickupInfo}` : "",
    input.coordinator ? `Trip Coordinator: ${input.coordinator}` : "",
    input.notes ? `Notes: ${input.notes}` : "",
    `Track live itinerary, hotels & vouchers: ${siteUrl}/profile`,
    `${COMPANY.brand} Desk: ${siteDefaults.phone}`,
  ].filter(Boolean);

  const ics = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    `PRODID:-//${COMPANY.brand}//Trip Pass//EN`,
    "CALSCALE:GREGORIAN",
    "METHOD:PUBLISH",
    "BEGIN:VEVENT",
    `UID:${input.reference}@throughvacations.com`,
    `DTSTAMP:${dtStamp}`,
    `DTSTART;VALUE=DATE:${dtStart}`,
    `DTEND;VALUE=DATE:${dtEnd}`,
    `SUMMARY:${escapeIcs(`${input.title} — ${COMPANY.brand}`)}`,
    `LOCATION:${escapeIcs(input.location || "Through Vacations Departure")}`,
    `DESCRIPTION:${escapeIcs(lines.join("\n"))}`,
    `URL:${siteUrl}/profile`,
    "END:VEVENT",
    "END:VCALENDAR",
  ].join("\r\n");

  const blob = new Blob([ics], { type: "text/calendar;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `ThroughVacations-${input.reference}.ics`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}
