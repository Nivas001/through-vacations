"use client";

import { Lock } from "lucide-react";
import { SUPPLIER_PAYMENTS, type HotelVoucherCosts } from "@/lib/documents/hotel";
import { formatINR } from "@/lib/site";
import { Notice, Pane } from "../travel/booking/parts";
import { AreaField, NumberField, SelectField, TextField } from "./fields";

/** Money for a voucher. Costs are left out for anyone who may not see them. */
export function VoucherMoney({ costs, setCosts, costsHidden, other = "hotel" }: { costs: HotelVoucherCosts; setCosts: (change: (costs: HotelVoucherCosts) => HotelVoucherCosts) => void; costsHidden: boolean; /** Who provides it. */ other?: string }) {
  const update = (patch: Partial<HotelVoucherCosts>) => setCosts((c) => ({ ...c, ...patch }));
  const profit = costs.price !== null && costs.cost !== null ? costs.price - costs.cost : null;
  return (
    <div className="space-y-5">
      <Notice tone="plain" className="flex items-start gap-2.5"><Lock className="mt-0.5 size-4 shrink-0" /> <span>Nothing on this step is printed on the customer&apos;s voucher or the {other}&apos;s copy.{costsHidden && ` What the ${other} charges is hidden from you.`}</span></Notice>
      <Pane title="Money">
        <div className="mt-4 grid gap-4 sm:grid-cols-3">
          {!costsHidden && <NumberField money label="Supplier cost" value={costs.cost} onChange={(cost) => update({ cost })} />}
          <NumberField money label="Customer's price" value={costs.price} onChange={(price) => update({ price })} />
          <NumberField money label="Paid by the customer" value={costs.paid} onChange={(paid) => update({ paid })} />
        </div>
        <dl className="mt-4 grid grid-cols-2 gap-4 rounded-2xl bg-[var(--cb-well)] p-4 text-sm">
          {!costsHidden && <div><dt className="text-[13px] text-[var(--cb-muted)]">Profit</dt><dd className="font-bold tabular-nums">{profit === null ? "Add both prices" : profit < 0 ? `−${formatINR(-profit)}` : formatINR(profit)}</dd></div>}
          <div><dt className="text-[13px] text-[var(--cb-muted)]">Customer still owes</dt><dd className="font-bold tabular-nums">{costs.price === null ? "Add the price" : formatINR(Math.max(0, costs.price - (costs.paid ?? 0)))}</dd></div>
        </dl>
      </Pane>
      {!costsHidden && <Pane title="Supplier">
        <div className="mt-4 grid gap-4 sm:grid-cols-3">
          <TextField label="Supplier" optional value={costs.supplier} maxLength={200} onChange={(supplier) => update({ supplier })} />
          <TextField label="Supplier contact" optional value={costs.supplierContact} maxLength={200} onChange={(supplierContact) => update({ supplierContact })} />
          <SelectField label="Payment to supplier" value={costs.supplierPayment} blank="Not noted" choices={SUPPLIER_PAYMENTS} onChange={(supplierPayment) => update({ supplierPayment: supplierPayment as HotelVoucherCosts["supplierPayment"] })} />
          <AreaField label="Private note" optional className="sm:col-span-3" maxLength={6000} value={costs.note} onChange={(note) => update({ note })} />
        </div>
      </Pane>}
    </div>
  );
}
