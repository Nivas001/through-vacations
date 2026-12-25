import type { TravelDb } from "@/lib/travel/db";
import { extractIndianMobile } from "@/lib/phone";
import type { HotelInfo } from "./hotel";
import { type DocumentKind } from "./kinds";
import { listAnswers, readLink, type CustomerAnswer, type CustomerLink } from "./links";
import { isQuotation } from "./offers";
import { fromOldItinerary, isOldItinerary } from "./legacy";
import { RULES, type Forms } from "./rules";
import { DEFAULT_SETTINGS, STATUSES, blankCosts, type DocumentSettings, type DocumentStatus, type TourDetails } from "./tour";

type Row = {
  id: string; kind: DocumentKind; parent_id: string | null; number: string | null; thv_id: string | null; status: DocumentStatus; version: number; title: string; guest: string; destination: string;
  start_date: string; valid_until: string; price: string; details: string; saved_at: string; saved_by: string; booking_ref: string; costs?: string | null;
};
export type DocumentSummary = { id: string; number: string; thvId: string; status: DocumentStatus; title: string; guest: string; destination: string; startDate: string; validUntil: string; price: string; savedAt: string };
export type DocumentEvent = { at: string; who: string; what: string };
export type RelatedDocument = { id: string; kind: DocumentKind; number: string; title: string; status: DocumentStatus };
export type SavedDocument<K extends DocumentKind = DocumentKind> = Forms[K] & {
  id: string; kind: K; parentId: string | null; savedAt: string; number: string; thvId: string; status: DocumentStatus; version: number;
  events: DocumentEvent[]; versions: { version: number; sentAt: string }[];
  /** Other documents for the same trip. */
  related: RelatedDocument[];
  /** The booking this belongs to, or "". */
  bookingRef: string;
  /** The customer's private page, and what they answered there. */
  link: CustomerLink | null;
  answers: CustomerAnswer[];
  /** Set when the person reading may not see costs: `costs` then holds only selling prices. */
  costsHidden?: boolean;
  belowCost?: boolean;
};
export type NumberSeries = { name: "thv" | DocumentKind; prefix: string; next: number };
export type ClientMatch = { id: string; name: string; phone: string; whatsapp: string; email: string };
export type SavedHotel = HotelInfo & { id: string };
export type BookingMatch = { reference: string; name: string; phone: string; email: string; title: string; startDate: string };

const PAGE = 50;
const like = (search: string) => `%${search.trim().slice(0, 60).replace(/[\\%_]/g, "\\$&")}%`;
const phoneKey = (phone: string) => {
  const digits = phone.replace(/\D/g, "");
  return digits.length >= 10 ? extractIndianMobile(phone).length === 10 ? extractIndianMobile(phone) : digits.slice(-10) : "";
};

export async function getSettings(db: TravelDb): Promise<{ settings: DocumentSettings; savedAt: string | null }> {
  const row = await db.prepare("SELECT value, saved_at FROM travel_document_settings WHERE id = 1").bind().first<{ value: string; saved_at: string }>();
  return row ? { settings: { ...DEFAULT_SETTINGS, ...(JSON.parse(row.value) as DocumentSettings) }, savedAt: row.saved_at } : { settings: DEFAULT_SETTINGS, savedAt: null };
}

export async function getSeries(db: TravelDb): Promise<NumberSeries[]> {
  return (await db.prepare("SELECT name, prefix, next FROM travel_number_series ORDER BY name").bind().all<NumberSeries>()).results;
}

/** False when someone else saved the settings first. The next number can only go up, so none is ever repeated. */
export async function saveSettings(db: TravelDb, savedAt: string | null, settings: DocumentSettings, series: NumberSeries[]): Promise<boolean> {
  const now = new Date().toISOString();
  const [saved] = await db.batch([
    db.prepare(`
      INSERT INTO travel_document_settings (id, value, saved_at) SELECT 1, ?1, ?2 WHERE ?3 IS NOT NULL OR NOT EXISTS (SELECT 1 FROM travel_document_settings)
      ON CONFLICT(id) DO UPDATE SET value = excluded.value, saved_at = excluded.saved_at WHERE travel_document_settings.saved_at = ?3
    `).bind(JSON.stringify(settings), now, savedAt),
    ...series.map(({ name, prefix, next }) => db.prepare(`
      UPDATE travel_number_series SET prefix = ?2, next = MAX(next, ?3) WHERE name = ?1 AND EXISTS (SELECT 1 FROM travel_document_settings WHERE saved_at = ?4)
    `).bind(name, prefix, next, now)),
  ]);
  return saved.meta.changes > 0;
}

export async function listDocuments(db: TravelDb, kind: DocumentKind, filter: { search: string; status: string; month: string; offset: number }, today: string): Promise<{ documents: DocumentSummary[]; hasMore: boolean }> {
  // "Expired" is worked out from the date, so it is right without anyone changing it.
  const shown = `CASE WHEN status IN ('pending', 'sent', 'viewed', 'amended') AND valid_until <> '' AND valid_until < ?5 THEN 'expired' ELSE status END`;
  const { results } = await db.prepare(`
    SELECT id, number, thv_id, ${shown} AS status, title, guest, destination, start_date, valid_until, price, saved_at FROM travel_documents
    WHERE kind = ?6 AND deleted_at IS NULL
      AND (?1 = '%%' OR ${["number", "thv_id", "guest", "contact", "title", "destination", "booking_ref"].map((c) => `${c} LIKE ?1 ESCAPE '\\'`).join(" OR ")})
      AND (?2 = '' OR ${shown} = ?2) AND (?3 = '' OR substr(start_date, 1, 7) = ?3)
    ORDER BY saved_at DESC, id LIMIT ${PAGE + 1} OFFSET ?4
  `).bind(like(filter.search), filter.status, filter.month, filter.offset, today, kind).all<Row>();
  return {
    hasMore: results.length > PAGE,
    documents: results.slice(0, PAGE).map((r) => ({
      id: r.id, number: r.number ?? "", thvId: r.thv_id ?? "", status: r.status, title: r.title, guest: r.guest, destination: r.destination,
      startDate: r.start_date, validUntil: r.valid_until, price: r.price, savedAt: r.saved_at,
    })),
  };
}

export async function getDocument<K extends DocumentKind = DocumentKind>(db: TravelDb, id: string, kind?: K): Promise<SavedDocument<K> | null> {
  const row = await db.prepare("SELECT d.*, c.details AS costs FROM travel_documents d LEFT JOIN travel_document_costs c ON c.document_id = d.id WHERE d.id = ? AND d.deleted_at IS NULL").bind(id).first<Row>();
  if (!row || (kind && row.kind !== kind)) return null;
  const page = isQuotation(row.kind);
  const [events, versions, related, link, answers] = await Promise.all([
    db.prepare("SELECT at, who, what FROM travel_document_events WHERE document_id = ? ORDER BY sequence DESC LIMIT 100").bind(id).all<DocumentEvent>(),
    db.prepare("SELECT version, sent_at AS sentAt FROM travel_document_versions WHERE document_id = ? ORDER BY version DESC").bind(id).all<{ version: number; sentAt: string }>(),
    row.thv_id ? db.prepare("SELECT id, kind, number, title, status FROM travel_documents WHERE thv_id = ? AND id <> ? AND deleted_at IS NULL ORDER BY created_at LIMIT 50").bind(row.thv_id, id).all<RelatedDocument>() : { results: [] },
    page ? readLink(db, id) : null,
    page ? listAnswers(db, id) : [],
  ]);
  const saved = JSON.parse(row.details) as Forms[K]["details"];
  const form = row.kind === "tour" && isOldItinerary(saved)
    ? fromOldItinerary(saved, (await getSettings(db)).settings) as Forms[K]
    : { details: saved, costs: row.costs ? JSON.parse(row.costs) : blankCosts() } as Forms[K];
  return {
    ...form, id: row.id, kind: row.kind as K, parentId: row.parent_id, savedAt: row.saved_at, number: row.number ?? "", thvId: row.thv_id ?? "", status: row.status, version: row.version,
    events: events.results, versions: versions.results, related: related.results, bookingRef: row.booking_ref, link, answers,
  };
}

export async function getSentVersion(db: TravelDb, id: string, version: number): Promise<object | null> {
  const row = await db.prepare("SELECT contents FROM travel_document_versions WHERE document_id = ? AND version = ?").bind(id, version).first<{ contents: string }>();
  return row && JSON.parse(row.contents) as object;
}

/** The saved customer with this phone or email, or a new one. */
async function clientFor(db: TravelDb, details: Pick<TourDetails, "clientId" | "guest" | "phone" | "whatsapp" | "email">, now: string): Promise<{ id: string; add?: ReturnType<TravelDb["prepare"]> } | null> {
  const key = phoneKey(details.phone);
  if (details.clientId) {
    const chosen = await db.prepare("SELECT id FROM travel_clients WHERE id = ?").bind(details.clientId).first<{ id: string }>();
    if (chosen) return chosen;
  }
  if (!details.guest || (!key && !details.email)) return null;
  const known = await db.prepare("SELECT id FROM travel_clients WHERE (?1 <> '' AND phone_key = ?1) OR (?2 <> '' AND email = ?2) ORDER BY (phone_key = ?1) DESC, created_at LIMIT 1").bind(key, details.email).first<{ id: string }>();
  if (known) return known;
  const id = crypto.randomUUID();
  return {
    id,
    add: db.prepare("INSERT INTO travel_clients (id, name, phone, phone_key, whatsapp, email, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)").bind(id, details.guest, details.phone, key, details.whatsapp, details.email, now),
  };
}

const event = (db: TravelDb, id: string, now: string, who: string, what: string) =>
  db.prepare("INSERT INTO travel_document_events (document_id, at, who, what) SELECT ?1, ?2, ?3, ?4 WHERE EXISTS (SELECT 1 FROM travel_documents WHERE id = ?1 AND saved_at = ?2)").bind(id, now, who, what);

/** What a customer would notice. Company details and the cover photo are left out: changing those is not a change to a quotation. */
const seenByCustomer = (contents: object) => JSON.stringify(Object.entries(contents).filter(([key]) => !["company", "signature", "cover"].includes(key)));

/** `savedAt` is when the copy being edited was last saved, or null for a new quotation. */
export async function saveDocument<K extends DocumentKind>(db: TravelDb, kind: K, input: Forms[K] & { id: string; savedAt: string | null; parentId: string | null }, who: string): Promise<"saved" | "changed" | "missing"> {
  const { id, savedAt, costs } = input;
  const now = new Date().toISOString();
  const client = await clientFor(db, input.details, now);
  const details = { ...input.details, clientId: client?.id ?? "" };
  const form = { details, costs } as Forms[K];
  const rules = RULES[kind];
  const json = JSON.stringify(details);
  const existing = await db.prepare("SELECT kind, number, thv_id, status, version, details, saved_at, deleted_at FROM travel_documents WHERE id = ?").bind(id).first<Row & { deleted_at: string | null }>();
  if (existing?.deleted_at || (!existing && savedAt !== null) || (existing && existing.kind !== kind)) return "missing";
  if (existing && existing.saved_at !== savedAt) {
    // The first try reached us but its answer was lost: the same quotation again is not a mistake.
    return savedAt === null && existing.details === json ? "saved" : "changed";
  }

  let { status, version } = existing ?? { status: "draft" as DocumentStatus, version: 1 };
  const kept = existing && await getSentVersion(db, id, version);
  // A copy kept for the customer link, before anyone sent it or opened it, simply follows the changes.
  const unsent = Boolean(kept && ["draft", "pending"].includes(status));
  const sent = unsent ? null : kept;
  const amended = Boolean(sent && seenByCustomer(sent) !== seenByCustomer(JSON.parse(JSON.stringify(rules.contents(form, DEFAULT_SETTINGS, { thvId: existing!.thv_id ?? "", number: existing!.number ?? "" })))));
  if (amended) {
    version += 1;
    status = "amended";
  }

  const shown = rules.columns(form);
  const columns = [shown.title, details.guest, [details.phone, details.whatsapp, details.email].filter(Boolean).join(" "), shown.destination, shown.startDate, shown.validUntil, shown.price, json, status, version, client?.id ?? null, now, who, shown.bookingRef];
  const saved = "EXISTS (SELECT 1 FROM travel_documents WHERE id = ?1 AND saved_at = ?2)";
  const steps = [
    ...(client?.add ? [client.add] : []),
    existing
      ? db.prepare(`
          UPDATE travel_documents SET title = ?3, guest = ?4, contact = ?5, destination = ?6, start_date = ?7, valid_until = ?8, price = ?9, details = ?10, status = CASE WHEN ?12 > version THEN ?11 ELSE status END, version = ?12, client_id = ?13, saved_at = ?14, saved_by = ?15, booking_ref = CASE WHEN kind LIKE '%-voucher' THEN ?16 ELSE booking_ref END
          WHERE id = ?1 AND saved_at = ?2 AND deleted_at IS NULL
        `).bind(id, savedAt, ...columns)
      : db.prepare(`
          INSERT INTO travel_documents (id, title, guest, contact, destination, start_date, valid_until, price, details, status, version, client_id, saved_at, saved_by, booking_ref, created_at, kind, parent_id, thv_id)
          VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8, ?9, ?10, ?11, ?12, ?13, ?14, ?15, ?13, ?16, ?17, (SELECT thv_id FROM travel_documents WHERE id = ?17)) ON CONFLICT(id) DO NOTHING
        `).bind(id, ...columns, kind, input.parentId),
    // Numbers are taken once, in one go with the save, and only ever count up. A voucher made from a quotation already has its THV ID.
    db.prepare("UPDATE travel_number_series SET next = next + 1 WHERE name = 'thv' AND EXISTS (SELECT 1 FROM travel_documents WHERE id = ?1 AND saved_at = ?2 AND thv_id IS NULL)").bind(id, now),
    db.prepare("UPDATE travel_number_series SET next = next + 1 WHERE name = ?3 AND EXISTS (SELECT 1 FROM travel_documents WHERE id = ?1 AND saved_at = ?2 AND number IS NULL)").bind(id, now, kind),
    db.prepare(`
      UPDATE travel_documents SET
        thv_id = COALESCE(thv_id, (SELECT prefix || printf('%0' || width || 'd', next - 1) FROM travel_number_series WHERE name = 'thv')),
        number = COALESCE(number, (SELECT prefix || printf('%0' || width || 'd', next - 1) FROM travel_number_series WHERE name = ?3))
      WHERE id = ?1 AND saved_at = ?2 AND (thv_id IS NULL OR number IS NULL)
    `).bind(id, now, kind),
    db.prepare(`INSERT INTO travel_document_costs (document_id, details) SELECT ?1, ?3 WHERE ${saved} ON CONFLICT(document_id) DO UPDATE SET details = excluded.details`).bind(id, now, JSON.stringify(costs)),
    event(db, id, now, who, !existing ? "Created" : amended ? `Changed after sending, now version ${version}` : "Saved changes"),
    ...(unsent ? [db.prepare("UPDATE travel_document_versions SET contents = ?1 WHERE document_id = ?2 AND version = ?3 AND EXISTS (SELECT 1 FROM travel_documents WHERE id = ?2 AND saved_at = ?4 AND status IN ('draft', 'pending'))")
      .bind(JSON.stringify(rules.contents(form, (await getSettings(db)).settings, { thvId: existing!.thv_id ?? "", number: existing!.number ?? "" })), id, version, now)] : []),
    ...hotelSteps(db, rules.hotels(details), now),
  ];
  const results = await db.batch(steps);
  if (results[client?.add ? 1 : 0].meta.changes > 0) return "saved";
  return "changed";
}

const hotelId = (name: string, city: string) => `${name}|${city}`.toLowerCase().replace(/\s+/g, " ");

/** Remembers each hotel for next time. A blank here never wipes something saved before. */
function hotelSteps(db: TravelDb, list: Partial<HotelInfo>[], now: string) {
  const hotels = new Map<string, { hotel: string; location: string; known: object }>();
  for (const { name = "", city = "", ...rest } of list) {
    if (!name) continue;
    const id = hotelId(name, city);
    const filled = Object.fromEntries(Object.entries(rest).filter(([, value]) => value?.length));
    // The same hotel can be in several options, filled in more fully in one of them.
    hotels.set(id, { hotel: name, location: city, known: { ...hotels.get(id)?.known, ...filled } });
  }
  return [...hotels].slice(0, 40).map(([id, { hotel, location, known }]) => {
    return db.prepare(`
      INSERT INTO travel_hotels (id, name, location, details, saved_at) VALUES (?1, ?2, ?3, ?4, ?5)
      ON CONFLICT(id) DO UPDATE SET details = json_patch(travel_hotels.details, excluded.details), saved_at = excluded.saved_at
    `).bind(id, hotel, location, JSON.stringify(known), now);
  });
}

export async function searchHotels(db: TravelDb, search: string): Promise<SavedHotel[]> {
  const { results } = await db.prepare("SELECT id, name, location, details FROM travel_hotels WHERE name LIKE ?1 ESCAPE '\\' OR location LIKE ?1 ESCAPE '\\' ORDER BY saved_at DESC LIMIT 50").bind(like(search)).all<{ id: string; name: string; location: string; details: string }>();
  return results.map((row) => ({ category: "", address: "", phone: "", reception: "", email: "", website: "", description: "", mapUrl: "", photos: [], ...(JSON.parse(row.details) as object), id: row.id, name: row.name, city: row.location }));
}

export const deleteHotel = async (db: TravelDb, id: string) => (await db.prepare("DELETE FROM travel_hotels WHERE id = ?").bind(id).run()).meta.changes > 0;

/** People quoted before, then people with an account on the website. */
export async function searchClients(db: TravelDb, search: string): Promise<ClientMatch[]> {
  if (search.trim().length < 2) return [];
  const digits = search.replace(/\D/g, "");
  const { results } = await db.prepare(`
    SELECT id, name, phone, whatsapp, email, 0 AS account FROM travel_clients WHERE name LIKE ?1 ESCAPE '\\' OR email LIKE ?1 ESCAPE '\\' OR (?2 <> '' AND phone_key LIKE '%' || ?2 || '%')
    UNION ALL
    SELECT '' AS id, u.name, COALESCE(p.phone, '') AS phone, '' AS whatsapp, u.email, 1 AS account FROM user u LEFT JOIN travel_user_profiles p ON p.user_id = u.id
    WHERE (u.name LIKE ?1 ESCAPE '\\' OR u.email LIKE ?1 ESCAPE '\\' OR (?2 <> '' AND p.phone LIKE '%' || ?2 || '%')) AND NOT EXISTS (SELECT 1 FROM travel_clients c WHERE c.email = u.email)
    ORDER BY account, name LIMIT 8
  `).bind(like(search), digits.length >= 4 ? digits.slice(-10) : "").all<ClientMatch>();
  return results.map(({ id, name, phone, whatsapp, email }) => ({ id, name, phone, whatsapp, email }));
}

/** Everything made for one booking: the quotation it came from, and the vouchers for the same trip. */
export async function documentsOfBooking(db: TravelDb, reference: string): Promise<RelatedDocument[]> {
  if (!reference) return [];
  return (await db.prepare(`
    SELECT id, kind, number, title, status FROM travel_documents WHERE deleted_at IS NULL AND (booking_ref = ?1
      OR (kind LIKE '%-voucher' AND booking_ref = '' AND parent_id IN (SELECT id FROM travel_documents WHERE booking_ref = ?1)))
    ORDER BY created_at LIMIT 50
  `).bind(reference).all<RelatedDocument>()).results;
}

/** Bookings and custom trip requests, to link a voucher to. */
export async function searchBookings(db: TravelDb, search: string): Promise<BookingMatch[]> {
  if (search.trim().length < 2) return [];
  const { results } = await db.prepare(`
    SELECT reference, phone, email, kind, details FROM travel_requests
    WHERE reference LIKE ?1 ESCAPE '\\' OR email LIKE ?1 ESCAPE '\\' OR phone LIKE ?1 ESCAPE '\\' OR json_extract(details, '$.lead.name') LIKE ?1 ESCAPE '\\' OR json_extract(details, '$.name') LIKE ?1 ESCAPE '\\'
    ORDER BY created_at DESC LIMIT 8
  `).bind(like(search)).all<{ reference: string; phone: string; email: string; kind: string; details: string }>();
  return results.map(({ reference, phone, email, kind, details }) => {
    const row = JSON.parse(details) as { lead?: { name?: string }; name?: string; packageTitle?: string; destinations?: string; startDate?: string };
    return { reference, phone, email, name: row.lead?.name ?? row.name ?? "", title: (kind === "booking" ? row.packageTitle : row.destinations) ?? "", startDate: row.startDate ?? "" };
  });
}

export async function setStatus(db: TravelDb, id: string, status: DocumentStatus, who: string): Promise<boolean> {
  const now = new Date().toISOString();
  const [changed] = await db.batch([
    db.prepare("UPDATE travel_documents SET status = ? WHERE id = ? AND deleted_at IS NULL").bind(status, id),
    db.prepare("INSERT INTO travel_document_events (document_id, at, who, what) SELECT ?1, ?2, ?3, ?4 WHERE EXISTS (SELECT 1 FROM travel_documents WHERE id = ?1 AND deleted_at IS NULL)").bind(id, now, who, `Status set to ${STATUSES[status]}`),
  ]);
  return changed.meta.changes > 0;
}

/** Keeps exactly what the customer can see. A version that is already kept is left alone. */
export async function keepVersion<K extends DocumentKind>(db: TravelDb, doc: SavedDocument<K>): Promise<void> {
  const { settings } = await getSettings(db);
  const contents = JSON.stringify(RULES[doc.kind].contents(doc, settings, { thvId: doc.thvId, number: doc.number }));
  await db.prepare("INSERT INTO travel_document_versions (document_id, version, contents, sent_at) VALUES (?, ?, ?, ?) ON CONFLICT DO NOTHING").bind(doc.id, doc.version, contents, new Date().toISOString()).run();
}

/** Keeps the version and marks it as sent. Sending the same version again changes nothing that was kept. */
export async function recordSent<K extends DocumentKind>(db: TravelDb, doc: SavedDocument<K>, how: string, who: string): Promise<void> {
  const now = new Date().toISOString();
  await keepVersion(db, doc);
  await db.batch([
    // It may have been kept earlier, for the customer link. This is the moment it was sent.
    db.prepare("UPDATE travel_document_versions SET sent_at = ? WHERE document_id = ? AND version = ? AND EXISTS (SELECT 1 FROM travel_documents WHERE id = ? AND status IN ('draft', 'pending'))").bind(now, doc.id, doc.version, doc.id),
    db.prepare("UPDATE travel_documents SET status = 'sent' WHERE id = ? AND status IN ('draft', 'pending', 'amended', 'expired')").bind(doc.id),
    db.prepare("INSERT INTO travel_document_events (document_id, at, who, what) VALUES (?, ?, ?, ?)").bind(doc.id, now, who, how),
  ]);
}

/** Erases the customer's details and keeps only the numbers, so they are never used twice. */
export async function deleteDocument(db: TravelDb, id: string): Promise<boolean> {
  const [gone] = await db.batch([
    db.prepare("UPDATE travel_documents SET title = '', guest = '', contact = '', destination = '', price = '', client_id = NULL, booking_ref = '', details = '{}', deleted_at = ? WHERE id = ? AND deleted_at IS NULL").bind(new Date().toISOString(), id),
    db.prepare("DELETE FROM travel_file_parts WHERE file_id IN (SELECT id FROM travel_files WHERE document_id = ?)").bind(id),
    db.prepare("DELETE FROM travel_files WHERE document_id = ?").bind(id),
    db.prepare("DELETE FROM travel_document_papers WHERE document_id = ?").bind(id),
    db.prepare("DELETE FROM travel_document_costs WHERE document_id = ?").bind(id),
    db.prepare("DELETE FROM travel_document_versions WHERE document_id = ?").bind(id),
    db.prepare("DELETE FROM travel_document_events WHERE document_id = ?").bind(id),
    db.prepare("DELETE FROM travel_document_links WHERE document_id = ?").bind(id),
    db.prepare("DELETE FROM travel_document_answers WHERE document_id = ?").bind(id),
  ]);
  return gone.meta.changes > 0;
}
