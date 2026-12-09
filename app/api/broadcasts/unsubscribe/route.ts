import { travelDb } from "@/lib/travel/db";
import { verifyUnsubscribeEmail } from "@/lib/travel/unsubscribe-sig";

export async function GET(request: Request) {
  const url = new URL(request.url);
  const email = (url.searchParams.get("email") || "").trim().toLowerCase();
  const sig = (url.searchParams.get("sig") || "").trim().toLowerCase();

  if (!email || !sig) {
    return htmlResponse("Invalid unsubscribe link", "This unsubscribe link is missing required parameters.", 400);
  }

  const valid = await verifyUnsubscribeEmail(email, sig);
  if (!valid) {
    return htmlResponse("Invalid unsubscribe link", "This unsubscribe link could not be verified.", 403);
  }

  try {
    const db = await travelDb();
    await db.prepare("DELETE FROM travel_subscribers WHERE LOWER(email) = ?").bind(email).run();
    return htmlResponse(
      "You've been unsubscribed",
      `<strong>${escapeHtml(email)}</strong> has been removed from Through Vacations newsletter broadcasts. Transactional booking emails for active trips are unaffected.`,
      200,
    );
  } catch {
    return htmlResponse("Something went wrong", "Please try again shortly or reply to hello@throughvacations.com.", 500);
  }
}

function escapeHtml(s: string) {
  return s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
}

function htmlResponse(title: string, body: string, status: number) {
  return new Response(
    `<!DOCTYPE html><html lang="en"><head><meta charset="utf-8"/><meta name="viewport" content="width=device-width,initial-scale=1"/><title>${escapeHtml(title)} — Through Vacations</title></head><body style="margin:0;padding:40px 16px;background:#f4f6fb;font-family:-apple-system,BlinkMacSystemFont,Segoe UI,Roboto,sans-serif;color:#0f172a;"><div style="max-width:480px;margin:40px auto;background:#fff;border:1px solid #e2e8f0;border-radius:16px;padding:32px;text-align:center;"><h1 style="margin:0 0 12px;font-size:22px;">${escapeHtml(title)}</h1><p style="margin:0 0 24px;font-size:14px;line-height:1.6;color:#475569;">${body}</p><a href="/" style="display:inline-block;background:#1e4be6;color:#fff;padding:10px 20px;border-radius:8px;text-decoration:none;font-size:13px;font-weight:700;">Back to Through Vacations</a></div></body></html>`,
    {
      status,
      headers: {
        "Content-Type": "text/html; charset=utf-8",
        "Cache-Control": "no-store",
      },
    },
  );
}
