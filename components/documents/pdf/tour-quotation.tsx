import { Document, Image, Link, Page, Text, View } from "@react-pdf/renderer";
import type { BankDetails, TourDay, TourOption, TourQuotation, TourStay } from "@/lib/documents/contents";
import { formatDay } from "@/lib/travel/dates";
import { Bullets, Category, Facts, GOLD, Heading, INK, LINE, linePieces, MapLink, MARGIN, MUTED, NAVY, PageFooter, PageHeader, Photos, plural, rupees, Section, SECTION_GAP, styles, TINT, type Piece } from "./kit";

/* eslint-disable jsx-a11y/alt-text */

const weekday = (date?: string) => (date ? new Date(`${date}T00:00:00+05:30`).toLocaleDateString("en-IN", { weekday: "short", timeZone: "Asia/Kolkata" }) : "");

function Route({ stops }: { stops: NonNullable<TourQuotation["route"]> }) {
  return (
    <View style={{ flexDirection: "row", marginTop: 34 }}>
      {stops.map((stop, i) => (
        <View key={i} style={{ flex: i === stops.length - 1 ? 0 : 1, minWidth: 52 }}>
          <View style={{ flexDirection: "row", alignItems: "center", height: 9 }}>
            <View style={{ width: 9, height: 9, borderRadius: 4.5, border: `2 solid ${GOLD}`, backgroundColor: stop.nights ? GOLD : NAVY }} />
            {i < stops.length - 1 && <View style={{ flex: 1, height: 1, backgroundColor: GOLD }} />}
          </View>
          <Text style={{ color: "#fff", fontSize: 10, fontWeight: 700, marginTop: 6, lineHeight: 1.3 }}>{stop.place}</Text>
          {stop.nights ? <Text style={{ color: "#C5CCE0", fontSize: 8.5, lineHeight: 1.35 }}>{plural(stop.nights, "night")}</Text> : null}
        </View>
      ))}
    </View>
  );
}

function FirstPage({ q, media }: { q: TourQuotation; media: string }) {
  // Two to six stops fit on one line; a longer route is left to the day plan.
  const route = q.route && q.route.length > 1 && q.route.length < 7 ? q.route : null;
  // Long names take extra lines, so the space around them gives way and the page still holds everything.
  const tight = q.guest.length > 34 || q.title.length > 44;
  return (
    <Page size="A4" style={{ ...styles.page, paddingTop: 0 }}>
      <View style={styles.body}>
      <View style={{ backgroundColor: NAVY, marginHorizontal: -MARGIN, paddingHorizontal: MARGIN, paddingTop: tight ? 28 : 36, paddingBottom: tight ? 58 : 82 }}>
        <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center" }}>
          <Image src={`${media}/logo-full-white.png`} style={{ width: 128 }} />
          <View style={{ alignItems: "flex-end" }}>
            <Text style={{ color: "#fff", fontWeight: 700, fontSize: 11, letterSpacing: 0.6 }}>{q.company.name.toUpperCase()}</Text>
            <Text style={{ color: "#C5CCE0", fontSize: 9 }}>{q.company.tagline}</Text>
          </View>
        </View>
        <Text style={{ fontFamily: "Bricolage", color: "#fff", fontSize: q.guest.length > 22 ? 27 : 36, lineHeight: 1.1, marginTop: tight ? 34 : 72 }}>Hello, {q.guest}!</Text>
        <Text style={{ color: "#fff", fontSize: 12, marginTop: 8 }}>Welcome to your travel journey with {q.company.name}.</Text>
        {route && <Route stops={route} />}
      </View>

      <View style={{ marginTop: -36, backgroundColor: "#fff", border: `1 solid ${LINE}`, borderTop: `3 solid ${GOLD}`, borderRadius: 6, padding: 18, flexDirection: "row", justifyContent: "space-between" }}>
        <View>
          <Text style={styles.label}>Your travel consultant</Text>
          <Text style={{ ...styles.display, fontSize: 17, marginTop: 2 }}>{q.consultant.name}</Text>
          <Link src={`tel:${q.consultant.phone.replace(/\s/g, "")}`} style={{ color: NAVY, fontSize: 11, fontWeight: 500, textDecoration: "none", marginTop: 3 }}>{q.consultant.phone}</Link>
        </View>
        <View style={{ alignItems: "flex-end" }}>
          <Text style={styles.label}>THV ID</Text>
          <Text style={{ ...styles.display, fontSize: 17, marginTop: 2 }}>{q.thvId}</Text>
          <Text style={{ ...styles.label, marginTop: 5 }}>Please mention this when you call</Text>
        </View>
      </View>

      <View style={{ marginTop: tight ? 16 : 24, backgroundColor: TINT, borderRadius: 6, padding: tight ? 18 : 24 }}>
        <Text style={{ ...styles.display, fontSize: tight ? 16 : 20 }}>{q.title}</Text>
        <View style={{ height: 1, backgroundColor: LINE, marginVertical: 15 }} />
        <Facts large items={[
          ["Guest name", q.guest],
          ["Destination", q.destination],
          ["Duration", `${plural(q.nights, "night")}, ${plural(q.days, "day")}`],
          ["Trip starts", q.startDate && `${weekday(q.startDate)}, ${formatDay(q.startDate)}`],
          ["Trip ends", q.endDate && `${weekday(q.endDate)}, ${formatDay(q.endDate)}`],
        ]} />
        <View style={{ height: 13 }} />
        <Facts large items={[["Adults", q.adults], ["Children", q.children ?? 0], ["Child ages", q.childAges], ["Infants", q.infants]]} />
        <View style={{ height: 1, backgroundColor: LINE, marginVertical: 15 }} />
        <Facts large items={[["Quotation number", q.number], ["Quotation date", formatDay(q.date)], ["Valid until", formatDay(q.validUntil)]]} />
      </View>
      </View>
      <PageFooter company={q.company} />
    </Page>
  );
}

/** Lines are shared out so each piece is well under a page. Pieces never split, so text can't be cut or overlap. */
function piecesOf(lines: string[], limit = 26): string[][] {
  const pieces: string[][] = [[]];
  let used = 0;
  for (const line of lines) {
    const height = Math.ceil(line.length / 78) || 1;
    if (used + height > limit && pieces.at(-1)!.length) {
      pieces.push([]);
      used = 0;
    }
    pieces.at(-1)!.push(line);
    used += height;
  }
  return pieces;
}

function DayPiece({ day, lines, first, end, last }: { day: TourDay; lines: string[]; first: boolean; end: boolean; last: boolean }) {
  return (
    <View style={{ flexDirection: "row" }}>
      <View style={{ width: 74, paddingTop: 1 }}>
        {first && <Text style={{ ...styles.display, fontSize: 15 }}>Day {day.number}</Text>}
        {first && day.date && <Text style={{ ...styles.label, marginTop: 3 }}>{weekday(day.date)}, {formatDay(day.date).replace(/ \d{4}$/, "")}</Text>}
      </View>
      <View style={{ width: 22, alignItems: "center" }}>
        {!(last && end) && <View style={{ position: "absolute", top: first ? 7 : 0, bottom: end ? -7 : 0, left: 10.5, width: 1, backgroundColor: GOLD }} />}
        {first && <View style={{ width: 9, height: 9, borderRadius: 4.5, backgroundColor: GOLD, marginTop: 5 }} />}
      </View>
      <View style={{ flex: 1, paddingBottom: end ? 14 : 3.5, paddingLeft: 6 }}>
        {first && <Text style={{ fontSize: 12.5, fontWeight: 700, color: NAVY, lineHeight: 1.35 }}>{day.title}</Text>}
        {first && (day.from || day.to) && <Text style={{ fontSize: 9, color: MUTED }}>{[...new Set([day.from, day.to])].filter(Boolean).join(" → ")}</Text>}
        {lines.length > 0 && <View style={{ marginTop: first ? 4 : 0 }}><Bullets lines={lines} /></View>}
        {end && (day.meals.length > 0 || day.overnight) && (
          <View style={{ marginTop: 7, backgroundColor: TINT, borderRadius: 4, paddingVertical: 5, paddingHorizontal: 10, flexDirection: "row", gap: 18 }}>
            {day.meals.length > 0 && <Text style={{ fontSize: 9 }}><Text style={{ color: MUTED }}>Meals  </Text><Text style={{ fontWeight: 500, color: NAVY }}>{day.meals.join(", ")}</Text></Text>}
            {day.overnight && <Text style={{ fontSize: 9, flex: 1 }}><Text style={{ color: MUTED }}>{day.overnight.kind === "stay" ? "Overnight stay  " : "Travel  "}</Text><Text style={{ fontWeight: 500, color: NAVY }}>{day.overnight.text}</Text></Text>}
          </View>
        )}
      </View>
    </View>
  );
}

const dayPieces = (day: TourDay, last: boolean): Piece[] => piecesOf(day.activities).map((lines, i, all) => ({
  node: <DayPiece day={day} lines={lines} first={i === 0} end={i === all.length - 1} last={last} />,
}));

function Stay({ stay }: { stay: TourStay }) {
  return (
    <View style={{ paddingVertical: 13, borderBottom: `1 solid ${LINE}` }}>
      <View style={{ flexDirection: "row", justifyContent: "space-between", gap: 12 }}>
        <View style={{ flex: 1 }}>
          <Text style={{ fontSize: 12.5, fontWeight: 700, color: NAVY, lineHeight: 1.35 }}>{stay.hotel}</Text>
          <View style={{ flexDirection: "row", alignItems: "center", gap: 10, marginTop: 2 }}>
            <Category value={stay.category} />
            {stay.location && <Text style={styles.label}>{stay.location}</Text>}
          </View>
        </View>
        <View style={{ alignItems: "flex-end", gap: 4 }}>
          {(stay.nights || stay.days) && <Text style={{ fontSize: 9.5, fontWeight: 700, color: NAVY }}>{[stay.nights && plural(stay.nights, "night"), stay.days].filter(Boolean).join(" · ")}</Text>}
          <MapLink url={stay.mapUrl} />
        </View>
      </View>
      {stay.description && <Text style={{ marginTop: 6 }}>{stay.description}</Text>}
      <View style={{ marginTop: 9 }}>
        <Facts items={[
          ["Check-in", formatDay(stay.checkIn)], ["Check-out", formatDay(stay.checkOut)], ["Meal plan", stay.mealPlan],
          ["Room", [stay.rooms && `${stay.rooms} ×`, stay.room].filter(Boolean).join(" ")], ["Sharing", stay.sharing], ["Also included", stay.extras?.join(", ")],
        ]} />
      </View>
      <Photos photos={stay.photos} />
      {stay.remarks && <Text style={{ ...styles.label, marginTop: 7 }}>{stay.remarks}</Text>}
    </View>
  );
}

const OptionTitle = ({ option }: { option: TourOption }) => (
  <View style={{ backgroundColor: NAVY, borderRadius: 4, paddingVertical: 7, paddingHorizontal: 12 }}>
    <Text style={{ color: "#fff", fontWeight: 700, fontSize: 11 }}>{option.name}</Text>
  </View>
);

const stayPieces = (option: TourOption): Piece[] => option.stays.map((stay, i) => ({
  node: <>{i === 0 && <OptionTitle option={option} />}<Stay stay={stay} /></>,
  gap: i === option.stays.length - 1 ? 14 : 0,
}));

const inPairs = <T,>(items: T[]): T[][] => Array.from({ length: Math.ceil(items.length / 2) }, (_, i) => items.slice(i * 2, i * 2 + 2));

function PriceCard({ option }: { option: TourOption }) {
  return (
    <View style={{ flex: 1, border: `1 solid ${LINE}`, borderTop: `3 solid ${GOLD}`, borderRadius: 6, padding: 16 }}>
      <Text style={{ fontWeight: 700, color: NAVY, fontSize: 11 }}>{option.name}</Text>
      <View style={{ marginTop: 5, rowGap: 1.5 }}>
        {option.stays.map((stay, i) => <Text key={i} style={{ fontSize: 9, color: MUTED }}>{[stay.nights && plural(stay.nights, "night"), stay.hotel].filter(Boolean).join(", ")}</Text>)}
      </View>
      <Text style={{ ...styles.display, fontSize: 25, marginTop: 13 }}>{option.price ? rupees(option.price) : "On request"}</Text>
      {option.price && <Text style={{ fontSize: 9, color: INK, marginTop: 2 }}>{["Total", option.priceFor].filter(Boolean).join(" ")}{option.perPerson ? `, ${rupees(option.perPerson)} per person` : ""}</Text>}
      {option.payments?.length ? (
        <View style={{ borderTop: `1 solid ${LINE}`, marginTop: 12, paddingTop: 10 }}>
          <Facts columns={2} items={option.payments.map((p) => [p.due ? `${p.label}, by ${formatDay(p.due)}` : p.label, rupees(p.amount)])} />
        </View>
      ) : null}
    </View>
  );
}

const cell = { paddingVertical: 8, paddingRight: 10 };

type Activity = NonNullable<TourQuotation["activities"]>[number];

const ActivityRow = ({ a }: { a: Activity }) => (
  <View style={{ flexDirection: "row", borderBottom: `1 solid ${LINE}` }}>
    <View style={{ ...cell, width: 74 }}><Text style={{ fontWeight: 700, color: NAVY }}>{a.day}</Text>{a.date && <Text style={styles.label}>{formatDay(a.date).replace(/ \d{4}$/, "")}</Text>}</View>
    <View style={{ ...cell, flex: 1 }}><Text style={{ fontWeight: 700, color: NAVY }}>{a.name}</Text>{a.location && <Text style={styles.label}>{a.location}</Text>}{a.description && <Text style={{ marginTop: 2 }}>{a.description}</Text>}</View>
    <View style={{ ...cell, width: 112, paddingRight: 0, alignItems: "flex-end" }}><Text style={{ fontWeight: 500, color: NAVY }}>{a.time}</Text>{a.duration && <Text style={styles.label}>{a.duration}</Text>}</View>
  </View>
);

const termPieces = ({ heading, lines }: { heading?: string; lines: string[] }): Piece[] => lines.map((line, i) => ({
  node: <>{i === 0 && heading && <Text style={{ fontWeight: 700, color: NAVY, marginBottom: 3 }}>{heading}</Text>}<Bullets lines={[line]} /></>,
  gap: i === lines.length - 1 ? 11 : 3.5,
}));

const Bank = ({ bank }: { bank: BankDetails }) => (
  <View style={{ backgroundColor: TINT, borderRadius: 6, padding: 16, flexDirection: "row", gap: 16, alignItems: "center" }}>
    <View style={{ flex: 1 }}>
      <Facts columns={2} items={[["Account holder", bank.holder], ["Bank", bank.bank], ["Account number", bank.account], ["IFSC code", bank.ifsc], ["Branch", bank.branch], ["UPI ID", bank.upi]]} />
    </View>
    {bank.qr && <View style={{ alignItems: "center" }}><Image src={bank.qr} style={{ width: 84, height: 84 }} /><Text style={{ ...styles.label, marginTop: 3 }}>Scan to pay</Text></View>}
  </View>
);

const Signature = ({ q }: { q: TourQuotation }) => q.signature && (
  <View style={{ alignItems: "flex-end", marginTop: 14 }}>
    <View style={{ width: 190 }}>
      {q.signature.image ? <Image src={q.signature.image} style={{ height: 38, objectFit: "contain" }} /> : <View style={{ height: 30 }} />}
      <View style={{ borderTop: `1 solid ${NAVY}`, paddingTop: 5 }}>
        <Text style={{ fontWeight: 700, color: NAVY }}>{q.signature.name}</Text>
        <Text style={styles.label}>{q.signature.role}</Text>
        <Text style={styles.label}>For {q.company.legalName}</Text>
      </View>
    </View>
  </View>
);

export function TourQuotationPdf({ q, media = "/media" }: { q: TourQuotation; media?: string }) {
  const included = q.inclusions ?? [];
  const excluded = q.exclusions ?? [];
  // Side by side while both are short enough to stay on one page together.
  const paired = included.length > 0 && excluded.length > 0 && [included, excluded].every((list) => list.reduce((sum, line) => sum + Math.ceil(line.length / 40), 0) <= 24);
  // Signed below the last line of the terms, so the signature is never on a page by itself.
  const terms = (q.terms ?? []).flatMap(termPieces);
  const lastTerm = terms.at(-1);
  if (lastTerm && q.signature) lastTerm.node = <>{lastTerm.node}<Signature q={q} /></>;
  return (
    <Document title={`${q.thvId} ${q.title} for ${q.guest}`} author={q.company.legalName} subject="Tour quotation" language="en-IN">
      <FirstPage q={q} media={media} />
      <Page size="A4" style={styles.page}>
        <PageHeader media={media} left={q.thvId} right={`${q.title}, for ${q.guest}`} />
        <Section title="Your day-by-day plan" pieces={q.plan.flatMap((day, i) => dayPieces(day, i === q.plan.length - 1))} />
        <Section title={q.options.length > 1 ? "Your hotel options" : "Your hotels"} pieces={q.options.flatMap(stayPieces)} />
        <Section title="Price" pieces={inPairs(q.options).map((pair) => ({
          node: <View style={{ flexDirection: "row", gap: 12 }}>{pair.map((option) => <PriceCard key={option.name} option={option} />)}</View>,
          gap: 12,
        }))} />
        <Section title="Transport" pieces={q.transport?.length ? [{ node: <View style={{ backgroundColor: TINT, borderRadius: 6, padding: 14 }}><Facts items={q.transport.map((t) => [t.label, t.value])} /></View> }] : []} />
        <Section title="Activities and experiences" pieces={(q.activities ?? []).map((a) => ({ node: <ActivityRow a={a} /> }))} />
        {paired ? (
          <View wrap={false} style={{ ...styles.body, flexDirection: "row", gap: 24, flexShrink: 0, marginBottom: SECTION_GAP }}>
            <View style={{ flex: 1 }}><Heading>Included</Heading><Bullets lines={included} mark="yes" /></View>
            <View style={{ flex: 1 }}><Heading>Not included</Heading><Bullets lines={excluded} mark="no" /></View>
          </View>
        ) : (
          <>
            <Section title="Included" pieces={linePieces(included, "yes")} />
            <Section title="Not included" pieces={linePieces(excluded, "no")} />
          </>
        )}
        <Section title="Important notes" pieces={linePieces(q.notes ?? [], "number")} />
        <Section title="Bank details" pieces={q.bank ? [{ node: <Bank bank={q.bank} /> }] : []} />
        <Section title="Terms and conditions" pieces={terms} />
        {!lastTerm && q.signature && <View wrap={false} style={{ ...styles.body, flexShrink: 0 }}><Signature q={q} /></View>}
        <PageFooter company={q.company} />
      </Page>
    </Document>
  );
}
