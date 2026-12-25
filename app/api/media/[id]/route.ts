import { travelDb } from "@/lib/travel/db";
import { mediaResponse } from "@/lib/travel/media";

export async function GET(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    return await mediaResponse(await travelDb(), (await params).id);
  } catch (cause) {
    console.error("Site media read failed", cause);
    return new Response("Unavailable", { status: 503, headers: { "Cache-Control": "no-store" } });
  }
}
