"use client";

import { useEffect, useImperativeHandle, useRef, useState, type Ref } from "react";
import { Check, ChevronLeft, ChevronRight, Mail, MessageCircle, Phone, X } from "lucide-react";
import { toast } from "sonner";
import { Sheet, SheetContent, SheetDescription, SheetTitle } from "@/components/ui/sheet";
import { formatIndianPhoneDisplay, toWhatsAppDigits } from "@/lib/phone";
import { formatDayTime } from "@/lib/travel/dates";
import {
  ENQUIRY_KIND_NAMES, ENQUIRY_STATUS_NAMES, ENQUIRY_STATUSES, enquiryAnswers, enquiryHeadline, enquiryMessage, enquiryTrip, isOpenEnquiry, type EnquiryStatus, type ServiceEnquiry,
} from "@/lib/travel/enquiries";
import { cn } from "@/lib/utils";
import { MakeQuotationButton } from "./booking/documents-card";
import { NoteCard } from "./booking/note-card";
import { AskDialog, FOCUS, Notice, Pane, type Question } from "./booking/parts";
import { keepUnsavedWork, readUnsavedWork } from "./unsaved";

class EnquiryError extends Error {}

async function saveEnquiry(id: string, change: { status?: EnquiryStatus; internalNotes?: string; followUp?: string }): Promise<ServiceEnquiry> {
  const res = await fetch("/api/services", { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ action: "update_enquiry", id, ...change }) });
  const data = (await res.json().catch(() => null)) as { enquiry?: ServiceEnquiry; error?: string } | null;
  if (!res.ok || !data?.enquiry) throw new EnquiryError(data?.error || "This could not be saved. Please try again.");
  return data.enquiry;
}

export const whatsAppHref = (e: ServiceEnquiry) =>
  `https://wa.me/${toWhatsAppDigits(e.phone)}?text=${encodeURIComponent(`Hi ${e.name}, this is Through Vacations about your enquiry (${e.reference}).`)}`;

type Edits = { note?: string; followUp?: string };
/** Asks about an unsaved note, then does `then`. */
type Handle = { leave: (then: () => void) => void };

export function EnquirySheet({ enquiry, previous, next, onOpen, onSaved, onClose }: {
  enquiry: ServiceEnquiry | null;
  /** The enquiries before and after this one in the list. */
  previous?: string;
  next?: string;
  onOpen: (id: string) => void;
  onSaved: (next: ServiceEnquiry) => void;
  onClose: () => void;
}) {
  const details = useRef<Handle>(null);
  const leave = (then: () => void) => (details.current ? details.current.leave(then) : then());
  return (
    <Sheet open={Boolean(enquiry)} onOpenChange={(open) => { if (!open) leave(onClose); }}>
      <SheetContent showCloseButton={false} className="gap-0 bg-[var(--cb-bg)] p-0 text-[var(--cb-text)] data-[side=right]:w-full data-[side=right]:sm:max-w-xl">
        <div className="flex shrink-0 items-center gap-2 border-b border-[var(--cb-line)] bg-[var(--cb-float)] px-3 py-2.5 sm:px-5">
          <button type="button" onClick={() => leave(onClose)} className="cb-btn"><X className="size-4" /> Close</button>
          <span className="ml-auto flex gap-2">
            <button type="button" aria-label="Previous enquiry" disabled={!previous} onClick={() => leave(() => onOpen(previous!))} className="cb-btn disabled:opacity-40"><ChevronLeft className="size-4" /></button>
            <button type="button" aria-label="Next enquiry" disabled={!next} onClick={() => leave(() => onOpen(next!))} className="cb-btn disabled:opacity-40"><ChevronRight className="size-4" /></button>
          </span>
        </div>
        {enquiry && <EnquiryDetails key={enquiry.id} ref={details} enquiry={enquiry} onSaved={onSaved} />}
      </SheetContent>
    </Sheet>
  );
}

function EnquiryDetails({ ref, enquiry, onSaved }: { ref: Ref<Handle>; enquiry: ServiceEnquiry; onSaved: (next: ServiceEnquiry) => void }) {
  const storage = `tv-enquiry-unsaved:${enquiry.id}`;
  const [edits, setEdits] = useState<Edits>(() => readUnsavedWork<Edits>(storage));
  const [saving, setSaving] = useState("");
  const [question, setQuestion] = useState<Question | null>(null);
  const savedFollowUp = enquiry.follow_up ?? "";
  const note = edits.note ?? enquiry.internal_notes;
  const followUp = edits.followUp ?? savedFollowUp;
  const changed = note.trim() !== enquiry.internal_notes.trim() || followUp !== savedFollowUp;
  const message = enquiryMessage(enquiry);

  useEffect(() => {
    keepUnsavedWork(storage, changed ? edits : null);
    if (!changed) return;
    const warn = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [storage, changed, edits]);

  async function save(name: string, change: Parameters<typeof saveEnquiry>[1], said: string): Promise<boolean> {
    if (saving) return false;
    setSaving(name);
    try {
      onSaved(await saveEnquiry(enquiry.id, change));
      if (name === "note") setEdits({});
      toast.success(said);
      return true;
    } catch (cause) {
      toast.error(cause instanceof EnquiryError ? cause.message : "Nothing was saved. Check your internet connection and try again.");
      return false;
    } finally {
      setSaving("");
    }
  }
  const saveNote = () => save("note", { internalNotes: note.trim(), followUp }, "Team note saved");

  useImperativeHandle(ref, () => ({
    leave(then) {
      if (saving) return;
      const go = () => { keepUnsavedWork(storage, null); then(); };
      if (!changed) return go();
      setQuestion({ title: "Save the team note?", text: "You changed the note or the follow-up date.", back: "Keep editing", other: { label: "Leave without saving", run: go }, confirm: "Save and go on", run: async () => { if (await saveNote()) go(); } });
    },
  }));

  return (
    <div className="min-h-0 flex-1 space-y-4 overflow-y-auto overscroll-contain p-4 sm:p-5">
      <header>
        <SheetTitle render={<h2 />} className="font-display text-2xl font-bold break-words">{enquiry.name}</SheetTitle>
        <SheetDescription className="mt-1 text-sm text-[var(--cb-muted)]">{ENQUIRY_KIND_NAMES[enquiry.kind] ?? "Enquiry"} · {formatDayTime(enquiry.created_at)}</SheetDescription>
        {enquiry.email && <p className="mt-0.5 text-sm break-words text-[var(--cb-muted)]">{enquiry.email}</p>}
        <div className="mt-3 flex flex-wrap gap-2">
          {enquiry.phone && <a href={`tel:${enquiry.phone}`} className="cb-btn cb-btn-ink"><Phone className="size-4" /> {formatIndianPhoneDisplay(enquiry.phone)}</a>}
          {enquiry.phone && <a href={whatsAppHref(enquiry)} target="_blank" rel="noreferrer" className="cb-btn"><MessageCircle className="size-4" /> WhatsApp</a>}
          {enquiry.email && <a href={`mailto:${enquiry.email}?subject=${encodeURIComponent(`Through Vacations: your enquiry ${enquiry.reference}`)}`} className="cb-btn"><Mail className="size-4" /> Email</a>}
          {enquiry.kind !== "passport" && enquiry.kind !== "flight" && <MakeQuotationButton asked={enquiryTrip(enquiry)} />}
        </div>
      </header>

      <Pane title="What they want">
        {message ? <p className="mt-3 text-base leading-relaxed break-words whitespace-pre-line">{message}</p> : <p className="mt-3 text-base">{enquiryHeadline(enquiry)}</p>}
        <dl className="mt-4 grid grid-cols-[8.5rem_minmax(0,1fr)] gap-x-3 gap-y-2.5 border-t border-[var(--cb-line)] pt-4 text-sm">
          {enquiryAnswers(enquiry).map(([label, value]) => (
            <div key={label} className="contents"><dt className="text-[var(--cb-muted)]">{label}</dt><dd className="font-medium break-words">{value}</dd></div>
          ))}
        </dl>
      </Pane>

      <Pane title="Status">
        <p className="mt-1 text-sm text-[var(--cb-muted)]">Saved as soon as you choose. They are not told.</p>
        <div role="group" aria-label="Status" className="mt-3 flex flex-wrap gap-2">
          {ENQUIRY_STATUSES.map((s) => (
            <button key={s} type="button" aria-pressed={s === enquiry.status} disabled={saving !== ""} onClick={() => { if (s !== enquiry.status) void save(s, { status: s }, `Status changed to ${ENQUIRY_STATUS_NAMES[s]}`); }} className={cn("inline-flex h-10 items-center gap-1.5 rounded-full px-4 text-sm font-semibold transition disabled:cursor-default", FOCUS, s === enquiry.status ? "bg-[var(--cb-pill)] text-[var(--cb-on-pill)]" : "bg-[var(--cb-well)] hover:bg-[var(--cb-line-2)] disabled:opacity-60")}>
              {s === enquiry.status && <Check className="size-4" aria-hidden="true" />}{saving === s ? "Saving…" : ENQUIRY_STATUS_NAMES[s]}
            </button>
          ))}
        </div>
        {enquiry.status === "archived" && <Notice tone="plain" className="mt-3">Archived enquiries stay here but only show under Archived and All.</Notice>}
      </Pane>

      <NoteCard maxLength={2000} saved={savedFollowUp} hasNote={Boolean(enquiry.internal_notes)} active={isOpenEnquiry(enquiry)} note={note} followUp={followUp} changed={changed} busy={saving !== ""} saving={saving === "note"} onNote={(value) => setEdits((now) => ({ ...now, note: value }))} onFollowUp={(value) => setEdits((now) => ({ ...now, followUp: value }))} onSave={() => void saveNote()} />
      <AskDialog question={question} onClose={() => setQuestion(null)} />
    </div>
  );
}
