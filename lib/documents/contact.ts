/** The customer's number in the form WhatsApp links need, or "" so WhatsApp asks who to send it to. */
export function whatsappNumberIn(contact: string): string {
  for (const match of contact.match(/\+?\d[\d\s()-]{8,}\d/g) ?? []) {
    const digits = match.replace(/\D/g, "");
    if (match.startsWith("+") && digits.length >= 10 && digits.length <= 15) return digits;
    const local = digits.replace(/^0/, "");
    if (/^[6-9]\d{9}$/.test(local)) return `91${local}`;
    if (/^91[6-9]\d{9}$/.test(digits)) return digits;
  }
  return "";
}

export const emailIn = (contact: string) => contact.match(/[^\s,;<>·|/]+@[^\s,;<>·|/]+\.[^\s,;<>·|/]+/)?.[0] ?? "";
