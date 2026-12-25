import type { HotelQuotation, TourQuotation } from "./contents";
import type { DocumentKind } from "./kinds";

/** Quotations have a customer page. Vouchers are shown at the hotel, and have none. */
export type QuotationKind = Exclude<DocumentKind, "hotel-voucher">;
export type Quotation = { kind: "tour"; contents: TourQuotation } | { kind: "hotel"; contents: HotelQuotation };
export const isQuotation = (kind: DocumentKind): kind is QuotationKind => kind !== "hotel-voucher";

export type Offer = { name: string; price?: number; payments: { label: string; amount: number; due?: string }[] };

/** What the customer can say yes to: a tour's hotel options, or the one hotel. An offer keeps its place in the list, which is how it is named later. */
export function offersOf(q: Quotation): Offer[] {
  if (q.kind === "tour") return q.contents.options.map(({ name, price, payments }) => ({ name, price, payments: payments ?? [] }));
  return [{ name: q.contents.hotel.name, price: q.contents.price, payments: q.contents.payments }];
}

/** Where a customer's page stands. Only "open" can be accepted. */
export type PageState = "open" | "accepted" | "booked" | "changing" | "expired" | "closed";
export type Acceptance = { version: number; name: string; option: number; optionName: string; price: number; at: string };
export type SharedQuotation = Quotation & { version: number; state: PageState; accepted: Acceptance | null };
