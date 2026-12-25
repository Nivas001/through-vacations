import { plusDays } from "@/lib/travel/group-trips";
import type { TravelDb } from "@/lib/travel/db";
import { ticketDates, type TicketQuoteDetails } from "./ticket";

/**
 * Passport details and dates of birth, needed only to book a flight. They are kept apart from the quotation, so they
 * can't reach a customer's page, a PDF, a copy or an unsaved draft, and are erased some time after the trip.
 */
export type Papers = { /** The passenger's id on the quotation. */ id: string; born: string; passport: string; expires: string; country: string };
export const KEEP_DAYS = 90;

export const papersCount = async (db: TravelDb, documentId: string) => (await db.prepare("SELECT json_array_length(details) AS n FROM travel_document_papers WHERE document_id = ?").bind(documentId).first<{ n: number }>())?.n ?? 0;
export const readPapers = async (db: TravelDb, documentId: string): Promise<Papers[]> => {
  const row = await db.prepare("SELECT details FROM travel_document_papers WHERE document_id = ?").bind(documentId).first<{ details: string }>();
  return row ? JSON.parse(row.details) as Papers[] : [];
};

/** Replaces what was kept. Nothing filled in erases it. False when there is no such flight quotation. */
export async function savePapers(db: TravelDb, documentId: string, papers: Papers[], who: string): Promise<boolean> {
  const known = await db.prepare("SELECT 1 AS yes FROM travel_documents WHERE id = ? AND kind = 'flight' AND deleted_at IS NULL").bind(documentId).first();
  if (!known) return false;
  const filled = papers.filter((p) => p.born || p.passport || p.expires || p.country);
  if (!filled.length) await erasePapers(db, documentId);
  else {
    await db.prepare("INSERT INTO travel_document_papers (document_id, details, saved_by, saved_at) VALUES (?1, ?2, ?3, ?4) ON CONFLICT(document_id) DO UPDATE SET details = excluded.details, saved_by = excluded.saved_by, saved_at = excluded.saved_at")
      .bind(documentId, JSON.stringify(filled), who, new Date().toISOString()).run();
  }
  return true;
}
export const erasePapers = async (db: TravelDb, documentId: string) => { await db.prepare("DELETE FROM travel_document_papers WHERE document_id = ?").bind(documentId).run(); };

type Jobs = { prepare(query: string): { bind(...values: unknown[]): { run(): Promise<{ meta: { changes: number } }> }; all<T = Record<string, unknown>>(): Promise<{ results: T[] }> } };
/** Runs by itself every few hours. Counts from the last day of the trip, or from when they were typed if it has no date. */
export async function eraseOldPapers(db: Jobs, today: string): Promise<number> {
  const { results } = await db.prepare("SELECT p.document_id AS id, p.saved_at AS savedAt, d.details FROM travel_document_papers p JOIN travel_documents d ON d.id = p.document_id").all<{ id: string; savedAt: string; details: string }>();
  let erased = 0;
  for (const { id, savedAt, details } of results) {
    const quote = JSON.parse(details) as Partial<TicketQuoteDetails>;
    const last = quote.journeys && quote.tripType ? ticketDates({ journeys: quote.journeys, tripType: quote.tripType }).last : "";
    if (plusDays(last || savedAt.slice(0, 10), KEEP_DAYS) >= today) continue;
    erased += (await db.prepare("DELETE FROM travel_document_papers WHERE document_id = ?").bind(id).run()).meta.changes;
  }
  return erased;
}
