"use client";

import { useState } from "react";
import { FileCheck2, Loader2, Lock, Plus, Trash2 } from "lucide-react";
import { toast } from "sonner";
import {
  blankRate, blankTransportQuote, blankTransportQuoteCosts, blankVehicle, CHARGES, priceTransport, transportCover, transportQuoteInternal, transportQuoteProblems, transportSupplierContents, TRIP_COSTS, tripName, vehicleName, voucherFromTransportQuote,
  type TransportQuoteCosts, type TransportVehicle, type VehicleRate,
} from "@/lib/documents/transport";
import { COMPANY, formatINR } from "@/lib/site";
import { plusDays } from "@/lib/travel/group-trips";
import { indiaDate } from "@/lib/travel/types";
import { Notice, Pane } from "../../travel/booking/parts";
import type { DocumentForm, StepProps } from "../editor";
import { Check, NumberField, SelectField, TextField } from "../fields";
import { CostsHiddenNote } from "../hidden-costs";
import { useMakeVoucher } from "../make-voucher";
import { makeInternalPdf, makeTransportQuotationPdf, makeTransportVoucherPdf } from "../pdf/make";
import { PersonPane } from "../person";
import { QuoteWording } from "../quote-wording";
import { CoversPane, PaymentsPane, SellingPane, SupplierPane } from "../sale-panes";
import { change, putBack } from "../tour/parts";
import { SchedulePane, TripPane, VehicleKindFields } from "./steps";
import { transportVoucherForm } from "./voucher-form";

type Props = StepProps<"transport">;

const Customer = ({ details, set, settings }: Props) => (
  <PersonPane value={details} settings={settings} onChange={set}>
    <TextField label="Valid until" type="date" value={details.validUntil} onChange={(validUntil) => set({ validUntil })} />
    <TextField label="Enquiry number" optional value={details.enquiryRef} maxLength={80} onChange={(enquiryRef) => set({ enquiryRef })} />
  </PersonPane>
);

function Vehicles({ details, set }: Props) {
  const seats = details.vehicles.reduce((n, v) => n + (v.seats ?? 0) * (v.count ?? 0), 0);
  const remove = (vehicle: TransportVehicle, at: number) => {
    set((d) => ({ vehicles: d.vehicles.filter((v) => v.id !== vehicle.id) }));
    toast(`${vehicleName(vehicle)} deleted.`, { action: { label: "Undo", onClick: () => set((d) => ({ vehicles: putBack(d.vehicles, at, vehicle) })) } });
  };
  return (
    <Pane title="Vehicles">
      <div className="mt-4 space-y-4">
        {details.vehicles.map((vehicle, i) => {
          const update = (patch: Partial<TransportVehicle>) => set((d) => ({ vehicles: change(d.vehicles, vehicle.id, patch) }));
          return (
            <div key={vehicle.id} role="group" aria-label={`Vehicle ${i + 1}`} className="rounded-2xl border border-[var(--cb-line)] p-4">
              <div className="flex items-center justify-between gap-2">
                <h3 className="text-sm font-bold">Vehicle {i + 1}</h3>
                <button type="button" aria-label={`Delete vehicle ${i + 1}`} disabled={details.vehicles.length === 1} onClick={() => remove(vehicle, i)} className="cb-btn cb-btn-sm disabled:opacity-40"><Trash2 className="size-3.5" /></button>
              </div>
              <div className="mt-3 grid grid-cols-2 gap-4 lg:grid-cols-3">
                <VehicleKindFields value={vehicle} onChange={update} />
                <NumberField label="How many" value={vehicle.count} onChange={(count) => update({ count })} />
                <TextField label="Luggage space" optional value={vehicle.luggage} maxLength={120} placeholder="3 large bags" onChange={(luggage) => update({ luggage })} />
              </div>
            </div>
          );
        })}
      </div>
      <button type="button" disabled={details.vehicles.length >= 40} onClick={() => set((d) => ({ vehicles: [...d.vehicles, blankVehicle()] }))} className="cb-btn mt-4"><Plus className="size-4" /> Add another kind of vehicle</button>
      {seats > 0 && Boolean(details.passengers) && details.vehicles.every((v) => v.seats) && <p className={`mt-3 text-sm ${seats < details.passengers! ? "font-medium text-[var(--cb-down)]" : "text-[var(--cb-muted)]"}`}>{seats} seats for {details.passengers} passengers.</p>}
    </Pane>
  );
}

const BY: [VehicleRate["by"], string][] = [["package", "One price for the trip"], ["day", "By the day"], ["km", "By the kilometre"]];

/** What the vehicles cost the company, worked out the way operators charge for them. */
function Costs({ details, costs, setCosts, result }: Pick<Props, "details" | "costs" | "setCosts"> & { result: ReturnType<typeof priceTransport> }) {
  const update = (patch: Partial<TransportQuoteCosts>) => setCosts((c) => ({ ...c, ...patch }));
  const lump = costs.lump !== null;
  const days = `${result.days} ${result.days === 1 ? "day" : "days"}`;
  return (
    <Pane title="What the operator charges you" aside={<strong className="font-display text-xl tabular-nums">{formatINR(result.supplier)}</strong>}>
      <div className="mt-3"><Check on={lump} onChange={(on) => update({ lump: on ? 0 : null })}>The operator gave one price for everything</Check></div>
      {lump ? <NumberField money label="Operator's price for everything" className="mt-2 sm:w-64" value={costs.lump || null} onChange={(value) => update({ lump: value ?? 0 })} /> : (
        <>
          <div className="mt-3 space-y-4">
            {details.vehicles.map((vehicle, i) => {
              const rate = costs.vehicles[vehicle.id] ?? blankRate();
              const line = result.vehicles[i];
              const setRate = (patch: Partial<VehicleRate>) => setCosts((c) => ({ ...c, vehicles: { ...c.vehicles, [vehicle.id]: { ...(c.vehicles[vehicle.id] ?? blankRate()), ...patch } } }));
              const units = rate.by === "day" ? ` × ${days}` : rate.by === "km" ? ` × ${line.units.toLocaleString("en-IN")} km` : "";
              return (
                <div key={vehicle.id} role="group" aria-label={`Cost of ${vehicleName(vehicle)}`} className="rounded-2xl border border-[var(--cb-line)] p-4">
                  <div className="flex flex-wrap items-baseline justify-between gap-2"><h3 className="text-sm font-bold">{vehicleName(vehicle)}</h3><span className="text-sm tabular-nums">{formatINR(line.total)}</span></div>
                  <div className="mt-3 grid grid-cols-2 gap-4 lg:grid-cols-3">
                    <SelectField label="Charged" value={rate.by} choices={BY} onChange={(by) => setRate({ by: by as VehicleRate["by"] })} />
                    <NumberField money label={rate.by === "package" ? "Price for one vehicle" : rate.by === "day" ? "Rate for one day" : "Rate for one km"} value={rate.rate} onChange={(value) => setRate({ rate: value })} />
                    {rate.by === "km" && <NumberField label="Least km a day" optional value={rate.minKm} onChange={(minKm) => setRate({ minKm })} />}
                  </div>
                  <p className="mt-2 text-[13px] text-[var(--cb-muted)]">{vehicle.count ?? 0} {vehicle.count === 1 ? "vehicle" : "vehicles"} × {formatINR(rate.rate ?? 0)}{units} = {formatINR(line.total)}</p>
                  {rate.by === "km" && !line.units && <p className="mt-1 text-[13px] font-medium text-[var(--cb-down)]">Type the total kilometres above, or the least charged a day, or this counts as ₹0.</p>}
                </div>
              );
            })}
          </div>
          <div className="mt-4 grid grid-cols-2 gap-4 lg:grid-cols-4">
            <NumberField label="Extra km you expect" optional value={costs.extraKm} onChange={(extraKm) => update({ extraKm })} />
            <NumberField money label="Rate for each extra km" optional value={costs.extraKmRate} onChange={(extraKmRate) => update({ extraKmRate })} />
            <NumberField money label="Driver bata, one day" optional value={costs.bata} onChange={(bata) => update({ bata })} />
            <p className="self-end pb-2.5 text-[13px] text-[var(--cb-muted)]">× {days} × {result.count} {result.count === 1 ? "driver" : "drivers"} = {formatINR(result.bata)}</p>
            {(Object.keys(TRIP_COSTS) as (keyof typeof TRIP_COSTS)[]).map((key) => <NumberField key={key} money label={`${TRIP_COSTS[key]}, total`} optional value={costs.trip[key]} onChange={(value) => setCosts((c) => ({ ...c, trip: { ...c.trip, [key]: value } }))} />)}
          </div>
        </>
      )}
    </Pane>
  );
}

function Price(props: Props) {
  const { details, costs, set, setCosts, costsHidden } = props;
  const result = priceTransport(details, costs);
  return (
    <div className="space-y-5">
      {costsHidden ? <CostsHiddenNote belowCost={props.doc?.belowCost} /> : <Notice tone="plain" className="flex items-start gap-2.5"><Lock className="mt-0.5 size-4 shrink-0" /> <span>Costs, profit, the operator and the private note are never shown to the customer or the operator.</span></Notice>}

      <Pane title="Kilometres">
        <div className="mt-4 grid grid-cols-2 gap-4 sm:grid-cols-3">
          <NumberField label="Total km in the price" optional value={details.km} onChange={(km) => set({ km })} />
          <NumberField label="Daily km limit" optional value={details.kmPerDay} onChange={(kmPerDay) => set({ kmPerDay })} />
          <NumberField money label="Price of an extra km" optional value={details.extraKm} onChange={(extraKm) => set({ extraKm })} />
        </div>
      </Pane>

      {!costsHidden && <Costs {...props} result={result} />}

      <SellingPane costs={costs} setCosts={setCosts} result={result} costsHidden={costsHidden} show={details.showBreakdown} onShow={(showBreakdown) => set({ showBreakdown })} />
      <CoversPane names={CHARGES} covers={details.covers} later="As charged on the trip" onChange={(covers) => set((d) => ({ covers: covers(d.covers) }))} />
      <PaymentsPane payment={details.payment} onChange={(patch) => set((d) => ({ payment: { ...d.payment, ...patch } }))} />
      {!costsHidden && <SupplierPane name="Operator" costs={costs} setCosts={setCosts} />}
    </div>
  );
}

export const transportQuoteForm: DocumentForm<"transport"> = {
  kind: "transport",
  blank: (settings) => ({ details: blankTransportQuote(settings), costs: blankTransportQuoteCosts() }),
  reuse: ({ details, costs }, settings) => ({
    details: {
      ...details, clientId: "", guest: "", phone: "", whatsapp: "", email: "", enquiryRef: "", date: indiaDate(), validUntil: plusDays(indiaDate(), settings.validDays),
      // The number of days stays, so the price does too until new dates are chosen.
      startDate: "", endDate: "", days: details.startDate && details.endDate ? priceTransport(details, costs).days : details.days, payment: { ...details.payment, advanceDue: "", balanceDue: "" },
    },
    costs: { ...costs, note: "" },
  }),
  title: (details) => details.guest || tripName(details),
  steps: [
    { label: "Customer", render: (props) => <Customer {...props} /> },
    { label: "Trip", render: ({ details, set }) => <div className="space-y-5"><TripPane trip={details} set={set} /><SchedulePane trip={details} set={set} /></div> },
    { label: "Vehicle", render: (props) => <Vehicles {...props} /> },
    { label: "Price", render: (props) => <Price {...props} /> },
    { label: "Wording", render: (props) => <QuoteWording {...props} found={transportCover(props.details)} policies="Transport policies" /> },
  ],
  sending: {
    problems: ({ details, costs }, today) => transportQuoteProblems(details, costs, today),
    priceStep: 3,
    makePdf: makeTransportQuotationPdf,
    contact: (d) => ({ email: d.email, whatsapp: d.whatsapp || d.phone }),
    whatsapp: ({ details, costs }, { thvId, url }) => {
      const { price } = priceTransport(details, costs);
      return [
        `Hello ${details.guest},`, "", `Here is your transport quotation${tripName(details) ? ` for ${tripName(details)}` : ""} from Through Vacations.`, `THV ID: ${thvId}`, ...(price ? [`Total: ${formatINR(price)}`] : []),
        ...(url ? ["", "See it, ask a question or accept it here:", url] : []), "", [details.consultant.name, details.consultant.phone].filter(Boolean).join(", "),
      ].join("\n");
    },
    copies: [
      { label: "Operator's copy", about: "Asks for these vehicles. No prices, and no customer phone number.", make: ({ details }, settings, ids) => makeTransportVoucherPdf(transportSupplierContents({ quote: details }, "operator", settings, ids)) },
      { needs: "costs", label: "Internal copy", about: "Costs and profit, for your team only.", make: ({ details, costs }, settings, ids) => makeInternalPdf(transportQuoteInternal(details, costs, ids), { ...settings.company, name: COMPANY.brand, legalName: COMPANY.legalName, tagline: COMPANY.tagline }) },
    ],
    next: function MakeVoucher({ settings, save }) {
      const [busy, setBusy] = useState(false);
      const { open, notice } = useMakeVoucher(transportVoucherForm, "transport-vouchers", settings);
      return (
        <Pane title="Transport voucher">
          <p className="mt-1 text-sm text-[var(--cb-muted)]">Make the customer&apos;s voucher from this quotation. You only add the vehicle number and driver, now or later.</p>
          {notice}
          <button
            type="button" disabled={busy} className="cb-btn mt-3"
            onClick={async () => { setBusy(true); const doc = await save(); if (doc) open(voucherFromTransportQuote(doc.details, doc.costs, doc, settings), doc.id); setBusy(false); }}
          >
            {busy ? <Loader2 className="size-4 animate-spin" /> : <FileCheck2 className="size-4" />} Make transport voucher
          </button>
        </Pane>
      );
    },
  },
};
