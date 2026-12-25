import type { ReactNode } from "react";
import { Defs, Image, LinearGradient, Link, Page, Rect, Stop, Svg, Text, View } from "@react-pdf/renderer";
import type { DocumentCompany } from "@/lib/documents/contents";
import { isCoverName, type Cover as CoverChoice } from "@/lib/documents/cover";
import { formatDay } from "@/lib/travel/dates";
import { Icon, type IconName } from "./icons";
import { GOLD, IconFacts, LINE, MARGIN, NAVY, PageFooter, PageGround, plural, styles } from "./kit";
import { weekday } from "./shared";

/* eslint-disable jsx-a11y/alt-text */

/** Where the photo for a cover is kept. A photo the team added is already an address. */
export const coverPhoto = (media: string, cover: CoverChoice) => (isCoverName(cover) ? `${media}/covers/${cover}.jpg` : cover);

/** A photo under a navy shade, so white text on it is readable whatever the photo. Each stop is [place, strength]. */
function ShadedPhoto({ src, width, height, position, shade, across }: { src: string; width: number; height: number; position?: string; shade: [number, number][]; across?: boolean }) {
  const id = `shade-${across ? "across" : "down"}`;
  return (
    <View style={{ position: "absolute", top: 0, left: 0, width, height, backgroundColor: NAVY }}>
      <Image src={src} style={{ width, height, objectFit: "cover", objectPosition: position }} />
      <Svg viewBox={`0 0 ${width} ${height}`} style={{ position: "absolute", top: 0, left: 0, width, height }}>
        {/* 0.001 stands for 0, which react-pdf reads as "not set" and slants the gradient. */}
        <Defs><LinearGradient id={id} x1={0.001} y1={0.001} x2={across ? 1 : 0.001} y2={across ? 0.001 : 1}>{shade.map(([offset, strength]) => <Stop key={offset} offset={String(offset)} stopColor="#081230" stopOpacity={strength} />)}</LinearGradient></Defs>
        <Rect x={0} y={0} width={width} height={height} fill={`url(#${id})`} />
      </Svg>
    </View>
  );
}

type Moment = { label: string; date?: string; time?: string };

function When({ moment, end }: { moment: Moment; end?: boolean }) {
  const [day, month, year] = formatDay(moment.date).split(" ");
  return (
    <View style={{ alignItems: end ? "flex-end" : "flex-start", minWidth: 92 }}>
      <Text style={styles.label}>{moment.label}</Text>
      <Text style={{ ...styles.display, fontSize: 25, marginTop: 1 }}>{day} {month}</Text>
      <Text style={{ fontSize: 9, color: "#5B6275" }}>{[weekday(moment.date), year].filter(Boolean).join(", ")}{moment.time ? `, ${moment.time}` : ""}</Text>
    </View>
  );
}

/** The trip on a travel ticket: the journey on the left, the numbers to quote on the tear-off stub. */
function Ticket({ title, start, end, length, icon, facts, thvId, number, date, validUntil }: {
  title: string; start?: Moment; end?: Moment; length?: string; icon: IconName; facts: [IconName, string, string | number | undefined | false][]; thvId: string; number: string; date: string; validUntil?: string;
}) {
  const stub = 142;
  return (
    <View style={{ flexDirection: "row", backgroundColor: "#fff", borderRadius: 12, border: `1 solid ${LINE}` }}>
      <View style={{ flex: 1, padding: 20, paddingRight: 24 }}>
        <Text style={{ ...styles.display, fontSize: title.length > 44 ? 14 : 18 }}>{title}</Text>
        {start?.date && end?.date ? (
          <View style={{ flexDirection: "row", alignItems: "center", gap: 10, marginTop: 12 }}>
            <When moment={start} />
            <View style={{ flex: 1, alignItems: "center" }}>
              <View style={{ flexDirection: "row", alignItems: "center", width: "100%", gap: 6 }}>
                <View style={{ flex: 1, borderTop: `1.2 dashed ${GOLD}` }} />
                <Icon name={icon} size={17} color="#A9822F" />
                <View style={{ flex: 1, borderTop: `1.2 dashed ${GOLD}` }} />
              </View>
              {length && <Text style={{ fontSize: 9, fontWeight: 700, color: NAVY, marginTop: 4 }}>{length}</Text>}
            </View>
            <When moment={end} end />
          </View>
        ) : length ? <Text style={{ fontSize: 13, fontWeight: 700, color: NAVY, marginTop: 8 }}>{length}</Text> : null}
        <View style={{ height: 1, backgroundColor: LINE, marginVertical: 13 }} />
        <IconFacts columns={2} items={facts} />
      </View>
      <View style={{ width: stub, backgroundColor: NAVY, borderTopRightRadius: 11, borderBottomRightRadius: 11, padding: 18, justifyContent: "space-between", gap: 9 }}>
        <View>
          <Text style={{ fontSize: 8, color: "#C5CCE0" }}>THV ID</Text>
          <Text style={{ fontFamily: "Bricolage", fontSize: 18, lineHeight: 1.2, color: "#F6CE7C" }}>{thvId}</Text>
          <Text style={{ fontSize: 7.5, color: "#C5CCE0", marginTop: 2 }}>Quote this when you call</Text>
        </View>
        {[["Quotation number", number], ["Quotation date", formatDay(date)], ["Valid until", formatDay(validUntil)]].filter(([, value]) => value).map(([label, value]) => (
          <View key={label}><Text style={{ fontSize: 8, color: "#C5CCE0" }}>{label}</Text><Text style={{ fontSize: 10, fontWeight: 700, color: "#fff" }}>{value}</Text></View>
        ))}
      </View>
      {/* The tear line. */}
      <View style={{ position: "absolute", top: 6, bottom: 6, right: stub - 2.2, width: 4.4, justifyContent: "space-between" }}>
        {Array.from({ length: 17 }, (_, i) => <View key={i} style={{ width: 4.4, height: 4.4, borderRadius: 2.2, backgroundColor: "#fff" }} />)}
      </View>
    </View>
  );
}

/** Who to talk to, with a code that opens the chat. */
export function Consultant({ consultant, chatQr, children }: { consultant: { name: string; phone: string }; chatQr?: string; children?: ReactNode }) {
  const initials = consultant.name.split(/\s+/).map((word) => word[0]).join("").slice(0, 2).toUpperCase();
  return (
    <View style={{ flexDirection: "row", alignItems: "center", gap: 13 }}>
      <View style={{ width: 44, height: 44, borderRadius: 22, backgroundColor: NAVY, border: `2 solid ${GOLD}`, alignItems: "center", justifyContent: "center" }}><Text style={{ fontFamily: "Bricolage", fontSize: 16, lineHeight: 1.2, color: "#fff" }}>{initials}</Text></View>
      <View style={{ flex: 1 }}>
        <Text style={styles.label}>Your travel consultant</Text>
        <Text style={{ ...styles.display, fontSize: 16 }}>{consultant.name}</Text>
        <Link src={`tel:${consultant.phone.replace(/\s/g, "")}`} style={{ textDecoration: "none" }}><Text style={{ fontSize: 11, fontWeight: 500, color: NAVY }}>{consultant.phone}</Text></Link>
      </View>
      {children}
      {chatQr && (
        <View style={{ flexDirection: "row", alignItems: "center", gap: 1 }}>
          <Text style={{ ...styles.label, textAlign: "right", width: 74 }}>Scan to chat with us on WhatsApp</Text>
          <Image src={chatQr} style={{ width: 76, height: 76, marginVertical: -8, marginRight: -8 }} />
        </View>
      )}
    </View>
  );
}

function Route({ stops }: { stops: { place: string; nights?: number }[] }) {
  return (
    <View style={{ flexDirection: "row" }}>
      {stops.map((stop, i) => (
        <View key={i} style={{ flex: i === stops.length - 1 ? 0 : 1, minWidth: 58 }}>
          <View style={{ flexDirection: "row", alignItems: "center", height: 18 }}>
            <View style={{ width: 18, height: 18, borderRadius: 9, backgroundColor: stop.nights ? NAVY : "#fff", border: `1.4 solid ${NAVY}`, alignItems: "center", justifyContent: "center" }}><Icon name={stop.nights ? "moon" : "pin"} size={9} color={stop.nights ? "#F6CE7C" : NAVY} weight={2.4} /></View>
            {i < stops.length - 1 && <View style={{ flex: 1, borderTop: `1.2 dashed ${GOLD}`, marginHorizontal: 4 }} />}
          </View>
          <Text style={{ fontSize: 10, fontWeight: 700, color: NAVY, marginTop: 4, lineHeight: 1.3 }}>{stop.place}</Text>
          {stop.nights ? <Text style={styles.label}>{plural(stop.nights, "night")}</Text> : null}
        </View>
      ))}
    </View>
  );
}

/** The first page of a quotation. */
export function Cover({ company, media, photo, guest, welcome, consultant, chatQr, route, children, ...ticket }: {
  company: DocumentCompany; media: string; photo: string; guest: string; welcome: string; consultant: { name: string; phone: string }; chatQr?: string; route?: { place: string; nights?: number }[]; children?: ReactNode;
} & Parameters<typeof Ticket>[0]) {
  // Two to six stops fit on one line; a longer route is left to the day plan.
  const stops = route && route.length > 1 && route.length < 7 ? route : null;
  const long = guest.length > 22;
  // Long names take extra lines, so the photo gives up some height and the page still holds everything.
  const tight = ticket.title.length > 40 || guest.length > 30;
  return (
    <Page size="A4" style={{ ...styles.page, paddingTop: 0 }}>
      <PageGround />
      <ShadedPhoto src={photo} width={595} height={440} shade={[[0, 0.62], [0.25, 0.56], [0.43, 0.56], [0.6, 0.04], [1, 0.04]]} />
      <View style={styles.body}>
        <View style={{ height: tight ? 334 : 372, paddingTop: tight ? 26 : 32 }}>
          <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center" }}>
            <Image src={`${media}/logo-full-white.png`} style={{ width: 132 }} />
            <View style={{ alignItems: "flex-end" }}>
              <Text style={{ color: "#fff", fontWeight: 700, fontSize: 11, letterSpacing: 0.6 }}>{company.name.toUpperCase()}</Text>
              <Text style={{ color: "#C5CCE0", fontSize: 9 }}>{company.tagline}</Text>
            </View>
          </View>
          <Text style={{ fontFamily: "Bricolage", color: "#fff", fontSize: long ? 27 : 38, lineHeight: 1.1, marginTop: tight ? 16 : long ? 24 : 32 }}>Hello, {guest}!</Text>
          <Text style={{ color: "#fff", fontSize: 12.5, marginTop: 7 }}>{welcome}</Text>
        </View>
        <Ticket {...ticket} />
        {children}
        {stops && <View style={{ marginTop: tight ? 13 : 20, paddingHorizontal: 4 }}><Route stops={stops} /></View>}
        <View style={{ marginTop: tight ? 12 : 18, border: `1 solid ${LINE}`, borderRadius: 12, backgroundColor: "#fff", paddingVertical: tight ? 9 : 12, paddingHorizontal: 16 }}><Consultant consultant={consultant} chatQr={chatQr} /></View>
      </View>
      <PageFooter company={company} />
    </Page>
  );
}

/** The last thing a customer reads: what to do next, and who to ask. */
export function NextSteps({ photo, steps, consultant, chatQr }: { photo: string; steps: { icon: IconName; title: string; text: string }[]; consultant: { name: string; phone: string }; chatQr?: string }) {
  const width = 595 - MARGIN * 2;
  return (
    <View wrap={false} style={{ ...styles.body, marginTop: 14, flexShrink: 0, border: `1 solid ${LINE}`, borderRadius: 12, backgroundColor: "#fff", overflow: "hidden" }}>
      <View style={{ height: 130 }}>
        <ShadedPhoto src={photo} width={width} height={130} position="50% 72%" across shade={[[0, 0.78], [0.4, 0.5], [0.8, 0.05], [1, 0]]} />
        <Text style={{ fontFamily: "Bricolage", fontSize: 23, lineHeight: 1.15, color: "#fff", marginLeft: 18, marginTop: 13 }}>Ready to go?</Text>
      </View>
      <View style={{ flexDirection: "row", gap: 14, padding: 18 }}>
        {steps.map((step, i) => (
          <View key={i} style={{ flex: 1, flexDirection: "row", gap: 9 }}>
            <View style={{ width: 28, height: 28, borderRadius: 14, backgroundColor: "#FBF3E0", border: `1 solid ${GOLD}`, alignItems: "center", justifyContent: "center" }}><Icon name={step.icon} size={13} /></View>
            <View style={{ flex: 1 }}><Text style={{ fontWeight: 700, color: NAVY, fontSize: 10.5 }}>{i + 1}. {step.title}</Text><Text style={{ fontSize: 9 }}>{step.text}</Text></View>
          </View>
        ))}
      </View>
      <View style={{ borderTop: `1 solid ${LINE}`, paddingVertical: 12, paddingHorizontal: 18 }}><Consultant consultant={consultant} chatQr={chatQr} /></View>
    </View>
  );
}
