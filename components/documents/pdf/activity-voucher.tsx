import { Document, Page, Text, View } from "@react-pdf/renderer";
import type { ActivityVoucher } from "@/lib/documents/contents";
import { formatDay } from "@/lib/travel/dates";
import { Bullets, Facts, LINE, MapLink, MARGIN, MUTED, NAVY, PageFooter, Photos, Section, styles, TINT } from "./kit";
import { termPieces } from "./shared";
import { Block, Line, Moment, phone, VoucherBand } from "./voucher-parts";

const Time = ({ label, time }: { label: string; time?: string }) => time ? <View style={{ flex: 0.8 }}><Text style={styles.label}>{label}</Text><Text style={{ ...styles.display, fontSize: 17, marginTop: 2 }}>{time}</Text></View> : null;

export function ActivityVoucherPdf({ v, media = "/media" }: { v: ActivityVoucher; media?: string }) {
  const { activity: a, guest } = v;
  const asked = v.audience === "provider";
  const title = asked ? "Activity booking request" : "Activity voucher";
  const short = (lines: string[]) => lines.reduce((sum, line) => sum + Math.ceil(line.length / 45), 0) <= 14;
  const paired = short(v.inclusions) && short(v.instructions);
  return (
    <Document title={`${v.number} ${a.name} for ${guest.name}`} author={v.company.legalName} subject={title} language="en-IN">
      <Page size="A4" style={{ ...styles.page, paddingTop: 30 }}>
        <VoucherBand company={v.company} media={media} title={title} />

        <Block>
          <Facts columns={4} items={[
            [asked ? "Our reference" : "Voucher number", v.number], ["THV ID", v.thvId], [asked ? "Date" : "Voucher date", formatDay(v.date)], ["Booking status", v.status], ["Booking ID", v.bookingRef], ["Quotation", v.quotationRef],
            ["Confirmation number", v.confirmationNumber], ["Ticket reference", v.ticketRef],
          ]} />
        </Block>

        <Block>
          <View style={{ borderTop: `1 solid ${LINE}`, paddingTop: 13, flexDirection: "row", justifyContent: "space-between", gap: 16 }}>
            <View style={{ flex: 1 }}>
              <Text style={{ ...styles.display, fontSize: 20 }}>{a.name}</Text>
              {a.category && a.category !== a.name && <Text style={{ ...styles.label, marginTop: 4 }}>{a.category}</Text>}
              {a.location && <Text style={{ marginTop: 4, maxWidth: 320 }}>{a.location}</Text>}
              {a.description && <Text style={{ marginTop: 5, color: MUTED }}>{a.description}</Text>}
            </View>
            {(v.provider || v.contact || a.mapUrl) && (
              <View style={{ width: 170, alignItems: "flex-end", gap: 4, paddingTop: 4 }}>
                {v.provider && <Text style={{ fontWeight: 700, color: NAVY, textAlign: "right" }}>{v.provider}</Text>}
                {v.contact?.name && <Text style={{ textAlign: "right" }}>{v.contact.name}</Text>}
                {v.contact?.phone && phone(v.contact.phone)}
                <MapLink url={a.mapUrl} />
              </View>
            )}
          </View>
          <Photos photos={a.photos} height={72} />
        </Block>

        {(a.date || v.activity.reportTime || a.time) && (
          <Block>
            <View style={{ backgroundColor: TINT, borderRadius: 6, padding: 16, flexDirection: "row", gap: 16, alignItems: "flex-start" }}>
              {a.date && <Moment label="Date" date={a.date} />}
              <Time label="Report by" time={a.reportTime} />
              <Time label="Starts at" time={a.time} />
              <Time label="Duration" time={a.duration} />
            </View>
          </Block>
        )}
        {!(a.date || a.reportTime || a.time) && a.duration && <Block><Line label="Duration" text={a.duration} /></Block>}

        {a.reporting && <Block title="Where to report"><Text style={{ ...styles.value, fontSize: 11 }}>{a.reporting}</Text></Block>}

        <Block title="Participants">
          <Facts columns={4} items={[["Lead name", guest.name], ["Participants", [guest.people, guest.childAges && `(${guest.childAges})`].filter(Boolean).join(" ")], ["Contact number", guest.phone], ["Tickets", v.tickets], ["Age limit", a.ageLimit], ["Weight limit", a.weightLimit]]} />
          <Line label="Names" text={guest.names.length <= 12 ? guest.names.join(", ") : undefined} />
          <Line label="Special needs" text={v.requests.length <= 6 ? v.requests.join(", ") : undefined} />
        </Block>
        {(v.payment || v.emergency) && (
          <Block>
            <View style={{ border: `1 solid ${LINE}`, borderRadius: 6, paddingVertical: 11, paddingHorizontal: 14 }}>
              <Facts columns={2} items={[["Payment", v.payment], [asked ? "Please confirm to" : "Call us for help", v.emergency && [v.emergency.name, v.emergency.phone].filter(Boolean).join(", ")]]} />
            </View>
          </Block>
        )}
        {/* Long lists run onto the next page instead of making one block that can't. */}
        <Section title="Names" pieces={(guest.names.length > 12 ? guest.names : []).map((name, i) => ({ node: <Text>{i + 1}. {name}</Text>, gap: 3 }))} />
        <Section title="Special needs" pieces={(v.requests.length > 6 ? v.requests : []).map((line) => ({ node: <Bullets lines={[line]} />, gap: 3.5 }))} />

        {paired ? (v.inclusions.length > 0 || v.instructions.length > 0) && (
          <View wrap={false} style={{ ...styles.body, flexDirection: "row", gap: 24, flexShrink: 0 }}>
            {v.inclusions.length > 0 && <View style={{ flex: 1 }}><Block title="Included"><Bullets lines={v.inclusions} mark="yes" /></Block></View>}
            {v.instructions.length > 0 && <View style={{ flex: 1.3 }}><Block title="Please note"><Bullets lines={v.instructions} /></Block></View>}
          </View>
        ) : (
          <>
            <Section title="Included" pieces={v.inclusions.map((line) => ({ node: <Bullets lines={[line]} mark="yes" />, gap: 3.5 }))} />
            <Section title="Please note" pieces={v.instructions.map((line) => ({ node: <Bullets lines={[line]} />, gap: 3.5 }))} />
          </>
        )}

        <Section title="Safety and policies" pieces={v.terms.flatMap(termPieces)} />
        <Text fixed style={{ position: "absolute", top: 14, right: MARGIN, fontSize: 8, color: MUTED }} render={({ pageNumber }) => (pageNumber > 1 ? `${v.number}, ${guest.name}` : "")} />
        <PageFooter company={v.company} />
      </Page>
    </Document>
  );
}
