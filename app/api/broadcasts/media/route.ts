import { getServerSession, isTeamMember } from "@/lib/auth/server";
import { travelDb } from "@/lib/travel/db";
import type { BroadcastDb } from "@/lib/travel/broadcast-engine";

const ALLOWED_MIME = new Set(["image/jpeg", "image/png", "image/webp", "image/gif"]);
const MAX_BYTES = 2 * 1024 * 1024; // 2 MB decoded

async function ensureMediaTable(db: BroadcastDb) {
  await db
    .prepare(
      `CREATE TABLE IF NOT EXISTS travel_broadcast_media (
        id TEXT PRIMARY KEY NOT NULL,
        content_type TEXT NOT NULL,
        filename TEXT NOT NULL DEFAULT '',
        data_base64 TEXT NOT NULL,
        byte_size INTEGER NOT NULL DEFAULT 0,
        uploaded_by TEXT NOT NULL DEFAULT '',
        created_at TEXT NOT NULL DEFAULT (datetime('now'))
      )`,
    )
    .bind()
    .run()
    .catch(() => {});
}

function bytesToBase64(bytes: Uint8Array): string {
  let binary = "";
  const chunk = 0x8000;
  for (let i = 0; i < bytes.length; i += chunk) {
    binary += String.fromCharCode(...bytes.subarray(i, i + chunk));
  }
  return btoa(binary);
}

export async function GET() {
  const session = await getServerSession();
  if (!session?.user) return Response.json({ error: "Sign in required." }, { status: 401 });
  if (!(await isTeamMember(session.user))) return Response.json({ error: "Admin access required." }, { status: 403 });

  try {
    const db = (await travelDb()) as unknown as BroadcastDb;
    await ensureMediaTable(db);
    const { results } = await db
      .prepare(
        `SELECT id, content_type AS contentType, filename, byte_size AS byteSize, created_at AS createdAt
         FROM travel_broadcast_media
         ORDER BY created_at DESC
         LIMIT 40`,
      )
      .all<{ id: string; contentType: string; filename: string; byteSize: number; createdAt: string }>()
      .catch(() => ({ results: [] }));

    return Response.json(
      {
        items: results.map((r) => ({
          ...r,
          url: `/api/broadcasts/media/${r.id}`,
        })),
      },
      { headers: { "Cache-Control": "private, no-store" } },
    );
  } catch (err) {
    return Response.json(
      { error: err instanceof Error ? err.message : "Could not load uploaded media." },
      { status: 500 },
    );
  }
}

export async function POST(request: Request) {
  const session = await getServerSession();
  if (!session?.user) return Response.json({ error: "Sign in required." }, { status: 401 });
  if (!(await isTeamMember(session.user))) return Response.json({ error: "Admin access required." }, { status: 403 });

  try {
    const contentTypeHeader = request.headers.get("content-type") || "";
    let mime = "";
    let filename = "photo.jpg";
    let base64 = "";
    let byteSize = 0;

    if (contentTypeHeader.includes("multipart/form-data")) {
      const form = await request.formData();
      const file = form.get("file");
      if (!(file instanceof File)) {
        return Response.json({ error: "Missing image file." }, { status: 400 });
      }
      mime = file.type.toLowerCase();
      filename = (file.name || "photo.jpg").slice(0, 120);
      if (!ALLOWED_MIME.has(mime)) {
        return Response.json({ error: "Only JPEG, PNG, WebP, or GIF images are supported." }, { status: 400 });
      }
      const buf = new Uint8Array(await file.arrayBuffer());
      byteSize = buf.byteLength;
      if (byteSize === 0 || byteSize > MAX_BYTES) {
        return Response.json({ error: "Image must be under 2 MB after compression." }, { status: 400 });
      }
      base64 = bytesToBase64(buf);
    } else {
      const body = (await request.json().catch(() => null)) as { dataUrl?: string; filename?: string } | null;
      const dataUrl = body?.dataUrl?.trim() || "";
      const match = dataUrl.match(/^data:(image\/(?:jpeg|png|webp|gif));base64,([A-Za-z0-9+/=]+)$/);
      if (!match) {
        return Response.json({ error: "Invalid image data URL." }, { status: 400 });
      }
      mime = match[1].toLowerCase();
      base64 = match[2];
      byteSize = Math.floor((base64.length * 3) / 4);
      if (byteSize === 0 || byteSize > MAX_BYTES) {
        return Response.json({ error: "Image must be under 2 MB after compression." }, { status: 400 });
      }
      filename = (body?.filename || "photo.jpg").replace(/[^a-zA-Z0-9._-]/g, "_").slice(0, 120);
    }

    const db = (await travelDb()) as unknown as BroadcastDb;
    await ensureMediaTable(db);

    const id = `bm_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`;
    const uploadedBy = session.user.email || "admin";

    await db
      .prepare(
        `INSERT INTO travel_broadcast_media (id, content_type, filename, data_base64, byte_size, uploaded_by)
         VALUES (?, ?, ?, ?, ?, ?)`,
      )
      .bind(id, mime, filename, base64, byteSize, uploadedBy)
      .run();

    return Response.json({
      ok: true,
      id,
      url: `/api/broadcasts/media/${id}`,
      filename,
      contentType: mime,
      byteSize,
    });
  } catch (err) {
    return Response.json(
      { error: err instanceof Error ? err.message : "Failed to upload photo." },
      { status: 500 },
    );
  }
}

export async function DELETE(request: Request) {
  const session = await getServerSession();
  if (!session?.user) return Response.json({ error: "Sign in required." }, { status: 401 });
  if (!(await isTeamMember(session.user))) return Response.json({ error: "Admin access required." }, { status: 403 });

  const url = new URL(request.url);
  const id = url.searchParams.get("id")?.trim() || "";
  if (!/^bm_[a-z0-9_]{6,40}$/i.test(id)) {
    return Response.json({ error: "Invalid media id." }, { status: 400 });
  }

  try {
    const db = (await travelDb()) as unknown as BroadcastDb;
    await ensureMediaTable(db);
    await db.prepare("DELETE FROM travel_broadcast_media WHERE id = ?").bind(id).run();
    return Response.json({ ok: true, id });
  } catch (err) {
    return Response.json(
      { error: err instanceof Error ? err.message : "Could not delete media." },
      { status: 500 },
    );
  }
}
