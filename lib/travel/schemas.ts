import { z } from "zod";
import { indiaPhoneSchema, optionalIndiaPhoneSchema } from "@/lib/phone";
import { isSafeHttpUrl, isSafeTestimonialPhoto } from "@/lib/url-safety";
import { leadSchema, quoteSchema } from "@/lib/validation";
import { bookingStates, quoteStates } from "./types";

const text = z.string().trim();
const date = z.string().date();
const slug = text.regex(/^[a-z0-9-]{1,100}$/);
const recordId = text.regex(/^[a-zA-Z0-9_-]{1,80}$/);
const branch = z.enum(["pondicherry", "chennai"]).optional();
const requestKey = z.string().uuid();
const travellerType = z.enum(["Solo", "Couples", "Family", "Group"]);
const sharingPreference = z.enum(["Solo Private", "Couple / Twin", "Group Shared", "Family Room"]);

const bookingLead = leadSchema.extend({
  name: leadSchema.shape.name.max(120),
  email: leadSchema.shape.email.max(254).or(z.literal("")),
  phone: indiaPhoneSchema,
  city: leadSchema.shape.city.max(100),
  country: leadSchema.shape.country.max(100),
});

const pass = z.object({
  fromCode: text.max(5),
  fromCity: text.max(100),
  toCode: text.max(5),
  toCity: text.max(100),
  cabin: z.enum(["Premium", "Economy"]),
  seats: z.array(text.max(8)).max(20),
  distanceKm: z.number().nonnegative().nullable(),
  days: z.number().int().min(1).max(30),
  pace: text.max(40),
});

export const bookingInput = z.object({
  requestKey,
  packageSlug: slug,
  departureId: recordId.optional(),
  startDate: date,
  adults: z.number().int().min(1).max(30),
  children: z.number().int().min(0).max(20).default(0),
  rooms: z.number().int().min(1).max(15).default(1),
  addOns: z.array(z.enum(["flights", "visa", "extra-nights", "travel-insurance"])).max(4).default([]),
  lead: bookingLead,
  notes: text.max(1000).default(""),
  branch,
  pass: pass.optional(),
  travellerType: travellerType.optional(),
  sharingPreference: sharingPreference.optional(),
  rulesAccepted: z.boolean().optional(),
  selectedMode: text.max(120).optional(),
  selectedDuration: text.max(100).optional(),
  selectedOption: text.max(160).optional(),
}).refine((row) => Boolean(row.lead.email || row.pass), { message: "Enter your email address." });

export const quoteInput = quoteSchema.extend({
  requestKey,
  branch,
  destinations: quoteSchema.shape.destinations.max(300),
  dates: text.max(180).default(""),
  budget: text.max(100).default(""),
  currency: text.min(1).max(8).default("INR"),
  styles: z.array(text.max(50)).max(20).default([]),
  name: quoteSchema.shape.name.max(120),
  email: quoteSchema.shape.email.max(254),
  phone: indiaPhoneSchema,
  departureCity: quoteSchema.shape.departureCity.max(100),
  departureCountry: quoteSchema.shape.departureCountry.max(100),
});

const itineraryDayInput = z.object({
  title: text.min(1).max(200),
  description: text.max(4000),
  stops: z.array(text.max(200)).max(30).optional(),
  tip: text.max(4000).optional(),
  pace: z.enum(["Easy", "Active", "Adventure", "Travel day", "Free"]).optional(),
  overnight: text.max(200).optional(),
});

export const departureInput = z.object({
  id: recordId,
  packageSlug: slug,
  title: text.max(160),
  startDate: date,
  endDate: date.or(z.literal("")),
  from: text.max(120),
  seatsTotal: z.number().int().min(1).max(500),
  seatsBooked: z.number().int().min(0).max(500),
  price: z.number().int().min(1).max(100000000).nullable(),
  status: z.enum(["open", "filling", "full", "closed"]),
  note: text.max(300),
  published: z.boolean(),
  rules: z.array(text.min(1).max(400)).max(20).optional(),
  cancellationNote: text.max(600).optional(),
  travellerTypes: z.array(travellerType).max(4).optional(),
  meetingPoint: text.max(240).optional(),
  holdHours: z.number().int().min(1).max(168).optional(),
  customItinerary: z.array(itineraryDayInput).max(30).optional(),
  // Same room as a package: a trip's own plan starts as a copy of it.
  inclusions: z.array(text.min(1).max(1000)).max(60).optional(),
  exclusions: z.array(text.min(1).max(1000)).max(60).optional(),
  /** True for a new trip; otherwise `savedAt` names the version that was edited. */
  create: z.boolean().default(false),
  savedAt: z.string().max(40).optional(),
})
  .refine((row) => row.seatsBooked <= row.seatsTotal, { path: ["seatsTotal"] })
  .refine((row) => !row.endDate || row.endDate >= row.startDate, { path: ["endDate"] });

export const tripDetailsSchema = z.object({
  welcomeNote: text.max(2000).default(""),
  finalItinerary: z.array(z.object({
    day: z.number().int().min(1).max(60),
    title: text.min(1).max(200),
    description: text.max(2000).default(""),
    meals: text.max(160).optional(),
    overnight: text.max(160).optional(),
  })).max(40).default([]),
  hotels: z.array(z.object({
    name: text.min(1).max(200),
    city: text.max(120).default(""),
    checkIn: text.max(40).default(""),
    checkOut: text.max(40).default(""),
    roomType: text.max(120).default(""),
    confirmationNo: text.max(120).optional(),
    mapUrl: text.max(500).refine((v) => !v || isSafeHttpUrl(v), "Invalid map URL.").optional(),
  })).max(20).default([]),
  transport: z.array(z.object({
    mode: text.min(1).max(80),
    pickupPoint: text.max(240).default(""),
    reportingTime: text.max(100).default(""),
    details: text.max(1000).default(""),
    flightOrTrainNo: text.max(80).optional(),
  })).max(20).default([]),
  coordinator: z.object({
    name: text.max(120).default(""),
    phone: text.max(40).default(""),
    whatsapp: text.max(40).default(""),
    role: text.max(120).optional(),
  }).default({ name: "", phone: "", whatsapp: "" }),
  rulesAndNotes: z.array(text.min(1).max(400)).max(30).default([]),
  packingChecklist: z.array(text.min(1).max(200)).max(40).default([]),
  vouchers: z.array(z.object({
    label: text.min(1).max(160),
    url: text.min(1).max(1000).refine((v) => isSafeHttpUrl(v, true), "Voucher URL must start with https://, http://, or /."),
    category: z.enum(["ticket", "hotel", "itinerary", "invoice", "other"]).default("other"),
  })).max(25).default([]),
  publishedToProfile: z.boolean().default(false),
  updatedAt: text.max(60).optional(),
});

export const tripMetaUpdateInput = z.object({
  reference: text.min(4).max(40),
  status: z.enum([...bookingStates, ...quoteStates]).optional(),
  confirmedTotal: z.number().int().min(0).max(100000000).nullable().optional(),
  internalNotes: text.max(4000).optional(),
  followUp: text.max(40).nullable().optional(),
  tripDetails: tripDetailsSchema.optional(),
  notifyCustomer: z.boolean().optional(),
  includeInvoice: z.boolean().optional(),
});

export const sendInvoiceInput = z.object({
  reference: text.min(4).max(40),
});

export const paymentCreateInput = z.object({
  reference: text.min(4).max(40),
  amount: z.number().int().min(1).max(100000000),
  method: z.enum(["upi", "cash", "bank", "card"]),
  note: text.max(300).default(""),
  markPaid: z.boolean().optional(),
  confirmBooking: z.boolean().optional(),
  confirmedTotal: tripMetaUpdateInput.shape.confirmedTotal,
});

export const profileUpdateInput = z.object({
  phone: optionalIndiaPhoneSchema,
  city: text.max(100),
});

export const safePhotoDataOrPath = z
  .string()
  .trim()
  .min(1)
  .max(200_000)
  .refine(isSafeTestimonialPhoto, "Photos must be compressed raster images or /media/ paths.");

export const customerReviewInput = z.object({
  reference: text.min(4).max(40),
  rating: z.number().int().min(1).max(5),
  quote: text.min(20, "Share at least a couple sentences about your trip (20+ characters).").max(2000),
  photos: z
    .array(safePhotoDataOrPath)
    .max(4)
    .optional()
    .default([])
    .refine(
      (arr) => new TextEncoder().encode(JSON.stringify(arr)).length <= 500_000,
      "Total photo payload exceeds 500 KB limit.",
    ),
});

export const referenceInput = z.object({ reference: text.min(4).max(40), contact: text.min(7).max(254) });
export const statusInput = z.object({ reference: text.min(4).max(40), status: z.enum([...bookingStates, ...quoteStates]) });
export const chatInput = z.object({ id: requestKey, body: text.min(1).max(2000) });
export const teamChatInput = chatInput.extend({ travelerId: recordId });
