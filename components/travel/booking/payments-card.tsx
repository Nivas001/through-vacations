"use client";

import type { RefObject } from "react";
import { FileText, Send, Trash2 } from "lucide-react";
import { Input } from "@/components/ui/input";
import { formatINR } from "@/lib/site";
import { holdEnded, parseRupees, paymentSummary } from "@/lib/travel/booking";
import { formatDay } from "@/lib/travel/dates";
import type { RequestPayment, TravelRequest } from "@/lib/travel/types";
import type { PaymentMethod } from "@/lib/types";
import { cn } from "@/lib/utils";
import { useCan } from "../team/access";
import { suggestedNote, type PaymentDraft } from "./draft";
import { FIELD, Field, FOCUS, Notice, Pane, SELECT } from "./parts";

export const PAYMENT_METHODS: Record<PaymentMethod, string> = { upi: "UPI", bank: "Bank transfer", cash: "Cash", card: "Card" };

export function PaymentsCard({ trip, price, payment, confirmToo, busy, saving, amountRef, priceRef, onPrice, onSavePrice, onPayment, onConfirmToo, onRecord, onDelete, onEmailInvoice }: {
  trip: TravelRequest;
  /** What is typed in the price field, or null while the saved price is shown. */
  price: string | null;
  payment: PaymentDraft;
  confirmToo: boolean;
  busy: boolean;
  saving: "" | "price" | "payment";
  amountRef: RefObject<HTMLInputElement | null>;
  priceRef: RefObject<HTMLInputElement | null>;
  onPrice: (value: string | null) => void;
  onSavePrice: () => void;
  onPayment: (patch: Partial<PaymentDraft>) => void;
  onConfirmToo: (value: boolean) => void;
  onRecord: () => void;
  onDelete: (payment: RequestPayment) => void;
  onEmailInvoice: () => void;
}) {
  const can = useCan();
  const { paid, agreed, total, balance, paidInFull, overpaid } = paymentSummary(trip);
  const settled = paidInFull && Boolean(total);
  const estimate = trip.kind === "booking" ? trip.row.estimate : null;
  const amount = parseRupees(payment.amount);
  const canConfirm = trip.kind === "booking" && ["held", "new", "contacted"].includes(trip.row.status) && !holdEnded(trip);
  const email = trip.kind === "booking" ? trip.row.lead.email : trip.row.email;
  const shares = !balance ? [] : [
    { label: paid > 0 ? "All that is left" : "Full price", value: balance },
    { label: "Half", value: Math.round((total ?? 0) / 2) },
    { label: "A quarter", value: Math.round((total ?? 0) / 4) },
  ].filter((s, i) => s.value > 0 && (i === 0 || s.value < balance));
  const payments = [...(trip.payments ?? [])].reverse();

  return (
    <Pane title="Payments">
      <dl className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3">
        <div className="rounded-2xl bg-[var(--cb-well)] px-4 py-3 max-sm:order-2">
          <dt className="text-[13px] text-[var(--cb-muted)]">{agreed === null && total !== null ? "Estimate from website" : "Agreed price"}</dt>
          <dd className="mt-0.5 text-lg font-bold">{total === null ? "Not set" : formatINR(total)}</dd>
          {price === null && <button type="button" disabled={busy} onClick={() => onPrice(agreed === null ? "" : String(agreed))} className={cn("-mx-1 rounded px-1 py-1 text-[13px] font-semibold underline underline-offset-2", FOCUS)}>{agreed === null ? "Set agreed price" : "Change price"}</button>}
        </div>
        <div className="rounded-2xl bg-[var(--cb-well)] px-4 py-3 max-sm:order-3">
          <dt className="text-[13px] text-[var(--cb-muted)]">Received</dt>
          <dd className="mt-0.5 text-lg font-bold">{formatINR(paid)}</dd>
        </div>
        <div className={cn("rounded-2xl px-4 py-3 max-sm:order-1 max-sm:col-span-2", settled ? "bg-[var(--cb-up-soft)]" : balance ? "bg-[var(--cb-warn-soft)]" : "bg-[var(--cb-well)]")}>
          <dt className="text-[13px] text-[var(--cb-muted)]">Still to pay</dt>
          <dd className={cn("mt-0.5 font-bold", balance === null ? "text-lg" : "text-2xl")}>{balance === null ? "Set a price first" : settled ? "Nothing" : formatINR(balance)}</dd>
        </div>
      </dl>

      {price !== null && (
        <form className="mt-3 rounded-2xl bg-[var(--cb-well)] p-4" onSubmit={(e) => { e.preventDefault(); onSavePrice(); }}>
          <Field label="Agreed price for the whole trip (₹)" error={price.trim() && parseRupees(price) === null ? "Use whole rupees, such as 45,000." : undefined}>
            <Input ref={priceRef} autoFocus inputMode="numeric" value={price} onChange={(e) => onPrice(e.target.value)} placeholder={`e.g. ${estimate || 45000}`} className={cn(FIELD, "max-w-60")} />
          </Field>
          <p className="mt-1.5 text-[13px] text-[var(--cb-muted)]">{trip.hasAccount === false ? "This price goes on their invoice." : "The customer sees this price in their account."}{estimate ? ` Leave it empty to use the website estimate of ${formatINR(estimate)}.` : ""}</p>
          <div className="mt-3 flex flex-wrap gap-2">
            <button type="submit" disabled={busy} className="cb-btn cb-btn-ink disabled:opacity-60">{saving === "price" ? "Saving…" : "Save price"}</button>
            <button type="button" disabled={busy} onClick={() => onPrice(null)} className="cb-btn">Do not change</button>
          </div>
        </form>
      )}

      {trip.row.status === "paid" && !settled && total !== null && (
        <Notice tone="warn" className="mt-4">This is marked as paid, but {formatINR(balance ?? 0)} is not recorded. Record it below so the customer can open their paid invoice.</Notice>
      )}

      {settled ? (
        <Notice tone="good" className="mt-4">
          <p className="font-semibold">Paid in full</p>
          <p className="mt-0.5">{trip.hasAccount === false ? "This customer has no account, so email or print the invoice for them." : "The customer can open the paid invoice in their account."} To record another payment, raise the price first.</p>
          {overpaid > 0 && <p className="mt-1 font-semibold text-[var(--cb-down)]">{formatINR(overpaid)} more than the price is recorded. Check the payments below for one entered twice.</p>}
          <div className="mt-3 flex flex-wrap gap-2">
            <a href={`/admin/invoice/${encodeURIComponent(trip.row.reference)}`} target="_blank" rel="noreferrer" className="cb-btn"><FileText className="size-4" /> Open invoice</a>
            <button type="button" onClick={onEmailInvoice} disabled={busy || !email} className="cb-btn disabled:opacity-60"><Send className="size-4" /> {email ? "Email the invoice" : "No email address"}</button>
          </div>
        </Notice>
      ) : (
        <form className="mt-5 border-t border-[var(--cb-line)] pt-5" onSubmit={(e) => { e.preventDefault(); onRecord(); }}>
          <h3 className="text-base font-bold">Record a payment</h3>
          <div className="mt-3 grid gap-3 sm:grid-cols-3">
            <Field label="Amount received (₹)">
              <Input ref={amountRef} inputMode="numeric" value={payment.amount} onChange={(e) => onPayment({ amount: e.target.value })} placeholder="e.g. 5000" className={FIELD} />
            </Field>
            <Field label="Paid by">
              <select value={payment.method} onChange={(e) => onPayment({ method: e.target.value as PaymentMethod })} className={SELECT}>
                {Object.entries(PAYMENT_METHODS).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
              </select>
            </Field>
            <Field label="Note for the customer">
              <Input maxLength={300} value={payment.note ?? suggestedNote(amount, paid, balance)} onChange={(e) => onPayment({ note: e.target.value })} className={FIELD} />
            </Field>
          </div>
          {shares.length > 0 && (
            <div className="mt-3 flex flex-wrap gap-2">
              {shares.map((s) => <button key={s.label} type="button" onClick={() => onPayment({ amount: String(s.value) })} className="cb-btn cb-btn-sm">{s.label}: {formatINR(s.value)}</button>)}
            </div>
          )}
          {canConfirm && (
            <label className="mt-4 flex cursor-pointer items-start gap-2.5 text-sm font-medium">
              <input type="checkbox" checked={confirmToo} onChange={(e) => onConfirmToo(e.target.checked)} className="mt-0.5 size-4 accent-[var(--cb-text)]" />
              <span>{trip.departureId ? "Also confirm the booking and keep the seats" : "Also change the status to Confirmed"}
                {!confirmToo && trip.row.status === "held" && <span className="mt-0.5 block font-normal text-[var(--cb-warn)]">The seats still go back on sale when their time runs out, even with this payment.</span>}
              </span>
            </label>
          )}
          <button type="submit" disabled={busy} className="cb-btn cb-btn-ink mt-4 disabled:opacity-60">{saving === "payment" ? "Saving…" : amount ? `Record ${formatINR(amount)}` : "Record payment"}</button>
          <p className="mt-2 text-[13px] text-[var(--cb-muted)]">Saved at once{trip.hasAccount === false ? "" : " and shown in the customer's account"}. No email is sent.</p>
        </form>
      )}

      <div className="mt-5 border-t border-[var(--cb-line)] pt-5">
        <h3 className="text-base font-bold">Payments received</h3>
        {payments.length === 0 ? <p className="mt-1 text-sm text-[var(--cb-muted)]">None yet.</p> : (
          <ul className="mt-2 divide-y divide-[var(--cb-line)]">
            {payments.map((p) => (
              <li key={p.id} className="flex items-center justify-between gap-3 py-3">
                <div className="min-w-0">
                  <p className="text-sm"><strong className="text-base font-bold">{formatINR(p.amount)}</strong> <span className="text-[var(--cb-muted)]">by</span> {PAYMENT_METHODS[p.method] ?? p.method}</p>
                  <p className="text-[13px] break-words text-[var(--cb-muted)]">{[formatDay(p.createdAt), p.note, p.recordedBy && `Recorded by ${p.recordedBy}`].filter(Boolean).join(" · ")}</p>
                </div>
                {can("delete") && <button type="button" disabled={busy} onClick={() => onDelete(p)} aria-label={`Delete the payment of ${formatINR(p.amount)}`} className={cn("grid size-10 shrink-0 place-items-center rounded-full text-[var(--cb-muted)] hover:bg-[var(--cb-down-soft)] hover:text-[var(--cb-down)] disabled:opacity-50", FOCUS)}><Trash2 className="size-[18px]" /></button>}
              </li>
            ))}
          </ul>
        )}
      </div>
    </Pane>
  );
}
