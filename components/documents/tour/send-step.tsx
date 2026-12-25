"use client";

import { useEffect, useState } from "react";
import { AlertTriangle, Check as Tick, Download, Loader2, Mail, MessageCircle, Printer } from "lucide-react";
import { toast } from "sonner";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { emailIn, whatsappNumberIn } from "@/lib/documents/contact";
import type { TourQuotation } from "@/lib/documents/contents";
import type { TourDocument } from "@/lib/documents/store";
import { STATUSES, type DocumentStatus } from "@/lib/documents/tour";
import { customerContents, tourProblems } from "@/lib/documents/tour-contents";
import { formatDayTime } from "@/lib/travel/dates";
import { indiaDate } from "@/lib/travel/types";
import { Notice, Pane } from "../../travel/booking/parts";
import { documentsApi, postDocuments, reasonOf } from "../api";
import { AreaField, SelectField, TextField } from "../fields";
import { downloadBlob, makeTourPdf, pdfName } from "../pdf/make";
import type { StepProps } from "./parts";

type Ready = { doc: TourDocument; contents: TourQuotation; pdf: Blob };
type Way = "whatsapp" | "email";

const base64 = (blob: Blob) => new Promise<string>((resolve, reject) => {
  const reader = new FileReader();
  reader.onload = () => resolve(String(reader.result).split(",")[1]);
  reader.onerror = () => reject(new Error("The PDF could not be read. Try again."));
  reader.readAsDataURL(blob);
});

export function SendStep({ tour, costs, settings, ids, doc, unsaved, save, onDoc, goTo }: StepProps & {
  ids: { thvId: string; number: string };
  /** The saved quotation, or null while it has never been saved. */
  doc: TourDocument | null;
  unsaved: boolean;
  /** Saves when needed and returns the saved quotation, or null when it could not be saved. */
  save: () => Promise<TourDocument | null>;
  onDoc: (doc: TourDocument) => void;
  goTo: (step: number) => void;
}) {
  const [preview, setPreview] = useState<{ url: string; problem?: string } | null>(null);
  const [working, setWorking] = useState("");
  const [sending, setSending] = useState<{ way: Way; ready: Ready } | null>(null);
  const problems = tourProblems(tour, costs, indiaDate());

  const { thvId, number } = ids;
  useEffect(() => {
    let stopped = false;
    let url = "";
    makeTourPdf(customerContents(tour, costs, settings, { thvId: thvId || "Given when saved", number: number || "Given when saved" }))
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
  }, [tour, costs, settings, thvId, number]);

  /** Everything that leaves this page is made from the saved quotation, so there is always a record of it. */
  async function prepare(label: string, then: (ready: Ready) => void | Promise<void>) {
    setWorking(label);
    try {
      const saved = await save();
      if (!saved) return;
      const contents = customerContents(saved.details, saved.costs, settings, saved);
      await then({ doc: saved, contents, pdf: await makeTourPdf(contents) });
    } catch (cause) {
      toast.error(reasonOf(cause));
    } finally {
      setWorking("");
    }
  }

  function print({ pdf }: Ready) {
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
      const contents = await documentsApi<TourQuotation>(`tours?id=${encodeURIComponent(doc.id)}&version=${version}`);
      downloadBlob(await makeTourPdf(contents), pdfName({ ...contents, title: `${contents.title} version ${version}` }));
    } catch (cause) {
      toast.error(reasonOf(cause));
    } finally {
      setWorking("");
    }
  }

  const busy = Boolean(working);
  const spin = (label: string, icon: React.ReactNode) => (working === label ? <Loader2 className="size-4 animate-spin" /> : icon);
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
          <p className="mt-1 text-sm text-[var(--cb-muted)]">{unsaved || !doc ? "Your changes are saved first." : "This quotation is saved."}</p>
          <div className="mt-4 grid grid-cols-2 gap-2">
            <button type="button" disabled={busy} onClick={() => void prepare("whatsapp", (ready) => setSending({ way: "whatsapp", ready }))} className="cb-btn cb-btn-ink">{spin("whatsapp", <MessageCircle className="size-4" />)} WhatsApp</button>
            <button type="button" disabled={busy} onClick={() => void prepare("email", (ready) => setSending({ way: "email", ready }))} className="cb-btn cb-btn-ink">{spin("email", <Mail className="size-4" />)} Email</button>
            <button type="button" disabled={busy} onClick={() => void prepare("download", (ready) => downloadBlob(ready.pdf, pdfName(ready.contents)))} className="cb-btn">{spin("download", <Download className="size-4" />)} Download PDF</button>
            <button type="button" disabled={busy} onClick={() => void prepare("print", print)} className="cb-btn">{spin("print", <Printer className="size-4" />)} Print</button>
          </div>
        </Pane>

        {doc && (
          <Pane title="Status and history">
            <SelectField
              label="Status" className="mt-3 sm:w-64" value={doc.status} choices={Object.entries(STATUSES)}
              onChange={(status) => {
                postDocuments<TourDocument>("status", { id: doc.id, status: status as DocumentStatus }).then(onDoc).then(() => toast.success("Status saved."), (cause: unknown) => toast.error(reasonOf(cause)));
              }}
            />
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
              <iframe key={preview.url} title="Quotation preview" src={`${preview.url}#navpanes=0&view=FitH`} className="hidden h-[78vh] w-full rounded-xl border border-[var(--cb-line)] bg-white md:block" />
              <a href={preview.url} target="_blank" rel="noopener" className="cb-btn w-full md:hidden">Open the preview</a>
            </>
          )}
        </div>
      </Pane>

      {sending && <SendDialog key={sending.way} {...sending} tour={tour} onClose={() => setSending(null)} onDoc={onDoc} />}
    </div>
  );
}

function SendDialog({ way, ready, tour, onClose, onDoc }: { way: Way; ready: Ready; tour: StepProps["tour"]; onClose: () => void; onDoc: (doc: TourDocument) => void }) {
  const { doc, contents, pdf } = ready;
  const [to, setTo] = useState(emailIn(tour.email));
  const [message, setMessage] = useState(way === "email" ? "" : [
    `Hello ${contents.guest},`, "", `Here is your quotation for ${contents.title} from Through Vacations.`, `THV ID: ${contents.thvId}`,
    ...contents.options.filter((o) => o.price).map((o) => `${o.name}: ₹${o.price!.toLocaleString("en-IN")}`),
    "", `${contents.consultant.name}, ${contents.consultant.phone}`,
  ].join("\n"));
  const [busy, setBusy] = useState(false);
  const [opened, setOpened] = useState(false);
  const [problem, setProblem] = useState("");
  const name = pdfName(contents);
  const file = new File([pdf], name, { type: "application/pdf" });
  // Phones can hand the PDF itself to WhatsApp. Computers can only open the chat, so the PDF is downloaded to attach.
  const canShare = typeof navigator.canShare === "function" && navigator.canShare({ files: [file] }) && window.matchMedia("(pointer: coarse)").matches;
  const number = whatsappNumberIn(tour.whatsapp || tour.phone);

  async function run(action: () => Promise<TourDocument>, done: string) {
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
        <DialogTitle className="font-display text-xl font-bold">{opened ? "Did you send it?" : way === "email" ? "Email this quotation" : "Send on WhatsApp"}</DialogTitle>
        <DialogDescription className="text-sm">
          {opened ? "Marking it as sent keeps an exact copy of what the customer received."
            : way === "email" ? "The PDF is attached. The customer is emailed as soon as you press Send."
              : canShare ? "Choose WhatsApp, then the customer. The PDF goes with your message."
                : `The PDF is downloaded and WhatsApp opens${number ? " on the customer's chat" : ", where you choose the contact"}. Attach the PDF there, then send.`}
        </DialogDescription>
        {!opened && (
          <div className="space-y-4">
            {way === "email" && <TextField label="Send to" type="email" value={to} maxLength={254} onChange={setTo} />}
            <AreaField label={way === "email" ? "Your message" : "Message"} optional={way === "email"} rows={way === "email" ? 4 : 8} maxLength={2000} value={message} onChange={setMessage} />
          </div>
        )}
        {problem && <Notice tone="bad"><span role="alert">{problem}</span></Notice>}
        <div className="mt-1 flex flex-wrap justify-end gap-2">
          <button type="button" disabled={busy} onClick={onClose} className="cb-btn">{opened ? "Not yet" : "Go back"}</button>
          {opened ? (
            <button type="button" disabled={busy} onClick={() => void run(() => postDocuments("sent", { id: doc.id, savedAt: doc.savedAt, how: "WhatsApp" }), "Marked as sent.")} className="cb-btn cb-btn-ink">{busy ? "Saving…" : "Yes, mark as sent"}</button>
          ) : way === "email" ? (
            <button type="button" disabled={busy || !to.trim()} onClick={() => void run(async () => postDocuments("email", { id: doc.id, savedAt: doc.savedAt, to, message, pdf: await base64(pdf) }), `Emailed to ${to}.`)} className="cb-btn cb-btn-ink disabled:opacity-60">{busy ? "Sending…" : "Send email"}</button>
          ) : (
            <button type="button" onClick={() => void openWhatsApp()} className="cb-btn cb-btn-ink">{canShare ? "Share the PDF" : "Download PDF and open WhatsApp"}</button>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}
