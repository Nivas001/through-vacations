/** Every kind of document, with its web address and the words used for it. The kind is also the name of its number series. */
export const KINDS = ["tour", "hotel", "transport", "hotel-voucher", "transport-voucher"] as const;
export type DocumentKind = (typeof KINDS)[number];

export const KIND_INFO: Record<DocumentKind, { resource: string; noun: "quotation" | "voucher"; name: string }> = {
  tour: { resource: "tours", noun: "quotation", name: "Tour quotation" },
  hotel: { resource: "hotel-quotes", noun: "quotation", name: "Hotel quotation" },
  transport: { resource: "transport-quotes", noun: "quotation", name: "Transport quotation" },
  "hotel-voucher": { resource: "hotel-vouchers", noun: "voucher", name: "Hotel voucher" },
  "transport-voucher": { resource: "transport-vouchers", noun: "voucher", name: "Transport voucher" },
};
export const kindOf = (resource: string): DocumentKind | undefined => KINDS.find((kind) => KIND_INFO[kind].resource === resource);
