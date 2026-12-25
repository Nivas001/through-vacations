import { coverFor, type Cover } from "./cover";
import type { ActivityQuotation, HotelQuotation, TicketQuotation, TourQuotation, TransportQuotation } from "./contents";
import { KIND_INFO, type DocumentKind } from "./kinds";

/** Quotations have a customer page. Vouchers are shown on the trip, and have none. */
export type QuotationKind = Exclude<DocumentKind, `${string}-voucher`>;
export type Quotation = { kind: "tour"; contents: TourQuotation } | { kind: "hotel"; contents: HotelQuotation } | { kind: "transport"; contents: TransportQuotation } | { kind: "activity"; contents: ActivityQuotation } | { kind: "flight"; contents: TicketQuotation } | { kind: "train"; contents: TicketQuotation };
export const isQuotation = (kind: DocumentKind): kind is QuotationKind => KIND_INFO[kind].noun === "quotation";

export type Offer = { name: string; price?: number; payments: { label: string; amount: number; due?: string }[] };

/** What the customer can say yes to: a tour's hotel options, or the one price for anything else. An offer keeps its place in the list, which is how it is named later. */
export function offersOf(q: Quotation): Offer[] {
  if (q.kind === "tour") return q.contents.options.map(({ name, price, payments }) => ({ name, price, payments: payments ?? [] }));
  return [{ name: titleOf(q), price: q.contents.price, payments: q.contents.payments }];
}

export const titleOf = (q: Quotation): string => (q.kind === "hotel" ? q.contents.hotel.name : q.kind === "transport" ? q.contents.trip.name : q.contents.title);

/** The photo on the first page. Quotations sent before covers existed have none, and get one from their places. */
export function coverOf(q: Quotation): Cover {
  if (q.contents.cover) return q.contents.cover;
  if (q.kind === "tour") return coverFor(q.contents.title, q.contents.destination);
  if (q.kind === "flight" || q.kind === "train") return coverFor(q.contents.title);
  if (q.kind === "activity") return coverFor(q.contents.destination, q.contents.title, ...q.contents.activities.map((a) => a.location));
  if (q.kind === "hotel") return coverFor(q.contents.hotel.city, q.contents.hotel.name);
  const { name, drop, via, pickup } = q.contents.trip;
  return coverFor(name, drop, ...via, pickup);
}

/** Where a customer's page stands. Only "open" can be accepted. */
export type PageState = "open" | "accepted" | "booked" | "changing" | "expired" | "closed";
export type Acceptance = { version: number; name: string; option: number; optionName: string; price: number; at: string };
export type SharedQuotation = Quotation & { version: number; state: PageState; accepted: Acceptance | null };
