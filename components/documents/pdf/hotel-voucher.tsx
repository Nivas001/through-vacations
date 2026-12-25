import type { ReactNode } from "react";
import { Document, Image, Link, Page, Text, View } from "@react-pdf/renderer";
import type { HotelVoucher } from "@/lib/documents/contents";
import { formatDay } from "@/lib/travel/dates";
import { Bullets, Category, Facts, GOLD, guests, LINE, MapLink, MARGIN, NAVY, PageFooter, Photos, plural, styles, TINT } from "./kit";

/* eslint-disable jsx-a11y/alt-text */

const weekday = (date: string) => new Date(`${date}T00:00:00+05:30`).toLocaleDateString("en-IN", { weekday: "long", timeZone: "Asia/Kolkata" });

function Block({ title, children }: { title: string; children: ReactNode }) {
  return (
    <View wrap={false} style={{ marginTop: 13, flexShrink: 0 }}>
      <Text style={{ fontSize: 11, fontWeight: 700, color: NAVY, marginBottom: 7 }}>{title}</Text>
      {children}
    </View>
  );
}

const Moment = ({ label, date, time }: { label: string; date: string; time?: string }) => (
  <View style={{ flex: 1 }}>
    <Text style={styles.label}>{label}</Text>
    <Text style={{ ...styles.display, fontSize: 17, marginTop: 2 }}>{formatDay(date)}</Text>
    <Text style={{ fontSize: 9.5, fontWeight: 500, color: NAVY, marginTop: 3 }}>{[weekday(date), time].filter(Boolean).join(", ")}</Text>
  </View>
);

export function HotelVoucherPdf({ v, media = "/media" }: { v: HotelVoucher; media?: string }) {
  return (
    <Document title={`${v.number} ${v.hotel.name} for ${v.guest.name}`} author={v.company.legalName} subject="Hotel voucher" language="en-IN">
      <Page size="A4" style={{ ...styles.page, paddingTop: 30 }}>
        <View style={styles.body}>
        <View style={{ backgroundColor: NAVY, marginTop: -30, marginHorizontal: -MARGIN, paddingHorizontal: MARGIN, paddingVertical: 20, flexDirection: "row", justifyContent: "space-between", alignItems: "center", borderBottom: `3 solid ${GOLD}` }}>
          <Image src={`${media}/logo-full-white.png`} style={{ width: 108 }} />
          <View style={{ alignItems: "flex-end" }}>
            <Text style={{ fontFamily: "Bricolage", color: "#fff", fontSize: 22, lineHeight: 1.15 }}>Hotel voucher</Text>
            <Text style={{ color: "#C5CCE0", fontSize: 8, marginTop: 4, maxWidth: 340, textAlign: "right", lineHeight: 1.4 }}>{v.company.legalName}{"\n"}{v.company.address}</Text>
          </View>
        </View>

        <View style={{ marginTop: 16 }}>
          <Facts columns={4} items={[["Voucher number", v.number], ["THV ID", v.thvId], ["Voucher date", formatDay(v.date)], ["Booking status", v.status], ["Place", v.place], ["Hotel confirmation no.", v.hotel.confirmationNumber], ["Confirmed by", v.hotel.confirmedBy]]} />
        </View>

        <View style={{ marginTop: 16, borderTop: `1 solid ${LINE}`, paddingTop: 14, flexDirection: "row", justifyContent: "space-between", gap: 16 }}>
          <View style={{ flex: 1 }}>
            <Text style={{ ...styles.display, fontSize: 20 }}>{v.hotel.name}</Text>
            {v.hotel.category && <View style={{ marginTop: 4 }}><Category value={v.hotel.category} /></View>}
            {v.hotel.address && <Text style={{ marginTop: 5, maxWidth: 320 }}>{v.hotel.address}</Text>}
          </View>
          <View style={{ alignItems: "flex-end", gap: 6, paddingTop: 4 }}>
            {v.hotel.phone && <Link src={`tel:${v.hotel.phone.replace(/\s/g, "")}`} style={{ fontSize: 11, fontWeight: 700, color: NAVY, textDecoration: "none" }}>{v.hotel.phone}</Link>}
            <MapLink url={v.hotel.mapUrl} />
          </View>
        </View>
        <Photos photos={v.hotel.photos} height={72} />

        {v.stay && (
          <View wrap={false} style={{ marginTop: 16, backgroundColor: TINT, borderRadius: 6, padding: 16, flexDirection: "row", gap: 16, alignItems: "center" }}>
            <Moment label="Check-in" date={v.stay.checkIn} time={v.stay.checkInTime} />
            {v.stay.nights ? (
              <View style={{ alignItems: "center", width: 84 }}>
                <Text style={{ fontSize: 9, fontWeight: 700, color: NAVY }}>{plural(v.stay.nights, "night")}</Text>
                <View style={{ width: 84, height: 1, backgroundColor: GOLD, marginTop: 4 }} />
              </View>
            ) : null}
            <Moment label="Check-out" date={v.stay.checkOut} time={v.stay.checkOutTime} />
          </View>
        )}
        {v.visits?.length ? (
          <View wrap={false} style={{ marginTop: 16, backgroundColor: TINT, borderRadius: 6, padding: 16 }}>
            <Text style={{ fontSize: 11, fontWeight: 700, color: NAVY, marginBottom: 9 }}>Day use, no overnight stay</Text>
            <View style={{ flexDirection: "row", gap: 16 }}>
              {v.visits.map((visit, i) => <Moment key={i} label={v.visits!.length > 1 ? `Visit ${i + 1}, ${visit.duration}` : visit.duration} date={visit.date} time={visit.time} />)}
            </View>
          </View>
        ) : null}

        <Block title="Guests">
          <Facts items={[["Guest name", v.guest.name], ["Guests", guests(v.guest.adults, v.guest.children, v.guest.childAges)], ["Contact number", v.guest.phone]]} />
          {v.guest.others?.length ? <Text style={{ marginTop: 7 }}><Text style={{ color: "#5B6275" }}>Also staying  </Text>{v.guest.others.join(", ")}</Text> : null}
          {v.requests?.length ? <Text style={{ marginTop: 3 }}><Text style={{ color: "#5B6275" }}>Special requests  </Text>{v.requests.join(", ")}</Text> : null}
        </Block>

        <Block title={v.rooms.length > 1 ? "Rooms" : "Room"}>
          {v.rooms.map((room, i) => (
            <View key={i} style={{ borderTop: `1 solid ${LINE}`, paddingVertical: 8 }}>
              <Facts columns={4} items={[["Room type", room.type], ["Rooms", room.rooms], ["Occupancy", room.occupancy], ["Meal plan", room.mealPlan], ["Extra bed", room.extraBed], ["Guests in this room", room.guests]]} />
            </View>
          ))}
        </Block>

        {(v.inclusions?.length || v.instructions?.length) ? (
          <View wrap={false} style={{ flexDirection: "row", gap: 24, flexShrink: 0 }}>
            {v.inclusions?.length ? <View style={{ flex: 1 }}><Block title="Included"><Bullets lines={v.inclusions} mark="yes" /></Block></View> : null}
            {v.instructions?.length ? <View style={{ flex: 1.3 }}><Block title="Please note"><Bullets lines={v.instructions} /></Block></View> : null}
          </View>
        ) : null}

        {(v.payment || v.emergency) && (
          <View wrap={false} style={{ marginTop: 14, flexShrink: 0, border: `1 solid ${LINE}`, borderRadius: 6, paddingVertical: 11, paddingHorizontal: 14 }}>
            <Facts columns={2} items={[["Payment", v.payment], ["Help during your stay", v.emergency && `${v.emergency.name}, ${v.emergency.phone}`]]} />
          </View>
        )}
        </View>
        <PageFooter company={v.company} />
      </Page>
    </Document>
  );
}
