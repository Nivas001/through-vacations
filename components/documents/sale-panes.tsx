"use client";

import { blankSale, type ChargeTerm, type Covers, type OnePayment, type SaleCosts, type Sold } from "@/lib/documents/sale";
import { formatINR } from "@/lib/site";
import { Notice, Pane } from "../travel/booking/parts";
import { AmountField, AreaField, Check, NumberField, SelectField, TextField } from "./fields";

type SetSale = (change: <T extends SaleCosts>(costs: T) => T) => void;

/** From the cost to the price: markup, discount and tax, or one typed price. */
export function SellingPane({ costs, setCosts, result, costsHidden, show, onShow, more, ticket }: {
  costs: SaleCosts; setCosts: SetSale; result: Sold; costsHidden: boolean;
  /** Whether the customer sees the discount and tax on their own lines. */
  show: boolean; onShow: (show: boolean) => void; more?: React.ReactNode;
  /** For fares, where the charges have their own boxes and all of them can be shown to the customer. */
  ticket?: boolean;
}) {
  const update = (patch: Partial<SaleCosts>) => setCosts((c) => ({ ...c, ...patch }));
  const typed = costs.final !== null;
  return (
    <Pane title="Selling price" aside={<strong className="font-display text-xl tabular-nums">{result.price ? formatINR(result.price) : "No price yet"}</strong>}>
      {costsHidden ? (
        // Typing a price replaces the discount and tax it was made from.
        <NumberField money label="Price for the customer" className="mt-3 sm:w-64" value={result.price || null} onChange={(final) => update({ ...blankSale(), final })} />
      ) : (
        <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {!ticket && <NumberField money label="Service charge" optional value={costs.service} onChange={(service) => update({ service })} />}
          <AmountField label={ticket ? "Markup, inside the fare" : "Markup"} value={costs.markup} onChange={(markup) => update({ markup })} />
          <AmountField label="Discount" value={costs.discount} onChange={(discount) => update({ discount })} />
          {!ticket && <AmountField label="Tax, if it applies" value={costs.tax} onChange={(tax) => update({ tax })} />}
          <NumberField money label="Type the final price" optional placeholder={result.worked ? result.worked.toLocaleString("en-IN") : ""} value={costs.final} onChange={(final) => update({ final })} />
        </div>
      )}
      <dl className="mt-5 grid grid-cols-2 gap-x-6 gap-y-3 rounded-2xl bg-[var(--cb-well)] p-4 text-sm sm:grid-cols-4">
        {([
          ...(costsHidden ? [] : [["Your cost", result.supplier], ["Profit", result.profit]] as const), ...(result.discount && !typed ? [["Discount", result.discount] as const] : []), ...(result.tax && !typed ? [["Tax", result.tax] as const] : []),
          ["Final price", result.price], ["Advance", result.advance], ["Balance", result.balance],
        ] as const).map(([label, value]) => (
          <div key={label}><dt className="text-[13px] text-[var(--cb-muted)]">{label}</dt><dd className="font-bold tabular-nums">{value < 0 ? `−${formatINR(-value)}` : formatINR(value)}</dd></div>
        ))}
      </dl>
      {!costsHidden && typed && costs.final !== result.worked && result.worked > 0 && <p className="mt-2 text-[13px] text-[var(--cb-muted)]">You typed this price. The sum above comes to {formatINR(result.worked)}.</p>}
      {!costsHidden && result.belowCost && <Notice tone="bad" className="mt-3"><span role="alert">This price is {formatINR(-result.profit)} below your cost.</span></Notice>}
      <div className="mt-3 empty:hidden">
        {!typed && (ticket ? !costsHidden && result.price > 0 : Boolean(result.discount || result.tax)) && <Check on={show} onChange={onShow}>{ticket ? "Show the customer the fare and each charge on its own line" : "Show the customer the discount and tax on their own lines"}</Check>}
        {more}
      </div>
    </Pane>
  );
}

/** What is in the price and what is extra. */
export function CoversPane<K extends string>({ names, covers, later, onChange }: { names: Record<K, string>; covers: Covers<K>; /** Printed when no amount is typed. */ later: string; onChange: (change: (covers: Covers<K>) => Covers<K>) => void }) {
  const set = (key: K, patch: Partial<ChargeTerm>) => onChange((all) => ({ ...all, [key]: { ...all[key], ...patch } }));
  return (
    <Pane title="What the price covers">
      <p className="mt-1 text-sm text-[var(--cb-muted)]">Say what is in the price and what is extra, so there are no surprises later. “Not shown” is not printed.</p>
      <ul className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {(Object.keys(names) as K[]).map((key) => (
          <li key={key} className="space-y-2">
            <SelectField label={names[key]} value={covers[key].is} blank="Not shown" choices={[["included", "In the price"], ["extra", "Charged separately"]]} onChange={(value) => set(key, { is: value as ChargeTerm["is"] })} />
            {covers[key].is === "extra" && <TextField label={`How much for ${names[key].toLowerCase()}`} optional value={covers[key].rate} maxLength={120} placeholder={later} onChange={(rate) => set(key, { rate })} />}
          </li>
        ))}
      </ul>
    </Pane>
  );
}

export const PaymentsPane = ({ payment, onChange }: { payment: OnePayment; onChange: (patch: Partial<OnePayment>) => void }) => (
  <Pane title="Payments">
    <div className="mt-4 grid gap-4 sm:grid-cols-3">
      <AmountField label="Advance" value={payment.advance} onChange={(advance) => onChange({ advance })} />
      <TextField label="Advance due" optional type="date" value={payment.advanceDue} onChange={(advanceDue) => onChange({ advanceDue })} />
      <TextField label="Balance due" optional type="date" value={payment.balanceDue} onChange={(balanceDue) => onChange({ balanceDue })} />
    </div>
  </Pane>
);

export function SupplierPane({ name, costs, setCosts }: { /** What the supplier is called here, such as "Operator". */ name: string; costs: SaleCosts; setCosts: SetSale }) {
  const update = (patch: Partial<SaleCosts>) => setCosts((c) => ({ ...c, ...patch }));
  return (
    <Pane title={`${name} and private note`}>
      <div className="mt-4 grid gap-4 sm:grid-cols-2">
        <TextField label={name} optional value={costs.supplier} maxLength={200} onChange={(supplier) => update({ supplier })} />
        <TextField label={`${name} contact`} optional value={costs.supplierContact} maxLength={200} onChange={(supplierContact) => update({ supplierContact })} />
        <AreaField label="Only people who can see costs can read this" className="sm:col-span-2" maxLength={6000} value={costs.note} onChange={(note) => update({ note })} />
      </div>
    </Pane>
  );
}
