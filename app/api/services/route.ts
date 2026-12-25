import { z } from "zod";
import { notAllowed, requireTeam } from "@/lib/auth/team";
import { logActivity } from "@/lib/travel/activity";
import { indiaPhoneSchema, optionalIndiaPhoneSchema } from "@/lib/phone";
import { branchForCity } from "@/lib/site";
import { ENQUIRY_STATUSES } from "@/lib/travel/enquiries";
import { grantAchievement, travelDb } from "@/lib/travel/db";
import { dispatchLeadNotifications } from "@/lib/travel/notify";
import { safePhotoDataOrPath } from "@/lib/travel/schemas";
import { isSafeTestimonialPhoto } from "@/lib/url-safety";

const out = (data: unknown, status = 200) => Response.json(data, { status, headers: { "Cache-Control": "private, no-store" } });
const err = (message: string, status = 400) => out({ error: message }, status);

const text = (max = 200) => z.string().trim().min(1).max(max);
const optText = (max = 500) => z.string().trim().max(max).optional().default("");

const flightSchema = z.object({
  kind: z.literal("flight"),
  tripType: z.enum(["one-way", "round-trip", "multi-city", "group"]),
  fromCity: text(120),
  toCity: text(120),
  departDate: text(40),
  returnDate: optText(40),
  passengers: z.coerce.number().int().min(1).max(200),
  cabin: z.enum(["Economy", "Premium Economy", "Business"]).default("Economy"),
  name: text(120),
  phone: indiaPhoneSchema,
  email: z.string().trim().email("Enter a valid email address").max(160).optional().or(z.literal("")),
  notes: optText(1500),
});

const passportSchema = z.object({
  kind: z.literal("passport"),
  serviceType: z.enum(["Fresh Passport", "Renewal", "Reissue / Damaged / Lost", "Minor Passport", "Appointment Guidance"]),
  urgency: z.enum(["Normal", "Tatkaal"]).default("Normal"),
  city: text(120),
  name: text(120),
  phone: indiaPhoneSchema,
  email: z.string().trim().email("Enter a valid email address").max(160).optional().or(z.literal("")),
  notes: optText(1500),
});

const b2bSchema = z.object({
  kind: z.literal("b2b"),
  agencyName: text(160),
  contactPerson: text(120),
  phone: indiaPhoneSchema,
  email: z.string().trim().email("Enter a valid email address").max(160),
  destination: text(200),
  travelDates: text(120),
  passengers: z.coerce.number().int().min(1).max(500),
  pickupDrop: text(160),
  hotelCategory: text(80),
  roomConfig: text(120),
  vehicle: text(120),
  mealPlan: text(80),
  sightseeing: optText(1000),
  budget: optText(120),
});

const contactSchema = z.object({
  kind: z.literal("contact"),
  name: text(120),
  email: z.string().trim().email("Enter a valid email address").max(160),
  phone: optionalIndiaPhoneSchema,
  subject: optText(200),
  message: z.string().trim().min(10, "Please share at least 10 characters").max(2000),
  branch: z.enum(["pondicherry", "chennai"]).optional(),
});

const callbackSchema = z.object({
  kind: z.literal("callback"),
  name: text(120),
  phone: indiaPhoneSchema,
  when: optText(120),
  topic: optText(200),
  branch: z.enum(["pondicherry", "chennai"]).optional(),
});

const subscribeSchema = z.object({
  kind: z.literal("subscribe"),
  email: z.string().trim().email().max(160),
});

const photoListSchema = z
  .array(safePhotoDataOrPath)
  .max(8)
  .optional()
  .default([])
  .refine(
    (arr) => new TextEncoder().encode(JSON.stringify(arr)).length <= 800_000,
    "Total testimonial photo payload exceeds 800 KB limit.",
  );

const testimonialSchema = z.object({
  action: z.literal("create_testimonial"),
  customerName: text(120),
  destination: text(120),
  packageSlug: optText(120),
  tripDuration: optText(60),
  travelDate: optText(40),
  rating: z.coerce.number().int().min(1).max(5).default(5),
  quote: text(2000),
  source: optText(80),
  photos: photoListSchema,
  featured: z.boolean().default(false),
  sortOrder: z.coerce.number().int().min(0).max(9999).default(100),
  published: z.boolean().default(true),
});

const updateTestimonialSchema = z.object({
  action: z.literal("update_testimonial"),
  id: text(80),
  customerName: text(120),
  destination: text(120),
  packageSlug: optText(120),
  tripDuration: optText(60),
  travelDate: optText(40),
  rating: z.coerce.number().int().min(1).max(5).default(5),
  quote: text(2000),
  source: optText(80),
  photos: photoListSchema,
  featured: z.boolean().default(false),
  sortOrder: z.coerce.number().int().min(0).max(9999).default(100),
  published: z.boolean().default(true),
});

const updateEnquirySchema = z.object({
  action: z.literal("update_enquiry"),
  id: text(80),
  // Only what is sent is changed, so two people working on one enquiry do not undo each other.
  status: z.enum(ENQUIRY_STATUSES).optional(),
  internalNotes: z.string().trim().max(2000, "Keep the note under 2,000 characters.").optional(),
  followUp: z.string().date("Choose a valid follow-up date.").or(z.literal("")).optional(),
});

const deleteTestimonialSchema = z.object({
  action: z.literal("delete_testimonial"),
  id: text(80),
});

const prefixes: Record<string, string> = {
  flight: "FLT",
  passport: "PSP",
  b2b: "B2B",
  contact: "MSG",
  callback: "CBK",
};

function makeRef(kind: string, id: string) {
  return `${prefixes[kind] ?? "SRV"}-${id.replaceAll("-", "").slice(0, 10).toUpperCase()}`;
}

/** One damaged record must not hide every other enquiry. */
function readEnquiry(row: Record<string, unknown>) {
  let details: unknown = null;
  try {
    details = typeof row.details === "string" ? JSON.parse(row.details) : row.details;
  } catch {}
  return { ...row, details: details && typeof details === "object" ? details : {} };
}

function formatTestimonial(r: Record<string, unknown>) {
  let photos: string[] = [];
  if (typeof r.photos === "string") {
    try {
      const parsed = JSON.parse(r.photos);
      if (Array.isArray(parsed)) photos = parsed.filter((x): x is string => isSafeTestimonialPhoto(x));
    } catch {}
  }
  return {
    id: String(r.id ?? ""),
    customerName: String(r.customerName ?? ""),
    destination: String(r.destination ?? ""),
    packageSlug: typeof r.packageSlug === "string" ? r.packageSlug.trim() : "",
    tripDuration: String(r.tripDuration ?? ""),
    travelDate: String(r.travelDate ?? ""),
    rating: Number(r.rating ?? 5),
    quote: String(r.quote ?? ""),
    source: String(r.source ?? "Google Reviews"),
    photos,
    featured: Boolean(r.featured),
    sortOrder: Number(r.sortOrder ?? 100),
    published: Boolean(r.published ?? 1),
    createdAt: String(r.createdAt ?? ""),
    travelerId: typeof r.travelerId === "string" && r.travelerId ? r.travelerId : null,
    bookingReference: typeof r.bookingReference === "string" && r.bookingReference ? r.bookingReference : null,
  };
}

export async function GET(request: Request) {
  const url = new URL(request.url);
  const kind = url.searchParams.get("kind") ?? "all";
  try {
    const db = await travelDb();
    if (kind === "testimonials") {
      const featuredOnly = url.searchParams.get("featured") === "1";
      const sql = featuredOnly
        ? "SELECT id, customer_name AS customerName, destination, package_slug AS packageSlug, trip_duration AS tripDuration, travel_date AS travelDate, rating, quote, source, photos, featured, sort_order AS sortOrder, published, created_at AS createdAt FROM travel_testimonials WHERE published = 1 AND featured = 1 ORDER BY sort_order ASC, created_at DESC LIMIT 24"
        : "SELECT id, customer_name AS customerName, destination, package_slug AS packageSlug, trip_duration AS tripDuration, travel_date AS travelDate, rating, quote, source, photos, featured, sort_order AS sortOrder, published, created_at AS createdAt FROM travel_testimonials WHERE published = 1 ORDER BY featured DESC, sort_order ASC, created_at DESC LIMIT 100";
      const fallbackSql = featuredOnly
        ? "SELECT id, customer_name AS customerName, destination, trip_duration AS tripDuration, travel_date AS travelDate, rating, quote, source, photos, featured, sort_order AS sortOrder, published, created_at AS createdAt FROM travel_testimonials WHERE published = 1 AND featured = 1 ORDER BY sort_order ASC, created_at DESC LIMIT 24"
        : "SELECT id, customer_name AS customerName, destination, trip_duration AS tripDuration, travel_date AS travelDate, rating, quote, source, photos, featured, sort_order AS sortOrder, published, created_at AS createdAt FROM travel_testimonials WHERE published = 1 ORDER BY featured DESC, sort_order ASC, created_at DESC LIMIT 100";
      const { results } = await db
        .prepare(sql)
        .all<Record<string, unknown>>()
        .catch(() => db.prepare(fallbackSql).all<Record<string, unknown>>());
      return out({ testimonials: results.map(formatTestimonial) });
    }

    const member = await requireTeam(kind === "subscribers" ? "website" : undefined);
    if (member instanceof Response) return member;

    if (kind === "subscribers") {
      const { results } = await db.prepare("SELECT id, email, created_at AS createdAt FROM travel_subscribers ORDER BY created_at DESC LIMIT 500").all();
      return out({ subscribers: results });
    }

    if (kind === "all_testimonials") {
      const { results } = await db
        .prepare("SELECT id, customer_name AS customerName, destination, package_slug AS packageSlug, trip_duration AS tripDuration, travel_date AS travelDate, rating, quote, source, photos, featured, sort_order AS sortOrder, published, traveler_id AS travelerId, booking_reference AS bookingReference, created_at AS createdAt FROM travel_testimonials ORDER BY published ASC, featured DESC, sort_order ASC, created_at DESC LIMIT 150")
        .all<Record<string, unknown>>()
        .catch(() =>
          db
            .prepare("SELECT id, customer_name AS customerName, destination, trip_duration AS tripDuration, travel_date AS travelDate, rating, quote, source, photos, featured, sort_order AS sortOrder, published, traveler_id AS travelerId, booking_reference AS bookingReference, created_at AS createdAt FROM travel_testimonials ORDER BY published ASC, featured DESC, sort_order ASC, created_at DESC LIMIT 150")
            .all<Record<string, unknown>>(),
        );
      return out({ testimonials: results.map(formatTestimonial) });
    }

    const stmt =
      kind === "all"
        ? db.prepare("SELECT * FROM travel_service_enquiries ORDER BY created_at DESC LIMIT 500")
        : db.prepare("SELECT * FROM travel_service_enquiries WHERE kind = ? ORDER BY created_at DESC LIMIT 500").bind(kind);
    const { results } = await stmt.all<Record<string, unknown>>();
    return out({ enquiries: results.map(readEnquiry) });
  } catch (cause) {
    console.error("GET /api/services failed", cause);
    return err("Service data is temporarily unavailable.", 503);
  }
}

export async function POST(request: Request) {
  if (!request.headers.get("content-type")?.startsWith("application/json")) return err("Send a JSON request.", 415);
  const body = await request.json().catch(() => null);
  if (!body || typeof body !== "object") return err("Invalid request body.");

  try {
    const db = await travelDb();
    const kind = (body as { kind?: string }).kind;

    if (kind === "subscribe") {
      const parsed = subscribeSchema.safeParse(body);
      if (!parsed.success) return err("Enter a valid email address.");
      const clean = parsed.data.email.toLowerCase();
      await db
        .prepare("INSERT OR IGNORE INTO travel_subscribers (id, email, created_at) VALUES (?, ?, ?)")
        .bind(crypto.randomUUID(), clean, new Date().toISOString())
        .run();
      return out({ ok: true }, 200);
    }

    const id = crypto.randomUUID();
    const createdAt = new Date().toISOString();

    if (kind === "flight") {
      const p = flightSchema.safeParse(body);
      if (!p.success) return err(p.error.issues[0]?.message ?? "Check your flight details.");
      const ref = makeRef("flight", id);
      const summary = `${p.data.tripType} · ${p.data.fromCity} → ${p.data.toCity} (${p.data.passengers} pax, ${p.data.departDate})`;
      await db
        .prepare("INSERT INTO travel_service_enquiries (id, reference, kind, status, branch, name, email, phone, summary, details, created_at) VALUES (?, ?, 'flight', 'new', ?, ?, ?, ?, ?, ?, ?)")
        .bind(id, ref, branchForCity(p.data.fromCity), p.data.name, p.data.email || "", p.data.phone, summary, JSON.stringify(p.data), createdAt)
        .run();
      await dispatchLeadNotifications({ kind: "flight", reference: ref, customerName: p.data.name, customerEmail: p.data.email || undefined, customerPhone: p.data.phone, summary, deskLines: p.data.notes ? [`Notes: ${p.data.notes}`] : [] });
      return out({ id, reference: ref, summary, createdAt }, 201);
    }

    if (kind === "passport") {
      const p = passportSchema.safeParse(body);
      if (!p.success) return err(p.error.issues[0]?.message ?? "Check your passport enquiry details.");
      const ref = makeRef("passport", id);
      const summary = `${p.data.serviceType} (${p.data.urgency}) · ${p.data.city}`;
      await db
        .prepare("INSERT INTO travel_service_enquiries (id, reference, kind, status, branch, name, email, phone, summary, details, created_at) VALUES (?, ?, 'passport', 'new', ?, ?, ?, ?, ?, ?, ?)")
        .bind(id, ref, branchForCity(p.data.city), p.data.name, p.data.email || "", p.data.phone, summary, JSON.stringify(p.data), createdAt)
        .run();
      await dispatchLeadNotifications({ kind: "passport", reference: ref, customerName: p.data.name, customerEmail: p.data.email || undefined, customerPhone: p.data.phone, summary, deskLines: p.data.notes ? [`Notes: ${p.data.notes}`] : [] });
      return out({ id, reference: ref, summary, createdAt }, 201);
    }

    if (kind === "b2b") {
      const p = b2bSchema.safeParse(body);
      if (!p.success) return err(p.error.issues[0]?.message ?? "Check all required B2B fields.");
      const ref = makeRef("b2b", id);
      const summary = `${p.data.agencyName} · ${p.data.destination} (${p.data.passengers} pax, ${p.data.travelDates})`;
      await db
        .prepare("INSERT INTO travel_service_enquiries (id, reference, kind, status, branch, name, email, phone, summary, details, created_at) VALUES (?, ?, 'b2b', 'new', 'pondicherry', ?, ?, ?, ?, ?, ?)")
        .bind(id, ref, `${p.data.contactPerson} (${p.data.agencyName})`, p.data.email.toLowerCase(), p.data.phone, summary, JSON.stringify(p.data), createdAt)
        .run();
      await dispatchLeadNotifications({ kind: "b2b", reference: ref, customerName: `${p.data.contactPerson} (${p.data.agencyName})`, customerEmail: p.data.email.toLowerCase(), customerPhone: p.data.phone, summary });
      return out({ id, reference: ref, summary, createdAt }, 201);
    }

    if (kind === "contact") {
      const p = contactSchema.safeParse(body);
      if (!p.success) return err(p.error.issues[0]?.message ?? "Check your message details.");
      const ref = makeRef("contact", id);
      const summary = p.data.subject || p.data.message.slice(0, 90);
      await db
        .prepare("INSERT INTO travel_service_enquiries (id, reference, kind, status, branch, name, email, phone, summary, details, created_at) VALUES (?, ?, 'contact', 'new', ?, ?, ?, ?, ?, ?, ?)")
        .bind(id, ref, p.data.branch ?? "pondicherry", p.data.name, p.data.email.toLowerCase(), p.data.phone, summary, JSON.stringify(p.data), createdAt)
        .run();
      await dispatchLeadNotifications({ kind: "contact", reference: ref, customerName: p.data.name, customerEmail: p.data.email.toLowerCase(), customerPhone: p.data.phone || undefined, summary, deskLines: [`Message: ${p.data.message}`] });
      return out({ id, reference: ref, summary, createdAt }, 201);
    }

    if (kind === "callback") {
      const p = callbackSchema.safeParse(body);
      if (!p.success) return err(p.error.issues[0]?.message ?? "Enter your name and phone number.");
      const ref = makeRef("callback", id);
      const summary = `Call back${p.data.when ? ` (${p.data.when})` : ""}${p.data.topic ? ` · ${p.data.topic}` : ""}`;
      await db
        .prepare("INSERT INTO travel_service_enquiries (id, reference, kind, status, branch, name, email, phone, summary, details, created_at) VALUES (?, ?, 'callback', 'new', ?, ?, '', ?, ?, ?, ?)")
        .bind(id, ref, p.data.branch ?? "pondicherry", p.data.name, p.data.phone, summary, JSON.stringify(p.data), createdAt)
        .run();
      await dispatchLeadNotifications({ kind: "callback", reference: ref, customerName: p.data.name, customerPhone: p.data.phone, summary });
      return out({ id, reference: ref, summary, createdAt }, 201);
    }

    return err("Unsupported service enquiry type.");
  } catch (cause) {
    console.error("POST /api/services failed", cause);
    return err("Could not save your request right now. Please try again or reach us on WhatsApp.", 503);
  }
}

export async function PATCH(request: Request) {
  const member = await requireTeam();
  if (member instanceof Response) return member;
  if (!request.headers.get("content-type")?.startsWith("application/json")) return err("Send a JSON request.", 415);

  const body = await request.json().catch(() => null);
  if (!body || typeof body !== "object") return err("Invalid request body.");

  try {
    const db = await travelDb();
    const action = (body as { action?: string }).action;
    if (action !== "update_enquiry" && !member.can.includes("website")) return notAllowed();

    if (action === "update_enquiry") {
      const p = updateEnquirySchema.safeParse(body);
      if (!p.success) return err(p.error.issues[0]?.path[0] === "status" ? "Choose a valid status." : p.error.issues[0]?.message ?? "This update could not be saved.");
      const { id, status, internalNotes, followUp } = p.data;
      const row = await db
        .prepare(`UPDATE travel_service_enquiries SET status = COALESCE(?, status), internal_notes = COALESCE(?, internal_notes),
          follow_up = CASE WHEN ? THEN ? ELSE follow_up END WHERE id = ? RETURNING *`)
        .bind(status ?? null, internalNotes ?? null, Number(followUp !== undefined), followUp || null, id)
        .first<Record<string, unknown>>();
      if (!row) return err("This enquiry no longer exists. Refresh the list.", 404);
      await logActivity(db, member, status ? `Enquiry set to ${status}` : "Changed an enquiry", String(row.reference ?? ""));
      return out({ ok: true, enquiry: readEnquiry(row) });
    }

    if (action === "create_testimonial") {
      const p = testimonialSchema.safeParse(body);
      if (!p.success) return err(p.error.issues[0]?.message ?? "Check review fields.");
      const id = crypto.randomUUID();
      const now = new Date().toISOString();
      await db
        .prepare("INSERT INTO travel_testimonials (id, customer_name, destination, package_slug, trip_duration, travel_date, rating, quote, source, photos, featured, sort_order, published, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)")
        .bind(id, p.data.customerName, p.data.destination, p.data.packageSlug, p.data.tripDuration, p.data.travelDate, p.data.rating, p.data.quote, p.data.source || "Google Reviews", JSON.stringify(p.data.photos), p.data.featured ? 1 : 0, p.data.sortOrder, p.data.published ? 1 : 0, now)
        .run()
        .catch(() =>
          db
            .prepare("INSERT INTO travel_testimonials (id, customer_name, destination, trip_duration, travel_date, rating, quote, source, photos, featured, sort_order, published, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)")
            .bind(id, p.data.customerName, p.data.destination, p.data.tripDuration, p.data.travelDate, p.data.rating, p.data.quote, p.data.source || "Google Reviews", JSON.stringify(p.data.photos), p.data.featured ? 1 : 0, p.data.sortOrder, p.data.published ? 1 : 0, now)
            .run(),
        );
      await logActivity(db, member, "Added a review");
      return out({ ok: true, id }, 201);
    }

    if (action === "update_testimonial") {
      const p = updateTestimonialSchema.safeParse(body);
      if (!p.success) return err(p.error.issues[0]?.message ?? "Check review fields.");
      await db
        .prepare("UPDATE travel_testimonials SET customer_name = ?, destination = ?, package_slug = ?, trip_duration = ?, travel_date = ?, rating = ?, quote = ?, source = ?, photos = ?, featured = ?, sort_order = ?, published = ? WHERE id = ?")
        .bind(p.data.customerName, p.data.destination, p.data.packageSlug, p.data.tripDuration, p.data.travelDate, p.data.rating, p.data.quote, p.data.source || "Google Reviews", JSON.stringify(p.data.photos), p.data.featured ? 1 : 0, p.data.sortOrder, p.data.published ? 1 : 0, p.data.id)
        .run()
        .catch(() =>
          db
            .prepare("UPDATE travel_testimonials SET customer_name = ?, destination = ?, trip_duration = ?, travel_date = ?, rating = ?, quote = ?, source = ?, photos = ?, featured = ?, sort_order = ?, published = ? WHERE id = ?")
            .bind(p.data.customerName, p.data.destination, p.data.tripDuration, p.data.travelDate, p.data.rating, p.data.quote, p.data.source || "Google Reviews", JSON.stringify(p.data.photos), p.data.featured ? 1 : 0, p.data.sortOrder, p.data.published ? 1 : 0, p.data.id)
            .run(),
        );
      if (p.data.published) {
        const linked = await db
          .prepare("SELECT traveler_id, booking_reference FROM travel_testimonials WHERE id = ?")
          .bind(p.data.id)
          .first<{ traveler_id: string | null; booking_reference: string | null }>()
          .catch(() => null);
        if (linked?.traveler_id) {
          await grantAchievement(db, linked.traveler_id, "trip-stories", linked.booking_reference || p.data.id, "system").catch(() => {});
        }
      }
      await logActivity(db, member, p.data.published ? "Changed a review shown on the website" : "Changed a hidden review");
      return out({ ok: true });
    }

    if (action === "delete_testimonial") {
      const p = deleteTestimonialSchema.safeParse(body);
      if (!p.success) return err("Invalid review ID.");
      await db.prepare("DELETE FROM travel_testimonials WHERE id = ?").bind(p.data.id).run();
      await logActivity(db, member, "Deleted a review");
      return out({ ok: true });
    }

    return err("Unknown action.");
  } catch (cause) {
    console.error("PATCH /api/services failed", cause);
    return err("Could not save update.", 503);
  }
}
