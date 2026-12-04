import { getAuth } from "@/lib/auth/server";

async function handle(request: Request) {
  // Fast-path anonymous session checks without booting Better Auth or hitting D1 (~8ms CPU saved on every visitor page load)
  if (request.method === "GET") {
    const url = new URL(request.url);
    const cookie = request.headers.get("cookie") ?? "";
    if (url.pathname.endsWith("/get-session") && !cookie.includes("better-auth.")) {
      return Response.json(null, { status: 200, headers: { "Cache-Control": "no-store" } });
    }
  }
  const auth = await getAuth();
  return auth.handler(request);
}

export const GET = handle;
export const POST = handle;
