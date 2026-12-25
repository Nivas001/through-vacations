import type { TeamMember } from "@/lib/auth/permissions";
import { notAllowed, requireTeam } from "@/lib/auth/team";
import { isBlankAccount, keepHiddenCosts, sameAccount, shownTo } from "@/lib/documents/access";
import { deleteFile, detectFileType, fileInfo, listFiles, MAX_FILE_BYTES, readFile, saveFile, toBase64 } from "@/lib/documents/files";
import { KIND_INFO, kindOf, type DocumentKind } from "@/lib/documents/kinds";
import { RULES, type Forms, type Rules } from "@/lib/documents/rules";
import { bookQuotation } from "@/lib/documents/booking";
import { switchOffLink, switchOnLink } from "@/lib/documents/links";
import { isQuotation } from "@/lib/documents/offers";
import { erasePapers, papersCount, readPapers, savePapers } from "@/lib/documents/papers";
import { bookInput, describeIssue, emailInput, linkInput, papersInput, saveInputs, sentInput, settingsInput, statusInput } from "@/lib/documents/schemas";
import { deleteDocument, deleteHotel, documentsOfBooking, keepVersion, getSentVersion, getSeries, getDocument, getSettings, listDocuments, recordSent, saveDocument, saveSettings, searchBookings, searchClients, searchHotels, setStatus } from "@/lib/documents/store";
import { siteUrl } from "@/lib/site";
import { logActivity } from "@/lib/travel/activity";
import { travelDb } from "@/lib/travel/db";
import { dispatchDocumentEmail } from "@/lib/travel/notify";
import { indiaDate } from "@/lib/travel/types";

type Context = RouteContext<"/api/documents/[resource]">;
const output = (data: unknown, status = 200) => Response.json(data, { status, headers: { "Cache-Control": "private, no-store" } });
const error = (message: string, status = 400) => output({ error: message }, status);
const gone = (noun = "document") => error(`This ${noun} was deleted. Refresh the list.`, 404);
const MAX_BODY = 11_000_000;
/** Mail services refuse very large emails, and the Worker has to hold it all at once. */
const MAX_EMAILED_FILES = 12_000_000;

function failed(cause: unknown) {
  if (cause instanceof Error && cause.message.includes("travel_documents.number")) return error("The next number is already used. Set a higher next number in Document settings, then save again.", 409);
  console.error("Documents request failed", cause);
  return error("Nothing was saved. The travel desk is unavailable for a moment, so please try again.", 503);
}

export async function GET(request: Request, { params }: Context) {
  const member = await requireTeam();
  if (member instanceof Response) return member;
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
      // A sent version holds only what the customer was sent.
      const found = version ? await getSentVersion(db, id, Number(version)) : shownTo(member, await getDocument(db, id, kind));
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
      case "papers": {
        const document = query.get("document") ?? "";
        const kept = await papersCount(db, document);
        // Only how many there are, until someone asks to see them. Each time is noted in the team's history.
        if (query.get("open") !== "1") return output({ kept });
        const doc = await getDocument(db, document, "flight");
        if (!doc) return gone("quotation");
        if (kept) await logActivity(db, member, "Opened passport details", doc.number);
        return output({ kept, papers: await readPapers(db, document) });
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

const BANK_REFUSED = "Only an owner can change bank details. Use the company's saved account, or ask an owner.";

/** A save, checked against the rules for its own kind, and against what this person may change. */
async function save<K extends DocumentKind>(kind: K, body: unknown, member: TeamMember) {
  const input = saveInputs[kind].safeParse(body);
  if (!input.success) return error(describeIssue(input.error.issues[0]));
  const db = await travelDb();
  const { noun } = KIND_INFO[kind];
  const form = input.data as unknown as Forms[K] & { id: string; savedAt: string | null; parentId: string | null };
  const hidden = input.data.costsHidden || !member.can.includes("costs");
  const bank = "bank" in form.details && !member.can.includes("bank") ? form.details.bank : null;
  if (hidden || bank) {
    const { copyOf, parentId } = input.data;
    const current = await getDocument(db, form.id, kind);
    const from = current || !(copyOf ?? parentId) ? null : await getDocument(db, (copyOf ?? parentId)!);
    if (bank && !isBlankAccount(bank)) {
      const known = [(await getSettings(db)).settings.bank, ...[current, from].flatMap((doc) => (doc && "bank" in doc.details ? [doc.details.bank] : []))];
      if (!known.some((account) => sameAccount(account, bank))) return error(BANK_REFUSED, 403);
    }
    if (hidden) form.costs = keepHiddenCosts(kind, form, current, from);
  }
  const result = await saveDocument(db, kind, form, member.email);
  if (result === "changed") return error(`Someone else saved this ${noun} while you were editing. Open it again from the list to see their version, or save yours as a copy.`, 409);
  if (result === "missing") return error(`This ${noun} was deleted. Save yours as a copy to keep it.`, 404);
  return output(shownTo(member, await getDocument(db, input.data.id, kind)));
}

export async function POST(request: Request, { params }: Context) {
  const { resource } = await params;
  if (resource === "files") {
    const member = await requireTeam();
    return member instanceof Response ? member : addFile(request, member.email);
  }
  if (!request.headers.get("content-type")?.startsWith("application/json")) return error("Send a JSON request.", 415);
  const member = await requireTeam();
  if (member instanceof Response) return member;
  const who = member.email;
  if (Number(request.headers.get("content-length") ?? 0) > MAX_BODY) return error("This is too large to send. Remove some photos.", 413);
  const body: unknown = await request.json().catch(() => null);
  try {
    const kind = kindOf(resource);
    if (kind) return await save(kind, body, member);
    const db = await travelDb();
    const shown = async (id: string) => shownTo(member, await getDocument(db, id));
    switch (resource) {
      case "status": {
        const input = statusInput.safeParse(body);
        if (!input.success) return error("Choose a status from the list.");
        return (await setStatus(db, input.data.id, input.data.status, who)) ? output(await shown(input.data.id)) : gone();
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
        return output(await shown(doc.id));
      }
      case "book": {
        const input = bookInput.safeParse(body);
        if (!input.success) return error("Choose the option the customer wants.");
        const doc = await getDocument(db, input.data.id);
        if (!doc) return gone("quotation");
        if (doc.savedAt !== input.data.savedAt) return error("This was changed by someone else. Open it again before you book.", 409);
        const result = await bookQuotation(db, doc, input.data.option, (await getSettings(db)).settings, who);
        return "problem" in result ? error(result.problem) : output(await shown(doc.id), result.made ? 201 : 200);
      }
      case "sent": {
        const input = sentInput.safeParse(body);
        if (!input.success) return error("This could not be recorded. Refresh the page and try again.");
        const doc = await getDocument(db, input.data.id);
        if (!doc) return gone();
        if (doc.savedAt !== input.data.savedAt) return error("This was changed by someone else. Open it again before sending.", 409);
        await recordSent(db, doc, input.data.how === "WhatsApp" ? "Sent on WhatsApp" : "PDF downloaded and marked as sent", who);
        return output(await shown(doc.id));
      }
      case "email": {
        const input = emailInput.safeParse(body);
        if (!input.success) return error(input.error.issues[0].message);
        const { id, savedAt, to, message, pdf, files } = input.data;
        const doc = await getDocument(db, id);
        if (!doc) return gone();
        if (doc.savedAt !== savedAt) return error("This was changed by someone else. Open it again before sending.", 409);
        // Only a ticket's own files go to a customer. A hotel's or driver's confirmation can show what we paid.
        const own = files.length && doc.kind === "ticket-voucher" ? (await listFiles(db, id)).filter((f) => files.includes(f.id)) : [];
        if (own.length !== new Set(files).size) return error("One of the files was removed. Close this, check the files and try again.", 409);
        if (own.reduce((sum, f) => sum + f.byteSize, 0) > MAX_EMAILED_FILES) return error("These files are too large to email together. Send them in two emails, or choose fewer.", 413);
        const attached: { filename: string; content: string }[] = [];
        for (const { id: fileId } of own) {
          const file = await readFile(db, fileId);
          if (!file) return error("One of the files could not be read. Add it again.", 409);
          attached.push({ filename: file.filename, content: toBase64(file.bytes) });
        }
        const { settings } = await getSettings(db);
        // The email opens the customer's page, so what that page shows is kept first.
        let url: string | undefined;
        if (isQuotation(doc.kind)) {
          await keepVersion(db, doc);
          url = siteUrl + (await switchOnLink(db, doc.id, who)).path;
        }
        const listed = (RULES[doc.kind] as Rules).columns(doc);
        const outcome = await dispatchDocumentEmail({
          files: attached, url, to, message, pdf, noun: KIND_INFO[doc.kind].noun, thvId: doc.thvId, number: doc.number, guest: doc.details.guest,
          title: listed.title || listed.destination, consultant: doc.details.consultant, replyTo: settings.company.email,
        });
        if (!outcome.sent) return error(outcome.reason ?? "The email was not sent.", 502);
        await recordSent(db, doc, `Emailed to ${to}${attached.length ? ` with ${attached.length === 1 ? attached[0].filename : `${attached.length} files`}` : ""}`, who);
        return output(await shown(id));
      }
      case "papers": {
        const input = papersInput.safeParse(body);
        if (!input.success) return error(describeIssue(input.error.issues[0]));
        const { document, papers } = input.data;
        const doc = await getDocument(db, document, "flight");
        if (!doc || !(await savePapers(db, document, papers, who))) return gone("quotation");
        const kept = await papersCount(db, document);
        await logActivity(db, member, kept ? "Saved passport details" : "Erased passport details", doc.number);
        return output({ kept });
      }
      case "settings": {
        if (!member.can.includes("settings")) return notAllowed();
        const input = settingsInput.safeParse(body);
        if (!input.success) return error(describeIssue(input.error.issues[0]));
        const { savedAt, settings, series } = input.data;
        const before = (await getSettings(db)).settings;
        const newBank = !sameAccount(before.bank, settings.bank);
        if (newBank && !member.can.includes("bank")) return error(BANK_REFUSED, 403);
        if (!(await saveSettings(db, savedAt, settings, series))) return error("Someone else changed these settings. Refresh the page to see them, then make your changes again.", 409);
        await logActivity(db, member, newBank ? "Changed the bank details in Document settings" : "Changed Document settings");
        return output({ ...(await getSettings(db)), series: await getSeries(db) });
      }
      default: return error("This item could not be found.", 404);
    }
  } catch (cause) {
    return failed(cause);
  }
}

export async function DELETE(request: Request, { params }: Context) {
  const { resource } = await params;
  const member = await requireTeam(kindOf(resource) ? "delete" : resource === "hotels" ? "settings" : undefined);
  if (member instanceof Response) return member;
  const id = new URL(request.url).searchParams.get("id") ?? "";
  try {
    const db = await travelDb();
    const kind = kindOf(resource);
    if (kind) {
      const doc = await getDocument(db, id, kind);
      if (!doc || !(await deleteDocument(db, id))) return error(`This ${KIND_INFO[kind].noun} was already deleted.`, 404);
      await logActivity(db, member, `Deleted a ${KIND_INFO[kind].name.toLowerCase()}`, doc.number);
      return output({ ok: true });
    }
    if (resource === "files") {
      const file = await fileInfo(db, id);
      // Anyone may take back a file they added by mistake.
      if (file && file.uploadedBy !== member.email && !member.can.includes("delete")) return notAllowed();
      if (!file || !(await deleteFile(db, id))) return error("This file was already removed.", 404);
      await logActivity(db, member, "Deleted a private file from a voucher");
      return output({ ok: true });
    }
    if (resource === "papers") {
      const doc = await getDocument(db, id, "flight");
      if (!doc) return gone("quotation");
      await erasePapers(db, id);
      await logActivity(db, member, "Erased passport details", doc.number);
      return output({ kept: 0 });
    }
    if (resource === "hotels") return (await deleteHotel(db, id)) ? output({ ok: true }) : error("This hotel was already removed.", 404);
    return error("This item could not be found.", 404);
  } catch (cause) {
    return failed(cause);
  }
}
