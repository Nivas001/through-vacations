import { Document, Page, Text, View } from "@react-pdf/renderer";
import type { TicketVoucher } from "@/lib/documents/contents";
import { formatDay } from "@/lib/travel/dates";
import { Bullets, Facts, LINE, MARGIN, MUTED, NAVY, PageFooter, Section, styles } from "./kit";
import { termPieces } from "./shared";
import { journeyPieces, passengerPieces } from "./ticket-parts";
import { Block, VoucherBand } from "./voucher-parts";

export function TicketVoucherPdf({ v, media = "/media" }: { v: TicketVoucher; media?: string }) {
  const flight = v.mode === "flight";
  const title = flight ? "Flight ticket" : "Train ticket";
  const help = v.emergency && [v.emergency.name, v.emergency.phone].filter(Boolean).join(", ");
  const paired = v.instructions.reduce((lines, line) => lines + Math.ceil(line.length / 60), 0) <= 8;
  return (
    <Document title={`${v.number} ${v.title} for ${v.guest.name}`} author={v.company.legalName} subject={title} language="en-IN">
      <Page size="A4" style={{ ...styles.page, paddingTop: 30 }}>
        <VoucherBand company={v.company} media={media} title={title} />
        <Block>
          <Text style={{ ...styles.display, fontSize: 20, marginBottom: 10 }}>{v.title}</Text>
          <Facts columns={4} items={[
            ["Booking status", v.status], ["Booking reference", v.confirmationNumber], ["Our number", v.number], ["Date", formatDay(v.date)], ["THV ID", v.thvId], ["Booking ID", v.bookingRef], ["Quotation", v.quotationRef],
            ["Lead name", v.guest.name], ["Passengers", v.guest.people], ["Contact number", v.guest.phone], ["Payment", v.payment],
          ]} />
        </Block>
        {v.journeys.map((journey, i) => <Section key={i} title={journey.label} pieces={journeyPieces(journey, v.mode)} />)}
        <Section title="Passengers" pieces={passengerPieces(v.passengers, v.mode)} />
        {v.seating && <Block title={flight ? "Seats asked for" : "Berths asked for"}><Text>{v.seating}</Text></Block>}
        {(help || (paired && v.instructions.length > 0)) && (
          <Block>
            <View style={{ border: `1 solid ${LINE}`, borderRadius: 6, paddingVertical: 11, paddingHorizontal: 14, flexDirection: "row", gap: 20 }}>
              {paired && v.instructions.length > 0 && <View style={{ flex: 1.9 }}><Text style={{ fontWeight: 700, color: NAVY, marginBottom: 5 }}>Before you travel</Text><Bullets lines={v.instructions} /></View>}
              {help && <View style={{ flex: 1 }}><Facts columns={1} items={[["Call us for help", help]]} /></View>}
            </View>
          </Block>
        )}
        <Section title="Before you travel" pieces={(paired ? [] : v.instructions).map((line) => ({ node: <Bullets lines={[line]} />, gap: 3.5 }))} />
        <Section title="Cancellation and changes" pieces={v.terms.flatMap(termPieces)} />
        <Text fixed style={{ position: "absolute", top: 14, right: MARGIN, fontSize: 8, color: MUTED }} render={({ pageNumber }) => (pageNumber > 1 ? `${v.number}, ${v.guest.name}` : "")} />
        <PageFooter company={v.company} />
      </Page>
    </Document>
  );
}
