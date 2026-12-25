import { Document, Page, Text, View } from "@react-pdf/renderer";
import type { DocumentCompany, InternalSheet } from "@/lib/documents/contents";
import { LINE, NAVY, PageFooter, Section, styles, type Piece } from "./kit";

/** Costs and profit, for the team. Every page says so, in case it is printed or forwarded. */
export function InternalCopyPdf({ sheet, company }: { sheet: InternalSheet; company: DocumentCompany }) {
  return (
    <Document title={`INTERNAL ${sheet.thvId} ${sheet.title}`} author={company.legalName} subject="Internal copy" language="en-IN">
      <Page size="A4" style={{ ...styles.page, paddingTop: 84 }}>
        <View fixed style={{ position: "absolute", top: 0, left: 0, right: 0, backgroundColor: "#7A1F1F", paddingVertical: 9, alignItems: "center" }}>
          <Text style={{ color: "#fff", fontWeight: 700, fontSize: 10 }}>INTERNAL COPY. Do not send to the customer or supplier.</Text>
        </View>
        <View style={styles.body}>
          <Text style={{ ...styles.display, fontSize: 20 }}>{sheet.title}</Text>
          <Text style={{ color: "#5B6275" }}>{[sheet.thvId, sheet.number, sheet.guest].filter(Boolean).join(" · ")}</Text>
        </View>
        {sheet.sections.map(({ title, rows, note }, i) => (
          <Section key={i} title={title} pieces={[
            ...rows.filter(([, value]) => value).map(([label, value]): Piece => ({
              node: <View style={{ flexDirection: "row", gap: 16, borderBottom: `1 solid ${LINE}`, paddingVertical: 5 }}><Text style={{ flex: 1 }}>{label}</Text><Text style={{ maxWidth: 260, fontWeight: 700, color: NAVY, textAlign: "right" }}>{value}</Text></View>,
            })),
            ...(note?.split("\n").filter((line) => line.trim()).map((line): Piece => ({ node: <Text>{line}</Text>, gap: 2 })) ?? []),
          ]} />
        ))}
        <PageFooter company={company} />
      </Page>
    </Document>
  );
}
