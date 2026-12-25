import { Text, View } from "@react-pdf/renderer";
import type { TicketJourney, TicketLeg, TicketPassenger } from "@/lib/documents/contents";
import { formatDay } from "@/lib/travel/dates";
import { Icon } from "./icons";
import { Facts, GOLD, LINE, MUTED, NAVY, styles, TINT, type Piece } from "./kit";
import { weekday } from "./shared";

/** Flights, trains and passengers, as they look on both the quotation and the ticket. */

const dayText = (date?: string) => (date ? `${weekday(date)}, ${formatDay(date)}` : "");

function End({ label, time, date, place, right }: { label: string; time?: string; date?: string; place: string; right?: boolean }) {
  const align = right ? "right" as const : "left" as const;
  return (
    <View style={{ flex: 1, alignItems: right ? "flex-end" : "flex-start" }}>
      <Text style={styles.label}>{label}</Text>
      {time && <Text style={{ ...styles.display, fontSize: 23, marginTop: 1 }}>{time}</Text>}
      <Text style={{ fontSize: 11, fontWeight: 700, color: NAVY, textAlign: align, lineHeight: 1.35, marginTop: 2 }}>{place}</Text>
      {date && <Text style={{ fontSize: 9, color: MUTED, marginTop: 1 }}>{dayText(date)}</Text>}
    </View>
  );
}

function LegCard({ leg, mode }: { leg: TicketLeg; mode: "flight" | "train" }) {
  const facts: Parameters<typeof Facts>[0]["items"] = [
    ["Class", leg.travelClass], ["Quota", leg.quota], ["Check-in baggage", leg.baggage], ["Cabin baggage", leg.cabinBag], ["Meal", leg.meal],
  ];
  const known = facts.filter(([, value]) => value);
  return (
    <View style={{ backgroundColor: "#fff", border: `1 solid ${LINE}`, borderRadius: 10 }}>
      <View style={{ flexDirection: "row", alignItems: "center", gap: 9, paddingVertical: 10, paddingHorizontal: 14, borderBottom: `1 solid ${LINE}` }}>
        <Icon name={mode === "flight" ? "plane" : "train"} size={14} />
        <Text style={{ flex: 1, fontSize: 11, fontWeight: 700, color: NAVY }}>{leg.carrier}{leg.number ? <Text style={{ fontWeight: 400 }}>  {leg.number}</Text> : null}</Text>
        {leg.pnr && (
          <View style={{ backgroundColor: NAVY, borderRadius: 6, paddingVertical: 4, paddingHorizontal: 10, flexDirection: "row", alignItems: "center", gap: 6 }}>
            <Text style={{ fontSize: 8, color: "#C5CCE0" }}>PNR</Text><Text style={{ fontSize: 12, fontWeight: 700, color: "#F6CE7C", letterSpacing: 0.6 }}>{leg.pnr}</Text>
          </View>
        )}
      </View>
      <View style={{ flexDirection: "row", alignItems: "center", gap: 14, paddingVertical: 12, paddingHorizontal: 14 }}>
        <End label="Departs" time={leg.time} date={leg.date} place={leg.from} />
        <View style={{ width: 104, alignItems: "center" }}>
          <View style={{ flexDirection: "row", alignItems: "center", width: "100%", gap: 5 }}>
            <View style={{ width: 6, height: 6, borderRadius: 3, border: `1.2 solid ${NAVY}` }} />
            <View style={{ flex: 1, borderTop: `1.2 dashed ${GOLD}` }} />
            <View style={{ width: 6, height: 6, borderRadius: 3, backgroundColor: NAVY }} />
          </View>
          {leg.duration && <Text style={{ fontSize: 9, fontWeight: 700, color: NAVY, marginTop: 4, textAlign: "center" }}>{leg.duration}</Text>}
        </View>
        <End label="Arrives" time={leg.arriveTime} date={leg.arriveDate} place={leg.to} right />
      </View>
      {known.length > 0 && <View style={{ backgroundColor: TINT, borderBottomLeftRadius: 9, borderBottomRightRadius: 9, paddingVertical: 9, paddingHorizontal: 14 }}><Facts columns={Math.max(3, known.length)} items={known} /></View>}
    </View>
  );
}

/** Each flight or train stays whole, with the change before it. */
export const journeyPieces = (journey: TicketJourney, mode: "flight" | "train"): Piece[] => journey.legs.map((leg, i) => ({
  node: (
    <>
      {i > 0 && (
        <View style={{ flexDirection: "row", alignItems: "center", gap: 6, marginBottom: 8, paddingHorizontal: 14 }}>
          <Icon name="clock" size={11} color="#A9822F" /><Text style={{ fontSize: 9.5 }}>Change at <Text style={{ fontWeight: 700, color: NAVY }}>{leg.from}</Text>{leg.wait ? `, ${leg.wait} to wait` : ""}</Text>
        </View>
      )}
      <LegCard leg={leg} mode={mode} />
    </>
  ),
  gap: 8,
}));

/** A table with only the columns that say something. */
export function passengerPieces(passengers: TicketPassenger[], mode: "flight" | "train"): Piece[] {
  const all: { label: string; flex: number; text: (p: TicketPassenger) => string | undefined }[] = [
    { label: "Details", flex: 1.5, text: (p) => [p.type, p.age !== undefined && `${p.age} ${p.age === 1 ? "year" : "years"}`, p.gender].filter(Boolean).join(", ") },
    { label: "Berth they prefer", flex: 1, text: (p) => (p.seat ? undefined : p.berth) }, { label: mode === "flight" ? "Seat" : "Coach and berth", flex: 1, text: (p) => p.seat }, { label: "Ticket number", flex: 1.3, text: (p) => p.ticket },
  ];
  const columns = all.filter((column) => passengers.some((p) => column.text(p)));
  return passengers.map((p, i) => ({
    node: (
      <>
        {i === 0 && <View style={{ flexDirection: "row", gap: 10, paddingBottom: 5, borderBottom: `1 solid ${NAVY}` }}><Text style={{ ...styles.label, flex: 2 }}>Name</Text>{columns.map((c) => <Text key={c.label} style={{ ...styles.label, flex: c.flex }}>{c.label}</Text>)}</View>}
        <View style={{ flexDirection: "row", gap: 10, paddingVertical: 6, borderBottom: `1 solid ${LINE}` }}>
          <Text style={{ flex: 2, fontWeight: 700, color: NAVY }}>{i + 1}. {p.name}</Text>
          {columns.map((c) => <Text key={c.label} style={{ flex: c.flex }}>{c.text(p) ?? ""}</Text>)}
        </View>
      </>
    ),
  }));
}
