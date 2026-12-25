import type { TeamMember } from "@/lib/auth/permissions";
import { blankActivityQuoteCosts, blankActivityVoucherCosts, priceActivities, voucherFromActivityQuote } from "./activity";
import { blankHotelQuoteCosts, blankHotelVoucherCosts, priceHotel, voucherFromHotelQuote } from "./hotel";
import type { DocumentKind } from "./kinds";
import { priceOption } from "./pricing";
import type { Forms } from "./rules";
import type { SavedDocument } from "./store";
import { blankTransportQuoteCosts, blankTransportVoucherCosts, priceTransport, voucherFromTransportQuote } from "./transport";
import { hiddenSale } from "./sale";
import { blankTicketQuoteCosts, blankTicketVoucherCosts, hiddenFare, priceTicket, voucherFromTicketQuote, type TicketMode } from "./ticket";
import { blankCosts, blankOptionCosts, DEFAULT_SETTINGS, type Bank } from "./tour";

type Costs<K extends DocumentKind> = Forms[K]["costs"];

/**
 * What someone who may not see costs is given in their place: the selling prices, and nothing they were worked out
 * from. It starts from a blank form, so a cost added later is hidden until someone decides otherwise.
 */
const HIDE: { [K in DocumentKind]: (form: Forms[K]) => Costs<K> } = {
  tour: ({ details, costs }) => ({ ...blankCosts(), options: Object.fromEntries(details.options.map((o) => [o.id, { ...blankOptionCosts(), final: priceOption(details, costs, o).price || null }])) }),
  hotel: ({ details, costs }) => ({ ...blankHotelQuoteCosts(), final: priceHotel(details, costs).price || null }),
  transport: ({ details, costs }) => ({ ...blankTransportQuoteCosts(), ...hiddenSale(priceTransport(details, costs), costs) }),
  activity: ({ details, costs }) => ({ ...blankActivityQuoteCosts(), ...hiddenSale(priceActivities(details, costs), costs) }),
  flight: ({ details, costs }) => hiddenFare("flight", details, costs),
  train: ({ details, costs }) => hiddenFare("train", details, costs),
  "ticket-voucher": ({ costs }) => ({ ...blankTicketVoucherCosts(), price: costs.price, paid: costs.paid }),
  "activity-voucher": ({ costs }) => ({ ...blankActivityVoucherCosts(), price: costs.price, paid: costs.paid }),
  "transport-voucher": ({ costs }) => ({ ...blankTransportVoucherCosts(), price: costs.price, paid: costs.paid }),
  "hotel-voucher": ({ costs }) => ({ ...blankHotelVoucherCosts(), price: costs.price, paid: costs.paid }),
};

const keepTicket = (mode: TicketMode) => (details: Forms[TicketMode]["details"], sent: Costs<TicketMode>, kept: Costs<TicketMode> | null) => {
  const base = kept ?? blankTicketQuoteCosts();
  const { price } = priceTicket(mode, details, sent);
  return priceTicket(mode, details, base).price === price ? base : { ...base, final: price };
};

/**
 * Puts the hidden costs back when that person saves. The price is always the one they saw: when the kept costs no
 * longer come to it, for example because a room was added, it is kept as a typed price.
 */
const KEEP: { [K in DocumentKind]: (details: Forms[K]["details"], sent: Costs<K>, kept: Costs<K> | null) => Costs<K> } = {
  tour: (details, sent, kept) => {
    const base = kept ?? blankCosts();
    const options = { ...base.options };
    for (const option of details.options) {
      const { price } = priceOption(details, sent, option);
      if (priceOption(details, base, option).price !== price) options[option.id] = { ...(options[option.id] ?? blankOptionCosts()), final: price };
    }
    return { ...base, options };
  },
  hotel: (details, sent, kept) => {
    const base = kept ?? blankHotelQuoteCosts();
    const { price } = priceHotel(details, sent);
    return priceHotel(details, base).price === price ? base : { ...base, final: price };
  },
  transport: (details, sent, kept) => {
    const base = kept ?? blankTransportQuoteCosts();
    const { price } = priceTransport(details, sent);
    return priceTransport(details, base).price === price ? base : { ...base, final: price };
  },
  activity: (details, sent, kept) => {
    const base = kept ?? blankActivityQuoteCosts();
    const { price } = priceActivities(details, sent);
    return priceActivities(details, base).price === price ? base : { ...base, final: price };
  },
  flight: keepTicket("flight"),
  train: keepTicket("train"),
  "ticket-voucher": (_details, { price, paid }, kept) => ({ ...(kept ?? blankTicketVoucherCosts()), price, paid }),
  "activity-voucher": (_details, { price, paid }, kept) => ({ ...(kept ?? blankActivityVoucherCosts()), price, paid }),
  "transport-voucher": (_details, { price, paid }, kept) => ({ ...(kept ?? blankTransportVoucherCosts()), price, paid }),
  "hotel-voucher": (_details, { price, paid }, kept) => ({ ...(kept ?? blankHotelVoucherCosts()), price, paid }),
};

const belowCost = (doc: SavedDocument) => {
  if (doc.kind === "tour") { const d = doc as SavedDocument<"tour">; return d.details.options.some((o) => priceOption(d.details, d.costs, o).belowCost); }
  if (doc.kind === "hotel") { const d = doc as SavedDocument<"hotel">; return priceHotel(d.details, d.costs).belowCost; }
  if (doc.kind === "transport") { const d = doc as SavedDocument<"transport">; return priceTransport(d.details, d.costs).belowCost; }
  if (doc.kind === "activity") { const d = doc as SavedDocument<"activity">; return priceActivities(d.details, d.costs).belowCost; }
  if (doc.kind === "flight" || doc.kind === "train") { const d = doc as SavedDocument<TicketMode>; return priceTicket(d.kind, d.details, d.costs).belowCost; }
  return false;
};

/** A document as this person may see it. Everything the documents API sends goes through here. */
export function shownTo<K extends DocumentKind>(member: Pick<TeamMember, "can">, doc: SavedDocument<K> | null): SavedDocument<K> | null {
  if (!doc || member.can.includes("costs")) return doc;
  return { ...doc, costs: HIDE[doc.kind](doc as Forms[K]), costsHidden: true, belowCost: belowCost(doc) } as unknown as SavedDocument<K>;
}

/** The costs to store for a save by someone who could not see them. `from` is the document as it is now, or the one it was copied or made from. */
export function keepHiddenCosts<K extends DocumentKind>(kind: K, sent: Forms[K], current: SavedDocument<K> | null, from: SavedDocument | null): Costs<K> {
  let kept: Costs<K> | null = current?.costs ?? null;
  if (!kept && from?.kind === kind) kept = { ...from.costs, note: "" } as Costs<K>;
  if (!kept && kind === "hotel-voucher" && from?.kind === "hotel") {
    const quote = from as SavedDocument<"hotel">;
    kept = voucherFromHotelQuote(quote.details, quote.costs, quote, DEFAULT_SETTINGS).costs as Costs<K>;
  }
  if (!kept && kind === "transport-voucher" && from?.kind === "transport") {
    const quote = from as SavedDocument<"transport">;
    kept = voucherFromTransportQuote(quote.details, quote.costs, quote, DEFAULT_SETTINGS).costs as Costs<K>;
  }
  if (!kept && kind === "ticket-voucher" && (from?.kind === "flight" || from?.kind === "train")) {
    const quote = from as SavedDocument<TicketMode>;
    kept = voucherFromTicketQuote(quote.kind, quote.details, quote.costs, quote, DEFAULT_SETTINGS).costs as Costs<K>;
  }
  if (!kept && kind === "activity-voucher" && from?.kind === "activity") {
    const quote = from as SavedDocument<"activity">;
    const item = quote.details.activities.find((a) => a.id === (sent as Forms["activity-voucher"]).details.activity.id);
    kept = item ? voucherFromActivityQuote(quote.details, quote.costs, item, quote, DEFAULT_SETTINGS).costs as Costs<K> : null;
  }
  return KEEP[kind](sent.details, sent.costs, kept);
}

const ACCOUNT = ["holder", "bank", "account", "ifsc", "branch", "upi"] as const satisfies (keyof Bank)[];
/** Whether customers would pay to the same place. Whether the QR code shows is not part of that. */
export const sameAccount = (a: Bank, b: Bank) => ACCOUNT.every((key) => (a[key] ?? "").trim() === (b[key] ?? "").trim());
export const isBlankAccount = (bank: Bank) => ACCOUNT.every((key) => !(bank[key] ?? "").trim());
