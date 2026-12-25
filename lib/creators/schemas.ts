import { z } from "zod";

const SAFE_HTTP_PROTOCOLS = new Set(["http:", "https:"]);
function isSafeExternalHttpUrl(raw: string): boolean {
  const trimmed = raw.trim();
  if (!trimmed || /[\u0000-\u001f\u007f-\u009f]/.test(trimmed)) return false;
  try {
    return SAFE_HTTP_PROTOCOLS.has(new URL(trimmed).protocol);
  } catch {
    return false;
  }
}

export const CREATOR_STATUSES = [
  "application_received",
  "under_review",
  "shortlisted",
  "selected",
  "not_selected",
  "registration_pending",
  "registration_confirmed",
  "completed",
  "withdrawn",
] as const;

export const CREATOR_CATEGORIES = [
  "Travel",
  "Lifestyle",
  "Food",
  "Photography",
  "Videography",
  "Entertainment",
  "Fashion",
  "Vlogging",
  "Other",
] as const;

export const CREATOR_EXPERIENCE_LEVELS = [
  "Beginner",
  "Less than 1 year",
  "1–3 years",
  "More than 3 years",
] as const;

export const LICENCE_OPTIONS = ["yes", "no", "not_applicable"] as const;

export const PAYMENT_STATUSES = [
  "not_applicable",
  "pending",
  "partial",
  "paid",
  "refunded",
] as const;

export const CONTENT_RECEIVED_STATUSES = ["pending", "partial", "received"] as const;
export const CONTENT_APPROVAL_STATUSES = ["pending", "changes_requested", "approved"] as const;
export const BATCH_STATUSES = ["open", "upcoming", "closed"] as const;

const safeOptionalUrl = z
  .string()
  .trim()
  .max(500)
  .optional()
  .default("")
  .refine((val) => !val || isSafeExternalHttpUrl(val), {
    message: "Please enter a valid http(s) URL.",
  });

const safeRequiredUrl = z
  .string()
  .trim()
  .min(8, "Please enter a valid URL.")
  .max(500)
  .refine((val) => isSafeExternalHttpUrl(val), {
    message: "Please enter a valid http(s) URL.",
  });

const optionalCount = z
  .union([z.number(), z.string(), z.null(), z.undefined()])
  .transform((val) => {
    if (val === null || val === undefined || val === "") return null;
    const cleaned = typeof val === "string" ? val.replace(/[,\s]/g, "") : val;
    const num = Number(cleaned);
    if (!Number.isFinite(num) || num < 0) return null;
    return Math.min(Math.round(num), 1_000_000_000);
  });

export function calculateAgeFromDob(dobIso: string, referenceDate = new Date()): number | null {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(dobIso.trim());
  if (!match) return null;
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  const parsed = new Date(Date.UTC(year, month - 1, day));
  if (
    parsed.getUTCFullYear() !== year ||
    parsed.getUTCMonth() !== month - 1 ||
    parsed.getUTCDate() !== day
  ) {
    return null;
  }
  const refYear = referenceDate.getUTCFullYear();
  const refMonth = referenceDate.getUTCMonth() + 1;
  const refDay = referenceDate.getUTCDate();
  let age = refYear - year;
  if (refMonth < month || (refMonth === month && refDay < day)) {
    age -= 1;
  }
  return age;
}

export function normalizeCreatorPhone(raw: string): string {
  const digits = raw.replace(/\D/g, "");
  if (digits.length === 12 && digits.startsWith("91")) return digits.slice(2);
  if (digits.length === 11 && digits.startsWith("0")) return digits.slice(1);
  return digits;
}

export function formatCreatorToken(year: number, seq: number): string {
  return `TV-CR-${year}-${String(seq).padStart(4, "0")}`;
}

export function normalizeCreatorEmail(raw: string): string {
  return raw.trim().toLowerCase();
}

export const creatorApplicationInput = z
  .object({
    batchId: z.string().trim().max(80).optional().nullable(),

    // A. Personal Information
    fullName: z.string().trim().min(2, "Please enter your full name.").max(120),
    dob: z.string().trim().regex(/^\d{4}-\d{2}-\d{2}$/, "Please enter a valid date of birth (YYYY-MM-DD)."),
    gender: z.string().trim().max(40).optional().default(""),
    mobile: z.string().trim().min(8, "Please enter a valid mobile number.").max(24),
    whatsapp: z.string().trim().min(8, "Please enter a valid WhatsApp number.").max(24),
    email: z.string().trim().email("Please enter a valid email address.").max(160),
    city: z.string().trim().min(2, "Please enter your city.").max(80),
    state: z.string().trim().min(2, "Please enter your state.").max(80),
    country: z.string().trim().min(2, "Please enter your country.").max(80).default("India"),

    // B. Social Media Profiles
    socials: z.object({
      instagram: z
        .object({
          username: z.string().trim().max(80).optional().default(""),
          url: safeOptionalUrl,
          followers: optionalCount,
        })
        .optional()
        .default({ username: "", url: "", followers: null }),
      youtube: z
        .object({
          channelName: z.string().trim().max(120).optional().default(""),
          url: safeOptionalUrl,
          subscribers: optionalCount,
        })
        .optional()
        .default({ channelName: "", url: "", subscribers: null }),
      facebook: z
        .object({
          url: safeOptionalUrl,
          followers: optionalCount,
        })
        .optional()
        .default({ url: "", followers: null }),
      other: z
        .object({
          platformName: z.string().trim().max(80).optional().default(""),
          url: safeOptionalUrl,
          followers: optionalCount,
        })
        .optional()
        .default({ platformName: "", url: "", followers: null }),
    }),

    // C. Creator Information
    categories: z
      .array(z.enum(CREATOR_CATEGORIES))
      .min(1, "Select at least one content category.")
      .max(9),
    experienceLevel: z.enum(CREATOR_EXPERIENCE_LEVELS),
    sampleLinks: z
      .array(safeRequiredUrl)
      .min(1, "Share at least 1 link to your best content (2–3 recommended).")
      .max(5),
    motivation: z
      .string()
      .trim()
      .min(20, "Please share a short note (at least 20 characters) on why you'd like to join.")
      .max(1500),
    comfortableReels: z.boolean(),

    // D. Travel Preferences
    preferredDestination: z.string().trim().min(2, "Please choose a preferred destination.").max(100),
    preferredMonth: z.string().trim().min(2, "Please select a preferred travel month.").max(40),
    comfortableGroup: z.boolean(),
    hasTwoWheelerLicence: z.enum(LICENCE_OPTIONS),
    interestedCommunityActivity: z.boolean(),

    // E. Emergency Contact
    emergencyName: z.string().trim().min(2, "Please enter an emergency contact name.").max(120),
    emergencyRelation: z.string().trim().min(2, "Please specify the relationship.").max(60),
    emergencyPhone: z.string().trim().min(8, "Please enter a valid emergency contact number.").max(24),

    // F. Additional Information
    additionalNotes: z.string().trim().max(1000).optional().default(""),
    referralSource: z.string().trim().max(120).optional().default(""),

    // G. Applicant Declaration & Separate Optional Media Consent
    declarationsAccepted: z.literal(true, {
      message: "You must confirm all mandatory applicant declarations to submit.",
    }),
    mediaConsentOptIn: z.boolean().optional().default(false),

    // Anti-spam honeypot (must stay blank)
    website: z.string().max(0).optional().default(""),
  })
  .superRefine((data, ctx) => {
    const age = calculateAgeFromDob(data.dob);
    if (age === null) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["dob"],
        message: "Please enter a valid date of birth.",
      });
    } else if (age < 18) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["dob"],
        message: "Applicants must be at least 18 years old to apply.",
      });
    } else if (age > 100) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["dob"],
        message: "Please check your date of birth.",
      });
    }

    const hasSocial = Boolean(
      data.socials.instagram?.url ||
        data.socials.youtube?.url ||
        data.socials.facebook?.url ||
        data.socials.other?.url,
    );
    if (!hasSocial) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["socials"],
        message: "At least one active social media profile URL is required.",
      });
    }

    const normMobile = normalizeCreatorPhone(data.mobile);
    if (normMobile.length < 8) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["mobile"],
        message: "Please enter a valid mobile number.",
      });
    }
  });

export type CreatorApplicationInput = z.infer<typeof creatorApplicationInput>;

export const creatorTrackInput = z.object({
  token: z
    .string()
    .trim()
    .toUpperCase()
    .regex(/^TV-CR-\d{4}-\d{4,}$/, "Please enter a valid Application Token (e.g., TV-CR-2026-0001)."),
  contact: z
    .string()
    .trim()
    .min(5, "Please enter your registered email address or mobile number.")
    .max(160),
});

export type CreatorTrackInput = z.infer<typeof creatorTrackInput>;

export const creatorAdminUpdateInput = z.object({
  status: z.enum(CREATOR_STATUSES).optional(),
  publicMessage: z.string().trim().max(1000, "Keep the message under 1,000 characters.").optional(),
  internalNotes: z.string().trim().max(4000, "Keep the team note under 4,000 characters.").optional(),
  notifyApplicant: z.boolean().optional().default(false),

  registration: z
    .object({
      batchId: z.string().trim().max(80).nullable().optional(),
      programmeBatchLabel: z.string().trim().max(140).optional(),
      confirmedTravelDates: z.string().trim().max(120).optional(),
      participationFeeInr: z.number().int().min(0).max(5_000_000).optional(),
      paymentStatus: z.enum(PAYMENT_STATUSES).optional(),
      amountReceivedInr: z.number().int().min(0).max(5_000_000).optional(),
      paymentReference: z.string().trim().max(120).optional(),
      confirmedAt: z.string().trim().max(60).nullable().optional(),
      generateVoucher: z.boolean().optional(),
    })
    .optional(),

  deliverables: z
    .object({
      agreedDeliverablesText: z.string().trim().max(1000).optional(),
      reelLinks: z
        .array(
          z
            .string()
            .trim()
            .max(500)
            .refine((val) => isSafeExternalHttpUrl(val), { message: "One of the content links does not work. Copy the full web address and paste it again." }),
        )
        .max(20)
        .optional(),
      storiesCompleted: z.boolean().optional(),
      submissionDeadline: z.string().trim().max(60).optional(),
      contentReceivedStatus: z.enum(CONTENT_RECEIVED_STATUSES).optional(),
      contentApprovalStatus: z.enum(CONTENT_APPROVAL_STATUSES).optional(),
      mediaUsageConsent: z.boolean().optional(),
      participationCompleted: z.boolean().optional(),
      issueCertificate: z.boolean().optional(),
    })
    .optional(),
});

export type CreatorAdminUpdateInput = z.infer<typeof creatorAdminUpdateInput>;

export const creatorBatchInput = z.object({
  id: z.string().trim().max(80).optional(),
  /** Made from the destination and length when a trip is added. */
  slug: z.string().trim().max(80).regex(/^[a-z0-9-]*$/, "Use small letters, numbers and hyphens in the web name.").default(""),
  title: z.string().trim().min(3, "Add a title for the trip.").max(160, "Keep the title under 160 characters."),
  destination: z.string().trim().min(2, "Add the destination.").max(100, "Keep the destination under 100 characters."),
  durationLabel: z.string().trim().min(2, "Add how long the trip is.").max(60, "Keep the length under 60 characters."),
  status: z.enum(BATCH_STATUSES),
  travelDatesLabel: z.string().trim().max(140).default("To be announced for each batch"),
  participationFeeInr: z.number().int().min(0).max(5_000_000).nullable().optional(),
  feeDisplayText: z.string().trim().max(140).default("To be announced for each batch"),
  summary: z.string().trim().max(600).default(""),
  highlights: z.array(z.string().trim().min(1).max(200)).max(30).default([]),
  experiences: z.array(z.string().trim().min(1).max(200)).max(30).default([]),
  welcomeKit: z.array(z.string().trim().min(1).max(140)).max(20).default([]),
  exclusions: z.array(z.string().trim().min(1).max(240)).max(30).default([]),
  maxSeats: z.number().int().min(1).max(500).nullable().optional(),
  featured: z.boolean().default(false),
});

export type CreatorBatchInput = z.infer<typeof creatorBatchInput>;
