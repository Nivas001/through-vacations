import { z } from "zod";
import { indiaPhoneSchema, optionalIndiaPhoneSchema } from "./phone";

export const leadSchema = z.object({
  name: z.string().trim().min(2, "Please enter your full name").max(120, "Name is too long"),
  email: z.string().trim().email("Enter a valid email address").max(254),
  phone: indiaPhoneSchema,
  city: z.string().trim().min(2, "Departure city is required").max(100),
  country: z.string().trim().min(2, "Country is required").max(100),
  notes: z.string().trim().max(1000, "Keep notes under 1,000 characters").optional().default(""),
});
export type LeadInput = z.infer<typeof leadSchema>;

export const quoteSchema = z.object({
  destinations: z.string().trim().min(2, "Tell us where you would like to go").max(300),
  dates: z.string().trim().max(180).optional().default(""),
  flexibleDates: z.boolean().default(false),
  travellers: z.number().int().min(1, "At least 1 traveller").max(60, "Maximum 60 travellers per quote"),
  budget: z.string().trim().max(100).optional().default(""),
  currency: z.string().default("INR"),
  styles: z.array(z.string()).default([]),
  name: z.string().trim().min(2, "Please enter your name").max(120),
  email: z.string().trim().email("Enter a valid email address").max(254),
  phone: indiaPhoneSchema,
  departureCity: z.string().trim().min(2, "Departure city is required").max(100),
  departureCountry: z.string().trim().min(2, "Country is required").max(100),
  notes: z.string().trim().max(1500, "Keep notes under 1,500 characters").optional().default(""),
});
export type QuoteInput = z.infer<typeof quoteSchema>;

export const contactSchema = z.object({
  name: z.string().trim().min(2, "Please enter your name").max(120),
  email: z.string().trim().email("Enter a valid email address").max(254),
  phone: optionalIndiaPhoneSchema,
  subject: z.string().trim().min(2, "Choose a subject").max(200),
  message: z.string().trim().min(10, "Please share at least 10 characters").max(2000, "Keep your message under 2,000 characters"),
  branch: z.enum(["pondicherry", "chennai"]),
});
export type ContactInput = z.infer<typeof contactSchema>;

export const emailSchema = z.string().trim().email("Enter a valid email address").max(254);
