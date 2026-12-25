import { getServerSession, isTeamMember } from "@/lib/auth/server";
import { travelDb } from "@/lib/travel/db";
import { deleteMedia, detectImageType, listMedia, MAX_MEDIA_BYTES, MEDIA_ID, saveMedia } from "@/lib/travel/media";

const json = (data: unknown, status = 200) =>
  Response.json(data, { status, headers: { "Cache-Control": "private, no-store" } });

async function teamEmail(): Promise<string | Response> {
  const session = await getServerSession();
  if (!session?.user) return json({ error: "Please sign in again to manage photos." }, 401);
  if (!(await isTeamMember(session.user))) return json({ error: "Admin access required." }, 403);
  return session.user.email;
}

function failed(cause: unknown) {
  console.error("Site media request failed", cause);
  return json({ error: "The photo library is unavailable right now. Please try again." }, 503);
}

export async function GET() {
  const who = await teamEmail();
  if (who instanceof Response) return who;
  try {
    return json({ items: await listMedia(await travelDb()) });
  } catch (cause) {
    return failed(cause);
  }
}

export async function POST(request: Request) {
  const who = await teamEmail();
  if (who instanceof Response) return who;

  if (Number(request.headers.get("content-length") ?? 0) > MAX_MEDIA_BYTES + 10_000) {
    return json({ error: "That photo is too large. Please choose a smaller one." }, 413);
  }
  const file = (await request.formData().catch(() => null))?.get("file");
  if (!(file instanceof File) || !file.size) return json({ error: "Choose a photo to upload." }, 400);
  if (file.size > MAX_MEDIA_BYTES) return json({ error: "That photo is too large. Please choose a smaller one." }, 413);

  const bytes = new Uint8Array(await file.arrayBuffer());
  const contentType = detectImageType(bytes);
  if (!contentType) return json({ error: "Please use a JPG, PNG or WebP photo." }, 415);

  try {
    const filename = file.name.replace(/[^a-zA-Z0-9._ -]/g, "_").slice(0, 120);
    return json(await saveMedia(await travelDb(), bytes, contentType, filename, who), 201);
  } catch (cause) {
    return failed(cause);
  }
}

export async function DELETE(request: Request) {
  const who = await teamEmail();
  if (who instanceof Response) return who;
  const id = new URL(request.url).searchParams.get("id") ?? "";
  if (!MEDIA_ID.test(id)) return json({ error: "Choose a photo to remove." }, 400);
  try {
    const result = await deleteMedia(await travelDb(), id);
    if (result === "in-use") return json({ error: "This photo is still used on the website or in a quotation. Replace it there first." }, 409);
    if (result === "missing") return json({ error: "That photo has already been removed." }, 404);
    return json({ ok: true });
  } catch (cause) {
    return failed(cause);
  }
}
