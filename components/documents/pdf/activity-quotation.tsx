import { Document, Page, Text, View } from "@react-pdf/renderer";
import type { ActivityInfo, ActivityQuotation } from "@/lib/documents/contents";
import { coverOf } from "@/lib/documents/offers";
import { formatDay } from "@/lib/travel/dates";
import { Cover, coverPhoto } from "./cover";
import { IconFacts, LINE, MapLink, MUTED, PageFooter, PageGround, PageHeader, PhotoWall, plural, Section, styles } from "./kit";
import { SaleSections } from "./sale-sections";
import { weekday } from "./shared";

/** When, where and for whom. Used on the quotation and the voucher. */
export const activityFacts = (a: ActivityInfo & { people?: string }): Parameters<typeof IconFacts>[0]["items"] => [
  ["calendar", "Date", a.date && `${weekday(a.date)}, ${formatDay(a.date)}`], ["clock", "Time", a.time], ["clock", "Duration", a.duration], ["pin", "Report at", a.reporting], ["people", "Who joins", a.people], ["info", "Age limit", a.ageLimit], ["info", "Weight limit", a.weightLimit],
];

function ActivityCard({ activity: a }: { activity: ActivityQuotation["activities"][number] }) {
  return (
    <View style={{ backgroundColor: "#fff", border: `1 solid ${LINE}`, borderRadius: 10, padding: 13 }}>
      {a.photos?.length ? <View style={{ marginBottom: 11 }}><PhotoWall photos={a.photos} height={140} /></View> : null}
      <View style={{ flexDirection: "row", justifyContent: "space-between", gap: 14, marginBottom: 9 }}>
        <View style={{ flex: 1 }}>
          <Text style={{ ...styles.display, fontSize: 15 }}>{a.name}</Text>
          {(a.category || a.location) && <Text style={{ ...styles.label, marginTop: 3 }}>{[a.category !== a.name && a.category, a.location].filter(Boolean).join(" · ")}</Text>}
        </View>
        <View style={{ paddingTop: 4 }}><MapLink url={a.mapUrl} /></View>
      </View>
      <IconFacts columns={3} items={activityFacts(a)} />
      {a.description && <Text style={{ marginTop: 9, color: MUTED }}>{a.description}</Text>}
    </View>
  );
}

export function ActivityQuotationPdf({ q, media = "/media", chatQr }: { q: ActivityQuotation; media?: string; chatQr?: string }) {
  const photo = coverPhoto(media, coverOf({ kind: "activity", contents: q }));
  const count = q.activities.length > 1 ? `${q.activities.length} activities` : undefined;
  const oneDay = [q.startDate && `${weekday(q.startDate)}, ${formatDay(q.startDate)}`, q.activities.length === 1 && q.activities[0].time].filter(Boolean).join(", ");
  return (
    <Document title={`${q.thvId} ${q.title} for ${q.guest}`} author={q.company.legalName} subject="Activity quotation" language="en-IN">
      <Cover
        company={q.company} media={media} photo={photo} guest={q.guest} welcome={`Here is your activity quotation from ${q.company.name}.`} consultant={q.consultant} chatQr={chatQr}
        title={q.title} icon="ticket" start={{ label: "First day", date: q.startDate }} end={{ label: "Last day", date: q.endDate }} length={q.endDate ? count : oneDay || count}
        thvId={q.thvId} number={q.number} date={q.date} validUntil={q.validUntil}
        facts={[["people", "Customer name", q.guest], ["pin", "Place", q.destination], ["people", "Participants", [q.people, q.childAges && `(${q.childAges})`].filter(Boolean).join(" ")], ["ticket", "Activities", q.activities.length ? plural(q.activities.length, "activity", "activities") : undefined]]}
      />
      <Page size="A4" style={styles.page}>
        <PageGround />
        <PageHeader media={media} left={q.thvId} right={`${q.title}, for ${q.guest}`} />
        <Section title={q.activities.length === 1 ? "Your activity" : "Your activities"} icon="ticket" pieces={q.activities.map((activity) => ({ node: <ActivityCard activity={activity} />, gap: 8 }))} />
        <Section title="Who is coming" icon="people" pieces={q.names.map((name, i) => ({ node: <Text>{i + 1}. {name}</Text>, gap: 3 }))} />
        <SaleSections q={q} photo={photo} chatQr={chatQr} total="Total" policies="Activity policies" voucher="We confirm the time and send a voucher for each activity." />
        <PageFooter company={q.company} />
      </Page>
    </Document>
  );
}
