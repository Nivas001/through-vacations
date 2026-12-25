import { Document, Page, Text } from "@react-pdf/renderer";
import type { TicketQuotation } from "@/lib/documents/contents";
import { coverOf } from "@/lib/documents/offers";
import { placeName } from "@/lib/documents/ticket";
import { formatDay } from "@/lib/travel/dates";
import { Cover, coverPhoto } from "./cover";
import { PageFooter, PageGround, PageHeader, plural, Section, styles } from "./kit";
import { SaleSections } from "./sale-sections";
import { weekday } from "./shared";
import { journeyPieces, passengerPieces } from "./ticket-parts";

/** The cover has room for a line or two each. The next page has everything in full. */
const brief = (text: string) => (text.length > 44 ? `${text.slice(0, 43).trimEnd()}…` : text);

export function TicketQuotationPdf({ q, media = "/media", chatQr }: { q: TicketQuotation; media?: string; chatQr?: string }) {
  const flight = q.mode === "flight";
  const icon = flight ? "plane" : "train";
  const photo = coverPhoto(media, coverOf({ kind: q.mode, contents: q }));
  const legs = q.journeys.flatMap((j) => j.legs);
  const first = legs[0], last = q.journeys[0]?.legs.at(-1);
  const changes = (q.journeys[0]?.legs.length ?? 0) - 1;
  const oneDay = [q.startDate && `${weekday(q.startDate)}, ${formatDay(q.startDate)}`, first?.time].filter(Boolean).join(", ");
  return (
    <Document title={`${q.thvId} ${q.title} for ${q.guest}`} author={q.company.legalName} subject={flight ? "Flight quotation" : "Train quotation"} language="en-IN">
      <Cover
        company={q.company} media={media} photo={photo} guest={q.guest} welcome={`Here is your ${q.mode} quotation from ${q.company.name}.`} consultant={q.consultant} chatQr={chatQr}
        title={q.title} icon={icon} start={{ label: "Departs", date: q.startDate, time: first?.time }} end={{ label: q.tripType === "Round trip" ? "Returns" : "Last journey", date: q.endDate, time: q.journeys.at(-1)?.legs[0]?.time }}
        length={q.endDate ? q.tripType : oneDay} thvId={q.thvId} number={q.number} date={q.date} validUntil={q.validUntil}
        facts={[["pin", "From", brief(placeName(first?.from ?? ""))], ["pin", "To", brief(placeName(last?.to ?? ""))], ["people", "Passengers", [q.people, q.childAges && `(${brief(q.childAges)})`].filter(Boolean).join(" ")], [icon, "Class", brief([...new Set(legs.map((l) => l.travelClass).filter(Boolean))].join(", "))], ["info", flight ? "Stops on the way" : "Changes on the way", !last ? undefined : changes > 0 ? plural(changes, flight ? "stop" : "change") : undefined]]}
      />
      <Page size="A4" style={styles.page}>
        <PageGround />
        <PageHeader media={media} left={q.thvId} right={`${q.title}, for ${q.guest}`} />
        {q.journeys.map((journey, i) => <Section key={i} title={journey.label} icon={icon} pieces={journeyPieces(journey, q.mode)} />)}
        <Section title="Passengers" icon="people" pieces={passengerPieces(q.passengers, q.mode)} />
        <Section title={flight ? "Seats you asked for" : "Berths you asked for"} icon="info" pieces={q.seating ? [{ node: <Text>{q.seating}</Text> }] : []} />
        <SaleSections q={q} photo={photo} chatQr={chatQr} total="Total" policies="Important conditions" paper="ticket" voucher={`We book the ${q.mode} and send your ticket with the PNR.`} />
        <PageFooter company={q.company} />
      </Page>
    </Document>
  );
}
