import { Image, Text, View } from "@react-pdf/renderer";
import type { BankDetails, DocumentCompany } from "@/lib/documents/contents";
import { formatDay } from "@/lib/travel/dates";
import { Icon } from "./icons";
import { Bullets, GOLD, NAVY, rupees, styles, type Piece } from "./kit";

/* eslint-disable jsx-a11y/alt-text */

/** Parts that more than one document uses. */

export const weekday = (date?: string) => (date ? new Date(`${date}T00:00:00+05:30`).toLocaleDateString("en-IN", { weekday: "short", timeZone: "Asia/Kolkata" }) : "");

type Payment = { label: string; amount: number; due?: string };
const SHARES = [NAVY, GOLD, "#8FA0D6"];

/** Each payment as its share of the whole, with the amount and day under it. */
export function PaymentBar({ payments }: { payments: Payment[] }) {
  if (!payments.length) return null;
  return (
    <View>
      <View style={{ flexDirection: "row", gap: 2, height: 7 }}>
        {payments.map((p, i) => <View key={i} style={{ flexGrow: p.amount, flexBasis: 0, backgroundColor: SHARES[i % 3], borderRadius: 3.5 }} />)}
      </View>
      <View style={{ flexDirection: "row", gap: 12, marginTop: 7 }}>
        {payments.map((p, i) => (
          <View key={i} style={{ flex: 1, flexDirection: "row", gap: 5 }}>
            <View style={{ width: 7, height: 7, borderRadius: 3.5, backgroundColor: SHARES[i % 3], marginTop: 2.5 }} />
            <View style={{ flex: 1 }}><Text style={styles.label}>{p.label}</Text><Text style={{ fontSize: 11, fontWeight: 700, color: NAVY }}>{rupees(p.amount)}</Text>{p.due && <Text style={styles.label}>by {formatDay(p.due)}</Text>}</View>
          </View>
        ))}
      </View>
    </View>
  );
}

/** What is and is not in the price, on two tinted cards. */
export const IncludedCard = ({ title, lines, yes }: { title: string; lines: string[]; yes: boolean }) => (
  <View style={{ flex: 1, backgroundColor: yes ? "#EFF7F2" : "#FCF3F1", borderRadius: 10, padding: 15 }}>
    <View style={{ flexDirection: "row", alignItems: "center", gap: 7, marginBottom: 9 }}><Icon name={yes ? "yes" : "no"} size={16} color={yes ? "#1F7A4D" : "#A33A3A"} /><Text style={{ ...styles.display, fontSize: 14 }}>{title}</Text></View>
    <Bullets lines={lines} mark={yes ? "yes" : "no"} />
  </View>
);

export const termPieces = ({ heading, lines }: { heading?: string; lines: string[] }): Piece[] => lines.map((line, i) => ({
  node: <>{i === 0 && heading && <Text style={{ fontWeight: 700, color: NAVY, marginBottom: 3 }}>{heading}</Text>}<Bullets lines={[line]} /></>,
  gap: i === lines.length - 1 ? 11 : 3.5,
}));

/** Laid out like a bank card, with the payment code beside it. */
export function Bank({ bank }: { bank: BankDetails }) {
  const rows: [string, string | undefined][] = [["Account holder", bank.holder], ["Bank", bank.bank], ["Account number", bank.account], ["IFSC code", bank.ifsc], ["Branch", bank.branch], ["UPI ID", bank.upi]];
  return (
    <View style={{ backgroundColor: NAVY, borderRadius: 12, padding: 18, flexDirection: "row", gap: 18, alignItems: "center" }}>
      <View style={{ flex: 1, flexDirection: "row", flexWrap: "wrap", rowGap: 11 }}>
        {rows.filter(([, value]) => value).map(([label, value]) => (
          <View key={label} style={{ width: "50%", paddingRight: 10 }}><Text style={{ fontSize: 8, color: "#C5CCE0", lineHeight: 1.35 }}>{label}</Text><Text style={{ fontSize: 11, fontWeight: 700, color: "#fff", lineHeight: 1.4 }}>{value}</Text></View>
        ))}
      </View>
      {bank.qr && <View style={{ alignItems: "center", backgroundColor: "#fff", borderRadius: 8, padding: 2, paddingBottom: 7 }}><Image src={bank.qr} style={{ width: 98, height: 98 }} /><Text style={{ fontSize: 8, fontWeight: 700, color: NAVY, marginTop: -3 }}>Scan to pay</Text></View>}
    </View>
  );
}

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
