"use client";

import { useEffect, useEffectEvent, useState, type ReactNode } from "react";
import { AlertTriangle, Check as Tick, Download, FilePlus2, Loader2, Mail, MessageCircle, Printer, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import type { Permission } from "@/lib/auth/permissions";
import { emailIn, whatsappNumberIn } from "@/lib/documents/contact";
import type { PrivateFile } from "@/lib/documents/files";
import { KIND_INFO, type DocumentKind } from "@/lib/documents/kinds";
import { isQuotation, offersOf, type Quotation } from "@/lib/documents/offers";
import { RULES, type Forms, type Rules } from "@/lib/documents/rules";
import type { SavedDocument } from "@/lib/documents/store";
import { STATUSES, type DocumentSettings, type DocumentStatus } from "@/lib/documents/tour";
import { formatDayTime } from "@/lib/travel/dates";
import { indiaDate } from "@/lib/travel/types";
import { Notice, Pane } from "../travel/booking/parts";
import { useCan, useMember } from "../travel/team/access";
import { documentsApi, postDocuments, reasonOf } from "./api";
import { BookingPane, CustomerLinkPane, linkUrl } from "./customer-link";
import { AreaField, Check, SelectField, TextField } from "./fields";
import { downloadBlob, pdfName } from "./pdf/make";

type Problem = { step: number; text: string; serious?: boolean };
const titleOf = <K extends DocumentKind>(doc: SavedDocument<K>) => RULES[doc.kind].columns(doc).title;

/** How one kind of document is checked, made into PDFs and sent. */
export type Sending<K extends DocumentKind> = {
  problems: (form: Forms[K], today: string) => Problem[];
  /** Where the price is typed. */
  priceStep?: number;
  /** The customer's PDF, from exactly what is stored when it is sent. */
  makePdf: (contents: never) => Promise<Blob>;
  whatsapp: (form: Forms[K], ids: Message) => string;
  contact: (details: Forms[K]["details"]) => { email: string; whatsapp: string };
  /** Copies for the supplier and the team. */
  copies: { /** Left out for anyone without this. */ needs?: Permission; label: string; about: string; make: (form: Forms[K], settings: DocumentSettings, ids: Ids) => Promise<Blob> }[];
  /** Anything to do next, such as making a voucher. */
  next?: (props: { form: Forms[K]; settings: DocumentSettings; doc: SavedDocument<K> | null; save: () => Promise<SavedDocument<K> | null> }) => ReactNode;
  /** The heading for private files kept with it, when it can have any. */
  files?: string;
  /** Those files are the customer's own, such as an e-ticket, so they can go with the email. */
  emailFiles?: boolean;
};
type Ids = { thvId: string; number: string };
/** A quotation's message also carries the customer's private page. */
type Message = Ids & { url: string };
type Ready<K extends DocumentKind> = { doc: SavedDocument<K>; pdf: Blob; name: string };
type Way = "whatsapp" | "email";

const base64 = (blob: Blob) => new Promise<string>((resolve, reject) => {
  const reader = new FileReader();
  reader.onload = () => resolve(String(reader.result).split(",")[1]);
  reader.onerror = () => reject(new Error("The PDF could not be read. Try again."));
  reader.readAsDataURL(blob);
});

export function SendStep<K extends DocumentKind>({ kind, form, settings, sending: how, doc, unsaved, save, onDoc, goTo }: {
  kind: K;
  form: Forms[K];
  settings: DocumentSettings;
  sending: Sending<K>;
  /** The saved document, or null while it has never been saved. */
  doc: SavedDocument<K> | null;
  unsaved: boolean;
  /** Saves when needed and returns the saved document, or null when it could not be saved. */
  save: () => Promise<SavedDocument<K> | null>;
  onDoc: (doc: SavedDocument<K>) => void;
  goTo: (step: number) => void;
}) {
  const [preview, setPreview] = useState<{ url: string; problem?: string } | null>(null);
  const [working, setWorking] = useState("");
  const [sending, setSending] = useState<{ way: Way; ready: Ready<K> } | null>(null);
  const can = useCan();
  const copies = how.copies.filter((copy) => !copy.needs || can(copy.needs));
  const problems = [
    ...how.problems(form, indiaDate()),
    ...(doc?.belowCost && !unsaved ? [{ step: how.priceStep ?? 0, text: "A price is lower than what this costs the company. Check with an owner before you send it.", serious: true }] : []),
  ];
  const { noun, resource } = KIND_INFO[kind];
  const customerPdf = (f: Forms[K], ids: Ids) => how.makePdf(RULES[kind].contents(f, settings, ids) as never);

  const quotation = isQuotation(kind);

  // The customer may have opened or answered it since this was loaded.
  const shownId = doc?.id;
  const showNewest = useEffectEvent((next: SavedDocument<K>) => { if (next.savedAt === doc?.savedAt) onDoc(next); });
  useEffect(() => {
    if (!shownId || !quotation) return;
    const controller = new AbortController();
    documentsApi<SavedDocument<K>>(`${resource}?id=${encodeURIComponent(shownId)}`, { signal: controller.signal }).then(showNewest).catch(() => undefined);
    return () => controller.abort();
  }, [shownId, quotation, resource]);

  const thvId = doc?.thvId ?? "";
  const number = doc?.number ?? "";
  useEffect(() => {
    let stopped = false;
    let url = "";
    how.makePdf(RULES[kind].contents(form, settings, { thvId: thvId || "Given when saved", number: number || "Given when saved" }) as never)
      .then((pdf) => {
        if (stopped) return;
        url = URL.createObjectURL(pdf);
        setPreview({ url });
      })
      .catch((cause: unknown) => {
        console.error("PDF preview failed", cause);
        if (!stopped) setPreview({ url: "", problem: "The preview could not be made. Refresh the page and try again." });
      });
    return () => { stopped = true; if (url) URL.revokeObjectURL(url); };
  }, [form, settings, thvId, number, how, kind]);

  /** Everything that leaves this page is made from the saved document, so there is always a record of it. */
  async function prepare(label: string, then: (ready: Ready<K>) => void | Promise<void>) {
    setWorking(label);
    try {
      let saved = await save();
      if (!saved) return;
      if (label === "whatsapp" && quotation) {
        // The message carries the customer's link, so it has to work before the message leaves.
        saved = await postDocuments<SavedDocument<K>>("link", { id: saved.id, savedAt: saved.savedAt, on: true });
        onDoc(saved);
      }
      await then({ doc: saved, pdf: await customerPdf(saved, saved), name: pdfName("Through Vacations", noun !== "quotation" ? saved.number : saved.thvId, titleOf(saved)) });
    } catch (cause) {
      toast.error(reasonOf(cause));
    } finally {
      setWorking("");
    }
  }

  function print({ pdf }: Ready<K>) {
    const url = URL.createObjectURL(pdf);
    const frame = document.createElement("iframe");
    frame.style.cssText = "position:fixed;width:0;height:0;border:0";
    frame.onload = () => {
      try {
        frame.contentWindow!.focus();
        frame.contentWindow!.print();
      } catch {
        window.open(url, "_blank");
      }
    };
    frame.src = url;
    document.body.append(frame);
    setTimeout(() => { frame.remove(); URL.revokeObjectURL(url); }, 10 * 60_000);
  }

  async function openVersion(version: number) {
    if (!doc) return;
    setWorking(`v${version}`);
    try {
      const contents = await documentsApi<object>(`${resource}?id=${encodeURIComponent(doc.id)}&version=${version}`);
      downloadBlob(await how.makePdf(contents as never), pdfName("Through Vacations", doc.number, `version ${version}`));
    } catch (cause) {
      toast.error(reasonOf(cause));
    } finally {
      setWorking("");
    }
  }

  const busy = Boolean(working);
  const spin = (label: string, icon: ReactNode) => (working === label ? <Loader2 className="size-4 animate-spin" /> : icon);
  return (
    <div className="grid gap-5 xl:grid-cols-[minmax(0,1fr)_minmax(0,1.15fr)] xl:items-start">
      <div className="space-y-5">
        <Pane title="Before you send">
          {problems.length === 0 ? (
            <p className="mt-3 flex items-center gap-2 text-sm"><Tick className="size-4 text-[var(--cb-up)]" /> Nothing is missing.</p>
          ) : (
            <ul className="mt-3 space-y-1.5">
              {problems.map((p) => (
                <li key={p.text} className="flex items-start justify-between gap-3 text-sm">
                  <span className="flex min-w-0 items-start gap-2 pt-1"><AlertTriangle aria-hidden className={`mt-0.5 size-4 shrink-0 ${p.serious ? "text-[var(--cb-down)]" : "text-[var(--cb-muted)]"}`} /> <span>{p.text}</span></span>
                  <button type="button" onClick={() => goTo(p.step)} aria-label={`Fix: ${p.text}`} className="cb-btn cb-btn-sm shrink-0">Fix</button>
                </li>
              ))}
            </ul>
          )}
        </Pane>

        <Pane title="Send">
          <p className="mt-1 text-sm text-[var(--cb-muted)]">{unsaved || !doc ? "Your changes are saved first." : `This ${noun} is saved.`}</p>
          <div className="mt-4 grid grid-cols-2 gap-2">
            <button type="button" disabled={busy} onClick={() => void prepare("whatsapp", (ready) => setSending({ way: "whatsapp", ready }))} className="cb-btn cb-btn-ink">{spin("whatsapp", <MessageCircle className="size-4" />)} WhatsApp</button>
            <button type="button" disabled={busy} onClick={() => void prepare("email", (ready) => setSending({ way: "email", ready }))} className="cb-btn cb-btn-ink">{spin("email", <Mail className="size-4" />)} Email</button>
            <button type="button" disabled={busy} onClick={() => void prepare("download", (ready) => downloadBlob(ready.pdf, ready.name))} className="cb-btn">{spin("download", <Download className="size-4" />)} Download PDF</button>
            <button type="button" disabled={busy} onClick={() => void prepare("print", print)} className="cb-btn">{spin("print", <Printer className="size-4" />)} Print</button>
          </div>
        </Pane>

        {quotation && <CustomerLinkPane doc={doc} save={save} onDoc={onDoc} />}
        {quotation && <BookingPane doc={doc} save={save} onDoc={onDoc} offers={offersOf({ kind, contents: (RULES[kind] as Rules<K>).contents(form, settings, { thvId, number }) } as unknown as Quotation)} />}

        {copies.length > 0 && <Pane title="Other copies">
          <ul className="mt-3 space-y-3">
            {copies.map((copy) => (
              <li key={copy.label} className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 text-sm">
                <span className="min-w-0 flex-1 basis-52"><span className="block font-medium">{copy.label}</span><span className="block text-[13px] text-[var(--cb-muted)]">{copy.about}</span></span>
                <button
                  type="button" disabled={busy} aria-label={`Download ${copy.label.toLowerCase()}`} className="cb-btn cb-btn-sm"
                  onClick={() => void prepare(copy.label, async ({ doc: saved }) => downloadBlob(await copy.make(saved, settings, saved), pdfName(copy.label, saved.number, titleOf(saved))))}
                >
                  {spin(copy.label, <Download className="size-3.5" />)} Download
                </button>
              </li>
            ))}
          </ul>
        </Pane>}

        {how.next && <how.next form={form} settings={settings} save={save} doc={doc} />}
        {how.files && <PrivateFiles title={how.files} emailed={how.emailFiles} documentId={doc?.id ?? null} />}

        {doc && (
          <Pane title="Status and history">
            <SelectField
              label="Status" className="mt-3 sm:w-64" value={doc.status} choices={Object.entries(STATUSES)}
              onChange={(status) => {
                postDocuments<SavedDocument<K>>("status", { id: doc.id, status: status as DocumentStatus }).then(onDoc).then(() => toast.success("Status saved."), (cause: unknown) => toast.error(reasonOf(cause)));
              }}
            />
            {doc.related.length > 0 && (
              <div className="mt-4">
                <h3 className="text-sm font-bold">Also for {doc.thvId}</h3>
                <ul className="mt-2 space-y-1 text-sm">{doc.related.map((d) => <li key={d.id}>{KIND_INFO[d.kind].name} {d.number}{d.title && `, ${d.title}`} <span className="text-[var(--cb-muted)]">({STATUSES[d.status]})</span></li>)}</ul>
              </div>
            )}
            {doc.versions.length > 0 && (
              <div className="mt-4">
                <h3 className="text-sm font-bold">What the customer was sent</h3>
                <ul className="mt-2 space-y-1.5">
                  {doc.versions.map((v) => (
                    <li key={v.version} className="flex flex-wrap items-center justify-between gap-2 text-sm">
                      <span>Version {v.version}, {formatDayTime(v.sentAt)}</span>
                      <button type="button" disabled={busy} onClick={() => void openVersion(v.version)} className="cb-btn cb-btn-sm">{spin(`v${v.version}`, <Download className="size-3.5" />)} Download<span className="sr-only"> version {v.version}</span></button>
                    </li>
                  ))}
                </ul>
              </div>
            )}
            <h3 className="mt-4 text-sm font-bold">History</h3>
            <ol className="mt-2 max-h-56 space-y-1.5 overflow-y-auto text-[13px]">
              {doc.events.map((e, i) => <li key={i}><span className="font-medium">{e.what}</span> <span className="text-[var(--cb-muted)]">{formatDayTime(e.at)}, {e.who}</span></li>)}
              {doc.events.length === 0 && <li className="text-[var(--cb-muted)]">Nothing yet.</li>}
            </ol>
          </Pane>
        )}
      </div>

      <Pane title="Preview">
        <div className="mt-4">
          {!preview && <p role="status" className="flex items-center gap-2 text-sm text-[var(--cb-muted)]"><Loader2 className="size-4 animate-spin" /> Making the PDF…</p>}
          {preview?.problem && <Notice tone="bad"><span role="alert">{preview.problem}</span></Notice>}
          {preview?.url && (
            <>
              <iframe key={preview.url} title={`Preview of this ${noun}`} src={`${preview.url}#navpanes=0&view=FitH`} className="hidden h-[78vh] w-full rounded-xl border border-[var(--cb-line)] bg-white md:block" />
              <a href={preview.url} target="_blank" rel="noopener" className="cb-btn w-full md:hidden">Open the preview</a>
            </>
          )}
        </div>
      </Pane>

      {sending && <SendDialog key={sending.way} {...sending} noun={noun} emailFiles={how.emailFiles} message={how.whatsapp(sending.ready.doc, { thvId: sending.ready.doc.thvId, number: sending.ready.doc.number, url: linkUrl(sending.ready.doc) })} contact={how.contact(form.details)} onClose={() => setSending(null)} onDoc={onDoc} />}
    </div>
  );
}

function SendDialog<K extends DocumentKind>({ way, ready, noun, emailFiles, message: words, contact, onClose, onDoc }: { way: Way; ready: Ready<K>; noun: string; emailFiles?: boolean; message: string; contact: { email: string; whatsapp: string }; onClose: () => void; onDoc: (doc: SavedDocument<K>) => void }) {
  const { doc, pdf, name } = ready;
  const [to, setTo] = useState(emailIn(contact.email));
  const [message, setMessage] = useState(way === "email" ? "" : words);
  const [busy, setBusy] = useState(false);
  const [opened, setOpened] = useState(false);
  const [problem, setProblem] = useState("");
  const [files, setFiles] = useState<PrivateFile[]>([]);
  const [chosen, setChosen] = useState<string[]>([]);
  const offerFiles = Boolean(emailFiles) && way === "email";
  useEffect(() => {
    if (!offerFiles) return;
    const controller = new AbortController();
    documentsApi<{ files: PrivateFile[] }>(`files?document=${encodeURIComponent(doc.id)}`, { signal: controller.signal }).then((r) => setFiles(r.files)).catch((cause: unknown) => { if (!controller.signal.aborted) setProblem(reasonOf(cause)); });
    return () => controller.abort();
  }, [offerFiles, doc.id]);
  const file = new File([pdf], name, { type: "application/pdf" });
  // Phones can hand the PDF itself to WhatsApp. Computers can only open the chat, so the PDF is downloaded to attach.
  const canShare = typeof navigator.canShare === "function" && navigator.canShare({ files: [file] }) && window.matchMedia("(pointer: coarse)").matches;
  const number = whatsappNumberIn(contact.whatsapp);

  async function run(action: () => Promise<SavedDocument<K>>, done: string) {
    setBusy(true);
    setProblem("");
    try {
      onDoc(await action());
      toast.success(done);
      onClose();
    } catch (cause) {
      setProblem(reasonOf(cause));
    } finally {
      setBusy(false);
    }
  }

  async function openWhatsApp() {
    if (canShare) {
      try {
        await navigator.share({ files: [file], text: message });
      } catch (cause) {
        if (cause instanceof DOMException && cause.name === "AbortError") return;
        setProblem("Sharing didn't open. Download the PDF and attach it in WhatsApp.");
        return;
      }
    } else {
      window.open(`https://wa.me/${number}?text=${encodeURIComponent(message)}`, "_blank", "noopener");
      downloadBlob(pdf, name);
    }
    setOpened(true);
  }

  return (
    <Dialog open onOpenChange={(open) => { if (!open && !busy) onClose(); }}>
      <DialogContent showCloseButton={false} className="max-h-[92dvh] overflow-y-auto p-5 sm:max-w-lg">
        <DialogTitle className="font-display text-xl font-bold">{opened ? "Did you send it?" : way === "email" ? `Email this ${noun}` : "Send on WhatsApp"}</DialogTitle>
        <DialogDescription className="text-sm">
          {opened ? "Marking it as sent keeps an exact copy of what the customer received."
            : way === "email" ? `The PDF${noun === "quotation" ? " and the customer link are" : " is"} attached. The customer is emailed as soon as you press Send.`
              : canShare ? "Choose WhatsApp, then the customer. The PDF goes with your message."
                : `The PDF is downloaded and WhatsApp opens${number ? " on the customer's chat" : ", where you choose the contact"}. Attach the PDF there, then send.`}
        </DialogDescription>
        {!opened && (
          <div className="space-y-4">
            {way === "email" && <TextField label="Send to" type="email" value={to} maxLength={254} onChange={setTo} />}
            <AreaField label={way === "email" ? "Your message" : "Message"} optional={way === "email"} rows={way === "email" ? 4 : 8} maxLength={2000} value={message} onChange={setMessage} />
            {offerFiles && files.length > 0 && (
              <fieldset className="text-sm">
                <legend className="font-medium">Also attach</legend>
                <p className="text-[13px] text-[var(--cb-muted)]">Tick only what the customer may see, not a supplier&apos;s invoice.</p>
                {files.map((f) => <Check key={f.id} on={chosen.includes(f.id)} onChange={(on) => setChosen((all) => (on ? [...all, f.id] : all.filter((x) => x !== f.id)))}><span className="break-all">{f.filename}</span></Check>)}
              </fieldset>
            )}
            {way === "whatsapp" && emailFiles && <p className="text-[13px] text-[var(--cb-muted)]">The e-ticket file does not go by itself. Download it from this page and attach it in the same chat.</p>}
          </div>
        )}
        {problem && <Notice tone="bad"><span role="alert">{problem}</span></Notice>}
        <div className="mt-1 flex flex-wrap justify-end gap-2">
          <button type="button" disabled={busy} onClick={onClose} className="cb-btn">{opened ? "Not yet" : "Go back"}</button>
          {opened ? (
            <button type="button" disabled={busy} onClick={() => void run(() => postDocuments("sent", { id: doc.id, savedAt: doc.savedAt, how: "WhatsApp" }), "Marked as sent.")} className="cb-btn cb-btn-ink">{busy ? "Saving…" : "Yes, mark as sent"}</button>
          ) : way === "email" ? (
            <button type="button" disabled={busy || !to.trim()} onClick={() => void run(async () => postDocuments("email", { id: doc.id, savedAt: doc.savedAt, to, message, files: chosen, pdf: await base64(pdf) }), `Emailed to ${to}.`)} className="cb-btn cb-btn-ink disabled:opacity-60">{busy ? "Sending…" : "Send email"}</button>
          ) : (
            <button type="button" onClick={() => void openWhatsApp()} className="cb-btn cb-btn-ink">{canShare ? "Share the PDF" : "Download PDF and open WhatsApp"}</button>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}

/** A supplier's confirmation and other papers. Only the team can open them. Nothing is sent unless someone ticks it in the email. */
function PrivateFiles({ documentId, title, emailed }: { documentId: string | null; title: string; emailed?: boolean }) {
  const [files, setFiles] = useState<PrivateFile[]>([]);
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState("");
  const [asking, setAsking] = useState<string | null>(null);
  const can = useCan();
  const { email } = useMember();

  useEffect(() => {
    if (!documentId) return;
    const controller = new AbortController();
    documentsApi<{ files: PrivateFile[] }>(`files?document=${encodeURIComponent(documentId)}`, { signal: controller.signal }).then((r) => setFiles(r.files)).catch((cause: unknown) => { if (!controller.signal.aborted) setProblem(reasonOf(cause)); });
    return () => controller.abort();
  }, [documentId]);

  async function run(action: () => Promise<PrivateFile[]>) {
    setBusy(true);
    setProblem("");
    try {
      setFiles(await action());
    } catch (cause) {
      setProblem(reasonOf(cause));
    } finally {
      setBusy(false);
    }
  }
  const add = (file: File) => run(async () => {
    const body = new FormData();
    body.append("file", file);
    body.append("document", documentId!);
    return (await documentsApi<{ files: PrivateFile[] }>("files", { method: "POST", body })).files;
  });
  const remove = (id: string) => run(async () => {
    await documentsApi(`files?id=${encodeURIComponent(id)}`, { method: "DELETE" });
    setAsking(null);
    return files.filter((f) => f.id !== id);
  });

  return (
    <Pane title={title}>
      <p className="mt-1 text-sm text-[var(--cb-muted)]">Only your team can open these. PDF or photo, up to 5 MB each.{emailed && " When you email the customer, you can choose which to attach."}</p>
      <ul className="mt-3 divide-y divide-[var(--cb-line)]">
        {files.map((f) => (
          <li key={f.id} className="flex flex-wrap items-center justify-between gap-2 py-2 text-sm">
            <span className="min-w-0 flex-1 basis-40 break-all"><span className="font-medium">{f.filename}</span> <span className="text-[13px] text-[var(--cb-muted)]">{Math.max(1, Math.round(f.byteSize / 1000))} KB, {formatDayTime(f.createdAt)}</span></span>
            {asking === f.id ? (
              <span className="flex gap-1.5"><button type="button" disabled={busy} onClick={() => setAsking(null)} className="cb-btn cb-btn-sm">Keep</button><button type="button" disabled={busy} onClick={() => void remove(f.id)} className="cb-btn cb-btn-ink cb-btn-sm">Delete for good</button></span>
            ) : (
              <span className="flex gap-1.5"><a href={`/api/documents/files?id=${encodeURIComponent(f.id)}`} download className="cb-btn cb-btn-sm" aria-label={`Download ${f.filename}`}><Download className="size-3.5" /></a>{(can("delete") || f.uploadedBy === email) && <button type="button" aria-label={`Delete ${f.filename}`} onClick={() => setAsking(f.id)} className="cb-btn cb-btn-sm"><Trash2 className="size-3.5" /></button>}</span>
            )}
          </li>
        ))}
      </ul>
      {problem && <Notice tone="bad" className="mt-2"><span role="alert">{problem}</span></Notice>}
      {documentId ? (
        <label className="cb-btn cb-btn-sm mt-3 inline-flex cursor-pointer focus-within:outline-2 focus-within:outline-solid focus-within:outline-offset-2 focus-within:outline-[var(--cb-text)]">
          {busy ? <Loader2 className="size-3.5 animate-spin" /> : <FilePlus2 className="size-3.5" />} Add file
          <input type="file" accept="application/pdf,image/jpeg,image/png,image/webp" disabled={busy} className="sr-only" onChange={(e) => { const file = e.target.files?.[0]; e.target.value = ""; if (file) void add(file); }} />
        </label>
      ) : <p className="mt-3 text-sm">Save first, then add files here.</p>}
    </Pane>
  );
}
