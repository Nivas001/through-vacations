import { travelDb } from "@/lib/travel/db";
import type { BroadcastDb } from "@/lib/travel/broadcast-engine";

const ALLOWED_MIME = new Set(["image/jpeg", "image/png", "image/webp", "image/gif"]);

function base64ToBytes(b64: string): Uint8Array {
  const bin = atob(b64);
  const out = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) {
    out[i] = bin.charCodeAt(i);
  }
  return out;
}

export async function GET(_request: Request, context: { params: Promise<{ id: string }> }) {
  const { id } = await context.params;
  if (!/^bm_[a-z0-9_]{6,40}$/i.test(id)) {
    return new Response("Not found", { status: 404 });
  }

  try {
    const db = (await travelDb()) as unknown as BroadcastDb;
    const row = await db
      .prepare("SELECT content_type AS contentType, data_base64 AS dataBase64 FROM travel_broadcast_media WHERE id = ?")
      .bind(id)
      .first<{ contentType: string; dataBase64: string }>();

    if (!row || !row.dataBase64 || !ALLOWED_MIME.has(row.contentType)) {
      return new Response("Not found", { status: 404 });
    }

    const bytes = base64ToBytes(row.dataBase64);
    return new Response(bytes as unknown as BodyInit, {
      status: 200,
      headers: {
        "Content-Type": row.contentType,
        "Content-Length": String(bytes.byteLength),
        "Cache-Control": "public, max-age=31536000, immutable",
        "X-Content-Type-Options": "nosniff",
      },
    });
  } catch {
    return new Response("Not found", { status: 404 });
  }
}
