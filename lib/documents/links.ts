import { getSigningSecret } from "@/lib/travel/invoice-sig";
import type { TravelDb } from "@/lib/travel/db";
import { isQuotation, offersOf, type Acceptance, type PageState, type Quotation, type SharedQuotation } from "./offers";
import type { DocumentKind } from "./kinds";
import type { DocumentStatus } from "./tour";

export type CustomerLink = { path: string; createdAt: string; openedAt: string | null };
export type CustomerAnswer = { id: string; kind: "accept" | "question"; version: number; name: string; message: string; option: number | null; optionName: string; price: number | null; at: string };

const TOKEN = /^[A-Za-z0-9_-]{24}$/;
const QUESTIONS_PER_HOUR = 5;
const QUESTIONS_IN_ALL = 40;
const encoder = new TextEncoder();

/** 144 bits that only this server can work out again. */
async function tokenFor(documentId: string, nonce: string): Promise<string> {
  const key = await crypto.subtle.importKey("raw", encoder.encode(await getSigningSecret()), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  const signature = new Uint8Array(await crypto.subtle.sign("HMAC", key, encoder.encode(`tv-quotation-link:${documentId}:${nonce}`)));
  return btoa(String.fromCharCode(...signature.subarray(0, 18))).replaceAll("+", "-").replaceAll("/", "_");
}
const hashOf = async (token: string) => Array.from(new Uint8Array(await crypto.subtle.digest("SHA-256", encoder.encode(token))), (b) => b.toString(16).padStart(2, "0")).join("");

export async function readLink(db: TravelDb, documentId: string): Promise<CustomerLink | null> {
  const row = await db.prepare("SELECT nonce, created_at, opened_at FROM travel_document_links WHERE document_id = ? AND off_at IS NULL").bind(documentId).first<{ nonce: string; created_at: string; opened_at: string | null }>();
  return row && { path: `/q/${await tokenFor(documentId, row.nonce)}`, createdAt: row.created_at, openedAt: row.opened_at };
}

/** Switches the link on, keeping the address it already has. */
export async function switchOnLink(db: TravelDb, documentId: string, who: string): Promise<CustomerLink> {
  const now = new Date().toISOString();
  const nonce = crypto.randomUUID();
  const hash = await hashOf(await tokenFor(documentId, nonce));
  await db.batch([
    db.prepare("INSERT INTO travel_document_links (token_hash, document_id, nonce, created_at, created_by) VALUES (?, ?, ?, ?, ?) ON CONFLICT DO NOTHING").bind(hash, documentId, nonce, now, who),
    db.prepare("INSERT INTO travel_document_events (document_id, at, who, what) SELECT ?, ?, ?, 'Customer link made' WHERE EXISTS (SELECT 1 FROM travel_document_links WHERE token_hash = ?)").bind(documentId, now, who, hash),
  ]);
  return (await readLink(db, documentId))!;
}

/** The old address stops working for good. Switching on again gives a new one. */
export async function switchOffLink(db: TravelDb, documentId: string, who: string): Promise<void> {
  const now = new Date().toISOString();
  await db.batch([
    db.prepare("INSERT INTO travel_document_events (document_id, at, who, what) SELECT ?1, ?2, ?3, 'Customer link switched off' WHERE EXISTS (SELECT 1 FROM travel_document_links WHERE document_id = ?1 AND off_at IS NULL)").bind(documentId, now, who),
    db.prepare("UPDATE travel_document_links SET off_at = ? WHERE document_id = ? AND off_at IS NULL").bind(now, documentId),
  ]);
}

export async function listAnswers(db: TravelDb, documentId: string): Promise<CustomerAnswer[]> {
  return (await db.prepare("SELECT id, kind, version, name, message, option_index AS option, option_name AS optionName, price, at FROM travel_document_answers WHERE document_id = ? ORDER BY at DESC, id LIMIT 60").bind(documentId).all<CustomerAnswer>()).results;
}

type LinkRow = { id: string; kind: DocumentKind; status: DocumentStatus; current: number; version: number; contents: string };
export type OpenLink = { documentId: string; hash: string; number: string; shared: SharedQuotation };

function stateOf(row: LinkRow, accepted: Acceptance | null, validUntil: string | undefined, today: string): PageState {
  if (row.status === "rejected" || row.status === "cancelled") return "closed";
  if (row.status === "confirmed") return "booked";
  // They are looking at an older version than the one the team is working on.
  if (row.current > row.version) return "changing";
  // The team can also mark a yes given by phone.
  if (row.status === "accepted" || accepted?.version === row.version) return "accepted";
  return row.status === "expired" || (validUntil && validUntil < today) ? "expired" : "open";
}

/** What a private address shows: exactly the last version that was sent. Null for any address that does not work. */
export async function openLink(db: TravelDb, token: string, today: string): Promise<OpenLink | null> {
  if (!TOKEN.test(token)) return null;
  const hash = await hashOf(token);
  const row = await db.prepare(`
    SELECT d.id, d.kind, d.status, d.version AS current, v.version, v.contents FROM travel_document_links l
    JOIN travel_documents d ON d.id = l.document_id AND d.deleted_at IS NULL
    JOIN travel_document_versions v ON v.document_id = d.id
    WHERE l.token_hash = ? AND l.off_at IS NULL ORDER BY v.version DESC LIMIT 1
  `).bind(hash).first<LinkRow>();
  if (!row || !isQuotation(row.kind)) return null;
  const yes = await db.prepare("SELECT version, name, option_index AS option, option_name AS optionName, price, at FROM travel_document_answers WHERE document_id = ? AND kind = 'accept' ORDER BY version DESC LIMIT 1").bind(row.id).first<Acceptance>();
  const quotation = { kind: row.kind, contents: JSON.parse(row.contents) } as Quotation;
  return {
    documentId: row.id, hash, number: quotation.contents.number,
    shared: { ...quotation, version: row.version, state: stateOf(row, yes, quotation.contents.validUntil, today), accepted: yes?.version === row.version ? yes : null },
  };
}

/** The customer's own browser has shown the page. Link previews in chat apps never get this far. */
export async function markViewed(db: TravelDb, link: OpenLink): Promise<void> {
  const now = new Date().toISOString();
  const first = "(SELECT 1 FROM travel_documents WHERE id = ?1 AND status IN ('draft', 'pending', 'sent'))";
  await db.batch([
    db.prepare("UPDATE travel_document_links SET opened_at = ? WHERE token_hash = ?").bind(now, link.hash),
    db.prepare(`INSERT INTO travel_document_events (document_id, at, who, what) SELECT ?1, ?2, 'Customer', 'Opened the customer link' WHERE EXISTS ${first}`).bind(link.documentId, now),
    db.prepare("UPDATE travel_documents SET status = 'viewed' WHERE id = ? AND status IN ('draft', 'pending', 'sent')").bind(link.documentId),
  ]);
}

/**
 * Records a yes to one option of one version. Everything is checked again inside the write, so a change by the team
 * at the same moment can't leave a yes to a price that is no longer offered.
 */
export async function acceptOffer(db: TravelDb, link: OpenLink, input: { version: number; option: number; name: string }): Promise<"accepted" | "changed" | "no-price"> {
  const { shared, documentId } = link;
  const offer = offersOf(shared)[input.option];
  if (shared.state !== "open" || shared.version !== input.version || !offer) return "changed";
  if (!offer.price) return "no-price";
  const id = crypto.randomUUID();
  const now = new Date().toISOString();
  const [added] = await db.batch([
    db.prepare(`
      INSERT INTO travel_document_answers (id, document_id, version, kind, name, option_index, option_name, price, at)
      SELECT ?1, d.id, ?3, 'accept', ?4, ?5, ?6, ?7, ?8 FROM travel_documents d
      WHERE d.id = ?2 AND d.deleted_at IS NULL AND d.version = ?3 AND d.status IN ('draft', 'pending', 'sent', 'viewed')
        AND EXISTS (SELECT 1 FROM travel_document_links WHERE token_hash = ?9 AND off_at IS NULL)
      ON CONFLICT DO NOTHING
    `).bind(id, documentId, input.version, input.name, input.option, offer.name, offer.price, now, link.hash),
    db.prepare("UPDATE travel_documents SET status = 'accepted' WHERE id = ? AND EXISTS (SELECT 1 FROM travel_document_answers WHERE id = ?)").bind(documentId, id),
    db.prepare("INSERT INTO travel_document_events (document_id, at, who, what) SELECT ?, ?, 'Customer', ? WHERE EXISTS (SELECT 1 FROM travel_document_answers WHERE id = ?)").bind(documentId, now, `Accepted ${offer.name}`, id),
  ]);
  return added.meta.changes > 0 ? "accepted" : "changed";
}

/** False when too many questions came from one page, which a person would not send. */
export async function askQuestion(db: TravelDb, link: OpenLink, input: { name: string; message: string }): Promise<boolean> {
  const id = crypto.randomUUID();
  const now = new Date();
  const [added] = await db.batch([
    db.prepare(`
      INSERT INTO travel_document_answers (id, document_id, version, kind, name, message, at) SELECT ?1, ?2, ?3, 'question', ?4, ?5, ?6
      WHERE (SELECT COUNT(*) FROM travel_document_answers WHERE document_id = ?2 AND kind = 'question' AND at > ?7) < ${QUESTIONS_PER_HOUR}
        AND (SELECT COUNT(*) FROM travel_document_answers WHERE document_id = ?2 AND kind = 'question') < ${QUESTIONS_IN_ALL}
    `).bind(id, link.documentId, link.shared.version, input.name, input.message, now.toISOString(), new Date(now.getTime() - 3_600_000).toISOString()),
    db.prepare("INSERT INTO travel_document_events (document_id, at, who, what) SELECT ?, ?, 'Customer', 'Asked a question' WHERE EXISTS (SELECT 1 FROM travel_document_answers WHERE id = ?)").bind(link.documentId, now.toISOString(), id),
  ]);
  return added.meta.changes > 0;
}
