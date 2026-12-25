import { Document, Page, Text, View } from "@react-pdf/renderer";
import type { TransportVoucher } from "@/lib/documents/contents";
import { formatDay } from "@/lib/travel/dates";
import { Icon } from "./icons";
import { Bullets, Facts, GOLD, LINE, MapLink, MARGIN, MUTED, NAVY, PageFooter, Section, styles, TINT } from "./kit";
import { termPieces } from "./shared";
import { RouteList, schedulePieces } from "./transport-quotation";
import { Block, Line, Moment, phone, VoucherBand } from "./voucher-parts";

const TITLES = { operator: "Vehicle booking request", driver: "Driver's trip sheet" } as const;

/** The number plate large enough to match at the roadside, and the driver's phone to tap. */
function VehicleCard({ vehicle, asked }: { vehicle: TransportVoucher["vehicles"][number]; asked: boolean }) {
  const { number, driver, driverPhone, driverPhone2 } = vehicle;
  return (
    <View style={{ border: `1 solid ${LINE}`, borderRadius: 8, padding: 14, flexDirection: "row", gap: 18, alignItems: "center" }}>
      <View style={{ flex: 1.1 }}>
        <Text style={{ ...styles.display, fontSize: 15 }}>{vehicle.name}</Text>
        <Text style={{ color: MUTED, marginTop: 2 }}>{[vehicle.colour, vehicle.seats, vehicle.ac].filter(Boolean).join(" · ")}</Text>
        {number && <View style={{ alignSelf: "flex-start", border: `1.6 solid ${NAVY}`, borderRadius: 5, paddingVertical: 4, paddingHorizontal: 10, marginTop: 8 }}><Text style={{ fontSize: 15, fontWeight: 700, color: NAVY, letterSpacing: 0.8, lineHeight: 1.25 }}>{number}</Text></View>}
      </View>
      <View style={{ flex: 1 }}>
        {driver || driverPhone ? (
          <>
            <Text style={styles.label}>Driver</Text>
            {driver && <Text style={{ fontSize: 12, fontWeight: 700, color: NAVY }}>{driver}</Text>}
            {driverPhone && phone(driverPhone)}
            {driverPhone2 && phone(driverPhone2, "Or")}
          </>
        ) : <Text style={{ fontSize: 9.5, fontWeight: 500, color: NAVY }}>{asked ? "Please send us the driver's name and phone, and the vehicle number." : "Driver details will be sent to you before pickup."}</Text>}
        {(driver || driverPhone) && !number && <Text style={{ fontSize: 9, color: MUTED, marginTop: 3 }}>{asked ? "Please send us the vehicle number." : "The vehicle number will be sent to you before pickup."}</Text>}
        <Line label="Reports at" text={[vehicle.reportTime, vehicle.reportPlace].filter(Boolean).join(", ")} />
      </View>
    </View>
  );
}

export function TransportVoucherPdf({ v, media = "/media" }: { v: TransportVoucher; media?: string }) {
  const { trip, guest, back } = v;
  // A date and time have their own box. What is left of the journey back goes beside the route.
  const lonelyTime = back?.time && !back.date;
  const journeyBack = Boolean(back?.from || back?.to || lonelyTime);
  const title = v.audience ? TITLES[v.audience] : "Transport voucher";
  return (
    <Document title={`${v.number} ${trip.name} for ${guest.name}`} author={v.company.legalName} subject={title} language="en-IN">
      <Page size="A4" style={{ ...styles.page, paddingTop: 30 }}>
        <VoucherBand company={v.company} media={media} title={title} />

        <Block>
          <Facts columns={4} items={[
            [v.audience ? "Our reference" : "Voucher number", v.number], ["THV ID", v.thvId], [v.audience ? "Date" : "Voucher date", formatDay(v.date)], ["Booking status", v.audience === "driver" ? undefined : v.status], ["Booking ID", v.bookingRef], ["Quotation", v.quotationRef],
          ]} />
        </Block>

        <Block>
          <View style={{ borderTop: `1 solid ${LINE}`, paddingTop: 13 }}>
            <Text style={{ ...styles.display, fontSize: 20 }}>{trip.name}</Text>
            <View style={{ marginTop: 9 }}><Facts columns={4} items={[["Passenger name", guest.name], ["Contact number", guest.phone], ["Travellers", guest.people], ["Trip type", trip.type], ["Pickup time", !trip.startDate && trip.startTime]]} /></View>
            <Line label="Luggage" text={trip.luggage} />
          </View>
        </Block>

        {(trip.startDate || back?.date) && (
          <Block>
            <View style={{ backgroundColor: TINT, borderRadius: 6, padding: 16, flexDirection: "row", gap: 16, alignItems: "center" }}>
              {trip.startDate && <Moment label="Pickup" date={trip.startDate} time={trip.startTime} />}
              {trip.startDate && back?.date && <View style={{ alignItems: "center", width: 84 }}><Icon name="car" size={18} /><View style={{ width: 84, height: 1, backgroundColor: GOLD, marginTop: 4 }} /></View>}
              {back?.date && <Moment label="Return" date={back.date} time={back.time} />}
            </View>
          </Block>
        )}

        {(trip.pickup || trip.drop || trip.via.length > 0 || journeyBack) && (
          <Block title={trip.pickup || trip.drop || trip.via.length ? "Route" : undefined}>
            <View style={{ flexDirection: "row", gap: 24 }}>
              <View style={{ flex: 1.3 }}><RouteList trip={trip} /></View>
              <View style={{ flex: 1 }}>
                <MapLink url={trip.pickupMap} />
                {back && journeyBack && <View style={{ marginTop: trip.pickupMap ? 9 : 0 }}><Text style={{ fontWeight: 700, color: NAVY }}>Journey back</Text><Line label="From" text={back.from} /><Line label="To" text={back.to} />{lonelyTime && <Line label="Time" text={back.time} />}</View>}
              </View>
            </View>
          </Block>
        )}

        {v.vehicles.map((vehicle, i) => <Block key={i} title={i ? undefined : v.audience === "operator" ? "Vehicle needed" : v.vehicles.length > 1 ? "Vehicles and drivers" : "Vehicle and driver"}><VehicleCard vehicle={vehicle} asked={v.audience === "operator"} /></Block>)}
        {v.reporting && <Block title={v.audience ? "Where to report" : "How to meet the vehicle"}><Text>{v.reporting}</Text></Block>}

        {(v.payment || v.emergency) && (
          <Block>
            <View style={{ border: `1 solid ${LINE}`, borderRadius: 6, paddingVertical: 11, paddingHorizontal: 14 }}>
              <Facts columns={2} items={[["Payment", v.payment], [v.audience === "operator" ? "Please confirm to" : v.audience ? "Call our office" : "Help during your trip", v.emergency && [v.emergency.name, v.emergency.phone].filter(Boolean).join(", ")]]} />
            </View>
          </Block>
        )}

        <Section title="Trip schedule" pieces={schedulePieces(v.schedule)} />
        <Section title="Please note" pieces={[...v.instructions, ...v.notes].map((line) => ({ node: <Bullets lines={[line]} />, gap: 3.5 }))} />

        <Section title="Transport policies" pieces={v.terms.flatMap(termPieces)} />
        <Text fixed style={{ position: "absolute", top: 14, right: MARGIN, fontSize: 8, color: MUTED }} render={({ pageNumber }) => (pageNumber > 1 ? `${v.number}, ${guest.name}` : "")} />
        <PageFooter company={v.company} />
      </Page>
    </Document>
  );
}
