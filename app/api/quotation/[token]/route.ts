import { getServerSession } from "@/lib/auth/server";
import { isTeamMember } from "@/lib/auth/team";
import { acceptOffer, askQuestion, markViewed, openLink } from "@/lib/documents/links";
import { offersOf, type SharedQuotation } from "@/lib/documents/offers";
import { customerInput } from "@/lib/documents/schemas";
import { formatINR } from "@/lib/site";
import { travelDb } from "@/lib/travel/db";
import { dispatchQuotationAnswer } from "@/lib/travel/notify";
import { indiaDate } from "@/lib/travel/types";

const output = (data: unknown, status = 200) => Response.json(data, { status, headers: { "Cache-Control": "private, no-store" } });
const error = (message: string, status = 400) => output({ error: message }, status);
const MAX_BODY = 6_000;

/** What a customer does on their private quotation page. The address is the key: whoever has it may answer, and nobody else can. */
export async function POST(request: Request, { params }: { params: Promise<{ token: string }> }) {
  if (!request.headers.get("content-type")?.startsWith("application/json")) return error("Send a JSON request.", 415);
  const text = await request.text();
  if (text.length > MAX_BODY) return error("Keep your message shorter.", 413);
  let body: unknown = null;
  try { body = JSON.parse(text); } catch { /* Answered below, like any other wrong input. */ }
  const input = customerInput.safeParse(body);
  if (!input.success) return error(input.error.issues[0]?.message ?? "Check what you typed and try again.");
  try {
    const db = await travelDb();
    const { token } = await params;
    const link = await openLink(db, token, indiaDate());
    if (!link) return error("This link no longer works. Ask us for a new one.", 404);
    const { shared } = link;
    const { contents } = shared;
    const about = { guest: contents.guest, title: titleOf(shared), number: contents.number, thvId: contents.thvId };

    switch (input.data.action) {
      case "viewed": {
        // The team opening a link to check it is not the customer reading it.
        const user = (await getServerSession())?.user;
        if (!(user && (await isTeamMember(user)))) await markViewed(db, link);
        return output({ ok: true });
      }
      case "accept": {
        const result = await acceptOffer(db, link, input.data);
        if (result === "no-price") return error("This option has no price yet. Ask us, and we will add it.", 409);
        if (result === "changed") {
          const now = await openLink(db, token, indiaDate());
          // Pressed twice, or accepted a moment ago on another phone.
          if (now?.shared.state === "accepted" && now.shared.accepted?.option === input.data.option) return output({ state: now.shared.state, accepted: now.shared.accepted });
          return error("This quotation has just changed. Refresh the page to see the latest one.", 409);
        }
        const offer = offersOf(shared)[input.data.option];
        await dispatchQuotationAnswer({ kind: "accept", name: input.data.name, ...about, offer: offer.name, price: formatINR(offer.price!) });
        const now = await openLink(db, token, indiaDate());
        return output({ state: "accepted", accepted: now?.shared.accepted ?? null }, 201);
      }
      case "ask": {
        if (!(await askQuestion(db, link, input.data))) return error("You have sent several questions already. Please call or message us on WhatsApp.", 429);
        await dispatchQuotationAnswer({ kind: "question", name: input.data.name, message: input.data.message, ...about });
        return output({ ok: true }, 201);
      }
    }
  } catch (cause) {
    console.error("Customer quotation page failed", cause);
    return error("That didn't go through. Please try again in a minute, or message us on WhatsApp.", 503);
  }
}

const titleOf = (shared: SharedQuotation) => (shared.kind === "tour" ? shared.contents.title : shared.contents.hotel.name);
