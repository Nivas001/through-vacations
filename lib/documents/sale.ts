import { amountOf } from "./hotel";
import type { Amount } from "./tour";

/** How a cost becomes a price. Shared by the kinds that can show a discount and tax to the customer. */
export type SaleCosts = {
  /** The supplier's one price for everything, in place of the lines. */
  lump: number | null;
  service: number | null; markup: Amount; discount: Amount; tax: Amount; /** A selling price typed by hand. */ final: number | null; supplier: string; supplierContact: string; note: string;
};
export const blankSale = (): SaleCosts => ({
  lump: null, service: null, markup: { kind: "%", value: null }, discount: { kind: "₹", value: null }, tax: { kind: "%", value: null }, final: null, supplier: "", supplierContact: "", note: "",
});

export type OnePayment = { advance: Amount; advanceDue: string; balanceDue: string };

/** Whole rupees. Each line a customer may see is rounded by itself, so the lines always add up to the total. */
export function sell(cost: number, costs: SaleCosts, payment: Pick<OnePayment, "advance">) {
  const supplier = Math.round(costs.lump ?? cost);
  const before = Math.round(supplier + (costs.service ?? 0) + amountOf(costs.markup, supplier));
  const discount = Math.min(before, Math.round(amountOf(costs.discount, before)));
  const tax = Math.round(amountOf(costs.tax, before - discount));
  const worked = before - discount + tax;
  const price = costs.final ?? worked;
  // Tax is collected for the government, so it is never profit.
  const earned = price - (costs.final === null ? tax : 0);
  const advance = Math.min(price, Math.max(0, Math.round(amountOf(payment.advance, price))));
  return { supplier, before, discount, tax, worked, price, profit: earned - supplier, belowCost: price > 0 && earned < supplier, advance, balance: price - advance };
}
export type Sold = ReturnType<typeof sell>;

/** The discount and tax on their own lines, when the team shows them. A typed price has none. */
export const breakdownOf = ({ price, before, discount, tax }: Sold, costs: SaleCosts, show: boolean, label: string) => (price && show && costs.final === null && (discount || tax) ? [
  { label, amount: before }, ...(discount ? [{ label: "Discount", amount: -discount }] : []), ...(tax ? [{ label: "Tax", amount: tax }] : []),
] : []);
export const paymentsOf = ({ price, advance, balance }: Sold, payment: OnePayment) => (price ? [
  { label: "Advance to book", amount: advance, due: payment.advanceDue || undefined }, { label: "Balance", amount: balance, due: payment.balanceDue || undefined },
].filter((p) => p.amount > 0) : []);

/**
 * The same price for someone who may not see costs. A discount and tax are printed for the customer, so they stay as
 * plain amounts. What is before them hides cost and markup together.
 */
export const hiddenSale = ({ price, before, discount, tax }: Sold, costs: SaleCosts): SaleCosts => (costs.final !== null
  ? { ...blankSale(), final: price || null }
  : { ...blankSale(), service: before || null, discount: { kind: "₹", value: discount || null }, tax: { kind: "₹", value: tax || null } });

/** Something that can be part of the price or charged separately. `rate` is how an extra is worded, for example "₹500 a day". */
export type ChargeTerm = { is: "" | "included" | "extra"; rate: string };
export type Covers<K extends string> = Record<K, ChargeTerm>;
export const blankCovers = <K extends string>(names: Record<K, string>) => Object.fromEntries(Object.keys(names).map((key) => [key, { is: "", rate: "" }])) as Covers<K>;
export function coversOf<K extends string>(names: Record<K, string>, covers: Covers<K>, later: string) {
  const all = (Object.keys(names) as K[]).map((key) => ({ label: names[key], ...covers[key] }));
  return { included: all.filter((c) => c.is === "included").map((c) => c.label), extras: all.filter((c) => c.is === "extra").map((c) => ({ label: c.label, rate: c.rate.trim() || later })) };
}
