import { Document, Page, Text, View } from "@react-pdf/renderer";
import type { HotelQuotation } from "@/lib/documents/contents";
import { formatDay } from "@/lib/travel/dates";
import { Bullets, Category, Facts, GOLD, Heading, LINE, linePieces, MapLink, MARGIN, NAVY, PageFooter, PageHeader, Photos, plural, rupees, Section, SECTION_GAP, styles, TINT } from "./kit";
import { BandTop, Bank, ConsultantBox, PriceFigure, Signature, termPieces, weekday } from "./shared";

const when = (date: string, time?: string) => [`${weekday(date)}, ${formatDay(date)}`, time].filter(Boolean).join(", ");

function Rooms({ q }: { q: HotelQuotation }) {
  return (
    <View>
      {q.rooms.map((room, i) => (
        <View key={i} style={{ borderBottom: `1 solid ${LINE}`, paddingVertical: 9, flexDirection: "row", gap: 12 }}>
          <View style={{ width: 170 }}>
            <Text style={{ fontWeight: 700, color: NAVY }}>{room.name}</Text>
            <Text style={styles.label}>{plural(room.rooms, "room")}</Text>
          </View>
          <View style={{ flex: 1 }}><Facts items={[["Sharing", room.occupancy], ["Meal plan", room.mealPlan], ["Also included", room.extras.join(", ")]]} /></View>
        </View>
      ))}
    </View>
  );
}

export function HotelQuotationPdf({ q, media = "/media" }: { q: HotelQuotation; media?: string }) {
  const tight = q.guest.length > 34 || q.hotel.name.length > 44 || (q.hotel.description?.length ?? 0) > 300;
  const paired = q.inclusions.length > 0 && q.exclusions.length > 0 && [q.inclusions, q.exclusions].every((list) => list.reduce((sum, line) => sum + Math.ceil(line.length / 40), 0) <= 24);
  // Signed below the last line of the terms, so the signature is never on a page by itself.
  const terms = q.terms.flatMap(termPieces);
  const lastTerm = terms.at(-1);
  if (lastTerm && q.signature) lastTerm.node = <>{lastTerm.node}<Signature signature={q.signature} company={q.company} /></>;
  return (
    <Document title={`${q.thvId} ${q.hotel.name} for ${q.guest}`} author={q.company.legalName} subject="Hotel quotation" language="en-IN">
      <Page size="A4" style={{ ...styles.page, paddingTop: 0 }}>
        <View style={styles.body}>
          <View style={{ backgroundColor: NAVY, marginHorizontal: -MARGIN, paddingHorizontal: MARGIN, paddingTop: 30, paddingBottom: 58 }}>
            <BandTop company={q.company} media={media} />
            <Text style={{ fontFamily: "Bricolage", color: "#fff", fontSize: q.guest.length > 22 ? 25 : 31, lineHeight: 1.1, marginTop: tight ? 24 : 42 }}>Hello, {q.guest}!</Text>
            <Text style={{ color: "#fff", fontSize: 12, marginTop: 8 }}>Here is your hotel quotation from {q.company.name}.</Text>
          </View>
          <ConsultantBox consultant={q.consultant} thvId={q.thvId} />

          <View style={{ marginTop: 20, flexDirection: "row", justifyContent: "space-between", gap: 16 }}>
            <View style={{ flex: 1 }}>
              <Text style={{ ...styles.display, fontSize: tight ? 17 : 21 }}>{q.hotel.name}</Text>
              <View style={{ flexDirection: "row", gap: 10, marginTop: 4, alignItems: "center" }}>
                <Category value={q.hotel.category} />
                {q.hotel.city && <Text style={styles.label}>{q.hotel.city}</Text>}
              </View>
              {q.hotel.address && <Text style={{ marginTop: 4 }}>{q.hotel.address}</Text>}
            </View>
            <View style={{ paddingTop: 6 }}><MapLink url={q.hotel.mapUrl} /></View>
          </View>
          {q.hotel.description && <Text style={{ marginTop: 6 }}>{q.hotel.description.slice(0, 700)}</Text>}
          <Photos photos={q.hotel.photos} height={tight ? 78 : 96} />

          <View style={{ marginTop: 16, backgroundColor: TINT, borderRadius: 6, padding: 16 }}>
            <Facts items={[
              ["Check-in", q.stay && when(q.stay.checkIn, q.stay.checkInTime)], ["Check-out", q.stay && when(q.stay.checkOut, q.stay.checkOutTime)], ["Stay", q.stay?.nights && plural(q.stay.nights, "night")],
              ["Guests", q.people], ["Child ages", q.childAges],
            ]} />
            <View style={{ height: 1, backgroundColor: LINE, marginVertical: 11 }} />
            <Facts items={[["Quotation number", q.number], ["Quotation date", formatDay(q.date)], ["Valid until", formatDay(q.validUntil)]]} />
          </View>
        </View>
        <PageFooter company={q.company} />
      </Page>

      <Page size="A4" style={styles.page}>
        <PageHeader media={media} left={q.thvId} right={`${q.hotel.name}, for ${q.guest}`} />
        <Section title={q.rooms.length === 1 ? "Your room" : "Your rooms"} pieces={q.rooms.map((_, i) => ({ node: <Rooms q={{ ...q, rooms: [q.rooms[i]] }} /> }))} />
        {q.mealRequests && <View wrap={false} style={{ ...styles.body, marginTop: 4, marginBottom: SECTION_GAP }}><Text><Text style={{ color: "#5B6275" }}>Meal requests  </Text>{q.mealRequests}</Text></View>}
        <Section title="Price" pieces={[{
          node: (
            <View style={{ border: `1 solid ${LINE}`, borderTop: `3 solid ${GOLD}`, borderRadius: 6, padding: 16, paddingTop: 6 }}>
              <PriceFigure price={q.price} note={q.price ? ["Total", q.stay?.nights && `for ${plural(q.stay.nights, "night")}`, q.people && `, ${q.people}`].filter(Boolean).join(" ").replace(" ,", ",") : undefined} payments={q.payments} />
              {q.rates.length > 0 && <View style={{ marginTop: 9 }}><Facts columns={2} items={q.rates.map((r) => [r.label, rupees(r.amount)])} /></View>}
            </View>
          ),
        }]} />
        {paired ? (
          <View wrap={false} style={{ ...styles.body, flexDirection: "row", gap: 24, flexShrink: 0, marginBottom: SECTION_GAP }}>
            <View style={{ flex: 1 }}><Heading>Included</Heading><Bullets lines={q.inclusions} mark="yes" /></View>
            <View style={{ flex: 1 }}><Heading>Not included</Heading><Bullets lines={q.exclusions} mark="no" /></View>
          </View>
        ) : (
          <>
            <Section title="Included" pieces={linePieces(q.inclusions, "yes")} />
            <Section title="Not included" pieces={linePieces(q.exclusions, "no")} />
          </>
        )}
        <Section title="Hotel policies" pieces={q.policies.flatMap(termPieces)} />
        <Section title="Bank details" pieces={q.bank ? [{ node: <Bank bank={q.bank} /> }] : []} />
        <Section title="Terms and conditions" pieces={terms} />
        {!lastTerm && q.signature && <View wrap={false} style={{ ...styles.body, flexShrink: 0 }}><Signature signature={q.signature} company={q.company} /></View>}
        <PageFooter company={q.company} />
      </Page>
    </Document>
  );
}
