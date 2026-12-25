import { getServerSession, isTeamMember } from "@/lib/auth/server";
import { describeIssue, emailInput, sentInput, settingsInput, statusInput, tourSaveInput } from "@/lib/documents/schemas";
import { deleteDocument, deleteHotel, getSentVersion, getSeries, getSettings, getTour, listTours, recordSent, saveSettings, saveTour, searchClients, searchHotels, setStatus } from "@/lib/documents/store";
import { travelDb } from "@/lib/travel/db";
import { dispatchQuotationEmail } from "@/lib/travel/notify";
import { indiaDate } from "@/lib/travel/types";

type Context = RouteContext<"/api/documents/[resource]">;
const output = (data: unknown, status = 200) => Response.json(data, { status, headers: { "Cache-Control": "private, no-store" } });
const error = (message: string, status = 400) => output({ error: message }, status);
const gone = () => error("This quotation was deleted. Refresh the list.", 404);
const MAX_BODY = 11_000_000;

/** Every document page is for the team. Returns who is asking, or the refusal. */
async function teamMember(): Promise<string | Response> {
  const user = (await getServerSession())?.user;
  if (!user) return error("Sign in to continue.", 401);
  return (await isTeamMember(user)) ? user.email : error("This page is for the Through Vacations team.", 403);
}

function failed(cause: unknown) {
  if (cause instanceof Error && cause.message.includes("travel_documents.number")) return error("The next quotation number is already used. Set a higher next number in Document settings, then save again.", 409);
  console.error("Documents request failed", cause);
  return error("Nothing was saved. The travel desk is unavailable for a moment, so please try again.", 503);
}

export async function GET(request: Request, { params }: Context) {
  const who = await teamMember();
  if (who instanceof Response) return who;
  const { resource } = await params;
  const query = new URL(request.url).searchParams;
  const q = query.get("q") ?? "";
  try {
    const db = await travelDb();
    switch (resource) {
      case "tours": {
        const id = query.get("id");
        if (!id) {
          const offset = Number(query.get("offset"));
          return output(await listTours(db, { search: q, status: query.get("status") ?? "", month: query.get("month") ?? "", offset: Number.isSafeInteger(offset) && offset > 0 ? offset : 0 }, indiaDate()));
        }
        const version = query.get("version");
        const found = version ? await getSentVersion(db, id, Number(version)) : await getTour(db, id);
        return found ? output(found) : gone();
      }
      case "settings": return output({ ...(await getSettings(db)), series: await getSeries(db) });
      case "clients": return output({ clients: await searchClients(db, q) });
      case "hotels": return output({ hotels: await searchHotels(db, q) });
      default: return error("This item could not be found.", 404);
    }
  } catch (cause) {
    return failed(cause);
  }
}

export async function POST(request: Request, { params }: Context) {
  if (!request.headers.get("content-type")?.startsWith("application/json")) return error("Send a JSON request.", 415);
  const who = await teamMember();
  if (who instanceof Response) return who;
  if (Number(request.headers.get("content-length") ?? 0) > MAX_BODY) return error("This is too large to send. Remove some photos.", 413);
  const { resource } = await params;
  const body: unknown = await request.json().catch(() => null);
  try {
    const db = await travelDb();
    switch (resource) {
      case "tours": {
        const input = tourSaveInput.safeParse(body);
        if (!input.success) return error(describeIssue(input.error.issues[0]));
        const result = await saveTour(db, input.data, who);
        if (result === "changed") return error("Someone else saved this quotation while you were editing. Open it again from the list to see their version, or save yours as a copy.", 409);
        if (result === "missing") return error("This quotation was deleted. Save yours as a copy to keep it.", 404);
        return output(await getTour(db, input.data.id));
      }
      case "status": {
        const input = statusInput.safeParse(body);
        if (!input.success) return error("Choose a status from the list.");
        return (await setStatus(db, input.data.id, input.data.status, who)) ? output(await getTour(db, input.data.id)) : gone();
      }
      case "sent": {
        const input = sentInput.safeParse(body);
        if (!input.success) return error("This could not be recorded. Refresh the page and try again.");
        const doc = await getTour(db, input.data.id);
        if (!doc) return gone();
        if (doc.savedAt !== input.data.savedAt) return error("This quotation was changed by someone else. Open it again before sending.", 409);
        await recordSent(db, doc, input.data.how === "WhatsApp" ? "Sent on WhatsApp" : "PDF downloaded and marked as sent", who);
        return output(await getTour(db, doc.id));
      }
      case "email": {
        const input = emailInput.safeParse(body);
        if (!input.success) return error(input.error.issues[0].message);
        const { id, savedAt, to, message, pdf } = input.data;
        const doc = await getTour(db, id);
        if (!doc) return gone();
        if (doc.savedAt !== savedAt) return error("This quotation was changed by someone else. Open it again before sending.", 409);
        const { settings } = await getSettings(db);
        const outcome = await dispatchQuotationEmail({
          to, message, pdf, thvId: doc.thvId, guest: doc.details.guest, title: doc.details.title || doc.details.destination, consultant: doc.details.consultant, replyTo: settings.company.email,
        });
        if (!outcome.sent) return error(outcome.reason ?? "The email was not sent.", 502);
        await recordSent(db, doc, `Emailed to ${to}`, who);
        return output(await getTour(db, id));
      }
      case "settings": {
        const input = settingsInput.safeParse(body);
        if (!input.success) return error(describeIssue(input.error.issues[0]));
        const { savedAt, settings, series } = input.data;
        if (!(await saveSettings(db, savedAt, settings, series))) return error("Someone else changed these settings. Refresh the page to see them, then make your changes again.", 409);
        return output({ ...(await getSettings(db)), series: await getSeries(db) });
      }
      default: return error("This item could not be found.", 404);
    }
  } catch (cause) {
    return failed(cause);
  }
}

export async function DELETE(request: Request, { params }: Context) {
  const who = await teamMember();
  if (who instanceof Response) return who;
  const { resource } = await params;
  const id = new URL(request.url).searchParams.get("id") ?? "";
  try {
    const db = await travelDb();
    if (resource === "tours") return (await deleteDocument(db, id)) ? output({ ok: true }) : error("This quotation was already deleted.", 404);
    if (resource === "hotels") return (await deleteHotel(db, id)) ? output({ ok: true }) : error("This hotel was already removed.", 404);
    return error("This item could not be found.", 404);
  } catch (cause) {
    return failed(cause);
  }
}
