import { z } from "zod";

/**
 * Approved Through Vacations admin accounts — single source of truth across
 * server auth guards, client navigation menus, and dashboard UI.
 */
export const ADMIN_EMAILS = [
  "nivassri183@gmail.com",
  "hello@throughvacations.com",
] as const;

export function isAdminEmail(email?: string | null): boolean {
  if (!email) return false;
  return (ADMIN_EMAILS as readonly string[]).includes(email.trim().toLowerCase());
}

/**
 * Extracts up to 10 digits of an Indian mobile number from arbitrary user input
 * or pasted strings like "+91 98765 43210", "919876543210", or "09876543210".
 */
export function extractIndianMobile(raw: string): string {
  const withoutPlus91 = raw.trim().replace(/^\+91[\s-]*/, "");
  let digits = withoutPlus91.replace(/\D/g, "");
  if (digits.length > 10 && digits.startsWith("0")) {
    digits = digits.replace(/^0+/, "");
  }
  if (digits.length >= 12 && digits.startsWith("91")) {
    digits = digits.slice(2);
  }
  return digits.slice(0, 10);
}

/** Indian mobile numbers must be exactly 10 digits starting with 6, 7, 8, or 9. */
export function isValidIndianMobile(raw: string): boolean {
  const digits = extractIndianMobile(raw);
  return /^[6-9]\d{9}$/.test(digits);
}

/** Canonical storage/submission format: +91XXXXXXXXXX (empty string if empty). */
export function toCanonicalIndianPhone(raw: string): string {
  const digits = extractIndianMobile(raw);
  return digits ? `+91${digits}` : "";
}

/** Pretty display format: +91 98765 43210 */
export function formatIndianPhoneDisplay(raw: string): string {
  const digits = extractIndianMobile(raw);
  if (digits.length !== 10) return raw;
  return `+91 ${digits.slice(0, 5)} ${digits.slice(5)}`;
}

/** Build WhatsApp wa.me digits (91XXXXXXXXXX) cleanly. */
export function toWhatsAppDigits(raw: string): string {
  const digits = extractIndianMobile(raw);
  return digits.length === 10 ? `91${digits}` : raw.replace(/\D/g, "");
}

export const INDIA_PHONE_ERROR = "Enter a valid 10-digit Indian mobile number (starts with 6–9)";

/** Strict Zod schema for required Indian 10-digit mobile numbers -> normalizes to +91XXXXXXXXXX. */
export const indiaPhoneSchema = z
  .string()
  .trim()
  .refine((val) => isValidIndianMobile(val), INDIA_PHONE_ERROR)
  .transform((val) => toCanonicalIndianPhone(val));

/** Strict Zod schema for optional Indian 10-digit mobile numbers -> "" or +91XXXXXXXXXX. */
export const optionalIndiaPhoneSchema = z
  .string()
  .trim()
  .optional()
  .default("")
  .refine((val) => !val || isValidIndianMobile(val), INDIA_PHONE_ERROR)
  .transform((val) => (val ? toCanonicalIndianPhone(val) : ""));
