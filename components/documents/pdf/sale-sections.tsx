import { Text, View } from "@react-pdf/renderer";
import type { ActivityQuotation, TransportQuotation } from "@/lib/documents/contents";
import { NextSteps } from "./cover";
import { GOLD, LINE, linePieces, MUTED, NAVY, rupees, Section, SECTION_GAP, styles } from "./kit";
import { Bank, IncludedCard, PaymentBar, Signature, termPieces } from "./shared";

type Sale = Omit<TransportQuotation, "trip" | "vehicles" | "schedule"> & Pick<ActivityQuotation, "perPerson">;

/** The price and everything after it: what it covers, policies, bank, terms and what to do next. */
export function SaleSections({ q, photo, chatQr, total, policies, voucher, paper = "voucher" }: { q: Sale; photo: string; chatQr?: string; /** What the price is for. */ total: string; policies: string; /** What the voucher will tell them. */ voucher: string; paper?: string }) {
  const short = (list: string[]) => list.reduce((lines, line) => lines + Math.ceil(line.length / 38), 0) <= 24;
  const paired = q.inclusions.length > 0 && q.exclusions.length > 0 && short(q.inclusions) && short(q.exclusions);
  // Signed below the last line of the terms, so the signature is never on a page by itself.
  const terms = q.terms.flatMap(termPieces);
  const lastTerm = terms.at(-1);
  if (lastTerm && q.signature) lastTerm.node = <>{lastTerm.node}<Signature signature={q.signature} company={q.company} /></>;
  return (
    <>
      <Section title="Your price" icon="wallet" pieces={[{
        node: (
          <View style={{ backgroundColor: "#fff", border: `1 solid ${LINE}`, borderRadius: 12 }}>
            <View style={{ height: 5, backgroundColor: GOLD, borderTopLeftRadius: 11, borderTopRightRadius: 11 }} />
            <View style={{ padding: 18, flexDirection: "row", gap: 24, alignItems: "center" }}>
              <View style={{ flex: 1 }}>
                {q.breakdown.map((row) => <View key={row.label} style={{ flexDirection: "row", justifyContent: "space-between", marginBottom: 2 }}><Text style={{ color: MUTED }}>{row.label}</Text><Text style={{ fontWeight: 700, color: NAVY }}>{row.amount < 0 ? `−${rupees(-row.amount)}` : rupees(row.amount)}</Text></View>)}
                {q.breakdown.length > 0 && <View style={{ height: 1, backgroundColor: LINE, marginVertical: 5 }} />}
                <Text style={{ ...styles.display, fontSize: 32 }}>{q.price ? rupees(q.price) : "On request"}</Text>
                {q.price && <Text style={{ fontSize: 9, color: MUTED, marginTop: 2 }}>{[total, q.people].filter(Boolean).join(", ")}</Text>}
                {q.perPerson && <Text style={{ fontSize: 9.5, marginTop: 4 }}><Text style={{ color: MUTED }}>For one person  </Text><Text style={{ fontWeight: 700, color: NAVY }}>{rupees(q.perPerson)}</Text></Text>}
              </View>
              {q.payments.length > 0 && <View style={{ flex: 1.15 }}><PaymentBar payments={q.payments} /></View>}
            </View>
          </View>
        ),
      }]} />
      {paired ? (
        <View wrap={false} style={{ ...styles.body, flexDirection: "row", gap: 12, flexShrink: 0, marginTop: 14, marginBottom: SECTION_GAP }}>
          <IncludedCard yes title="In the price" lines={q.inclusions} /><IncludedCard yes={false} title="Not in the price" lines={q.exclusions} />
        </View>
      ) : (
        <>
          <Section title="In the price" icon="yes" pieces={linePieces(q.inclusions, "yes")} />
          <Section title="Not in the price" icon="no" pieces={linePieces(q.exclusions, "no")} />
        </>
      )}
      <Section title="Charged separately" icon="info" pieces={q.extras.map(({ label, rate }) => ({
        node: <View style={{ flexDirection: "row", gap: 16, borderBottom: `1 solid ${LINE}`, paddingVertical: 5 }}><Text style={{ flex: 1 }}>{label}</Text><Text style={{ maxWidth: 280, fontWeight: 700, color: NAVY, textAlign: "right" }}>{rate}</Text></View>,
      }))} />
      <Section title={policies} icon="info" pieces={q.policies.flatMap(termPieces)} />
      <Section title="Bank details" icon="bank" pieces={q.bank ? [{ node: <Bank bank={q.bank} /> }] : []} />
      <Section title="Terms and conditions" icon="terms" pieces={terms} />
      {!lastTerm && q.signature && <View wrap={false} style={{ ...styles.body, flexShrink: 0 }}><Signature signature={q.signature} company={q.company} /></View>}
      <NextSteps photo={photo} consultant={q.consultant} chatQr={chatQr} steps={[
        { icon: "chat", title: "Tell us", text: "Say yes, or tell us what you would like to change." },
        ...(q.payments.length ? [{ icon: "wallet" as const, title: q.payments.length > 1 ? "Pay the advance" : "Pay to book", text: "The amount is shown with your price." }] : []),
        { icon: "ticket", title: `Get your ${paper}`, text: voucher },
      ]} />
    </>
  );
}
