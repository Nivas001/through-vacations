"use client";

import { useState } from "react";
import { FileCheck2, Loader2, Lock } from "lucide-react";
import {
  blankTicketQuote, blankTicketQuoteCosts, legsText, lineName, LINES_OF, priceTicket, ticketCover, ticketDates, ticketQuoteInternal, ticketQuoteProblems, ticketTitle, voucherFromTicketQuote,
  type TicketMode, type TicketQuoteCosts,
} from "@/lib/documents/ticket";
import { COMPANY, formatINR } from "@/lib/site";
import { plusDays } from "@/lib/travel/group-trips";
import { indiaDate } from "@/lib/travel/types";
import { Notice, Pane } from "../../travel/booking/parts";
import type { DocumentForm, StepProps } from "../editor";
import { Check, NumberField, TextField } from "../fields";
import { CostsHiddenNote } from "../hidden-costs";
import { useMakeVoucher } from "../make-voucher";
import { makeInternalPdf, makeTicketQuotationPdf } from "../pdf/make";
import { PersonPane } from "../person";
import { QuoteWording } from "../quote-wording";
import { PaymentsPane, SellingPane, SupplierPane } from "../sale-panes";
import { PapersPane } from "./papers-pane";
import { JourneysStep, PassengersPane } from "./steps";
import { ticketVoucherForm } from "./voucher-form";

type Props = StepProps<"flight"> & { mode: TicketMode };

const Customer = ({ mode, details, set, settings }: Props) => (
  <PersonPane value={details} settings={settings} onChange={set}>
    <TextField label="Valid until" type="date" value={details.validUntil} onChange={(validUntil) => set({ validUntil })} />
    <TextField label="Enquiry number" optional value={details.enquiryRef} maxLength={80} onChange={(enquiryRef) => set({ enquiryRef })} />
    <TextField label="Quotation title" optional value={details.title} maxLength={200} placeholder={ticketTitle(mode, { ...details, title: "" }) || (mode === "flight" ? "Chennai to Dubai flights, round trip" : "Chennai to Madurai train")} onChange={(title) => set({ title })} />
  </PersonPane>
);

function Price({ mode, details, costs, set, setCosts, costsHidden, doc }: Props) {
  const result = priceTicket(mode, details, costs);
  const update = (patch: Partial<TicketQuoteCosts>) => setCosts((c) => ({ ...c, ...patch }));
  const fares = [["adult", "One adult", details.adults], ["child", "One child", details.children], ["infant", "One infant", details.infants]] as const;
  return (
    <div className="space-y-5">
      {costsHidden ? <CostsHiddenNote belowCost={doc?.belowCost} /> : <Notice tone="plain" className="flex items-start gap-2.5"><Lock className="mt-0.5 size-4 shrink-0" /> <span>The customer can see the fare and charges. The supplier&apos;s price, your markup, profit and the private note are never shown.</span></Notice>}
      {!costsHidden && (
        <Pane title="Fare and charges">
          <div className="mt-4 grid grid-cols-2 gap-4 lg:grid-cols-3">
            {fares.filter(([key, , count]) => count || costs[key]).map(([key, label, count]) => <NumberField key={key} money label={`${label}, base fare (× ${count ?? 0})`} value={costs[key]} onChange={(fare) => update({ [key]: fare })} />)}
          </div>
          <h3 className="mt-5 text-sm font-bold">For everyone together</h3>
          <div className="mt-3 grid grid-cols-2 gap-4 lg:grid-cols-3">
            {LINES_OF[mode].map((line) => <NumberField key={line} money label={lineName(mode, line)} optional value={costs.lines[line]} onChange={(value) => setCosts((c) => ({ ...c, lines: { ...c.lines, [line]: value } }))} />)}
          </div>
        </Pane>
      )}
      {!costsHidden && (
        <Pane title="What it costs you" aside={<strong className="font-display text-xl tabular-nums">{formatINR(result.supplier)}</strong>}>
          <p className="mt-1 text-sm text-[var(--cb-muted)]">Fill this in only if your supplier charges a different amount. Left blank, it is the fare and charges above without your own {lineName(mode, "fee").toLowerCase()}.</p>
          <NumberField money label="Supplier's price for everything" optional className="mt-3 sm:w-64" value={costs.lump} onChange={(lump) => update({ lump })} />
        </Pane>
      )}
      <SellingPane
        ticket costs={costs} setCosts={setCosts} result={result} costsHidden={costsHidden} show={details.showBreakdown} onShow={(showBreakdown) => set({ showBreakdown })}
        more={result.perPerson > 0 && <Check on={details.showPerPerson} onChange={(showPerPerson) => set({ showPerPerson })}>Also show the price for one person, {formatINR(result.perPerson)}</Check>}
      />
      <PaymentsPane payment={details.payment} onChange={(patch) => set((d) => ({ payment: { ...d.payment, ...patch } }))} />
      {!costsHidden && <SupplierPane name="Supplier" costs={costs} setCosts={setCosts} />}
    </div>
  );
}

/** Flights and trains share one form. Their details have the same shape, so it is written once for flights. */
const quoteForm = (mode: TicketMode): DocumentForm<"flight"> => ({
  kind: mode as "flight",
  blank: (settings) => ({ details: blankTicketQuote(mode, settings), costs: blankTicketQuoteCosts() }),
  reuse: ({ details, costs }, settings) => ({
    details: {
      ...details, clientId: "", guest: "", phone: "", whatsapp: "", email: "", enquiryRef: "", passengers: [], date: indiaDate(), validUntil: plusDays(indiaDate(), settings.validDays),
      journeys: details.journeys.map((j) => ({ ...j, legs: j.legs.map((l) => ({ ...l, date: "", arriveDate: "" })) })), payment: { ...details.payment, advanceDue: "", balanceDue: "" },
    },
    costs: { ...costs, note: "" },
  }),
  title: (details) => details.guest || ticketTitle(mode, details),
  steps: [
    { label: "Customer", render: (props) => <Customer {...props} mode={mode} /> },
    { label: mode === "flight" ? "Flights" : "Trains", render: ({ details, set }) => <JourneysStep mode={mode} trip={details} set={set} /> },
    {
      label: "Passengers",
      render: ({ details, set, doc }) => (
        <div className="space-y-5">
          <PassengersPane mode={mode} trip={details} set={set} />
          {mode === "flight" && <PapersPane documentId={doc?.id ?? null} passengers={details.passengers} lastDay={ticketDates(details).last} />}
        </div>
      ),
    },
    { label: "Price", render: (props) => <Price {...props} mode={mode} /> },
    { label: "Wording", render: (props) => <QuoteWording {...props} found={ticketCover(mode, props.details)} policies="Important conditions" /> },
  ],
  sending: {
    problems: ({ details, costs }, today) => ticketQuoteProblems(mode, details, costs, today),
    priceStep: 3,
    makePdf: makeTicketQuotationPdf,
    contact: (d) => ({ email: d.email, whatsapp: d.whatsapp || d.phone }),
    whatsapp: ({ details, costs }, { thvId, url }) => {
      const { price } = priceTicket(mode, details, costs);
      return [
        `Hello ${details.guest},`, "", `Here is your ${mode} quotation from Through Vacations.`, `THV ID: ${thvId}`, ...legsText(details).slice(0, 8), ...(price ? [`Total: ${formatINR(price)}`] : []),
        ...(details.validUntil ? ["Fares can change until the ticket is booked."] : []), ...(url ? ["", "See it, ask a question or accept it here:", url] : []), "", [details.consultant.name, details.consultant.phone].filter(Boolean).join(", "),
      ].join("\n");
    },
    copies: [
      { needs: "costs", label: "Internal copy", about: "Costs, profit and supplier, for your team only.", make: ({ details, costs }, settings, ids) => makeInternalPdf(ticketQuoteInternal(mode, details, costs, ids), { ...settings.company, name: COMPANY.brand, legalName: COMPANY.legalName, tagline: COMPANY.tagline }) },
    ],
    next: function MakeTicket({ settings, save }) {
      const [busy, setBusy] = useState(false);
      const { open, notice } = useMakeVoucher(ticketVoucherForm, "tickets", settings);
      async function make() {
        setBusy(true);
        const doc = await save();
        if (doc) open(voucherFromTicketQuote(mode, doc.details, doc.costs, doc, settings), doc.id);
        setBusy(false);
      }
      return (
        <Pane title="Ticket confirmation">
          <p className="mt-1 text-sm text-[var(--cb-muted)]">When it is booked, make the customer&apos;s ticket from this quotation. You only add the PNR, seats and e-ticket.</p>
          {notice}
          <button type="button" disabled={busy} onClick={() => void make()} className="cb-btn mt-3">{busy ? <Loader2 className="size-4 animate-spin" /> : <FileCheck2 className="size-4" />} Make ticket confirmation</button>
        </Pane>
      );
    },
  },
});

export const flightQuoteForm = quoteForm("flight");
export const trainQuoteForm = quoteForm("train") as unknown as DocumentForm<"train">;
