import { getServerSession, isTeamMember } from "@/lib/auth/server";
import { deleteFile, detectFileType, listFiles, MAX_FILE_BYTES, readFile, saveFile } from "@/lib/documents/files";
import { KIND_INFO, kindOf, type DocumentKind } from "@/lib/documents/kinds";
import type { Forms } from "@/lib/documents/rules";
import { bookQuotation } from "@/lib/documents/booking";
import { switchOffLink, switchOnLink } from "@/lib/documents/links";
import { isQuotation } from "@/lib/documents/offers";
import { bookInput, describeIssue, emailInput, linkInput, saveInputs, sentInput, settingsInput, statusInput } from "@/lib/documents/schemas";
import { deleteDocument, deleteHotel, documentsOfBooking, keepVersion, getSentVersion, getSeries, getDocument, getSettings, listDocuments, recordSent, saveDocument, saveSettings, searchBookings, searchClients, searchHotels, setStatus } from "@/lib/documents/store";
import { siteUrl } from "@/lib/site";
import { travelDb } from "@/lib/travel/db";
import { dispatchDocumentEmail } from "@/lib/travel/notify";
import { indiaDate } from "@/lib/travel/types";

type Context = RouteContext<"/api/documents/[resource]">;
const output = (data: unknown, status = 200) => Response.json(data, { status, headers: { "Cache-Control": "private, no-store" } });
const error = (message: string, status = 400) => output({ error: message }, status);
const gone = (noun = "document") => error(`This ${noun} was deleted. Refresh the list.`, 404);
const MAX_BODY = 11_000_000;

/** Every document page is for the team. Returns who is asking, or the refusal. */
async function teamMember(): Promise<string | Response> {
  const user = (await getServerSession())?.user;
  if (!user) return error("Sign in to continue.", 401);
  return (await isTeamMember(user)) ? user.email : error("This page is for the Through Vacations team.", 403);
}

function failed(cause: unknown) {
  if (cause instanceof Error && cause.message.includes("travel_documents.number")) return error("The next number is already used. Set a higher next number in Document settings, then save again.", 409);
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
    const kind = kindOf(resource);
    if (kind) {
      const id = query.get("id");
      if (!id) {
        const offset = Number(query.get("offset"));
        return output(await listDocuments(db, kind, { search: q, status: query.get("status") ?? "", month: query.get("month") ?? "", offset: Number.isSafeInteger(offset) && offset > 0 ? offset : 0 }, indiaDate()));
      }
      const version = query.get("version");
      const found = version ? await getSentVersion(db, id, Number(version)) : await getDocument(db, id, kind);
      return found ? output(found) : gone(KIND_INFO[kind].noun);
    }
    switch (resource) {
      case "booking": return output({ documents: await documentsOfBooking(db, query.get("reference") ?? "") });
      case "bookings": return output({ bookings: await searchBookings(db, q) });
      case "files": {
        const id = query.get("id");
        if (!id) return output({ files: await listFiles(db, query.get("document") ?? "") });
        const file = await readFile(db, id);
        if (!file) return error("This file was removed.", 404);
        return new Response(file.bytes, {
          headers: {
            "Content-Type": file.type, "Content-Disposition": `attachment; filename*=UTF-8''${encodeURIComponent(file.filename)}`,
            "Cache-Control": "private, no-store", "X-Content-Type-Options": "nosniff", "Content-Security-Policy": "default-src 'none'; sandbox",
          },
        });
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

/** One private file, sent as a form because it is not text. */
async function addFile(request: Request, who: string) {
  if (Number(request.headers.get("content-length") ?? 0) > MAX_FILE_BYTES + 10_000) return error("Choose a file under 5 MB.", 413);
  const form = await request.formData().catch(() => null);
  const file = form?.get("file");
  const documentId = form?.get("document");
  if (!(file instanceof File) || !file.size || typeof documentId !== "string") return error("Choose a file to add.");
  if (file.size > MAX_FILE_BYTES) return error("Choose a file under 5 MB.", 413);
  const bytes = new Uint8Array(await file.arrayBuffer());
  const type = detectFileType(bytes);
  if (!type) return error("Use a PDF, JPG, PNG or WebP file.", 415);
  try {
    const db = await travelDb();
    const result = await saveFile(db, documentId, bytes, type, file.name.replace(/[^\p{L}\p{N}._ -]/gu, "_").slice(0, 120) || "file", who);
    if (result === "missing") return gone();
    if (result === "full") return error("A document can keep 10 files. Remove one first.", 409);
    return output({ files: await listFiles(db, documentId) }, 201);
  } catch (cause) {
    return failed(cause);
  }
}

/** A save, checked against the rules for its own kind. */
async function save<K extends DocumentKind>(kind: K, body: unknown, who: string) {
  const input = saveInputs[kind].safeParse(body);
  if (!input.success) return error(describeIssue(input.error.issues[0]));
  const db = await travelDb();
  const { noun } = KIND_INFO[kind];
  const result = await saveDocument(db, kind, input.data as unknown as Forms[K] & { id: string; savedAt: string | null; parentId: string | null }, who);
  if (result === "changed") return error(`Someone else saved this ${noun} while you were editing. Open it again from the list to see their version, or save yours as a copy.`, 409);
  if (result === "missing") return error(`This ${noun} was deleted. Save yours as a copy to keep it.`, 404);
  return output(await getDocument(db, input.data.id, kind));
}

export async function POST(request: Request, { params }: Context) {
  const { resource } = await params;
  if (resource === "files") {
    const who = await teamMember();
    return who instanceof Response ? who : addFile(request, who);
  }
  if (!request.headers.get("content-type")?.startsWith("application/json")) return error("Send a JSON request.", 415);
  const who = await teamMember();
  if (who instanceof Response) return who;
  if (Number(request.headers.get("content-length") ?? 0) > MAX_BODY) return error("This is too large to send. Remove some photos.", 413);
  const body: unknown = await request.json().catch(() => null);
  try {
    const kind = kindOf(resource);
    if (kind) return await save(kind, body, who);
    const db = await travelDb();
    switch (resource) {
      case "status": {
        const input = statusInput.safeParse(body);
        if (!input.success) return error("Choose a status from the list.");
        return (await setStatus(db, input.data.id, input.data.status, who)) ? output(await getDocument(db, input.data.id)) : gone();
      }
      case "link": {
        const input = linkInput.safeParse(body);
        if (!input.success) return error("The link could not be changed. Refresh the page and try again.");
        const doc = await getDocument(db, input.data.id);
        if (!doc || !isQuotation(doc.kind)) return gone("quotation");
        if (!input.data.on) await switchOffLink(db, doc.id, who);
        else {
          if (doc.savedAt !== input.data.savedAt) return error("This was changed by someone else. Open it again before sharing it.", 409);
          await keepVersion(db, doc);
          await switchOnLink(db, doc.id, who);
        }
        return output(await getDocument(db, doc.id));
      }
      case "book": {
        const input = bookInput.safeParse(body);
        if (!input.success) return error("Choose the option the customer wants.");
        const doc = await getDocument(db, input.data.id);
        if (!doc) return gone("quotation");
        if (doc.savedAt !== input.data.savedAt) return error("This was changed by someone else. Open it again before you book.", 409);
        const result = await bookQuotation(db, doc, input.data.option, (await getSettings(db)).settings, who);
        return "problem" in result ? error(result.problem) : output(await getDocument(db, doc.id), result.made ? 201 : 200);
      }
      case "sent": {
        const input = sentInput.safeParse(body);
        if (!input.success) return error("This could not be recorded. Refresh the page and try again.");
        const doc = await getDocument(db, input.data.id);
        if (!doc) return gone();
        if (doc.savedAt !== input.data.savedAt) return error("This was changed by someone else. Open it again before sending.", 409);
        await recordSent(db, doc, input.data.how === "WhatsApp" ? "Sent on WhatsApp" : "PDF downloaded and marked as sent", who);
        return output(await getDocument(db, doc.id));
      }
      case "email": {
        const input = emailInput.safeParse(body);
        if (!input.success) return error(input.error.issues[0].message);
        const { id, savedAt, to, message, pdf } = input.data;
        const doc = await getDocument(db, id);
        if (!doc) return gone();
        if (doc.savedAt !== savedAt) return error("This was changed by someone else. Open it again before sending.", 409);
        const { settings } = await getSettings(db);
        // The email opens the customer's page, so what that page shows is kept first.
        let url: string | undefined;
        if (isQuotation(doc.kind)) {
          await keepVersion(db, doc);
          url = siteUrl + (await switchOnLink(db, doc.id, who)).path;
        }
        const outcome = await dispatchDocumentEmail({
          url, to, message, pdf, noun: KIND_INFO[doc.kind].noun, thvId: doc.thvId, number: doc.number, guest: doc.details.guest,
          title: "hotel" in doc.details ? doc.details.hotel.name : doc.details.title || doc.details.destination, consultant: doc.details.consultant, replyTo: settings.company.email,
        });
        if (!outcome.sent) return error(outcome.reason ?? "The email was not sent.", 502);
        await recordSent(db, doc, `Emailed to ${to}`, who);
        return output(await getDocument(db, id));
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
    const kind = kindOf(resource);
    if (kind) return (await getDocument(db, id, kind)) && (await deleteDocument(db, id)) ? output({ ok: true }) : error(`This ${KIND_INFO[kind].noun} was already deleted.`, 404);
    if (resource === "files") return (await deleteFile(db, id)) ? output({ ok: true }) : error("This file was already removed.", 404);
    if (resource === "hotels") return (await deleteHotel(db, id)) ? output({ ok: true }) : error("This hotel was already removed.", 404);
    return error("This item could not be found.", 404);
  } catch (cause) {
    return failed(cause);
  }
}
