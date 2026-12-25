import type { ReactNode } from "react";
import { Document, Image, Link, Page, Text, View } from "@react-pdf/renderer";
import type { HotelVoucher } from "@/lib/documents/contents";
import { formatDay } from "@/lib/travel/dates";
import { Bullets, Category, Facts, GOLD, LINE, MapLink, MARGIN, MUTED, NAVY, PageFooter, Photos, plural, Section, styles, TINT } from "./kit";
import { termPieces } from "./shared";

/* eslint-disable jsx-a11y/alt-text */

const weekday = (date: string) => new Date(`${date}T00:00:00+05:30`).toLocaleDateString("en-IN", { weekday: "long", timeZone: "Asia/Kolkata" });

/** Each block sits directly on the page and never splits, so a long voucher flows onto a second page cleanly. */
const Block = ({ title, children }: { title?: string; children: ReactNode }) => (
  <View wrap={false} style={{ ...styles.body, marginTop: 13, flexShrink: 0 }}>
    {title && <Text style={{ fontSize: 11, fontWeight: 700, color: NAVY, marginBottom: 7 }}>{title}</Text>}
    {children}
  </View>
);

const Moment = ({ label, date, time }: { label: string; date: string; time?: string }) => (
  <View style={{ flex: 1 }}>
    <Text style={styles.label}>{label}</Text>
    <Text style={{ ...styles.display, fontSize: 17, marginTop: 2 }}>{formatDay(date)}</Text>
    <Text style={{ fontSize: 9.5, fontWeight: 500, color: NAVY, marginTop: 3 }}>{[weekday(date), time].filter(Boolean).join(", ")}</Text>
  </View>
);

const Line = ({ label, text }: { label: string; text?: string }) => (text ? <Text style={{ marginTop: 4 }}><Text style={{ color: MUTED }}>{label}  </Text>{text}</Text> : null);
const phone = (number: string, label?: string) => (
  <Link src={`tel:${number.replace(/[^\d+]/g, "")}`} style={{ textDecoration: "none" }}><Text style={{ fontSize: 11, fontWeight: 700, color: NAVY, lineHeight: 1.35 }}>{label && <Text style={{ fontSize: 8, fontWeight: 400, color: MUTED }}>{label}  </Text>}{number}</Text></Link>
);

export function HotelVoucherPdf({ v, media = "/media" }: { v: HotelVoucher; media?: string }) {
  const supplier = v.audience === "supplier";
  const { guest, hotel } = v;
  // Short lists share a row. Long ones become sections that can run onto the next page.
  const short = (lines?: string[]) => (lines ?? []).reduce((sum, line) => sum + Math.ceil(line.length / 45), 0) <= 14;
  const paired = short(v.inclusions) && short(v.instructions);
  const visits = v.visits ?? [];
  return (
    <Document title={`${v.number} ${hotel.name} for ${guest.name}`} author={v.company.legalName} subject={supplier ? "Room booking request" : "Hotel voucher"} language="en-IN">
      <Page size="A4" style={{ ...styles.page, paddingTop: 30 }}>
        <View style={{ ...styles.body, backgroundColor: NAVY, marginTop: -30, marginHorizontal: -MARGIN, paddingHorizontal: MARGIN, paddingVertical: 20, flexDirection: "row", justifyContent: "space-between", alignItems: "center", borderBottom: `3 solid ${GOLD}` }}>
          <Image src={`${media}/logo-full-white.png`} style={{ width: 108 }} />
          <View style={{ alignItems: "flex-end" }}>
            <Text style={{ fontFamily: "Bricolage", color: "#fff", fontSize: 22, lineHeight: 1.15 }}>{supplier ? "Room booking request" : "Hotel voucher"}</Text>
            <Text style={{ color: "#C5CCE0", fontSize: 8, marginTop: 4, maxWidth: 340, textAlign: "right", lineHeight: 1.4 }}>{v.company.legalName}{"\n"}{v.company.address}</Text>
          </View>
        </View>

        <Block>
          <Facts columns={4} items={[
            [supplier ? "Our reference" : "Voucher number", v.number], ["THV ID", v.thvId], [supplier ? "Date" : "Voucher date", formatDay(v.date)], ["Booking status", v.status], ["Booking ID", v.bookingRef], ["Quotation", v.quotationRef],
            ["Place", v.place], ["Hotel confirmation no.", hotel.confirmationNumber], ["Confirmed by", hotel.confirmedBy],
          ]} />
        </Block>

        <Block>
          <View style={{ borderTop: `1 solid ${LINE}`, paddingTop: 13, flexDirection: "row", justifyContent: "space-between", gap: 16 }}>
            <View style={{ flex: 1 }}>
              <Text style={{ ...styles.display, fontSize: 20 }}>{hotel.name}</Text>
              {hotel.category && <View style={{ marginTop: 4 }}><Category value={hotel.category} /></View>}
              {hotel.address && <Text style={{ marginTop: 5, maxWidth: 320 }}>{hotel.address}</Text>}
            </View>
            <View style={{ alignItems: "flex-end", gap: 5, paddingTop: 4 }}>
              {hotel.phone && phone(hotel.phone)}
              {hotel.reception && phone(hotel.reception, "Reception")}
              {hotel.email && <Link src={`mailto:${hotel.email}`} style={{ textDecoration: "none" }}><Text style={{ fontSize: 9, color: NAVY }}>{hotel.email}</Text></Link>}
              <MapLink url={hotel.mapUrl} />
            </View>
          </View>
          <Photos photos={hotel.photos} height={72} />
        </Block>

        {v.stay && (
          <Block>
            <View style={{ backgroundColor: TINT, borderRadius: 6, padding: 16, flexDirection: "row", gap: 16, alignItems: "center" }}>
              <Moment label="Check-in" date={v.stay.checkIn} time={v.stay.checkInTime} />
              {v.stay.nights ? (
                <View style={{ alignItems: "center", width: 84 }}>
                  <Text style={{ fontSize: 9, fontWeight: 700, color: NAVY }}>{plural(v.stay.nights, "night")}</Text>
                  <View style={{ width: 84, height: 1, backgroundColor: GOLD, marginTop: 4 }} />
                </View>
              ) : null}
              <Moment label="Check-out" date={v.stay.checkOut} time={v.stay.checkOutTime} />
            </View>
            {v.confirmed?.length ? <Line label="Confirmed by the hotel" text={v.confirmed.join(", ")} /> : null}
          </Block>
        )}
        {/* Two visits to a row, in rows that each stay whole. */}
        {Array.from({ length: Math.ceil(visits.length / 2) }, (_, row) => (
          <Block key={row} title={row === 0 ? "Day use, no overnight stay" : undefined}>
            <View style={{ backgroundColor: TINT, borderRadius: 6, padding: 16, flexDirection: "row", gap: 16 }}>
              {visits.slice(row * 2, row * 2 + 2).map((visit, i) => <Moment key={i} label={[visits.length > 1 && `Visit ${row * 2 + i + 1}`, visit.duration].filter(Boolean).join(", ") || "Visit"} date={visit.date} time={visit.time} />)}
            </View>
          </Block>
        ))}

        <Block title="Guests">
          <Facts columns={guest.nationality ? 4 : 3} items={[["Guest name", guest.name], ["Guests", [guest.people, guest.childAges && `(${guest.childAges})`].filter(Boolean).join(" ")], ["Contact number", guest.phone], ["Nationality", guest.nationality]]} />
          <Line label="Also staying" text={guest.others?.join(", ")} />
          <Line label="Special requests" text={v.requests?.join(", ")} />
        </Block>

        {v.rooms.map((room, i) => (
          <Block key={i} title={i ? undefined : v.rooms.length > 1 ? "Rooms" : "Room"}>
            <View style={{ borderTop: `1 solid ${LINE}`, paddingTop: 8 }}>
              <Facts columns={4} items={[["Room type", room.type], ["Rooms", room.rooms], ["Occupancy", [room.occupancy, ...(room.extras ?? [])].filter(Boolean).join(", ")], ["Meal plan", room.mealPlan], ["Room reference", room.reference]]} />
              <Line label="Guests in this room" text={room.guests} />
            </View>
          </Block>
        ))}

        {paired ? (v.inclusions?.length || v.instructions?.length) ? (
          <View wrap={false} style={{ ...styles.body, flexDirection: "row", gap: 24, flexShrink: 0 }}>
            {v.inclusions?.length ? <View style={{ flex: 1 }}><Block title="Included"><Bullets lines={v.inclusions} mark="yes" /></Block></View> : null}
            {v.instructions?.length ? <View style={{ flex: 1.3 }}><Block title="Please note"><Bullets lines={v.instructions} /></Block></View> : null}
          </View>
        ) : null : (
          <>
            <Section title="Included" pieces={(v.inclusions ?? []).map((line) => ({ node: <Bullets lines={[line]} mark="yes" />, gap: 3.5 }))} />
            <Section title="Please note" pieces={(v.instructions ?? []).map((line) => ({ node: <Bullets lines={[line]} />, gap: 3.5 }))} />
          </>
        )}

        {(v.payment || v.emergency) && (
          <Block>
            <View style={{ border: `1 solid ${LINE}`, borderRadius: 6, paddingVertical: 11, paddingHorizontal: 14 }}>
              <Facts columns={2} items={[["Payment", v.payment], [supplier ? "Please confirm to" : "Help during your stay", v.emergency && [v.emergency.name, v.emergency.phone].filter(Boolean).join(", ")]]} />
            </View>
          </Block>
        )}
        <Section title="Hotel terms" pieces={(v.terms ?? []).flatMap(termPieces)} />
        <Text fixed style={{ position: "absolute", top: 14, right: MARGIN, fontSize: 8, color: MUTED }} render={({ pageNumber }) => (pageNumber > 1 ? `${v.number}, ${guest.name}` : "")} />
        <PageFooter company={v.company} />
      </Page>
    </Document>
  );
}
