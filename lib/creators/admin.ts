import type { CreatorPaymentStatus } from "./types";

/** The payment status that matches the amounts. Only "refunded" is the team's own choice. */
export function creatorPaymentStatus(fee: number, received: number, refunded = false): CreatorPaymentStatus {
  if (refunded) return "refunded";
  if (fee <= 0) return received > 0 ? "paid" : "not_applicable";
  if (received >= fee) return "paid";
  return received > 0 ? "partial" : "pending";
}

export const PAYMENT_LABELS: Record<CreatorPaymentStatus, string> = {
  not_applicable: "No fee", pending: "Not paid yet", partial: "Part paid", paid: "Paid in full", refunded: "Refunded",
};

/** What went wrong with an email, in words the team can act on. */
export function mailProblem(raw: string | null | undefined): string {
  if (!raw) return "The email was not sent.";
  if (/RESEND_API_KEY|not configured/i.test(raw)) return "Email is not set up on this server.";
  if (/HTTP 429/.test(raw)) return "Too many emails were sent today. Try again tomorrow.";
  if (/HTTP 4\d\d/.test(raw)) return "The mail service refused it. Check the email address.";
  return "The mail service could not be reached. Try again.";
}

export function tripSlug(text: string): string {
  return text.normalize("NFKD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 70) || "creator-trip";
}
