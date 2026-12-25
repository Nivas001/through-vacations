import type { TravelDb } from "@/lib/travel/db";
import { detectImageType } from "@/lib/travel/media";

/** Private files for the team, such as a hotel's confirmation. Never served to anyone else. */
export const MAX_FILE_BYTES = 5_000_000;
/** Base64 grows a third, and a D1 row stops at 2 MB. Divisible by 3, so the pieces join up exactly. */
const PART = 1_200_000;
const MAX_FILES = 10;

export type PrivateFile = { id: string; filename: string; byteSize: number; createdAt: string; uploadedBy: string };

/** The file's own signature decides its type; what the browser says can't be trusted. */
export const detectFileType = (bytes: Uint8Array) => (String.fromCharCode(...bytes.subarray(0, 5)) === "%PDF-" ? "application/pdf" as const : detectImageType(bytes));

export function toBase64(bytes: Uint8Array): string {
  let binary = "";
  for (let i = 0; i < bytes.length; i += 0x8000) binary += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  return btoa(binary);
}

export async function listFiles(db: TravelDb, documentId: string): Promise<PrivateFile[]> {
  return (await db.prepare("SELECT id, filename, byte_size AS byteSize, created_at AS createdAt, uploaded_by AS uploadedBy FROM travel_files WHERE document_id = ? ORDER BY created_at, id").bind(documentId).all<PrivateFile>()).results;
}

export async function saveFile(db: TravelDb, documentId: string, bytes: Uint8Array, type: string, filename: string, who: string): Promise<"saved" | "missing" | "full"> {
  const room = await db.prepare("SELECT (SELECT COUNT(*) FROM travel_files WHERE document_id = d.id) AS used FROM travel_documents d WHERE d.id = ? AND d.deleted_at IS NULL").bind(documentId).first<{ used: number }>();
  if (!room) return "missing";
  if (room.used >= MAX_FILES) return "full";
  const id = crypto.randomUUID();
  await db.batch([
    db.prepare("INSERT INTO travel_files (id, document_id, filename, content_type, byte_size, uploaded_by, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)").bind(id, documentId, filename, type, bytes.byteLength, who, new Date().toISOString()),
    ...Array.from({ length: Math.ceil(bytes.byteLength / PART) }, (_, part) =>
      db.prepare("INSERT INTO travel_file_parts (file_id, part, data_base64) VALUES (?, ?, ?)").bind(id, part, toBase64(bytes.subarray(part * PART, (part + 1) * PART)))),
  ]);
  return "saved";
}

export async function readFile(db: TravelDb, id: string): Promise<{ filename: string; type: string; bytes: Uint8Array<ArrayBuffer> } | null> {
  const file = await db.prepare("SELECT filename, content_type AS type, byte_size AS size FROM travel_files WHERE id = ?").bind(id).first<{ filename: string; type: string; size: number }>();
  if (!file) return null;
  const bytes = new Uint8Array(file.size);
  // One piece at a time, so a large file never needs one very large answer.
  for (let part = 0; part * PART < file.size; part++) {
    const row = await db.prepare("SELECT data_base64 AS data FROM travel_file_parts WHERE file_id = ? AND part = ?").bind(id, part).first<{ data: string }>();
    if (!row) return null;
    bytes.set(Uint8Array.from(atob(row.data), (char) => char.charCodeAt(0)), part * PART);
  }
  return { filename: file.filename, type: file.type, bytes };
}

/** The file's name and who added it. */
export const fileInfo = (db: TravelDb, id: string) => db.prepare("SELECT filename, uploaded_by AS uploadedBy FROM travel_files WHERE id = ?").bind(id).first<{ filename: string; uploadedBy: string }>();

export async function deleteFile(db: TravelDb, id: string): Promise<boolean> {
  const [, gone] = await db.batch([
    db.prepare("DELETE FROM travel_file_parts WHERE file_id = ?").bind(id),
    db.prepare("DELETE FROM travel_files WHERE id = ?").bind(id),
  ]);
  return gone.meta.changes > 0;
}
