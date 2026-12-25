import { getCloudflareContext } from "@opennextjs/cloudflare";
import type { Booking, Departure, Enquiry, PaymentMethod, TravelPackage } from "@/lib/types";
import { paymentSummary } from "./booking";
import { bookingStates, quoteStates } from "./types";
import type {
  ChatMessage, ChatThread, CmsKey, ConfirmedTripDetails, CustomerSummary, FloatingBannerConfig, PublishedDeparture,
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
  const db = (env as CloudflareEnv & { TRAVEL_DB?: { prepare(sql: string): Statement; batch(commands: Statement[]): Promise<{ meta: { changes: number } }[]> } }).TRAVEL_DB;
  if (!db) throw new Error("TRAVEL_DB binding is missing");
  return db;
}

export type TravelDb = Awaited<ReturnType<typeof travelDb>>;
type RequestRow = { kind: TravelRequest["kind"]; departure_id: string | null; status: string; details: string; reference: string; traveler_id?: string | null };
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

export async function expireStaleHolds(db: TravelDb) {
  await db
    .prepare(
      `UPDATE travel_requests
       SET status = 'cancelled'
       WHERE kind = 'booking'
         AND status = 'held'
         AND unixepoch(COALESCE(json_extract(details, '$.holdExpiresAt'), datetime(created_at, '+48 hours'))) < unixepoch('now')`,
    )
    .bind()
    .run()
    .catch(() => {});
}

export async function departures(db: TravelDb, since?: string): Promise<PublishedDeparture[]> {
  await expireStaleHolds(db);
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

/**
 * Saves a trip. A new one is only added, never written over another. A change is saved only if nobody else has
 * saved the trip since `savedAt`, and never brings back a deleted trip.
 */
export async function saveDeparture(db: TravelDb, trip: Departure, create: boolean): Promise<"saved" | "exists" | "missing" | "changed"> {
  const row = { ...trip, savedAt: new Date().toISOString() };
  const values = [row.packageSlug, row.startDate, Number(row.published), row.status, row.seatsTotal, row.seatsBooked, JSON.stringify(row)];
  if (create) {
    const added = await db.prepare(`
      INSERT INTO travel_departures (package_slug, start_date, published, status, seats_total, seats_booked, details, id)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?) ON CONFLICT(id) DO NOTHING
    `).bind(...values, row.id).run();
    return added.meta.changes > 0 ? "saved" : "exists";
  }
  const updated = await db.prepare(`
    UPDATE travel_departures SET package_slug = ?, start_date = ?, published = ?, status = ?, seats_total = ?, seats_booked = ?, details = ?
    WHERE id = ? AND json_extract(details, '$.savedAt') IS ?
  `).bind(...values, row.id, trip.savedAt ?? null).run();
  if (updated.meta.changes > 0) return "saved";
  return (await getDeparture(db, row.id)) ? "changed" : "missing";
}

/** Everyone who booked a group trip, newest first, including cancelled bookings. */
export async function departureBookings(db: TravelDb, id: string, offset = 0) {
  await expireStaleHolds(db);
  const { results } = await db.prepare("SELECT * FROM travel_requests WHERE departure_id = ? ORDER BY created_at DESC, reference DESC LIMIT 51 OFFSET ?").bind(id, offset).all<RequestRow>();
  const page = results.slice(0, 50).map((row) => ({ ...readRequest(row), hasAccount: Boolean(row.traveler_id) }));
  return { requests: await enrichRequests(db, page, true), hasMore: results.length > 50 };
}

/** Switches off the floating banner when it is about this trip. True when it was on. */
export async function stopTripBanner(db: TravelDb, id: string): Promise<boolean> {
  const banner = await getCmsCollection<FloatingBannerConfig>(db, "floating_banner");
  if (!banner?.enabled || banner.departureId !== id) return false;
  await saveCmsCollection(db, "floating_banner", { ...banner, enabled: false, updatedAt: new Date().toISOString() });
  return true;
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
  const page = rows.slice(0, 50).map((row) => (includeInternal ? { ...readRequest(row), hasAccount: Boolean(row.traveler_id) } : readRequest(row)));
  const enriched = await enrichRequests(db, page, includeInternal);
  return { requests: enriched, hasMore: rows.length > 50 };
}

export async function getRequestByReference(db: TravelDb, reference: string, includeInternal = false) {
  const row = await db.prepare("SELECT * FROM travel_requests WHERE reference = ?").bind(reference).first<RequestRow>();
  if (!row) return null;
  const [enriched] = await enrichRequests(db, [{ ...readRequest(row), ...(includeInternal ? { hasAccount: Boolean(row.traveler_id) } : {}) }], includeInternal);
  return enriched ?? null;
}

export async function updateRequestStatus(db: TravelDb, reference: string, status: TravelRequest["row"]["status"]) {
  const booking = bookingStates.some((state) => state === status);
  const quote = quoteStates.some((state) => state === status);
  // A hold that has run out no longer keeps its seats, so it must pass the free-seats check like any other booking.
  await expireStaleHolds(db);
  if (status === "held") {
    // Blocking seats again needs a new end time, or the old one would cancel the booking straight away.
    const held = await db.prepare(`
      UPDATE travel_requests SET status = 'held',
        details = CASE WHEN status = 'held' THEN details ELSE json_set(details, '$.holdExpiresAt', strftime('%Y-%m-%dT%H:%M:%SZ', 'now', '+' || COALESCE(
          (SELECT CAST(json_extract(d.details, '$.holdHours') AS INTEGER) FROM travel_departures d WHERE d.id = travel_requests.departure_id), 48) || ' hours')) END
      WHERE reference = ? AND kind = 'booking' AND departure_id IS NOT NULL
    `).bind(reference).run();
    return held.meta.changes > 0;
  }
  const updated = await db.prepare(
    "UPDATE travel_requests SET status = ? WHERE reference = ? AND ((kind = 'booking' AND ?) OR (kind = 'quote' AND ?))",
  ).bind(status, reference, Number(booking), Number(quote)).run();
  return updated.meta.changes > 0;
}

/** Keeps Confirmed and Paid true to the recorded payments after a payment is deleted or the price changes. */
export async function matchStatusToPayments(db: TravelDb, reference: string): Promise<TravelRequest | null> {
  const trip = await getRequestByReference(db, reference, true);
  if (trip?.kind !== "booking") return trip;
  const { total, paidInFull } = paymentSummary(trip);
  if (!total) return trip;
  const next = trip.row.status === "paid" && !paidInFull ? "confirmed" : trip.row.status === "confirmed" && paidInFull ? "paid" : null;
  if (!next || !(await updateRequestStatus(db, reference, next))) return trip;
  return { ...trip, row: { ...trip.row, status: next } };
}

export async function getActiveDepartureHold(db: TravelDb, travelerId: string, departureId: string) {
  await expireStaleHolds(db);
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
    await expireStaleHolds(db);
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
  if (payload.confirmedTotal === undefined && payload.internalNotes === undefined
    && payload.followUp === undefined && payload.tripDetails === undefined) return;

  const now = new Date().toISOString();
  const details = payload.tripDetails === undefined ? null : JSON.stringify({ ...payload.tripDetails, updatedAt: now });

  await db.prepare(`
    INSERT INTO travel_request_meta (reference, workflow_stage, branch, internal_notes, follow_up, confirmed_total, trip_details_json, updated_at)
    VALUES (?, 'confirmed', 'pondicherry', ?, ?, ?, ?, ?)
    ON CONFLICT(reference) DO UPDATE SET
      internal_notes = CASE WHEN ? THEN excluded.internal_notes ELSE travel_request_meta.internal_notes END,
      follow_up = CASE WHEN ? THEN excluded.follow_up ELSE travel_request_meta.follow_up END,
      confirmed_total = CASE WHEN ? THEN excluded.confirmed_total ELSE travel_request_meta.confirmed_total END,
      trip_details_json = CASE WHEN ? THEN excluded.trip_details_json ELSE travel_request_meta.trip_details_json END,
      updated_at = excluded.updated_at
  `).bind(
    reference, payload.internalNotes ?? "", payload.followUp ?? null, payload.confirmedTotal ?? null, details, now,
    Number(payload.internalNotes !== undefined), Number(payload.followUp !== undefined),
    Number(payload.confirmedTotal !== undefined), Number(payload.tripDetails !== undefined),
  ).run();
}

export async function recordPayment(
  db: TravelDb,
  input: {
    reference: string;
    amount: number;
    method: PaymentMethod;
    note: string;
    recordedBy: string;
    bookingStatus?: "confirmed" | "paid";
    confirmedTotal?: number | null;
    /** The price this payment counts towards; two people recording at once must not go past it. */
    limit?: number | null;
  },
): Promise<RequestPayment | null> {
  const id = crypto.randomUUID();
  const createdAt = new Date().toISOString();
  // Keep seat confirmation, the receipt and any price adjustment in one D1 transaction.
  const commands = [db.prepare(`
    INSERT INTO travel_payments (id, request_reference, amount, method, note, recorded_by, created_at)
    SELECT ?, reference, ?, ?, ?, ?, ? FROM travel_requests
    WHERE reference = ? AND (
      ? IS NULL OR (kind = 'booking' AND (
        status IN ('new', 'contacted', 'confirmed', 'paid')
        OR (status = 'held'
          AND unixepoch(COALESCE(json_extract(details, '$.holdExpiresAt'), datetime(created_at, '+48 hours'))) >= unixepoch('now'))
      ))
    ) AND (
      ? IS NULL OR ? + (SELECT COALESCE(SUM(p.amount), 0) FROM travel_payments p WHERE p.request_reference = travel_requests.reference) <= ?
    )
  `).bind(id, input.amount, input.method, input.note, input.recordedBy, createdAt,
    input.reference, input.bookingStatus ?? null, input.limit ?? null, input.amount, input.limit ?? null)];

  if (input.bookingStatus) {
    commands.push(db.prepare(`
      UPDATE travel_requests SET status = ?
      WHERE reference = ? AND (? = 'paid' OR status <> 'paid')
        AND EXISTS (SELECT 1 FROM travel_payments WHERE id = ?)
    `).bind(input.bookingStatus, input.reference, input.bookingStatus, id));
  }
  if (input.confirmedTotal !== undefined) {
    commands.push(db.prepare(`
      INSERT INTO travel_request_meta (reference, confirmed_total, updated_at)
      SELECT ?, ?, ? WHERE EXISTS (SELECT 1 FROM travel_payments WHERE id = ?)
      ON CONFLICT(reference) DO UPDATE SET confirmed_total = excluded.confirmed_total, updated_at = excluded.updated_at
    `).bind(input.reference, input.confirmedTotal, createdAt, id));
  }
  const [insert] = await db.batch(commands);
  if (!insert.meta.changes) return null;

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

/** Deletes a payment and returns the booking it belonged to, or null when it was already gone. */
export async function removePayment(db: TravelDb, id: string): Promise<string | null> {
  const row = await db.prepare("DELETE FROM travel_payments WHERE id = ? RETURNING request_reference").bind(id).first<{ request_reference: string }>();
  return row?.request_reference ?? null;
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
      .prepare("SELECT slug, awarded_at AS awardedAt, source_ref AS sourceRef, awarded_by AS awardedBy, revealed_at AS revealedAt, notified_at AS notifiedAt FROM travel_user_achievements WHERE user_id = ? AND awarded_by <> 'revoked' ORDER BY awarded_at DESC")
      .bind(userId)
      .all<UserAchievement>();
    return results;
  } catch {
    return [];
  }
}

export async function markAchievementSeen(db: TravelDb, userId: string, slug: string, action: "notify" | "reveal") {
  const column = action === "notify" ? "notified_at" : "revealed_at";
  const result = await db.prepare(`UPDATE travel_user_achievements SET ${column} = COALESCE(${column}, ?) WHERE user_id = ? AND slug = ? AND awarded_by <> 'revoked'`)
    .bind(new Date().toISOString(), userId, slug).run();
  return result.meta.changes > 0;
}

export async function grantAchievement(db: TravelDb, userId: string, slug: string, sourceRef: string | null, awardedBy = "system") {
  await db
    .prepare(`INSERT INTO travel_user_achievements (user_id, slug, awarded_at, source_ref, awarded_by) VALUES (?, ?, ?, ?, ?)
      ON CONFLICT(user_id, slug) DO UPDATE SET awarded_at = excluded.awarded_at, source_ref = excluded.source_ref, awarded_by = excluded.awarded_by, revealed_at = NULL, notified_at = NULL
      WHERE travel_user_achievements.awarded_by = 'revoked' AND excluded.awarded_by <> 'system'`)
    .bind(userId, slug, new Date().toISOString(), sourceRef, awardedBy)
    .run();
}

/** Kept as a "revoked" row, because a deleted one was given again automatically at the customer's next visit. Only the team can give it back. */
export async function revokeAchievement(db: TravelDb, userId: string, slug: string) {
  await db.prepare("UPDATE travel_user_achievements SET awarded_by = 'revoked' WHERE user_id = ? AND slug = ?").bind(userId, slug).run();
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
    packageSlug?: string;
    tripDuration: string;
    travelDate: string;
    rating: number;
    quote: string;
    photos: string[];
  },
) {
  const id = `rev-cust-${crypto.randomUUID().slice(0, 12)}`;
  const now = new Date().toISOString();
  const slug = (input.packageSlug ?? "").trim();
  await db
    .prepare(
      `INSERT INTO travel_testimonials
       (id, customer_name, destination, package_slug, trip_duration, travel_date, rating, quote, source, photos, featured, sort_order, published, traveler_id, booking_reference, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'Verified Traveller', ?, 0, 50, 0, ?, ?, ?)`,
    )
    .bind(
      id,
      input.customerName,
      input.destination,
      slug,
      input.tripDuration,
      input.travelDate,
      input.rating,
      input.quote,
      JSON.stringify(input.photos),
      input.userId,
      input.bookingReference,
      now,
    )
    .run()
    .catch(() =>
      db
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
        .run(),
    );
  return { id, createdAt: now };
}

export async function getCustomersDirectory(db: TravelDb, offset = 0): Promise<{ customers: CustomerSummary[]; hasMore: boolean; total: number }> {
  const pageSize = 200;
  const count = await db.prepare("SELECT COUNT(*) AS n FROM user").bind().first<{ n: number }>();
  const { results } = await db.prepare(`
    WITH customer_page AS (
      SELECT id, name, email, role, created_at FROM user
      ORDER BY created_at DESC, id DESC LIMIT ? OFFSET ?
    )
    SELECT u.id, u.name, u.email, u.role, u.created_at AS createdAt,
      COALESCE(p.phone, '') AS phone, COALESCE(p.city, '') AS city,
      (SELECT COUNT(*) FROM travel_requests r WHERE r.traveler_id = u.id AND r.kind = 'booking' AND r.status <> 'cancelled') AS bookingsCount,
      (SELECT COUNT(*) FROM travel_requests r WHERE r.traveler_id = u.id AND r.status = 'completed') AS completedCount,
      COALESCE((
        SELECT SUM(payment.amount)
        FROM travel_requests r
        JOIN travel_payments payment ON payment.request_reference = r.reference
        WHERE r.traveler_id = u.id
      ), 0) AS totalPaid,
      (SELECT json_group_array(a.slug ORDER BY a.slug) FROM travel_user_achievements a WHERE a.user_id = u.id AND a.awarded_by <> 'revoked') AS achievements
    FROM customer_page u
    LEFT JOIN travel_user_profiles p ON p.user_id = u.id
    ORDER BY u.created_at DESC, u.id DESC
  `).bind(pageSize + 1, offset).all<Omit<CustomerSummary, "achievements"> & { achievements: string }>();

  return {
    customers: results.slice(0, pageSize).map((row) => ({ ...row, achievements: JSON.parse(row.achievements) as string[] })),
    hasMore: results.length > pageSize,
    total: count?.n ?? results.length,
  };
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
