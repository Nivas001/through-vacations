import { Document, Page, Text, View } from "@react-pdf/renderer";
import type { TourDay, TourOption, TourQuotation, TourStay } from "@/lib/documents/contents";
import { coverFor } from "@/lib/documents/cover";
import { formatDay } from "@/lib/travel/dates";
import { Cover, coverPhoto, NextSteps } from "./cover";
import { Icon, type IconName } from "./icons";
import { Bullets, Category, Facts, GOLD, IconFacts, LINE, linePieces, MapLink, MUTED, NAVY, PageFooter, PageGround, PageHeader, PhotoWall, plural, rupees, Section, SECTION_GAP, styles, type Piece } from "./kit";
import { Bank, IncludedCard, PaymentBar, Signature, termPieces, weekday } from "./shared";

const MEAL_ICONS: Record<TourDay["meals"][number], IconName> = { Breakfast: "coffee", Lunch: "lunch", Dinner: "dinner" };
const shortDay = (date?: string) => formatDay(date).replace(/ \d{4}$/, "");

/** Cut at a word, so no name is left half written. */
const brief = (text: string) => (text.length <= 36 ? text : `${text.slice(0, 36).replace(/\s+\S*$/, "")}…`);

/** The whole trip in one look: its numbers, and where each night is. */
function Glance({ q }: { q: TourQuotation }) {
  const meals = q.plan.reduce((sum, day) => sum + day.meals.length, 0);
  const places = q.route?.filter((stop) => stop.nights).length ?? 0;
  const numbers: [IconName, number, string][] = [["moon", q.nights, q.nights === 1 ? "night" : "nights"], ["pin", places, places === 1 ? "place to stay" : "places to stay"], ["dinner", meals, meals === 1 ? "meal included" : "meals included"], ["ticket", q.activities?.length ?? 0, q.activities?.length === 1 ? "special activity" : "special activities"]];
  const shown = numbers.filter(([, value]) => value > 0);
  // Never more than five boxes to a row, so a long place name such as Thiruvananthapuram fits.
  const perRow = q.plan.length <= 5 ? q.plan.length : Math.ceil(q.plan.length / 2);
  const rows = Array.from({ length: Math.ceil(q.plan.length / perRow) }, (_, i) => q.plan.slice(i * perRow, (i + 1) * perRow));
  return (
    <View>
      {shown.length > 1 && (
        <View style={{ flexDirection: "row", gap: 8 }}>
          {shown.map(([icon, value, label]) => (
            <View key={label} style={{ flex: 1, flexDirection: "row", alignItems: "center", gap: 9, backgroundColor: "#FBF6EA", borderRadius: 10, paddingVertical: 10, paddingHorizontal: 11 }}>
              <Icon name={icon} size={19} color="#A9822F" />
              <View style={{ flex: 1 }}><Text style={{ ...styles.display, fontSize: 18 }}>{value}</Text><Text style={{ ...styles.label, lineHeight: 1.2 }}>{label}</Text></View>
            </View>
          ))}
        </View>
      )}
      {q.plan.length <= 10 && rows.map((row, r) => (
        <View key={r} style={{ flexDirection: "row", gap: 5, marginTop: r ? 5 : 9 }}>
          {row.map((day, i) => (
            <View key={i} style={{ flex: 1, border: `1 solid ${LINE}`, borderRadius: 8, overflow: "hidden" }}>
              <View style={{ backgroundColor: NAVY, paddingVertical: 3.5, alignItems: "center" }}><Text style={{ fontSize: 8, fontWeight: 700, color: "#fff" }}>Day {day.number}</Text></View>
              <View style={{ padding: 6, alignItems: "center", minHeight: 48 }}>
                {day.date && <Text style={{ fontSize: 8, color: MUTED, lineHeight: 1.3 }}>{weekday(day.date)}, {shortDay(day.date)}</Text>}
                <Text style={{ fontSize: 8.5, fontWeight: 700, color: NAVY, textAlign: "center", lineHeight: 1.25, marginTop: 2 }}>{brief(day.overnight?.kind === "stay" ? day.overnight.text : day.to || day.title)}</Text>
              </View>
            </View>
          ))}
          {Array.from({ length: perRow - row.length }, (_, i) => <View key={`space-${i}`} style={{ flex: 1 }} />)}
        </View>
      ))}
    </View>
  );
}

/** Lines are shared out so each piece is well under a page. Pieces never split, so text can't be cut or overlap. */
function piecesOf(lines: string[], limit = 24): string[][] {
  const pieces: string[][] = [[]];
  let used = 0;
  for (const line of lines) {
    const height = Math.ceil(line.length / 70) || 1;
    if (used + height > limit && pieces.at(-1)!.length) {
      pieces.push([]);
      used = 0;
    }
    pieces.at(-1)!.push(line);
    used += height;
  }
  return pieces;
}

const Chip = ({ icon, text, dark }: { icon: IconName; text: string; dark?: boolean }) => (
  <View style={{ flexDirection: "row", alignItems: "center", gap: 4.5, maxWidth: 360, backgroundColor: dark ? "#EDF0F9" : "#FBF3E0", borderRadius: 10, paddingVertical: 3.5, paddingHorizontal: 9 }}>
    <Icon name={icon} size={10} color={dark ? NAVY : "#8A6A24"} /><Text style={{ fontSize: 8.5, fontWeight: 500, color: NAVY, lineHeight: 1.35, flexShrink: 1 }}>{text}</Text>
  </View>
);

function DayPiece({ day, lines, first, end }: { day: TourDay; lines: string[]; first: boolean; end: boolean }) {
  return (
    <View style={{ flexDirection: "row", backgroundColor: "#fff", border: `1 solid ${LINE}`, borderRadius: 10 }}>
      <View style={{ width: 66, backgroundColor: NAVY, borderTopLeftRadius: 9, borderBottomLeftRadius: 9, paddingVertical: 13, alignItems: "center" }}>
        <Text style={{ fontSize: 8.5, color: "#C5CCE0", lineHeight: 1.2 }}>Day</Text>
        <Text style={{ fontFamily: "Bricolage", fontSize: day.number.length > 3 ? 13 : 25, lineHeight: 1.15, color: "#F6CE7C", textAlign: "center" }}>{day.number}</Text>
        {first && day.date && <><Text style={{ fontSize: 8.5, fontWeight: 700, color: "#fff", lineHeight: 1.3, marginTop: 3 }}>{shortDay(day.date)}</Text><Text style={{ fontSize: 8, color: "#C5CCE0", lineHeight: 1.3 }}>{weekday(day.date)}</Text></>}
        {!first && <Text style={{ fontSize: 7.5, color: "#C5CCE0", marginTop: 3 }}>continued</Text>}
      </View>
      <View style={{ flex: 1, paddingVertical: 12, paddingHorizontal: 15 }}>
        {first && <Text style={{ ...styles.display, fontSize: 13.5, lineHeight: 1.25 }}>{day.title}</Text>}
        {first && (day.from || day.to) && <View style={{ flexDirection: "row", alignItems: "center", gap: 4, marginTop: 2 }}><Icon name="pin" size={9} color="#A9822F" /><Text style={{ fontSize: 9, color: MUTED, flexShrink: 1 }}>{[...new Set([day.from, day.to])].filter(Boolean).join(" → ")}</Text></View>}
        {lines.length > 0 && <View style={{ marginTop: first ? 6 : 0 }}><Bullets lines={lines} /></View>}
        {end && (day.meals.length > 0 || day.overnight) && (
          <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 5, marginTop: 9 }}>
            {day.meals.map((meal) => <Chip key={meal} icon={MEAL_ICONS[meal]} text={meal} />)}
            {day.overnight && <Chip dark icon={day.overnight.kind === "stay" ? "bed" : "plane"} text={day.overnight.kind === "stay" ? `Overnight stay: ${day.overnight.text}` : `Travel: ${day.overnight.text}`} />}
          </View>
        )}
      </View>
    </View>
  );
}

const dayPieces = (day: TourDay): Piece[] => piecesOf(day.activities).map((lines, i, all) => ({
  node: <DayPiece day={day} lines={lines} first={i === 0} end={i === all.length - 1} />, gap: 8,
}));

function Stay({ stay }: { stay: TourStay }) {
  return (
    <View style={{ backgroundColor: "#fff", border: `1 solid ${LINE}`, borderRadius: 10, padding: 13 }}>
      {stay.photos?.length ? <View style={{ marginBottom: 11 }}><PhotoWall photos={stay.photos} /></View> : null}
      <View style={{ flexDirection: "row", justifyContent: "space-between", gap: 12 }}>
        <View style={{ flex: 1 }}>
          <Text style={{ ...styles.display, fontSize: 14, lineHeight: 1.25 }}>{stay.hotel}</Text>
          <View style={{ flexDirection: "row", alignItems: "center", gap: 10, marginTop: 3 }}>
            <Category value={stay.category} />
            {stay.location && <Text style={styles.label}>{stay.location}</Text>}
          </View>
        </View>
        <View style={{ alignItems: "flex-end", gap: 5 }}>
          {(stay.nights || stay.days) && <View style={{ backgroundColor: "#FBF3E0", borderRadius: 9, paddingVertical: 3, paddingHorizontal: 9 }}><Text style={{ fontSize: 9, fontWeight: 700, color: NAVY, lineHeight: 1.35 }}>{[stay.nights && plural(stay.nights, "night"), stay.days].filter(Boolean).join(" · ")}</Text></View>}
          <MapLink url={stay.mapUrl} />
        </View>
      </View>
      {stay.description && <Text style={{ marginTop: 7 }}>{stay.description}</Text>}
      <View style={{ marginTop: 11 }}>
        <IconFacts items={[
          ["calendar", "Check-in", formatDay(stay.checkIn)], ["calendar", "Check-out", formatDay(stay.checkOut)], ["dinner", "Meal plan", stay.mealPlan],
          ["bed", "Room", [stay.rooms && `${stay.rooms} ×`, stay.room ?? "Room"].filter(Boolean).join(" ")], ["people", "Sharing", stay.sharing], ["yes", "Also included", stay.extras?.join(", ")],
        ]} />
      </View>
      {stay.remarks && <View style={{ flexDirection: "row", gap: 5, marginTop: 9 }}><Icon name="info" size={10} color={MUTED} /><Text style={{ ...styles.label, flex: 1 }}>{stay.remarks}</Text></View>}
    </View>
  );
}

const OptionTitle = ({ option }: { option: TourOption }) => (
  <View style={{ backgroundColor: NAVY, borderRadius: 10, paddingVertical: 9, paddingHorizontal: 15, marginBottom: 7, flexDirection: "row", justifyContent: "space-between", alignItems: "center", gap: 12 }}>
    <Text style={{ fontFamily: "Bricolage", color: "#fff", fontSize: 13, lineHeight: 1.25, flex: 1 }}>{option.name}</Text>
    {option.price && <Text style={{ fontFamily: "Bricolage", color: "#F6CE7C", fontSize: 14, lineHeight: 1.25 }}>{rupees(option.price)}</Text>}
  </View>
);

const stayPieces = (option: TourOption): Piece[] => option.stays.map((stay, i) => ({
  node: <>{i === 0 && <OptionTitle option={option} />}<Stay stay={stay} /></>,
  gap: i === option.stays.length - 1 ? 16 : 7,
}));

const inPairs = <T,>(items: T[]): T[][] => Array.from({ length: Math.ceil(items.length / 2) }, (_, i) => items.slice(i * 2, i * 2 + 2));

function PriceCard({ option }: { option: TourOption }) {
  return (
    <View style={{ flex: 1, backgroundColor: "#fff", border: `1 solid ${LINE}`, borderRadius: 12 }}>
      <View style={{ height: 5, backgroundColor: GOLD, borderTopLeftRadius: 11, borderTopRightRadius: 11 }} />
      <View style={{ padding: 16 }}>
        <Text style={{ fontWeight: 700, color: NAVY, fontSize: 11 }}>{option.name}</Text>
        <Text style={{ ...styles.display, fontSize: 30, marginTop: 5 }}>{option.price ? rupees(option.price) : "On request"}</Text>
        {option.price && <Text style={{ fontSize: 9, color: MUTED, marginTop: 2 }}>{["Total", option.priceFor].filter(Boolean).join(" ")}{option.perPerson ? `, ${rupees(option.perPerson)} per person` : ""}</Text>}
        <View style={{ marginTop: 11, rowGap: 4 }}>
          {option.stays.map((stay, i) => <View key={i} style={{ flexDirection: "row", gap: 6 }}><View style={{ marginTop: 1.5 }}><Icon name="hotel" size={10} color="#A9822F" /></View><Text style={{ fontSize: 9, flex: 1 }}>{[stay.nights && plural(stay.nights, "night"), stay.hotel].filter(Boolean).join(", ")}</Text></View>)}
        </View>
        {option.payments?.length ? <View style={{ borderTop: `1 solid ${LINE}`, marginTop: 13, paddingTop: 13 }}><PaymentBar payments={option.payments} /></View> : null}
      </View>
    </View>
  );
}

type Activity = NonNullable<TourQuotation["activities"]>[number];

const ActivityRow = ({ a }: { a: Activity }) => (
  <View style={{ flexDirection: "row", gap: 12, backgroundColor: "#fff", border: `1 solid ${LINE}`, borderRadius: 10, padding: 12 }}>
    <View style={{ width: 32, height: 32, borderRadius: 16, backgroundColor: "#FBF3E0", alignItems: "center", justifyContent: "center" }}><Icon name="compass" size={16} color="#8A6A24" /></View>
    <View style={{ flex: 1 }}>
      <Text style={{ fontWeight: 700, color: NAVY, fontSize: 10.5 }}>{a.name}</Text>
      <Text style={styles.label}>{[a.location, a.day, shortDay(a.date)].filter(Boolean).join(" · ")}</Text>
      {a.description && <Text style={{ marginTop: 3 }}>{a.description}</Text>}
    </View>
    {(a.time || a.duration) && <View style={{ width: 112, alignItems: "flex-end" }}><Text style={{ fontWeight: 700, color: NAVY }}>{a.time}</Text>{a.duration && <Text style={{ ...styles.label, textAlign: "right" }}>{a.duration}</Text>}</View>}
  </View>
);

export function TourQuotationPdf({ q, media = "/media", chatQr }: { q: TourQuotation; media?: string; chatQr?: string }) {
  const included = q.inclusions ?? [];
  const excluded = q.exclusions ?? [];
  // Side by side while both are short enough to stay on one page together.
  const paired = included.length > 0 && excluded.length > 0 && [included, excluded].every((list) => list.reduce((sum, line) => sum + Math.ceil(line.length / 38), 0) <= 24);
  const photo = coverPhoto(media, q.cover || coverFor(q.title, ...(q.route ?? []).filter((stop) => stop.nights).map((stop) => stop.place), q.destination));
  // Signed below the last line of the terms, so the signature is never on a page by itself.
  const terms = (q.terms ?? []).flatMap(termPieces);
  const lastTerm = terms.at(-1);
  if (lastTerm && q.signature) lastTerm.node = <>{lastTerm.node}<Signature signature={q.signature} company={q.company} /></>;
  const several = q.options.length > 1;
  const pays = q.options.some((option) => option.payments?.length);
  return (
    <Document title={`${q.thvId} ${q.title} for ${q.guest}`} author={q.company.legalName} subject="Tour quotation" language="en-IN">
      <Cover
        company={q.company} media={media} photo={photo} guest={q.guest} welcome={`Welcome to your travel journey with ${q.company.name}.`} consultant={q.consultant} chatQr={chatQr} route={q.route}
        title={q.title} icon="plane" start={{ label: "Trip starts", date: q.startDate }} end={{ label: "Trip ends", date: q.endDate }} length={[q.nights > 0 && plural(q.nights, "night"), plural(q.days, "day")].filter(Boolean).join(", ")}
        thvId={q.thvId} number={q.number} date={q.date} validUntil={q.validUntil}
        facts={[
          ["people", "Guest name", q.guest], ["pin", "Destination", q.destination], ["people", "Adults", q.adults],
          ["people", "Children", [q.children ?? 0, q.childAges && `(${q.childAges})`].filter((part) => part !== undefined && part !== "").join(" ")], ["people", "Infants", q.infants],
        ]}
      />
      <Page size="A4" style={styles.page}>
        <PageGround />
        <PageHeader media={media} left={q.thvId} right={`${q.title}, for ${q.guest}`} />
        <Section title="Your trip at a glance" icon="compass" pieces={q.plan.length > 1 ? [{ node: <Glance q={q} /> }] : []} />
        <Section title="Your day-by-day plan" icon="calendar" pieces={q.plan.flatMap(dayPieces)} />
        <Section title={several ? "Your hotel options" : "Your hotels"} icon="hotel" pieces={q.options.flatMap(stayPieces)} />
        <Section title={several ? "Choose your price" : "Your price"} icon="wallet" pieces={inPairs(q.options).map((pair) => ({
          node: <View style={{ flexDirection: "row", gap: 12 }}>{pair.map((option) => <PriceCard key={option.name} option={option} />)}</View>,
          gap: 12,
        }))} />
        <Section title="Transport" icon="car" pieces={q.transport?.length ? [{ node: <View style={{ backgroundColor: "#F5F6FA", borderRadius: 10, padding: 15 }}><Facts items={q.transport.map((t) => [t.label, t.value])} /></View> }] : []} />
        <Section title="Activities and experiences" icon="ticket" pieces={(q.activities ?? []).map((a) => ({ node: <ActivityRow a={a} />, gap: 7 }))} />
        {paired ? (
          <View wrap={false} style={{ ...styles.body, flexDirection: "row", gap: 12, flexShrink: 0, marginTop: 14, marginBottom: SECTION_GAP }}>
            <IncludedCard yes title="Included" lines={included} /><IncludedCard yes={false} title="Not included" lines={excluded} />
          </View>
        ) : (
          <>
            <Section title="Included" icon="yes" pieces={linePieces(included, "yes")} />
            <Section title="Not included" icon="no" pieces={linePieces(excluded, "no")} />
          </>
        )}
        <Section title="Important notes" icon="info" pieces={linePieces(q.notes ?? [], "number")} />
        <Section title="Bank details" icon="bank" pieces={q.bank ? [{ node: <Bank bank={q.bank} /> }] : []} />
        <Section title="Terms and conditions" icon="terms" pieces={terms} />
        {!lastTerm && q.signature && <View wrap={false} style={{ ...styles.body, flexShrink: 0 }}><Signature signature={q.signature} company={q.company} /></View>}
        <NextSteps photo={photo} consultant={q.consultant} chatQr={chatQr} steps={[
          { icon: "chat", title: several ? "Choose" : "Tell us", text: several ? "Tell us which hotel option you like best." : "Say yes, or tell us what you would like to change." },
          ...(pays ? [{ icon: "wallet" as const, title: "Pay the advance", text: "The amount is shown with your price." }] : []),
          { icon: "ticket", title: "Get your vouchers", text: "We confirm your bookings and send everything you need." },
        ]} />
        <PageFooter company={q.company} />
      </Page>
    </Document>
  );
}
