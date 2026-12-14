import { travelDb } from "@/lib/travel/db";
import { trackCreatorApplication } from "@/lib/creators/db";
import { creatorTrackInput } from "@/lib/creators/schemas";

const json = (data: unknown, status = 200) =>
  Response.json(data, { status, headers: { "Cache-Control": "private, no-store" } });

export async function POST(request: Request) {
  const contentType = request.headers.get("content-type") ?? "";
  if (!contentType.includes("application/json")) {
    return json({ error: "Expected JSON request body." }, 415);
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return json({ error: "Invalid JSON payload." }, 400);
  }

  const parsed = creatorTrackInput.safeParse(body);
  if (!parsed.success) {
    return json(
      { error: parsed.error.issues[0]?.message || "Please enter a valid token and registered email or mobile number." },
      400,
    );
  }

  try {
    const db = await travelDb();
    const result = await trackCreatorApplication(db, parsed.data.token, parsed.data.contact);
    if (!result) {
      // Constant generic message prevents token/email/phone enumeration.
      return json(
        { error: "No matching application found. Please verify your Application Token and registered email or mobile number." },
        404,
      );
    }
    return json({ ok: true, application: result }, 200);
  } catch (cause) {
    console.error("Creator application tracking failed", cause);
    return json({ error: "Application tracking is temporarily unavailable. Please try again shortly." }, 503);
  }
}
