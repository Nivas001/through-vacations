import { Document, Page, Text, View } from "@react-pdf/renderer";
import type { HotelQuotation } from "@/lib/documents/contents";
import { coverFor } from "@/lib/documents/cover";
import { Cover, coverPhoto, NextSteps } from "./cover";
import { Icon } from "./icons";
import { Category, GOLD, IconFacts, LINE, linePieces, MapLink, MUTED, NAVY, PageFooter, PageGround, PageHeader, PhotoWall, plural, rupees, Section, SECTION_GAP, styles } from "./kit";
import { Bank, IncludedCard, PaymentBar, Signature, termPieces } from "./shared";

const RoomCard = ({ room }: { room: HotelQuotation["rooms"][number] }) => (
  <View style={{ backgroundColor: "#fff", border: `1 solid ${LINE}`, borderRadius: 10, padding: 13 }}>
    <Text style={{ ...styles.display, fontSize: 13, marginBottom: 9 }}>{room.name}</Text>
    <IconFacts columns={2} items={[["bed", "Rooms", plural(room.rooms, "room")], ["people", "Sharing", room.occupancy], ["dinner", "Meal plan", room.mealPlan], ["yes", "Also included", room.extras.join(", ")]]} />
  </View>
);

function HotelCard({ hotel }: { hotel: HotelQuotation["hotel"] }) {
  return (
    <View style={{ backgroundColor: "#fff", border: `1 solid ${LINE}`, borderRadius: 10, padding: 13 }}>
      {hotel.photos?.length ? <View style={{ marginBottom: 12 }}><PhotoWall photos={hotel.photos} height={180} /></View> : null}
      <View style={{ flexDirection: "row", justifyContent: "space-between", gap: 14 }}>
        <View style={{ flex: 1 }}>
          <Text style={{ ...styles.display, fontSize: 18, lineHeight: 1.2 }}>{hotel.name}</Text>
          <View style={{ flexDirection: "row", gap: 10, marginTop: 4, alignItems: "center" }}><Category value={hotel.category} />{hotel.city && <Text style={styles.label}>{hotel.city}</Text>}</View>
          {hotel.address && <Text style={{ marginTop: 5 }}>{hotel.address}</Text>}
        </View>
        <View style={{ paddingTop: 5 }}><MapLink url={hotel.mapUrl} /></View>
      </View>
      {hotel.description && <Text style={{ marginTop: 7, color: MUTED }}>{hotel.description}</Text>}
    </View>
  );
}

export function HotelQuotationPdf({ q, media = "/media", chatQr }: { q: HotelQuotation; media?: string; chatQr?: string }) {
  const paired = q.inclusions.length > 0 && q.exclusions.length > 0 && [q.inclusions, q.exclusions].every((list) => list.reduce((sum, line) => sum + Math.ceil(line.length / 38), 0) <= 24);
  const photo = coverPhoto(media, q.cover || coverFor(q.hotel.city, q.hotel.name, q.hotel.address));
  const nights = q.stay?.nights ? plural(q.stay.nights, "night") : undefined;
  // Signed below the last line of the terms, so the signature is never on a page by itself.
  const terms = q.terms.flatMap(termPieces);
  const lastTerm = terms.at(-1);
  if (lastTerm && q.signature) lastTerm.node = <>{lastTerm.node}<Signature signature={q.signature} company={q.company} /></>;
  return (
    <Document title={`${q.thvId} ${q.hotel.name} for ${q.guest}`} author={q.company.legalName} subject="Hotel quotation" language="en-IN">
      <Cover
        company={q.company} media={media} photo={photo} guest={q.guest} welcome={`Here is your hotel quotation from ${q.company.name}.`} consultant={q.consultant} chatQr={chatQr}
        title={q.hotel.name} icon="moon" start={{ label: "Check-in", date: q.stay?.checkIn, time: q.stay?.checkInTime }} end={{ label: "Check-out", date: q.stay?.checkOut, time: q.stay?.checkOutTime }} length={nights}
        thvId={q.thvId} number={q.number} date={q.date} validUntil={q.validUntil}
        facts={[["people", "Guest name", q.guest], ["pin", "Place", q.hotel.city], ["people", "Guests", [q.people, q.childAges && `(${q.childAges})`].filter(Boolean).join(" ")], ["bed", "Rooms", q.rooms.length ? plural(q.rooms.reduce((sum, room) => sum + room.rooms, 0), "room") : undefined]]}
      />
      <Page size="A4" style={styles.page}>
        <PageGround />
        <PageHeader media={media} left={q.thvId} right={`${q.hotel.name}, for ${q.guest}`} />
        <Section title="Your hotel" icon="hotel" pieces={[{ node: <HotelCard hotel={q.hotel} /> }]} />
        <Section title={q.rooms.length === 1 ? "Your room" : "Your rooms"} icon="bed" pieces={q.rooms.map((room) => ({ node: <RoomCard room={room} />, gap: 7 }))} />
        {q.mealRequests && <View wrap={false} style={{ ...styles.body, flexDirection: "row", gap: 6, marginTop: 4, marginBottom: SECTION_GAP }}><Icon name="dinner" size={11} color="#A9822F" /><Text style={{ flex: 1 }}><Text style={{ color: MUTED }}>Meal requests  </Text>{q.mealRequests}</Text></View>}
        <Section title="Your price" icon="wallet" pieces={[{
          node: (
            <View style={{ backgroundColor: "#fff", border: `1 solid ${LINE}`, borderRadius: 12 }}>
              <View style={{ height: 5, backgroundColor: GOLD, borderTopLeftRadius: 11, borderTopRightRadius: 11 }} />
              <View style={{ padding: 18, flexDirection: "row", gap: 24, alignItems: "center" }}>
                <View style={{ flex: 1 }}>
                  <Text style={{ ...styles.display, fontSize: 32 }}>{q.price ? rupees(q.price) : "On request"}</Text>
                  {q.price && <Text style={{ fontSize: 9, color: MUTED, marginTop: 2 }}>{[nights && `Total for ${nights}`, q.people].filter(Boolean).join(", ") || "Total"}</Text>}
                  {q.rates.map((rate) => <Text key={rate.label} style={{ fontSize: 9.5, marginTop: 4 }}><Text style={{ color: MUTED }}>{rate.label}  </Text><Text style={{ fontWeight: 700, color: NAVY }}>{rupees(rate.amount)}</Text></Text>)}
                </View>
                {q.payments.length > 0 && <View style={{ flex: 1.15 }}><PaymentBar payments={q.payments} /></View>}
              </View>
            </View>
          ),
        }]} />
        {paired ? (
          <View wrap={false} style={{ ...styles.body, flexDirection: "row", gap: 12, flexShrink: 0, marginTop: 14, marginBottom: SECTION_GAP }}>
            <IncludedCard yes title="Included" lines={q.inclusions} /><IncludedCard yes={false} title="Not included" lines={q.exclusions} />
          </View>
        ) : (
          <>
            <Section title="Included" icon="yes" pieces={linePieces(q.inclusions, "yes")} />
            <Section title="Not included" icon="no" pieces={linePieces(q.exclusions, "no")} />
          </>
        )}
        <Section title="Hotel policies" icon="info" pieces={q.policies.flatMap(termPieces)} />
        <Section title="Bank details" icon="bank" pieces={q.bank ? [{ node: <Bank bank={q.bank} /> }] : []} />
        <Section title="Terms and conditions" icon="terms" pieces={terms} />
        {!lastTerm && q.signature && <View wrap={false} style={{ ...styles.body, flexShrink: 0 }}><Signature signature={q.signature} company={q.company} /></View>}
        <NextSteps photo={photo} consultant={q.consultant} chatQr={chatQr} steps={[
          { icon: "chat", title: "Tell us", text: "Say yes, or tell us what you would like to change." },
          ...(q.payments.length ? [{ icon: "wallet" as const, title: "Pay the advance", text: "The amount is shown with your price." }] : []),
          { icon: "ticket", title: "Get your voucher", text: "We confirm the rooms and send your hotel voucher." },
        ]} />
        <PageFooter company={q.company} />
      </Page>
    </Document>
  );
}
