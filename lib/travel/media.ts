import type { TravelDb } from "./db";

/** D1 rows stop at 2 MB and base64 adds a third, so 1.4 MB is the largest photo that always fits. */
export const MAX_MEDIA_BYTES = 1_400_000;
export const MEDIA_ID = /^m_[a-f0-9]{32}$/;
export const MEDIA_PATH = "/api/media/";

export type SiteMedia = { id: string; url: string; filename: string; byteSize: number; createdAt: string };

/** Reads the file's own signature: the browser-supplied type cannot be trusted. */
export function detectImageType(bytes: Uint8Array): "image/jpeg" | "image/png" | "image/webp" | null {
  const ascii = (from: number, to: number) => String.fromCharCode(...bytes.subarray(from, to));
  if (bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) return "image/jpeg";
  if (bytes[0] === 0x89 && ascii(1, 4) === "PNG") return "image/png";
  if (ascii(0, 4) === "RIFF" && ascii(8, 12) === "WEBP") return "image/webp";
  return null;
}

function toBase64(bytes: Uint8Array): string {
  let binary = "";
  for (let i = 0; i < bytes.length; i += 0x8000) binary += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  return btoa(binary);
}

export async function saveMedia(db: TravelDb, bytes: Uint8Array, contentType: string, filename: string, uploadedBy: string) {
  const id = `m_${crypto.randomUUID().replaceAll("-", "")}`;
  await db
    .prepare("INSERT INTO travel_media (id, content_type, filename, data_base64, byte_size, uploaded_by) VALUES (?, ?, ?, ?, ?, ?)")
    .bind(id, contentType, filename, toBase64(bytes), bytes.byteLength, uploadedBy)
    .run();
  return { id, url: `${MEDIA_PATH}${id}` };
}

export async function listMedia(db: TravelDb): Promise<SiteMedia[]> {
  const { results } = await db
    .prepare("SELECT id, filename, byte_size AS byteSize, created_at AS createdAt FROM travel_media ORDER BY created_at DESC, id LIMIT 200")
    .bind()
    .all<Omit<SiteMedia, "url">>();
  return results.map((row) => ({ ...row, url: `${MEDIA_PATH}${row.id}` }));
}

/** Refuses while a saved website record or review still shows the photo, or a quotation or saved hotel uses it. */
export async function deleteMedia(db: TravelDb, id: string): Promise<"deleted" | "in-use" | "missing"> {
  const used = await db
    .prepare("SELECT 1 AS used FROM travel_site_store WHERE instr(value, ?1) > 0 UNION ALL SELECT 1 FROM travel_testimonials WHERE instr(photos, ?1) > 0 UNION ALL SELECT 1 FROM travel_documents WHERE instr(details, ?1) > 0 UNION ALL SELECT 1 FROM travel_document_versions WHERE instr(contents, ?1) > 0 UNION ALL SELECT 1 FROM travel_hotels WHERE instr(details, ?1) > 0 LIMIT 1")
    .bind(id)
    .first();
  if (used) return "in-use";
  const { meta } = await db.prepare("DELETE FROM travel_media WHERE id = ?").bind(id).run();
  return meta.changes ? "deleted" : "missing";
}

type MediaReader = {
  prepare(sql: string): { bind(...values: string[]): { first<T>(): Promise<T | null> } };
};

/** Serves one stored photo. Shared by the public route and the worker's image optimiser. */
export async function mediaResponse(db: MediaReader, id: string): Promise<Response> {
  const missing = () => new Response("Not found", { status: 404, headers: { "Cache-Control": "no-store" } });
  if (!MEDIA_ID.test(id)) return missing();
  const row = await db
    .prepare("SELECT content_type AS contentType, data_base64 AS data FROM travel_media WHERE id = ?")
    .bind(id)
    .first<{ contentType: string; data: string }>();
  if (!row) return missing();
  const bytes = Uint8Array.from(atob(row.data), (char) => char.charCodeAt(0));
  return new Response(bytes, {
    headers: {
      "Content-Type": row.contentType,
      "Content-Length": String(bytes.byteLength),
      "Cache-Control": "public, max-age=31536000, immutable",
      "X-Content-Type-Options": "nosniff",
    },
  });
}
