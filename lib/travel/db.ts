import { getCloudflareContext } from "@opennextjs/cloudflare";
import type { Booking, Departure, Enquiry, PaymentMethod, TravelPackage } from "@/lib/types";
import type {
  ChatMessage, ChatThread, CmsKey, ConfirmedTripDetails, CustomerSummary, PublishedDeparture,
  RequestPayment, TravelRequest, UserAchievement, UserProfileInfo,
} from "./types";

type BindValue = string | number | null;
interface Statement {
  bind(...values: BindValue[]): Statement;
  all<T>(): Promise<{ results: T[] }>;
  first<T>(): Promise<T | null>;
  run(): Promise<{ meta: { changes: number } }>;
}

export async function travelDb() {
  const { env } = await getCloudflareContext({ async: true });
  const db = (env as CloudflareEnv & { TRAVEL_DB?: { prepare(sql: string): Statement; batch(commands: Statement[]): Promise<unknown> } }).TRAVEL_DB;
  if (!db) throw new Error("TRAVEL_DB binding is missing");
  return db;
}

export type TravelDb = Awaited<ReturnType<typeof travelDb>>;
type RequestRow = { kind: TravelRequest["kind"]; departure_id: string | null; status: string; details: string; reference: string };
type DepartureRow = { details: string; website_seats: number };
type MetaRow = {
  reference: string;
  workflow_stage: string;
  branch: string;
  internal_notes: string;
  follow_up: string | null;
  confirmed_total: number | null;
  trip_details_json: string | null;
  updated_at: string;
};
type PaymentRow = {
  id: string;
  request_reference: string;
  amount: number;
  method: PaymentMethod;
  note: string;
  recorded_by: string;
  created_at: string;
};

export async function departures(db: TravelDb, since?: string): Promise<PublishedDeparture[]> {
  const sql = "SELECT details, website_seats FROM travel_departure_availability";
  const rows = since
    ? db.prepare(sql + " WHERE published = 1 AND status <> 'closed' AND start_date >= ? ORDER BY start_date, id").bind(since)
    : db.prepare(sql + " ORDER BY start_date, id");
  return (await rows.all<DepartureRow>()).results.map(readDeparture);
}

export async function getDeparture(db: TravelDb, id: string) {
  const row = await db.prepare("SELECT details, website_seats FROM travel_departure_availability WHERE id = ?").bind(id).first<DepartureRow>();
  return row && readDeparture(row);
}

function readDeparture(row: DepartureRow): PublishedDeparture {
  return { ...JSON.parse(row.details) as Departure, websiteSeats: row.website_seats };
}

export async function saveDeparture(db: TravelDb, row: Departure) {
  await db.prepare(`
    INSERT INTO travel_departures (id, package_slug, start_date, published, status, seats_total, seats_booked, details)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    ON CONFLICT(id) DO UPDATE SET package_slug = excluded.package_slug, start_date = excluded.start_date,
      published = excluded.published, status = excluded.status, seats_total = excluded.seats_total,
      seats_booked = excluded.seats_booked, details = excluded.details
  `).bind(row.id, row.packageSlug, row.startDate, Number(row.published), row.status, row.seatsTotal, row.seatsBooked, JSON.stringify(row)).run();
}

export function readRequest(record: RequestRow): TravelRequest {
  if (record.kind === "booking") {
    const row = JSON.parse(record.details) as Booking;
    return { kind: "booking", row: { ...row, status: record.status as Booking["status"] }, departureId: record.departure_id };
  }
  const row = JSON.parse(record.details) as Enquiry;
  return { kind: "quote", row: { ...row, status: record.status as Enquiry["status"] }, departureId: null };
}

export function normalizeContact(contact: string) {
  return contact.includes("@") ? contact.trim().toLowerCase() : contact.replace(/\D/g, "");
}

export async function enrichRequests(db: TravelDb, list: TravelRequest[], includeInternal = false): Promise<TravelRequest[]> {
  if (!list.length) return list;
  const refs = list.map((r) => r.row.reference);
  const placeholders = refs.map(() => "?").join(", ");

  const [metaRes, payRes] = await Promise.all([
    db.prepare(`SELECT reference, workflow_stage, branch, internal_notes, follow_up, confirmed_total, trip_details_json, updated_at FROM travel_request_meta WHERE reference IN (${placeholders})`)
      .bind(...refs)
      .all<MetaRow>()
      .catch(() => ({ results: [] as MetaRow[] })),
    db.prepare(`SELECT id, request_reference, amount, method, note, recorded_by, created_at FROM travel_payments WHERE request_reference IN (${placeholders}) ORDER BY created_at ASC`)
      .bind(...refs)
      .all<PaymentRow>()
      .catch(() => ({ results: [] as PaymentRow[] })),
  ]);

  const metaByRef = new Map<string, MetaRow>();
  for (const m of metaRes.results) metaByRef.set(m.reference, m);

  const payByRef = new Map<string, RequestPayment[]>();
  for (const p of payRes.results) {
    const arr = payByRef.get(p.request_reference) ?? [];
    arr.push({
      id: p.id,
      requestReference: p.request_reference,
      amount: p.amount,
      method: p.method,
      note: p.note,
      recordedBy: p.recorded_by,
      createdAt: p.created_at,
    });
    payByRef.set(p.request_reference, arr);
  }

  return list.map((item) => {
    const ref = item.row.reference;
    const meta = metaByRef.get(ref);
    let parsedDetails: ConfirmedTripDetails | null = null;
    if (meta?.trip_details_json) {
      try {
        parsedDetails = JSON.parse(meta.trip_details_json) as ConfirmedTripDetails;
      } catch {
        parsedDetails = null;
      }
    }
    const visibleDetails = includeInternal ? parsedDetails : (parsedDetails?.publishedToProfile ? parsedDetails : null);
    return {
      ...item,
      confirmedTotal: meta?.confirmed_total ?? null,
      tripDetails: visibleDetails,
      payments: payByRef.get(ref) ?? [],
      ...(includeInternal ? { internalNotes: meta?.internal_notes ?? "", followUp: meta?.follow_up ?? null } : {}),
    };
  });
}

export async function requests(db: TravelDb, travelerId?: string, offset = 0, includeInternal = false) {
  const statement = travelerId
    ? db.prepare("SELECT * FROM travel_requests WHERE traveler_id = ? ORDER BY created_at DESC, reference DESC LIMIT 51 OFFSET ?").bind(travelerId, offset)
    : db.prepare("SELECT * FROM travel_requests ORDER BY created_at DESC, reference DESC LIMIT 51 OFFSET ?").bind(offset);
  const rows = (await statement.all<RequestRow>()).results;
  const page = rows.slice(0, 50).map(readRequest);
  const enriched = await enrichRequests(db, page, includeInternal);
  return { requests: enriched, hasMore: rows.length > 50 };
}

export async function getRequestByReference(db: TravelDb, reference: string, includeInternal = false) {
  const row = await db.prepare("SELECT * FROM travel_requests WHERE reference = ?").bind(reference).first<RequestRow>();
  if (!row) return null;
  const [enriched] = await enrichRequests(db, [readRequest(row)], includeInternal);
  return enriched ?? null;
}

export async function getActiveDepartureHold(db: TravelDb, travelerId: string, departureId: string) {
  const row = await db
    .prepare("SELECT * FROM travel_requests WHERE traveler_id = ? AND departure_id = ? AND status IN ('held', 'confirmed', 'paid') LIMIT 1")
    .bind(travelerId, departureId)
    .first<RequestRow>();
  return row ? readRequest(row) : null;
}

export async function previousSubmission(db: TravelDb, key: string, travelerId: string | null, kind: TravelRequest["kind"]) {
  const record = await db.prepare("SELECT * FROM travel_requests WHERE request_key = ? AND traveler_id IS ? AND kind = ?")
    .bind(key, travelerId, kind).first<RequestRow>();
  return record && readRequest(record);
}

export async function insertRequest(db: TravelDb, request: TravelRequest, key: string, travelerId: string | null, today: string) {
  const { row } = request;
  const contact = request.kind === "booking" ? request.row.lead : request.row;
  const size = request.kind === "booking" ? request.row.adults + request.row.children : request.row.travellers;
  const values = [row.reference, key, travelerId, request.kind, request.departureId, size, row.status, normalizeContact(contact.email), normalizeContact(contact.phone), row.createdAt, JSON.stringify(row)];
  const insert = "INSERT INTO travel_requests (reference, request_key, traveler_id, kind, departure_id, party_size, status, email, phone, created_at, details)";
  if (request.kind === "booking" && request.departureId) {
    return db.prepare(`${insert} SELECT ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ? FROM travel_departure_availability
      WHERE id = ? AND package_slug = ? AND start_date = ? AND start_date >= ?
      AND published = 1 AND status IN ('open', 'filling') AND ? <= seats_total - seats_booked - website_seats
      ON CONFLICT(request_key) DO NOTHING
    `).bind(...values, request.departureId, request.row.packageSlug, request.row.startDate, today, size).run();
  }
  return db.prepare(`${insert} VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?) ON CONFLICT(request_key) DO NOTHING`).bind(...values).run();
}

export async function saveTripMeta(
  db: TravelDb,
  reference: string,
  payload: {
    confirmedTotal?: number | null;
    internalNotes?: string;
    followUp?: string | null;
    tripDetails?: ConfirmedTripDetails;
  },
) {
  const existing = await db
    .prepare("SELECT reference, internal_notes, follow_up, confirmed_total, trip_details_json FROM travel_request_meta WHERE reference = ?")
    .bind(reference)
    .first<MetaRow>();

  const now = new Date().toISOString();
  const nextTotal = payload.confirmedTotal !== undefined ? payload.confirmedTotal : (existing?.confirmed_total ?? null);
  const nextNotes = payload.internalNotes !== undefined ? payload.internalNotes : (existing?.internal_notes ?? "");
  const nextFollowUp = payload.followUp !== undefined ? payload.followUp : (existing?.follow_up ?? null);
  const nextDetails = payload.tripDetails !== undefined
    ? JSON.stringify({ ...payload.tripDetails, updatedAt: now })
    : (existing?.trip_details_json ?? null);

  await db.prepare(`
    INSERT INTO travel_request_meta (reference, workflow_stage, branch, internal_notes, follow_up, confirmed_total, trip_details_json, updated_at)
    VALUES (?, 'confirmed', 'pondicherry', ?, ?, ?, ?, ?)
    ON CONFLICT(reference) DO UPDATE SET
      internal_notes = excluded.internal_notes,
      follow_up = excluded.follow_up,
      confirmed_total = excluded.confirmed_total,
      trip_details_json = excluded.trip_details_json,
      updated_at = excluded.updated_at
  `).bind(reference, nextNotes, nextFollowUp, nextTotal, nextDetails, now).run();
}

export async function recordPayment(
  db: TravelDb,
  input: { reference: string; amount: number; method: PaymentMethod; note: string; recordedBy: string },
): Promise<RequestPayment> {
  const id = crypto.randomUUID();
  const createdAt = new Date().toISOString();
  await db.prepare(`
    INSERT INTO travel_payments (id, request_reference, amount, method, note, recorded_by, created_at)
    VALUES (?, ?, ?, ?, ?, ?, ?)
  `).bind(id, input.reference, input.amount, input.method, input.note, input.recordedBy, createdAt).run();
  return {
    id,
    requestReference: input.reference,
    amount: input.amount,
    method: input.method,
    note: input.note,
    recordedBy: input.recordedBy,
    createdAt,
  };
}

export async function removePayment(db: TravelDb, id: string) {
  return db.prepare("DELETE FROM travel_payments WHERE id = ?").bind(id).run();
}

export async function getUserProfile(db: TravelDb, userId: string): Promise<UserProfileInfo> {
  try {
    const row = await db.prepare("SELECT phone, city FROM travel_user_profiles WHERE user_id = ?").bind(userId).first<{ phone: string; city: string }>();
    return row ? { phone: row.phone ?? "", city: row.city ?? "" } : { phone: "", city: "" };
  } catch {
    return { phone: "", city: "" };
  }
}

export async function saveUserProfile(db: TravelDb, userId: string, phone: string, city: string) {
  const now = new Date().toISOString();
  await db.prepare(`
    INSERT INTO travel_user_profiles (user_id, phone, city, updated_at)
    VALUES (?, ?, ?, ?)
    ON CONFLICT(user_id) DO UPDATE SET phone = excluded.phone, city = excluded.city, updated_at = excluded.updated_at
  `).bind(userId, phone, city, now).run();
}

export async function getCmsCollection<T>(db: TravelDb, key: CmsKey): Promise<T | null> {
  try {
    const row = await db.prepare("SELECT value FROM travel_site_store WHERE key = ?").bind(key).first<{ value: string }>();
    if (!row?.value) return null;
    return JSON.parse(row.value) as T;
  } catch {
    return null;
  }
}

export async function saveCmsCollection<T>(db: TravelDb, key: CmsKey, value: T) {
  const now = new Date().toISOString();
  await db.prepare(`
    INSERT INTO travel_site_store (key, value, updated_at)
    VALUES (?, ?, ?)
    ON CONFLICT(key) DO UPDATE SET value = excluded.value, updated_at = excluded.updated_at
  `).bind(key, JSON.stringify(value), now).run();
}

export async function getStoredPackages(db: TravelDb): Promise<TravelPackage[] | null> {
  const parsed = await getCmsCollection<TravelPackage[]>(db, "packages");
  return Array.isArray(parsed) ? parsed : null;
}

export async function saveStoredPackages(db: TravelDb, list: TravelPackage[]) {
  await saveCmsCollection(db, "packages", list);
}

export async function getUserSaved(db: TravelDb, userId: string): Promise<string[]> {
  try {
    const { results } = await db
      .prepare("SELECT package_slug FROM travel_user_saved WHERE user_id = ? ORDER BY created_at DESC")
      .bind(userId)
      .all<{ package_slug: string }>();
    return results.map((r) => r.package_slug);
  } catch {
    return [];
  }
}

export async function toggleUserSaved(db: TravelDb, userId: string, slug: string): Promise<string[]> {
  const exists = await db
    .prepare("SELECT 1 FROM travel_user_saved WHERE user_id = ? AND package_slug = ?")
    .bind(userId, slug)
    .first();
  if (exists) {
    await db.prepare("DELETE FROM travel_user_saved WHERE user_id = ? AND package_slug = ?").bind(userId, slug).run();
  } else {
    await db
      .prepare("INSERT OR IGNORE INTO travel_user_saved (user_id, package_slug, created_at) VALUES (?, ?, ?)")
      .bind(userId, slug, new Date().toISOString())
      .run();
  }
  return getUserSaved(db, userId);
}

export async function mergeUserSaved(db: TravelDb, userId: string, slugs: string[]): Promise<string[]> {
  const now = new Date().toISOString();
  for (const slug of slugs.slice(0, 50)) {
    if (/^[a-z0-9-]{1,100}$/.test(slug)) {
      await db
        .prepare("INSERT OR IGNORE INTO travel_user_saved (user_id, package_slug, created_at) VALUES (?, ?, ?)")
        .bind(userId, slug, now)
        .run();
    }
  }
  return getUserSaved(db, userId);
}

export async function getUserAchievements(db: TravelDb, userId: string): Promise<UserAchievement[]> {
  try {
    const { results } = await db
      .prepare("SELECT slug, awarded_at AS awardedAt, source_ref AS sourceRef, awarded_by AS awardedBy FROM travel_user_achievements WHERE user_id = ? ORDER BY awarded_at DESC")
      .bind(userId)
      .all<UserAchievement>();
    return results;
  } catch {
    return [];
  }
}

export async function grantAchievement(db: TravelDb, userId: string, slug: string, sourceRef: string | null, awardedBy = "system") {
  await db
    .prepare("INSERT OR IGNORE INTO travel_user_achievements (user_id, slug, awarded_at, source_ref, awarded_by) VALUES (?, ?, ?, ?, ?)")
    .bind(userId, slug, new Date().toISOString(), sourceRef, awardedBy)
    .run();
}

export async function revokeAchievement(db: TravelDb, userId: string, slug: string) {
  await db.prepare("DELETE FROM travel_user_achievements WHERE user_id = ? AND slug = ?").bind(userId, slug).run();
}

export async function getRequestTravelerId(db: TravelDb, reference: string): Promise<string | null> {
  const row = await db.prepare("SELECT traveler_id FROM travel_requests WHERE reference = ?").bind(reference).first<{ traveler_id: string | null }>();
  return row?.traveler_id ?? null;
}

export async function getUserSubmittedReviews(db: TravelDb, userId: string): Promise<Record<string, { id: string; published: boolean }>> {
  try {
    const { results } = await db
      .prepare("SELECT id, booking_reference, published FROM travel_testimonials WHERE traveler_id = ? AND booking_reference IS NOT NULL AND booking_reference != ''")
      .bind(userId)
      .all<{ id: string; booking_reference: string; published: number }>();
    const map: Record<string, { id: string; published: boolean }> = {};
    for (const r of results) {
      map[r.booking_reference] = { id: r.id, published: Boolean(r.published) };
    }
    return map;
  } catch {
    return {};
  }
}

export async function createCustomerReview(
  db: TravelDb,
  input: {
    userId: string;
    bookingReference: string;
    customerName: string;
    destination: string;
    tripDuration: string;
    travelDate: string;
    rating: number;
    quote: string;
    photos: string[];
  },
) {
  const id = `rev-cust-${crypto.randomUUID().slice(0, 12)}`;
  const now = new Date().toISOString();
  await db
    .prepare(
      `INSERT INTO travel_testimonials
       (id, customer_name, destination, trip_duration, travel_date, rating, quote, source, photos, featured, sort_order, published, traveler_id, booking_reference, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, 'Verified Traveller', ?, 0, 50, 0, ?, ?, ?)`,
    )
    .bind(
      id,
      input.customerName,
      input.destination,
      input.tripDuration,
      input.travelDate,
      input.rating,
      input.quote,
      JSON.stringify(input.photos),
      input.userId,
      input.bookingReference,
      now,
    )
    .run();
  return { id, createdAt: now };
}

export async function getCustomersDirectory(db: TravelDb): Promise<CustomerSummary[]> {
  const [usersRes, profilesRes, reqsRes, paysRes, achRes] = await Promise.all([
    db.prepare("SELECT id, name, email, role, created_at FROM user ORDER BY created_at DESC LIMIT 200")
      .all<{ id: string; name: string; email: string; role: string; created_at: number }>(),
    db.prepare("SELECT user_id, phone, city FROM travel_user_profiles")
      .all<{ user_id: string; phone: string; city: string }>()
      .catch(() => ({ results: [] as { user_id: string; phone: string; city: string }[] })),
    db.prepare("SELECT reference, traveler_id, status FROM travel_requests WHERE traveler_id IS NOT NULL")
      .all<{ reference: string; traveler_id: string; status: string }>(),
    db.prepare("SELECT request_reference, amount FROM travel_payments")
      .all<{ request_reference: string; amount: number }>()
      .catch(() => ({ results: [] as { request_reference: string; amount: number }[] })),
    db.prepare("SELECT user_id, slug FROM travel_user_achievements")
      .all<{ user_id: string; slug: string }>()
      .catch(() => ({ results: [] as { user_id: string; slug: string }[] })),
  ]);

  const profMap = new Map(profilesRes.results.map((p) => [p.user_id, p]));
  const refToUser = new Map<string, string>();
  const bookCount = new Map<string, number>();
  const compCount = new Map<string, number>();
  for (const r of reqsRes.results) {
    refToUser.set(r.reference, r.traveler_id);
    bookCount.set(r.traveler_id, (bookCount.get(r.traveler_id) ?? 0) + 1);
    if (r.status === "completed") compCount.set(r.traveler_id, (compCount.get(r.traveler_id) ?? 0) + 1);
  }
  const paidByUser = new Map<string, number>();
  for (const p of paysRes.results) {
    const uid = refToUser.get(p.request_reference);
    if (uid) paidByUser.set(uid, (paidByUser.get(uid) ?? 0) + p.amount);
  }
  const achByUser = new Map<string, string[]>();
  for (const a of achRes.results) {
    const arr = achByUser.get(a.user_id) ?? [];
    arr.push(a.slug);
    achByUser.set(a.user_id, arr);
  }

  return usersRes.results.map((u) => {
    const prof = profMap.get(u.id);
    return {
      id: u.id,
      name: u.name,
      email: u.email,
      role: u.role,
      phone: prof?.phone ?? "",
      city: prof?.city ?? "",
      createdAt: u.created_at,
      bookingsCount: bookCount.get(u.id) ?? 0,
      completedCount: compCount.get(u.id) ?? 0,
      totalPaid: paidByUser.get(u.id) ?? 0,
      achievements: achByUser.get(u.id) ?? [],
    };
  });
}

export async function chatMessages(db: TravelDb, travelerId: string) {
  const { results } = await db.prepare(`
    SELECT id, sender, body, created_at AS createdAt FROM travel_messages
    WHERE traveler_id = ? ORDER BY sequence DESC LIMIT 150
  `).bind(travelerId).all<ChatMessage>();
  return results.reverse();
}

export async function chatThreads(db: TravelDb, offset: number) {
  const { results } = await db.prepare(`
    SELECT c.traveler_id AS travelerId, c.name, c.email, m.body AS lastMessage, m.sender AS lastSender
    FROM travel_conversations c JOIN travel_messages m ON m.sequence = (
      SELECT sequence FROM travel_messages WHERE traveler_id = c.traveler_id ORDER BY sequence DESC LIMIT 1
    )
    ORDER BY m.sequence DESC LIMIT 51 OFFSET ?
  `).bind(offset).all<ChatThread>();
  return { threads: results.slice(0, 50), hasMore: results.length > 50 };
}

export function messageInsert(db: TravelDb, travelerId: string, sender: ChatMessage["sender"], message: { id: string; body: string }) {
  return db.prepare(`
    INSERT INTO travel_messages (id, traveler_id, sender, body, created_at) VALUES (?, ?, ?, ?, ?)
    ON CONFLICT(traveler_id, id) DO NOTHING
  `).bind(message.id, travelerId, sender, message.body, new Date().toISOString());
}
