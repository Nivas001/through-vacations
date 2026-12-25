"use client";

import { Lock } from "lucide-react";
import { priceOption } from "@/lib/documents/pricing";
import { blankOptionCosts, blankStayCosts, SHARED_COSTS, type OptionCosts, type StayCosts, type TourOption } from "@/lib/documents/tour";
import { formatINR } from "@/lib/site";
import { Notice, Pane } from "../../travel/booking/parts";
import { AmountField, AreaField, Check, NumberField, TextField } from "../fields";
import { CostsHiddenNote } from "../hidden-costs";
import type { StepProps } from "./parts";

const STAY_LINES: [keyof StayCosts, string][] = [["extraBed", "Extra bed"], ["childWithoutBed", "Child without bed"], ["meals", "Meals"], ["guests", "Extra guests"], ["taxes", "Hotel taxes"], ["other", "Other"]];

export function PriceStep(props: StepProps) {
  const { tour, costs, set, setCosts, costsHidden } = props;
  const setPayment = (patch: Partial<typeof tour.payment>) => set((t) => ({ payment: { ...t.payment, ...patch } }));
  return (
    <div className="space-y-5">
      {costsHidden ? <CostsHiddenNote belowCost={props.doc?.belowCost} /> : <Notice tone="plain" className="flex items-start gap-2.5"><Lock className="mt-0.5 size-4 shrink-0" /> <span>Costs, profit and the private note are never shown to the customer. They see only each option&apos;s final price and the payments.</span></Notice>}

      {!costsHidden && <Pane title="Costs for the whole trip">
        <p className="mt-1 text-sm text-[var(--cb-muted)]">These are added to every hotel option.</p>
        <div className="mt-4 grid grid-cols-2 gap-4 lg:grid-cols-4">
          {(Object.keys(SHARED_COSTS) as (keyof typeof SHARED_COSTS)[]).map((key) => (
            <NumberField key={key} money label={SHARED_COSTS[key]} value={costs.shared[key]} onChange={(value) => setCosts((c) => ({ ...c, shared: { ...c.shared, [key]: value } }))} />
          ))}
        </div>
      </Pane>}

      {tour.options.map((option) => (costsHidden ? <SellingPrice key={option.id} {...props} option={option} /> : <OptionPrice key={option.id} {...props} option={option} />))}
      {tour.options.length === 0 && <Notice tone="warn">Add a hotel option in the Hotels step to set a price.</Notice>}

      <Pane title="Payments">
        <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <AmountField label="Advance" value={tour.payment.advance} onChange={(advance) => setPayment({ advance })} />
          <TextField label="Advance due" optional type="date" value={tour.payment.advanceDue} onChange={(advanceDue) => setPayment({ advanceDue })} />
          <NumberField money label="Second payment" optional value={tour.payment.second} onChange={(second) => setPayment({ second })} />
          <TextField label="Second payment due" optional type="date" value={tour.payment.secondDue} onChange={(secondDue) => setPayment({ secondDue })} />
          <TextField label="Balance due" optional type="date" value={tour.payment.balanceDue} onChange={(balanceDue) => setPayment({ balanceDue })} />
        </div>
        <div className="mt-3"><Check on={tour.payment.perPerson} onChange={(perPerson) => setPayment({ perPerson })}>Also show the price per person (adults and children, not infants)</Check></div>
      </Pane>

      {!costsHidden && <Pane title="Private note">
        <AreaField label="Only people who can see costs can read this" className="mt-3" rows={4} maxLength={6000} value={costs.note} onChange={(note) => setCosts((c) => ({ ...c, note }))} />
      </Pane>}
    </div>
  );
}

/** For someone who may not see costs: just what the customer pays. */
function SellingPrice({ tour, costs, setCosts, option }: StepProps & { option: TourOption }) {
  const result = priceOption(tour, costs, option);
  return (
    <Pane title={option.name}>
      <NumberField money label="Price for the customer" className="mt-3 sm:w-64" value={result.price || null} onChange={(final) => setCosts((c) => ({ ...c, options: { ...c.options, [option.id]: { ...blankOptionCosts(), final } } }))} />
      <dl className="mt-4 grid grid-cols-2 gap-x-6 gap-y-3 rounded-2xl bg-[var(--cb-well)] p-4 text-sm sm:grid-cols-4">
        {([["Per person", result.perPerson], ["Advance", result.advance], ...(result.second ? [["Second payment", result.second] as const] : []), ["Balance", result.balance]] as const).map(([label, value]) => (
          <div key={label}><dt className="text-[13px] text-[var(--cb-muted)]">{label}</dt><dd className="font-bold tabular-nums">{formatINR(value)}</dd></div>
        ))}
      </dl>
    </Pane>
  );
}

function OptionPrice({ tour, costs, setCosts, option }: StepProps & { option: TourOption }) {
  const own = costs.options[option.id] ?? blankOptionCosts();
  const result = priceOption(tour, costs, option);
  const update = (patch: Partial<OptionCosts>) => setCosts((c) => ({ ...c, options: { ...c.options, [option.id]: { ...(c.options[option.id] ?? blankOptionCosts()), ...patch } } }));
  const lump = own.lump !== null;
  return (
    <Pane title={option.name} aside={<strong className="font-display text-xl tabular-nums">{result.price ? formatINR(result.price) : "No price yet"}</strong>}>
      <div className="mt-3"><Check on={lump} onChange={(on) => update({ lump: on ? 0 : null })}>The supplier gave one price for everything</Check></div>
      {lump ? (
        <NumberField money label="Supplier's price for everything" className="mt-2 sm:w-64" value={own.lump || null} onChange={(value) => update({ lump: value ?? 0 })} />
      ) : (
        <div className="mt-2 space-y-4">
          {option.stays.map((stay, i) => {
            const line = own.stays[stay.id] ?? blankStayCosts();
            const setLine = (patch: Partial<StayCosts>) => update({ stays: { ...own.stays, [stay.id]: { ...line, ...patch } } });
            const worked = result.stays[i];
            return (
              <div key={stay.id} role="group" aria-label={`Costs for ${stay.hotel || `hotel ${i + 1}`}`} className="rounded-2xl border border-[var(--cb-line)] p-4">
                <div className="flex flex-wrap items-baseline justify-between gap-2">
                  <h3 className="text-sm font-bold">{stay.hotel || `Hotel ${i + 1}`}</h3>
                  <span className="text-sm tabular-nums">{formatINR(worked.total)}</span>
                </div>
                <div className="mt-3 grid grid-cols-2 gap-4 lg:grid-cols-4">
                  <NumberField money label="Room rate for one night" value={line.rate} onChange={(rate) => setLine({ rate })} />
                  <p className="self-end pb-2.5 text-[13px] text-[var(--cb-muted)]">× {stay.rooms ?? 0} {stay.rooms === 1 ? "room" : "rooms"} × {worked.nights} {worked.nights === 1 ? "night" : "nights"} = {formatINR(worked.rooms)}</p>
                  {STAY_LINES.map(([key, label]) => <NumberField key={key} money label={`${label}, total`} value={line[key]} onChange={(value) => setLine({ [key]: value })} />)}
                </div>
                {line.rate !== null && (!stay.rooms || !worked.nights) && <p className="mt-2 text-[13px] font-medium text-[var(--cb-down)]">Set the rooms and nights in the Hotels step, or this rate counts as ₹0.</p>}
              </div>
            );
          })}
        </div>
      )}

      <div className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <NumberField money label="Service charge" optional value={own.service} onChange={(service) => update({ service })} />
        <AmountField label="Markup" value={own.markup} onChange={(markup) => update({ markup })} />
        <AmountField label="Discount" value={own.discount} onChange={(discount) => update({ discount })} />
        <NumberField money label="Type the final price" optional placeholder={result.worked ? result.worked.toLocaleString("en-IN") : ""} value={own.final} onChange={(final) => update({ final })} />
      </div>

      <dl className="mt-5 grid grid-cols-2 gap-x-6 gap-y-3 rounded-2xl bg-[var(--cb-well)] p-4 text-sm sm:grid-cols-4">
        {([["Your cost", result.supplier], ["Profit", result.profit], ["Final price", result.price], ["Per person", result.perPerson], ["Advance", result.advance], ...(result.second ? [["Second payment", result.second] as const] : []), ["Balance", result.balance]] as const).map(([label, value]) => (
          <div key={label}><dt className="text-[13px] text-[var(--cb-muted)]">{label}</dt><dd className="font-bold tabular-nums">{value < 0 ? `−${formatINR(-value)}` : formatINR(value)}</dd></div>
        ))}
      </dl>
      {own.final !== null && own.final !== result.worked && result.worked > 0 && <p className="mt-2 text-[13px] text-[var(--cb-muted)]">You typed this price. The sum above comes to {formatINR(result.worked)}.</p>}
      {result.belowCost && <Notice tone="bad" className="mt-3"><span role="alert">This price is {formatINR(-result.profit)} below your cost.</span></Notice>}
    </Pane>
  );
}
