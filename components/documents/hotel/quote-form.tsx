"use client";

import { useState } from "react";
import { FileCheck2, Loader2, Lock } from "lucide-react";
import {
  blankHotelQuote, blankHotelQuoteCosts, hotelQuoteInternal, hotelQuoteProblems, hotelCover, priceHotel, supplierContents, voucherFromHotelQuote, type HotelQuoteCosts,
} from "@/lib/documents/hotel";
import { formatINR } from "@/lib/site";
import { indiaDate } from "@/lib/travel/types";
import { plusDays } from "@/lib/travel/group-trips";
import { COMPANY } from "@/lib/site";
import { Notice, Pane } from "../../travel/booking/parts";
import type { DocumentForm, StepProps } from "../editor";
import { CoverPicture } from "../cover-picture";
import { AmountField, AreaField, Check, Lines, NumberField, TextField } from "../fields";
import { CostsHiddenNote } from "../hidden-costs";
import { PartyFields, PersonPane } from "../person";
import { makeHotelQuotationPdf, makeHotelVoucherPdf, makeInternalPdf } from "../pdf/make";
import { BankFields, TermsFields } from "../tour/words-step";
import { useMakeVoucher } from "./make-voucher";
import { HotelPane, RoomsPane, TimesFields } from "./steps";

type Props = StepProps<"hotel">;

const Customer = ({ details, set, settings }: Props) => (
  <PersonPane value={details} settings={settings} onChange={set}>
    <TextField label="Valid until" type="date" value={details.validUntil} onChange={(validUntil) => set({ validUntil })} />
    <TextField label="Enquiry number" optional value={details.enquiryRef} maxLength={80} onChange={(enquiryRef) => set({ enquiryRef })} />
  </PersonPane>
);

const Hotel = ({ details, set }: Props) => <HotelPane hotel={details.hotel} update={(change) => set((d) => ({ hotel: { ...d.hotel, ...change(d.hotel) } }))} />;

const Stay = ({ details, set }: Props) => (
  <div className="space-y-5">
    <Pane title="Dates and guests"><TimesFields value={details} onChange={set} /><PartyFields value={details} onChange={set} /></Pane>
    <RoomsPane rooms={details.rooms} update={(change) => set((d) => ({ rooms: change(d.rooms) }))} />
    <Pane title="Meal requests"><AreaField label="Special meals" optional className="mt-3" rows={2} value={details.mealRequests} maxLength={600} placeholder="Jain food, no onion or garlic" onChange={(mealRequests) => set({ mealRequests })} /></Pane>
  </div>
);

const LINES: [keyof Pick<HotelQuoteCosts, "extraBed" | "meals" | "guests" | "taxes" | "other">, string][] = [["extraBed", "Extra beds"], ["meals", "Meals"], ["guests", "Extra guests"], ["taxes", "Hotel taxes"], ["other", "Other"]];

function Price(props: Props) {
  const { details, costs, set, setCosts, costsHidden } = props;
  const result = priceHotel(details, costs);
  const update = (patch: Partial<HotelQuoteCosts>) => setCosts((c) => ({ ...c, ...patch }));
  const setPayment = (patch: Partial<typeof details.payment>) => set((d) => ({ payment: { ...d.payment, ...patch } }));
  const lump = costs.lump !== null;
  return (
    <div className="space-y-5">
      {costsHidden ? <CostsHiddenNote belowCost={props.doc?.belowCost} /> : <Notice tone="plain" className="flex items-start gap-2.5"><Lock className="mt-0.5 size-4 shrink-0" /> <span>Costs, profit, the supplier and the private note are never shown to the customer or the hotel.</span></Notice>}
      {!costsHidden && <Pane title="What the hotel charges you" aside={<strong className="font-display text-xl tabular-nums">{formatINR(result.supplier)}</strong>}>
        <div className="mt-3"><Check on={lump} onChange={(on) => update({ lump: on ? 0 : null })}>The supplier gave one price for everything</Check></div>
        {lump ? <NumberField money label="Supplier's price for everything" className="mt-2 sm:w-64" value={costs.lump || null} onChange={(value) => update({ lump: value ?? 0 })} /> : (
          <>
            {!result.nights && <Notice tone="warn" className="mt-3">Choose the dates in the Stay step first, or each room rate counts as ₹0.</Notice>}
            <ul className="mt-3 space-y-3">
              {details.rooms.map((room, i) => (
                <li key={room.id} className="flex flex-wrap items-end gap-x-4 gap-y-1">
                  <NumberField money label={`${[room.category, room.type].filter(Boolean).join(", ") || `Room ${i + 1}`}: rate for one night`} className="w-full sm:w-72" value={costs.rates[room.id] ?? null} onChange={(rate) => setCosts((c) => ({ ...c, rates: { ...c.rates, [room.id]: rate } }))} />
                  <p className="pb-2.5 text-[13px] text-[var(--cb-muted)]">× {room.rooms ?? 0} {room.rooms === 1 ? "room" : "rooms"} × {result.nights} {result.nights === 1 ? "night" : "nights"} = {formatINR(result.rooms[i].total)}</p>
                </li>
              ))}
            </ul>
            <div className="mt-4 grid grid-cols-2 gap-4 lg:grid-cols-5">{LINES.map(([key, label]) => <NumberField key={key} money label={`${label}, total`} value={costs[key]} onChange={(value) => update({ [key]: value })} />)}</div>
          </>
        )}
      </Pane>}

      <Pane title="Selling price" aside={<strong className="font-display text-xl tabular-nums">{result.price ? formatINR(result.price) : "No price yet"}</strong>}>
        {costsHidden ? <NumberField money label="Price for the customer" className="mt-3 sm:w-64" value={result.price || null} onChange={(final) => update({ final })} /> : <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <NumberField money label="Service charge" optional value={costs.service} onChange={(service) => update({ service })} />
          <AmountField label="Markup" value={costs.markup} onChange={(markup) => update({ markup })} />
          <AmountField label="Discount" value={costs.discount} onChange={(discount) => update({ discount })} />
          <NumberField money label="Type the final price" optional placeholder={result.worked ? result.worked.toLocaleString("en-IN") : ""} value={costs.final} onChange={(final) => update({ final })} />
        </div>}
        <dl className="mt-5 grid grid-cols-2 gap-x-6 gap-y-3 rounded-2xl bg-[var(--cb-well)] p-4 text-sm sm:grid-cols-4">
          {([...(costsHidden ? [] : [["Your cost", result.supplier], ["Profit", result.profit]] as const), ["Final price", result.price], ["For one night", result.perNight], ["One room, one night", result.perRoom], ["Advance", result.advance], ["Balance", result.balance]] as const).map(([label, value]) => (
            <div key={label}><dt className="text-[13px] text-[var(--cb-muted)]">{label}</dt><dd className="font-bold tabular-nums">{value < 0 ? `−${formatINR(-value)}` : formatINR(value)}</dd></div>
          ))}
        </dl>
        {result.belowCost && <Notice tone="bad" className="mt-3"><span role="alert">This price is {formatINR(-result.profit)} below your cost.</span></Notice>}
        <div className="mt-3"><Check on={details.showRates} onChange={(showRates) => set({ showRates })}>Also show the customer the price for one night</Check></div>
      </Pane>

      <Pane title="Payments">
        <div className="mt-4 grid gap-4 sm:grid-cols-3">
          <AmountField label="Advance" value={details.payment.advance} onChange={(advance) => setPayment({ advance })} />
          <TextField label="Advance due" optional type="date" value={details.payment.advanceDue} onChange={(advanceDue) => setPayment({ advanceDue })} />
          <TextField label="Balance due" optional type="date" value={details.payment.balanceDue} onChange={(balanceDue) => setPayment({ balanceDue })} />
        </div>
      </Pane>
      {!costsHidden && <Pane title="Supplier and private note">
        <div className="mt-4 grid gap-4 sm:grid-cols-2">
          <TextField label="Supplier" optional value={costs.supplier} maxLength={200} onChange={(supplier) => update({ supplier })} />
          <TextField label="Supplier contact" optional value={costs.supplierContact} maxLength={200} onChange={(supplierContact) => update({ supplierContact })} />
          <AreaField label="Only people who can see costs can read this" className="sm:col-span-2" maxLength={6000} value={costs.note} onChange={(note) => update({ note })} />
        </div>
      </Pane>}
    </div>
  );
}

const Wording = ({ details, set, settings }: Props) => (
  <div className="space-y-5">
    <CoverPicture value={details.cover} found={hotelCover(details.hotel)} onChange={(cover) => set({ cover })} />
    <div className="grid gap-5 lg:grid-cols-2">
      <Pane title="Included"><div className="mt-4"><Lines label="Included" lines={details.inclusions} onChange={(inclusions) => set({ inclusions })} addLabel="Add more" /></div></Pane>
      <Pane title="Not included"><div className="mt-4"><Lines label="Not included" lines={details.exclusions} onChange={(exclusions) => set({ exclusions })} addLabel="Add more" /></div></Pane>
    </div>
    <Pane title="Hotel policies">
      <p className="mt-1 text-sm text-[var(--cb-muted)]">A heading with nothing under it is not printed.</p>
      <TermsFields terms={details.policies} onChange={(update) => set((d) => ({ policies: update(d.policies) }))} />
    </Pane>
    <Pane title="Bank details">
      <div className="mt-3"><Check on={details.bank.show} onChange={(show) => set((d) => ({ bank: { ...d.bank, show } }))}>Show bank details on this quotation</Check></div>
      {details.bank.show && <BankFields saved={settings.bank} bank={details.bank} onChange={(patch) => set((d) => ({ bank: { ...d.bank, ...patch } }))} />}
    </Pane>
    <Pane title="Terms and conditions">
      <TermsFields terms={details.terms} onChange={(update) => set((d) => ({ terms: update(d.terms) }))} />
      {settings.signature.name && <div className="mt-4"><Check on={details.signature} onChange={(signature) => set({ signature })}>End with a signature line for {settings.signature.name}</Check></div>}
    </Pane>
  </div>
);

export const hotelQuoteForm: DocumentForm<"hotel"> = {
  kind: "hotel",
  blank: (settings) => ({ details: blankHotelQuote(settings), costs: blankHotelQuoteCosts() }),
  reuse: ({ details, costs }, settings) => ({
    details: {
      ...details, clientId: "", guest: "", phone: "", whatsapp: "", email: "", enquiryRef: "", date: indiaDate(), validUntil: plusDays(indiaDate(), settings.validDays), checkIn: "", checkOut: "",
      payment: { ...details.payment, advanceDue: "", balanceDue: "" },
    },
    costs: { ...costs, note: "" },
  }),
  title: (details) => details.guest || details.hotel.name,
  steps: [
    { label: "Customer", render: (props) => <Customer {...props} /> },
    { label: "Hotel", render: (props) => <Hotel {...props} /> },
    { label: "Stay", render: (props) => <Stay {...props} /> },
    { label: "Price", render: (props) => <Price {...props} /> },
    { label: "Wording", render: (props) => <Wording {...props} /> },
  ],
  sending: {
    problems: ({ details, costs }, today) => hotelQuoteProblems(details, costs, today),
    priceStep: 3,
    makePdf: makeHotelQuotationPdf,
    contact: (d) => ({ email: d.email, whatsapp: d.whatsapp || d.phone }),
    whatsapp: ({ details, costs }, { thvId, url }) => {
      const { price } = priceHotel(details, costs);
      return [`Hello ${details.guest},`, "", `Here is your quotation for ${details.hotel.name} from Through Vacations.`, `THV ID: ${thvId}`, ...(price ? [`Total: ${formatINR(price)}`] : []), ...(url ? ["", "See it, ask a question or accept it here:", url] : []), "", [details.consultant.name, details.consultant.phone].filter(Boolean).join(", ")].join("\n");
    },
    copies: [
      { label: "Hotel's copy", about: "Asks the hotel for these rooms. No prices, and no customer phone number.", make: ({ details }, settings, ids) => makeHotelVoucherPdf(supplierContents({ quote: details }, settings, ids)) },
      { needs: "costs", label: "Internal copy", about: "Costs and profit, for your team only.", make: ({ details, costs }, settings, ids) => makeInternalPdf(hotelQuoteInternal(details, costs, ids), { ...settings.company, name: COMPANY.brand, legalName: COMPANY.legalName, tagline: COMPANY.tagline }) },
    ],
    next: function MakeVoucher({ settings, save }) {
      const [busy, setBusy] = useState(false);
      const { open, notice } = useMakeVoucher(settings);
      return (
        <Pane title="Hotel voucher">
          <p className="mt-1 text-sm text-[var(--cb-muted)]">Make the guest&apos;s voucher from this quotation. You only add the hotel&apos;s confirmation.</p>
          {notice}
          <button
            type="button" disabled={busy} className="cb-btn mt-3"
            onClick={async () => { setBusy(true); const doc = await save(); if (doc) open(voucherFromHotelQuote(doc.details, doc.costs, doc, settings), doc.id); setBusy(false); }}
          >
            {busy ? <Loader2 className="size-4 animate-spin" /> : <FileCheck2 className="size-4" />} Make hotel voucher
          </button>
        </Pane>
      );
    },
  },
};
