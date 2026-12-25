/** Every kind of document, with its web address and the words used for it. The kind is also the name of its number series. */
export const KINDS = ["tour", "hotel", "hotel-voucher"] as const;
export type DocumentKind = (typeof KINDS)[number];

export const KIND_INFO: Record<DocumentKind, { resource: string; noun: "quotation" | "voucher"; name: string }> = {
  tour: { resource: "tours", noun: "quotation", name: "Tour quotation" },
  hotel: { resource: "hotel-quotes", noun: "quotation", name: "Hotel quotation" },
  "hotel-voucher": { resource: "hotel-vouchers", noun: "voucher", name: "Hotel voucher" },
};
export const kindOf = (resource: string): DocumentKind | undefined => KINDS.find((kind) => KIND_INFO[kind].resource === resource);
