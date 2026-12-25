import type { TravelDb } from "@/lib/travel/db";
import { extractIndianMobile } from "@/lib/phone";
import { formatINR } from "@/lib/site";
import type { TourQuotation } from "./contents";
import { fromOldItinerary, isOldItinerary } from "./legacy";
import { priceOption } from "./pricing";
import { customerContents } from "./tour-contents";
import { blankCosts, DEFAULT_SETTINGS, STATUSES, type DocumentSettings, type DocumentStatus, type TourCosts, type TourDetails, type TourStay } from "./tour";

type Row = {
  id: string; number: string | null; thv_id: string | null; status: DocumentStatus; version: number; title: string; guest: string; destination: string;
  start_date: string; valid_until: string; price: string; details: string; saved_at: string; saved_by: string; costs?: string | null;
};
export type DocumentSummary = { id: string; number: string; thvId: string; status: DocumentStatus; title: string; guest: string; destination: string; startDate: string; validUntil: string; price: string; savedAt: string };
export type DocumentEvent = { at: string; who: string; what: string };
export type TourDocument = {
  id: string; savedAt: string; number: string; thvId: string; status: DocumentStatus; version: number;
  details: TourDetails; costs: TourCosts; events: DocumentEvent[]; versions: { version: number; sentAt: string }[];
};
export type NumberSeries = { name: "thv" | "tour"; prefix: string; next: number };
export type ClientMatch = { id: string; name: string; phone: string; whatsapp: string; email: string };
export type SavedHotel = Pick<TourStay, "hotel" | "location" | "category" | "description" | "mapUrl" | "photos"> & { id: string };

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

export async function listTours(db: TravelDb, filter: { search: string; status: string; month: string; offset: number }, today: string): Promise<{ documents: DocumentSummary[]; hasMore: boolean }> {
  // "Expired" is worked out from the date, so it is right without anyone changing it.
  const shown = `CASE WHEN status IN ('pending', 'sent', 'viewed', 'amended') AND valid_until <> '' AND valid_until < ?5 THEN 'expired' ELSE status END`;
  const { results } = await db.prepare(`
    SELECT id, number, thv_id, ${shown} AS status, title, guest, destination, start_date, valid_until, price, saved_at FROM travel_documents
    WHERE kind = 'tour' AND deleted_at IS NULL
      AND (?1 = '%%' OR ${["number", "thv_id", "guest", "contact", "title", "destination"].map((c) => `${c} LIKE ?1 ESCAPE '\\'`).join(" OR ")})
      AND (?2 = '' OR ${shown} = ?2) AND (?3 = '' OR substr(start_date, 1, 7) = ?3)
    ORDER BY saved_at DESC, id LIMIT ${PAGE + 1} OFFSET ?4
  `).bind(like(filter.search), filter.status, filter.month, filter.offset, today).all<Row>();
  return {
    hasMore: results.length > PAGE,
    documents: results.slice(0, PAGE).map((r) => ({
      id: r.id, number: r.number ?? "", thvId: r.thv_id ?? "", status: r.status, title: r.title, guest: r.guest, destination: r.destination,
      startDate: r.start_date, validUntil: r.valid_until, price: r.price, savedAt: r.saved_at,
    })),
  };
}

export async function getTour(db: TravelDb, id: string): Promise<TourDocument | null> {
  const row = await db.prepare(`
    SELECT d.*, c.details AS costs FROM travel_documents d LEFT JOIN travel_document_costs c ON c.document_id = d.id WHERE d.id = ? AND d.kind = 'tour' AND d.deleted_at IS NULL
  `).bind(id).first<Row>();
  if (!row) return null;
  const [events, versions] = await Promise.all([
    db.prepare("SELECT at, who, what FROM travel_document_events WHERE document_id = ? ORDER BY sequence DESC LIMIT 100").bind(id).all<DocumentEvent>(),
    db.prepare("SELECT version, sent_at AS sentAt FROM travel_document_versions WHERE document_id = ? ORDER BY version DESC").bind(id).all<{ version: number; sentAt: string }>(),
  ]);
  const saved = JSON.parse(row.details) as TourDetails;
  const form = isOldItinerary(saved) ? fromOldItinerary(saved, (await getSettings(db)).settings) : { details: saved, costs: row.costs ? JSON.parse(row.costs) as TourCosts : blankCosts() };
  return { id: row.id, savedAt: row.saved_at, number: row.number ?? "", thvId: row.thv_id ?? "", status: row.status, version: row.version, ...form, events: events.results, versions: versions.results };
}

export async function getSentVersion(db: TravelDb, id: string, version: number): Promise<TourQuotation | null> {
  const row = await db.prepare("SELECT contents FROM travel_document_versions WHERE document_id = ? AND version = ?").bind(id, version).first<{ contents: string }>();
  return row && JSON.parse(row.contents) as TourQuotation;
}

/** The saved customer with this phone or email, or a new one. */
async function clientFor(db: TravelDb, details: TourDetails, now: string): Promise<{ id: string; add?: ReturnType<TravelDb["prepare"]> } | null> {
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

const priceLabel = (tour: TourDetails, costs: TourCosts) => {
  const prices = tour.options.map((option) => priceOption(tour, costs, option).price).filter(Boolean);
  if (!prices.length) return "";
  return prices.length === 1 ? formatINR(prices[0]) : `${formatINR(Math.min(...prices))} to ${formatINR(Math.max(...prices))}`;
};

const event = (db: TravelDb, id: string, now: string, who: string, what: string) =>
  db.prepare("INSERT INTO travel_document_events (document_id, at, who, what) SELECT ?1, ?2, ?3, ?4 WHERE EXISTS (SELECT 1 FROM travel_documents WHERE id = ?1 AND saved_at = ?2)").bind(id, now, who, what);

/** What a customer would notice. Company details are left out: changing those is not a change to a quotation. */
const seenByCustomer = (contents: TourQuotation) => JSON.stringify({ ...contents, company: null, signature: null });

/** `savedAt` is when the copy being edited was last saved, or null for a new quotation. */
export async function saveTour(db: TravelDb, input: { id: string; savedAt: string | null; details: TourDetails; costs: TourCosts }, who: string): Promise<"saved" | "changed" | "missing"> {
  const { id, savedAt, costs } = input;
  const now = new Date().toISOString();
  const client = await clientFor(db, input.details, now);
  const details = { ...input.details, clientId: client?.id ?? "" };
  const json = JSON.stringify(details);
  const existing = await db.prepare("SELECT number, thv_id, status, version, details, saved_at, deleted_at FROM travel_documents WHERE id = ?").bind(id).first<Row & { deleted_at: string | null }>();
  if (existing?.deleted_at || (!existing && savedAt !== null)) return "missing";
  if (existing && existing.saved_at !== savedAt) {
    // The first try reached us but its answer was lost: the same quotation again is not a mistake.
    return savedAt === null && existing.details === json ? "saved" : "changed";
  }

  let { status, version } = existing ?? { status: "draft" as DocumentStatus, version: 1 };
  const sent = existing && await getSentVersion(db, id, version);
  const amended = Boolean(sent && seenByCustomer(sent) !== seenByCustomer(customerContents(details, costs, DEFAULT_SETTINGS, { thvId: existing!.thv_id ?? "", number: existing!.number ?? "" })));
  if (amended) {
    version += 1;
    status = "amended";
  }

  const columns = [details.title, details.guest, [details.phone, details.whatsapp, details.email].filter(Boolean).join(" "), details.destination, details.startDate, details.validUntil, priceLabel(details, costs), json, status, version, client?.id ?? null, now, who];
  const saved = "EXISTS (SELECT 1 FROM travel_documents WHERE id = ?1 AND saved_at = ?2)";
  const steps = [
    ...(client?.add ? [client.add] : []),
    existing
      ? db.prepare(`
          UPDATE travel_documents SET title = ?3, guest = ?4, contact = ?5, destination = ?6, start_date = ?7, valid_until = ?8, price = ?9, details = ?10, status = ?11, version = ?12, client_id = ?13, saved_at = ?14, saved_by = ?15
          WHERE id = ?1 AND saved_at = ?2 AND deleted_at IS NULL
        `).bind(id, savedAt, ...columns)
      : db.prepare(`
          INSERT INTO travel_documents (id, kind, title, guest, contact, destination, start_date, valid_until, price, details, status, version, client_id, saved_at, saved_by, created_at)
          VALUES (?1, 'tour', ?2, ?3, ?4, ?5, ?6, ?7, ?8, ?9, ?10, ?11, ?12, ?13, ?14, ?13) ON CONFLICT(id) DO NOTHING
        `).bind(id, ...columns),
    // Numbers are taken once, in one go with the save, and only ever count up.
    db.prepare("UPDATE travel_number_series SET next = next + 1 WHERE name IN ('thv', 'tour') AND EXISTS (SELECT 1 FROM travel_documents WHERE id = ?1 AND saved_at = ?2 AND thv_id IS NULL)").bind(id, now),
    db.prepare(`
      UPDATE travel_documents SET
        thv_id = (SELECT prefix || printf('%0' || width || 'd', next - 1) FROM travel_number_series WHERE name = 'thv'),
        number = (SELECT prefix || printf('%0' || width || 'd', next - 1) FROM travel_number_series WHERE name = 'tour')
      WHERE id = ?1 AND saved_at = ?2 AND thv_id IS NULL
    `).bind(id, now),
    db.prepare(`INSERT INTO travel_document_costs (document_id, details) SELECT ?1, ?3 WHERE ${saved} ON CONFLICT(document_id) DO UPDATE SET details = excluded.details`).bind(id, now, JSON.stringify(costs)),
    event(db, id, now, who, !existing ? "Created" : amended ? `Changed after sending, now version ${version}` : "Saved changes"),
    ...hotelSteps(db, details, now),
  ];
  const results = await db.batch(steps);
  if (results[client?.add ? 1 : 0].meta.changes > 0) return "saved";
  return "changed";
}

const hotelId = (stay: Pick<TourStay, "hotel" | "location">) => `${stay.hotel}|${stay.location}`.toLowerCase().replace(/\s+/g, " ");

/** Remembers each hotel for next time. A blank here never wipes something saved before. */
function hotelSteps(db: TravelDb, details: TourDetails, now: string) {
  const hotels = new Map<string, { hotel: string; location: string; known: object }>();
  for (const stay of details.options.flatMap((o) => o.stays)) {
    if (!stay.hotel) continue;
    const { hotel, location, category, description, mapUrl, photos } = stay;
    const filled = Object.fromEntries(Object.entries({ category, description, mapUrl, photos }).filter(([, value]) => value.length));
    // The same hotel can be in several options, filled in more fully in one of them.
    hotels.set(hotelId(stay), { hotel, location, known: { ...hotels.get(hotelId(stay))?.known, ...filled } });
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
  return results.map((row) => ({ category: "", description: "", mapUrl: "", photos: [], ...(JSON.parse(row.details) as object), id: row.id, hotel: row.name, location: row.location }));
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

export async function setStatus(db: TravelDb, id: string, status: DocumentStatus, who: string): Promise<boolean> {
  const now = new Date().toISOString();
  const [changed] = await db.batch([
    db.prepare("UPDATE travel_documents SET status = ? WHERE id = ? AND deleted_at IS NULL").bind(status, id),
    db.prepare("INSERT INTO travel_document_events (document_id, at, who, what) SELECT ?1, ?2, ?3, ?4 WHERE EXISTS (SELECT 1 FROM travel_documents WHERE id = ?1 AND deleted_at IS NULL)").bind(id, now, who, `Status set to ${STATUSES[status]}`),
  ]);
  return changed.meta.changes > 0;
}

/** Keeps exactly what the customer is being sent. Sending the same version again changes nothing that was kept. */
export async function recordSent(db: TravelDb, doc: TourDocument, how: string, who: string): Promise<void> {
  const now = new Date().toISOString();
  const { settings } = await getSettings(db);
  const contents = JSON.stringify(customerContents(doc.details, doc.costs, settings, doc));
  await db.batch([
    db.prepare("INSERT INTO travel_document_versions (document_id, version, contents, sent_at) VALUES (?, ?, ?, ?) ON CONFLICT DO NOTHING").bind(doc.id, doc.version, contents, now),
    db.prepare("UPDATE travel_documents SET status = 'sent' WHERE id = ? AND status IN ('draft', 'pending', 'amended', 'expired')").bind(doc.id),
    db.prepare("INSERT INTO travel_document_events (document_id, at, who, what) VALUES (?, ?, ?, ?)").bind(doc.id, now, who, how),
  ]);
}

/** Erases the customer's details and keeps only the numbers, so they are never used twice. */
export async function deleteDocument(db: TravelDb, id: string): Promise<boolean> {
  const [gone] = await db.batch([
    db.prepare("UPDATE travel_documents SET title = '', guest = '', contact = '', destination = '', price = '', client_id = NULL, details = '{}', deleted_at = ? WHERE id = ? AND deleted_at IS NULL").bind(new Date().toISOString(), id),
    db.prepare("DELETE FROM travel_document_costs WHERE document_id = ?").bind(id),
    db.prepare("DELETE FROM travel_document_versions WHERE document_id = ?").bind(id),
    db.prepare("DELETE FROM travel_document_events WHERE document_id = ?").bind(id),
  ]);
  return gone.meta.changes > 0;
}
