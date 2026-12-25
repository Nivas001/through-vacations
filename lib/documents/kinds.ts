/** Every kind of document, with its web address and the words used for it. The kind is also the name of its number series. */
export const KINDS = ["tour", "hotel", "transport", "activity", "flight", "train", "hotel-voucher", "transport-voucher", "activity-voucher", "ticket-voucher"] as const;
export type DocumentKind = (typeof KINDS)[number];

/** What people call it. A booked flight or train is a ticket, but works like every voucher. */
export type Noun = "quotation" | "voucher" | "ticket";
export const KIND_INFO: Record<DocumentKind, { resource: string; noun: Noun; name: string }> = {
  tour: { resource: "tours", noun: "quotation", name: "Tour quotation" },
  hotel: { resource: "hotel-quotes", noun: "quotation", name: "Hotel quotation" },
  transport: { resource: "transport-quotes", noun: "quotation", name: "Transport quotation" },
  activity: { resource: "activity-quotes", noun: "quotation", name: "Activity quotation" },
  flight: { resource: "flight-quotes", noun: "quotation", name: "Flight quotation" },
  train: { resource: "train-quotes", noun: "quotation", name: "Train quotation" },
  "hotel-voucher": { resource: "hotel-vouchers", noun: "voucher", name: "Hotel voucher" },
  "transport-voucher": { resource: "transport-vouchers", noun: "voucher", name: "Transport voucher" },
  "activity-voucher": { resource: "activity-vouchers", noun: "voucher", name: "Activity voucher" },
  "ticket-voucher": { resource: "ticket-vouchers", noun: "ticket", name: "Ticket confirmation" },
};
export const kindOf = (resource: string): DocumentKind | undefined => KINDS.find((kind) => KIND_INFO[kind].resource === resource);
