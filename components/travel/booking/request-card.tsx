import { formatDay, formatDayTime } from "@/lib/travel/dates";
import type { TravelRequest } from "@/lib/travel/types";
import { Pane } from "./parts";

const ADD_ONS: Record<string, string> = { flights: "Flights", visa: "Visa", "extra-nights": "Extra nights", "travel-insurance": "Travel insurance" };
export const plural = (n: number, one: string, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;

export function peopleIn(trip: TravelRequest): string {
  if (trip.kind === "quote") return plural(trip.row.travellers, "person", "people");
  return [plural(trip.row.adults, "adult"), trip.row.children ? plural(trip.row.children, "child", "children") : ""].filter(Boolean).join(", ");
}

function rowsFor(trip: TravelRequest): [string, string | undefined][] {
  if (trip.kind === "quote") {
    const { row } = trip;
    return [
      ["Places", row.destinations],
      ["Dates", `${row.dates ? formatDay(row.dates) : "Not decided"}${row.dates && row.flexibleDates ? " (flexible)" : ""}`],
      ["People", peopleIn(trip)],
      ["Budget", row.budget ? `${row.budget}${row.currency && row.currency !== "INR" ? ` ${row.currency}` : ""}` : ""],
      ["Interests", row.styles?.join(", ")],
      ["Travelling from", [row.departureCity, row.departureCountry].filter(Boolean).join(", ")],
    ];
  }
  const { row } = trip;
  return [
    ["Trip", row.packageTitle],
    ["Starts", formatDay(row.startDate)],
    ["People", peopleIn(trip)],
    ["Rooms", row.rooms ? String(row.rooms) : ""],
    ["Travelling as", row.travellerType],
    ["Room sharing", row.sharingPreference],
    ["Option", [row.selectedMode, row.selectedDuration, row.selectedOption].filter(Boolean).join(", ")],
    ["Extras asked for", (row.addOns ?? []).map((a) => ADD_ONS[a] ?? a).join(", ")],
    ["Flight idea", row.pass ? `${row.pass.fromCity} to ${row.pass.toCity}, ${row.pass.cabin}` : ""],
    ["Travelling from", [row.lead.city, row.lead.country].filter(Boolean).join(", ")],
  ];
}

export function RequestCard({ trip }: { trip: TravelRequest }) {
  const rows: [string, string | undefined][] = [...rowsFor(trip), ["Asked on", formatDayTime(trip.row.createdAt)], ["Reference", trip.row.reference]];
  return (
    <Pane title="What they asked for">
      <dl className="mt-3 grid grid-cols-[8.5rem_minmax(0,1fr)] gap-x-3 gap-y-2.5 text-sm">
        {rows.filter(([, value]) => value).map(([label, value]) => (
          <div key={label} className="contents">
            <dt className="text-[var(--cb-muted)]">{label}</dt>
            <dd className="font-medium break-words">{value}</dd>
          </div>
        ))}
      </dl>
    </Pane>
  );
}
