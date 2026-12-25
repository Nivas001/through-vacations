import { Image, Link, Text, View } from "@react-pdf/renderer";
import type { BankDetails, DocumentCompany } from "@/lib/documents/contents";
import { formatDay } from "@/lib/travel/dates";
import { Bullets, Facts, GOLD, INK, LINE, NAVY, rupees, styles, TINT, type Piece } from "./kit";

/* eslint-disable jsx-a11y/alt-text */

/** Parts that more than one document uses. */

export const weekday = (date?: string) => (date ? new Date(`${date}T00:00:00+05:30`).toLocaleDateString("en-IN", { weekday: "short", timeZone: "Asia/Kolkata" }) : "");

/** The logo, name and tagline at the top of a first page's navy band. */
export const BandTop = ({ company, media }: { company: DocumentCompany; media: string }) => (
    <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center" }}>
      <Image src={`${media}/logo-full-white.png`} style={{ width: 128 }} />
      <View style={{ alignItems: "flex-end" }}>
        <Text style={{ color: "#fff", fontWeight: 700, fontSize: 11, letterSpacing: 0.6 }}>{company.name.toUpperCase()}</Text>
        <Text style={{ color: "#C5CCE0", fontSize: 9 }}>{company.tagline}</Text>
      </View>
    </View>
);

export const ConsultantBox = ({ consultant, thvId }: { consultant: { name: string; phone: string }; thvId: string }) => (
  <View style={{ marginTop: -36, backgroundColor: "#fff", border: `1 solid ${LINE}`, borderTop: `3 solid ${GOLD}`, borderRadius: 6, padding: 18, flexDirection: "row", justifyContent: "space-between" }}>
    <View>
      <Text style={styles.label}>Your travel consultant</Text>
      <Text style={{ ...styles.display, fontSize: 17, marginTop: 2 }}>{consultant.name}</Text>
      <Link src={`tel:${consultant.phone.replace(/\s/g, "")}`} style={{ color: NAVY, fontSize: 11, fontWeight: 500, textDecoration: "none", marginTop: 3 }}>{consultant.phone}</Link>
    </View>
    <View style={{ alignItems: "flex-end" }}>
      <Text style={styles.label}>THV ID</Text>
      <Text style={{ ...styles.display, fontSize: 17, marginTop: 2 }}>{thvId}</Text>
      <Text style={{ ...styles.label, marginTop: 5 }}>Please mention this when you call</Text>
    </View>
  </View>
);

/** The one price a customer needs to find, and when to pay it. */
export const PriceFigure = ({ price, note, payments }: { price?: number; note?: string; payments?: { label: string; amount: number; due?: string }[] }) => (
  <>
    <Text style={{ ...styles.display, fontSize: 25, marginTop: 13 }}>{price ? rupees(price) : "On request"}</Text>
    {note && <Text style={{ fontSize: 9, color: INK, marginTop: 2 }}>{note}</Text>}
    {payments?.length ? (
      <View style={{ borderTop: `1 solid ${LINE}`, marginTop: 12, paddingTop: 10 }}>
        <Facts columns={2} items={payments.map((p) => [p.due ? `${p.label}, by ${formatDay(p.due)}` : p.label, rupees(p.amount)])} />
      </View>
    ) : null}
  </>
);

export const termPieces = ({ heading, lines }: { heading?: string; lines: string[] }): Piece[] => lines.map((line, i) => ({
  node: <>{i === 0 && heading && <Text style={{ fontWeight: 700, color: NAVY, marginBottom: 3 }}>{heading}</Text>}<Bullets lines={[line]} /></>,
  gap: i === lines.length - 1 ? 11 : 3.5,
}));

export const Bank = ({ bank }: { bank: BankDetails }) => (
  <View style={{ backgroundColor: TINT, borderRadius: 6, padding: 16, flexDirection: "row", gap: 16, alignItems: "center" }}>
    <View style={{ flex: 1 }}>
      <Facts columns={2} items={[["Account holder", bank.holder], ["Bank", bank.bank], ["Account number", bank.account], ["IFSC code", bank.ifsc], ["Branch", bank.branch], ["UPI ID", bank.upi]]} />
    </View>
    {bank.qr && <View style={{ alignItems: "center" }}><Image src={bank.qr} style={{ width: 84, height: 84 }} /><Text style={{ ...styles.label, marginTop: 3 }}>Scan to pay</Text></View>}
  </View>
);

export const Signature = ({ signature, company }: { signature?: { name: string; role?: string; image?: string }; company: DocumentCompany }) => signature && (
  <View style={{ alignItems: "flex-end", marginTop: 14 }}>
    <View style={{ width: 190 }}>
      {signature.image ? <Image src={signature.image} style={{ height: 38, objectFit: "contain" }} /> : <View style={{ height: 30 }} />}
      <View style={{ borderTop: `1 solid ${NAVY}`, paddingTop: 5 }}>
        <Text style={{ fontWeight: 700, color: NAVY }}>{signature.name}</Text>
        <Text style={styles.label}>{signature.role}</Text>
        <Text style={styles.label}>For {company.legalName}</Text>
      </View>
    </View>
  </View>
);
