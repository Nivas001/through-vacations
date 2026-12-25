import type { ReactNode } from "react";
import { Image, Link, Text, View } from "@react-pdf/renderer";
import type { DocumentCompany } from "@/lib/documents/contents";
import { formatDay } from "@/lib/travel/dates";
import { GOLD, MARGIN, MUTED, NAVY, styles } from "./kit";

/* eslint-disable jsx-a11y/alt-text */

/** Parts that every voucher uses. */

const weekday = (date: string) => new Date(`${date}T00:00:00+05:30`).toLocaleDateString("en-IN", { weekday: "long", timeZone: "Asia/Kolkata" });

/** Each block sits directly on the page and never splits, so a long voucher flows onto a second page cleanly. */
export const Block = ({ title, children }: { title?: string; children: ReactNode }) => (
  <View wrap={false} style={{ ...styles.body, marginTop: 13, flexShrink: 0 }}>
    {title && <Text style={{ fontSize: 11, fontWeight: 700, color: NAVY, marginBottom: 7 }}>{title}</Text>}
    {children}
  </View>
);

export const Moment = ({ label, date, time }: { label: string; date: string; time?: string }) => (
  <View style={{ flex: 1 }}>
    <Text style={styles.label}>{label}</Text>
    <Text style={{ ...styles.display, fontSize: 17, marginTop: 2 }}>{formatDay(date)}</Text>
    <Text style={{ fontSize: 9.5, fontWeight: 500, color: NAVY, marginTop: 3 }}>{[weekday(date), time].filter(Boolean).join(", ")}</Text>
  </View>
);

export const Line = ({ label, text }: { label: string; text?: string }) => (text ? <Text style={{ marginTop: 4 }}><Text style={{ color: MUTED }}>{label}  </Text>{text}</Text> : null);
export const phone = (number: string, label?: string) => (
  <Link src={`tel:${number.replace(/[^\d+]/g, "")}`} style={{ textDecoration: "none" }}><Text style={{ fontSize: 11, fontWeight: 700, color: NAVY, lineHeight: 1.35 }}>{label && <Text style={{ fontSize: 8, fontWeight: 400, color: MUTED }}>{label}  </Text>}{number}</Text></Link>
);

/** The band across the top of a voucher. */
export const VoucherBand = ({ company, media, title }: { company: DocumentCompany; media: string; title: string }) => (
  <View style={{ ...styles.body, backgroundColor: NAVY, marginTop: -30, marginHorizontal: -MARGIN, paddingHorizontal: MARGIN, paddingVertical: 20, flexDirection: "row", justifyContent: "space-between", alignItems: "center", borderBottom: `3 solid ${GOLD}` }}>
    <Image src={`${media}/logo-full-white.png`} style={{ width: 108 }} />
    <View style={{ alignItems: "flex-end" }}>
      <Text style={{ fontFamily: "Bricolage", color: "#fff", fontSize: 22, lineHeight: 1.15 }}>{title}</Text>
      <Text style={{ color: "#C5CCE0", fontSize: 8, marginTop: 4, maxWidth: 340, textAlign: "right", lineHeight: 1.4 }}>{company.legalName}{"\n"}{company.address}</Text>
    </View>
  </View>
);
