import { Document, Page, Text, View } from "@react-pdf/renderer";
import type { TransportQuotation, TransportScheduleDay } from "@/lib/documents/contents";
import { coverOf } from "@/lib/documents/offers";
import { formatDay } from "@/lib/travel/dates";
import { Cover, coverPhoto } from "./cover";
import { Bullets, GOLD, IconFacts, LINE, MapLink, NAVY, PageFooter, PageGround, PageHeader, plural, Section, styles, type Piece } from "./kit";
import { SaleSections } from "./sale-sections";
import { weekday } from "./shared";

const CARD = { backgroundColor: "#fff", border: `1 solid ${LINE}`, borderRadius: 10, padding: 13 };

const VehicleCard = ({ vehicle }: { vehicle: TransportQuotation["vehicles"][number] }) => (
  <View style={CARD}>
    <Text style={{ ...styles.display, fontSize: 14, marginBottom: 9 }}>{vehicle.count > 1 ? `${vehicle.count} × ` : ""}{vehicle.name}</Text>
    <IconFacts columns={2} items={[["car", "Vehicles", plural(vehicle.count, "vehicle")], ["people", "Seats in each", vehicle.seats], ["yes", "Air conditioning", vehicle.ac], ["luggage", "Luggage space", vehicle.luggage]]} />
  </View>
);

const place = (label: string, text: string | undefined, last?: boolean) => text && (
  <View key={label + text} style={{ flexDirection: "row", gap: 10 }}>
    <View style={{ width: 11, alignItems: "center" }}>
      <View style={{ width: 11, height: 11, borderRadius: 5.5, border: `2.5 solid ${NAVY}`, backgroundColor: label === "Via" ? "#fff" : GOLD, marginTop: 2 }} />
      {!last && <View style={{ flex: 1, width: 1, backgroundColor: GOLD, marginTop: 2 }} />}
    </View>
    <View style={{ flex: 1, paddingBottom: last ? 0 : 9 }}><Text style={styles.label}>{label}</Text><Text style={{ ...styles.value, fontSize: 11 }}>{text}</Text></View>
  </View>
);

/** Where they are met, the places on the way, and where they are left. Kept to a short list so the card fits a page. */
export function RouteList({ trip }: { trip: Pick<TransportQuotation["trip"], "pickup" | "drop" | "via" | "type"> }) {
  const via = trip.via.length > 6 ? [trip.via.join(", ")] : trip.via;
  return <View>{place("Pickup", trip.pickup, !via.length && !trip.drop)}{via.map((stop, i) => place("Via", stop, !trip.drop && i === via.length - 1))}{place(trip.type === "Round trip" ? "Going to" : "Drop", trip.drop, true)}</View>;
}

/** Each day as pieces that can run onto the next page, however long the day is. */
export const schedulePieces = (schedule: TransportScheduleDay[]): Piece[] => schedule.flatMap((day) => {
  const heading = (
    <View style={{ flexDirection: "row", gap: 8, alignItems: "baseline", marginBottom: day.plan.length ? 3 : 0 }}>
      <Text style={{ ...styles.display, fontSize: 12.5 }}>Day {day.number}</Text>
      <Text style={{ flex: 1, fontSize: 10.5, fontWeight: 700, color: NAVY }}>{day.title}</Text>
      {day.date && <Text style={styles.label}>{weekday(day.date)}, {formatDay(day.date)}</Text>}
    </View>
  );
  // A usual day stays whole. Only a very long one is cut into lines.
  if (day.plan.reduce((lines, line) => lines + Math.ceil(line.length / 95), 0) <= 14) return [{ node: <>{heading}<Bullets lines={day.plan} /></>, gap: 11 }];
  const lines = day.plan;
  return lines.map((line, i) => ({ node: <>{i === 0 && heading}<Bullets lines={[line]} /></>, gap: i === lines.length - 1 ? 11 : 3.5 }));
});

export function TransportQuotationPdf({ q, media = "/media", chatQr }: { q: TransportQuotation; media?: string; chatQr?: string }) {
  const { trip } = q;
  const photo = coverPhoto(media, coverOf({ kind: "transport", contents: q }));
  const length = trip.days ? plural(trip.days, "day") : undefined;
  const stops = [trip.pickup, ...trip.via, trip.drop].filter((stop): stop is string => Boolean(stop));
  return (
    <Document title={`${q.thvId} ${trip.name} for ${q.guest}`} author={q.company.legalName} subject="Transport quotation" language="en-IN">
      <Cover
        company={q.company} media={media} photo={photo} guest={q.guest} welcome={`Here is your transport quotation from ${q.company.name}.`} consultant={q.consultant} chatQr={chatQr}
        title={trip.name} icon="car" start={{ label: "Pickup", date: trip.startDate, time: trip.startTime }} end={{ label: "Return", date: trip.endDate }}
        length={trip.endDate ? length : [formatDay(trip.startDate), trip.startTime, length].filter(Boolean).join(", ") || undefined}
        // Long addresses don't fit on the line of stops; the route card on the next page has them in full.
        route={stops.every((stop) => stop.length <= 24) ? stops.map((stop) => ({ place: stop })) : undefined}
        thvId={q.thvId} number={q.number} date={q.date} validUntil={q.validUntil}
        facts={[["people", "Customer name", q.guest], ["compass", "Trip type", trip.type], ["people", "Travellers", q.people], ["car", "Vehicles", q.vehicles.length ? plural(q.vehicles.reduce((sum, v) => sum + v.count, 0), "vehicle") : undefined]]}
      />
      <Page size="A4" style={styles.page}>
        <PageGround />
        <PageHeader media={media} left={q.thvId} right={`${trip.name}, for ${q.guest}`} />
        <Section title="Your route" icon="pin" pieces={stops.length ? [{ node: (
          <View style={{ ...CARD, flexDirection: "row", gap: 20 }}>
            <View style={{ flex: 1.2 }}><RouteList trip={trip} />{trip.pickupMap && <View style={{ marginTop: 9 }}><MapLink url={trip.pickupMap} /></View>}</View>
            <View style={{ flex: 1 }}><IconFacts columns={1} items={[
              ["calendar", "Pickup", [formatDay(trip.startDate), trip.startTime].filter(Boolean).join(", ")], ["calendar", "Return", formatDay(trip.endDate)],
              ["compass", "Kilometres in the price", trip.km && `${trip.km.toLocaleString("en-IN")} km`], ["clock", "Daily limit", trip.kmPerDay && `${trip.kmPerDay.toLocaleString("en-IN")} km a day`], ["luggage", "Luggage", trip.luggage],
            ]} /></View>
          </View>
        ) }] : []} />
        <Section title={q.vehicles.length === 1 && q.vehicles[0].count === 1 ? "Your vehicle" : "Your vehicles"} icon="car" pieces={q.vehicles.map((vehicle) => ({ node: <VehicleCard vehicle={vehicle} />, gap: 7 }))} />
        <Section title="Trip schedule" icon="calendar" pieces={schedulePieces(q.schedule)} />
        <SaleSections
          q={q} photo={photo} chatQr={chatQr} total={length ? `Total for ${length}` : "Total for the trip"} policies="Transport policies"
          voucher="We send the vehicle number and the driver's phone before pickup."
        />
        <PageFooter company={q.company} />
      </Page>
    </Document>
  );
}
