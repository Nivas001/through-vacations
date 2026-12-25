"use client";

import { useEffect, useRef, useState } from "react";
import { ArrowLeft, ArrowRight, Copy, Loader2, Save } from "lucide-react";
import { toast } from "sonner";
import type { TourDocument } from "@/lib/documents/store";
import { blankCosts, blankTour, type DocumentSettings, type TourCosts, type TourDetails } from "@/lib/documents/tour";
import { formatDayTime } from "@/lib/travel/dates";
import { AskDialog, Notice, type Question } from "../../travel/booking/parts";
import { Land, RiseTitle, Segmented } from "../../travel/corbel/primitives";
import { keepUnsavedWork, readUnsavedWork } from "../../travel/unsaved";
import { postDocuments, reasonOf } from "../api";
import { CustomerStep } from "./customer-step";
import { DaysStep } from "./days-step";
import { ExtrasStep } from "./extras-step";
import { HotelsStep } from "./hotels-step";
import type { StepProps } from "./parts";
import { PriceStep } from "./price-step";
import { SendStep } from "./send-step";
import { WordsStep } from "./words-step";

const STEPS = ["Customer", "Day plan", "Hotels", "Transport & activities", "Price", "Wording", "Check & send"] as const;
const DRAFT_KEY = "tv:tour-draft";

type Form = { tour: TourDetails; costs: TourCosts };
/** `base` is the form as last saved or started, so anything different is unsaved. */
export type Draft = { id: string; doc: TourDocument | null; base: Form; form: Form };
const same = (a: Form, b: Form) => JSON.stringify(a) === JSON.stringify(b);

export function newDraft(settings: DocumentSettings, form?: Form): Draft {
  const base = { tour: blankTour(settings), costs: blankCosts() };
  return { id: crypto.randomUUID(), doc: null, base, form: form ?? base };
}
export function draftOf(doc: TourDocument): Draft {
  const form = { tour: doc.details, costs: doc.costs };
  return { id: doc.id, doc, base: form, form };
}
/** The same trip for someone else: their details, dates and payments start blank. */
export function forAnotherCustomer(doc: TourDocument, settings: DocumentSettings): Draft {
  const fresh = blankTour(settings);
  const { payment } = doc.details;
  return newDraft(settings, {
    tour: {
      ...doc.details, clientId: "", guest: "", phone: "", whatsapp: "", email: "", startDate: "", date: fresh.date, validUntil: fresh.validUntil,
      payment: { ...payment, advanceDue: "", secondDue: "", balanceDue: "" },
      options: doc.details.options.map((o) => ({ ...o, stays: o.stays.map((s) => ({ ...s, checkIn: "", checkOut: "" })) })),
      activities: doc.details.activities.map((a) => ({ ...a, date: "" })),
    },
    costs: { ...doc.costs, note: "" },
  });
}
export function keptDraft(): Draft | null {
  const kept = readUnsavedWork<Draft>(DRAFT_KEY);
  return kept.id && kept.base?.tour && kept.form?.tour && kept.form.costs ? { id: kept.id, doc: kept.doc ?? null, base: kept.base, form: kept.form } : null;
}

export function TourEditor({ start, settings, onClose }: { start: Draft; settings: DocumentSettings; onClose: () => void }) {
  const [draft, setDraft] = useState(start);
  const [step, setStep] = useState(0);
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState("");
  const [question, setQuestion] = useState<Question | null>(null);
  const top = useRef<HTMLDivElement>(null);
  const { form, doc } = draft;
  const unsaved = !same(form, draft.base);

  // Unsaved work survives a refresh or a visit to another page in this tab.
  useEffect(() => {
    keepUnsavedWork(DRAFT_KEY, unsaved ? draft : null);
    if (!unsaved) return;
    const warn = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [draft, unsaved]);

  const set: StepProps["set"] = (patch) => setDraft((d) => ({ ...d, form: { ...d.form, tour: { ...d.form.tour, ...(typeof patch === "function" ? patch(d.form.tour) : patch) } } }));
  const setCosts: StepProps["setCosts"] = (update) => setDraft((d) => ({ ...d, form: { ...d.form, costs: update(d.form.costs) } }));

  async function save(sent: Draft = draft): Promise<TourDocument | null> {
    if (sent.doc && same(sent.form, sent.base)) return sent.doc;
    setBusy(true);
    setProblem("");
    try {
      const saved = await postDocuments<TourDocument>("tours", { id: sent.id, savedAt: sent.doc?.savedAt ?? null, details: sent.form.tour, costs: sent.form.costs });
      const next = draftOf(saved);
      // Anything typed while it was saving stays, and still counts as unsaved.
      setDraft((now) => (same(now.form, draft.form) ? next : { ...next, form: now.form }));
      toast.success(`Saved as ${saved.thvId}.`);
      return saved;
    } catch (cause) {
      setProblem(reasonOf(cause));
      toast.error(reasonOf(cause));
      return null;
    } finally {
      setBusy(false);
    }
  }

  function leave() {
    if (!unsaved) return onClose();
    setQuestion({
      title: "Save your changes first?",
      text: "This quotation has changes that are not saved.",
      confirm: "Save and close",
      run: async () => { if (await save()) onClose(); },
      other: { label: "Don't save", run: () => { keepUnsavedWork(DRAFT_KEY, null); onClose(); } },
    });
  }

  function goTo(next: number) {
    setStep(next);
    top.current?.scrollIntoView({ block: "start" });
  }

  const props: StepProps = { tour: form.tour, costs: form.costs, settings, set, setCosts, ask: setQuestion };
  const title = form.tour.guest || form.tour.title || form.tour.destination || "New tour quotation";
  return (
    <div ref={top} className="scroll-mt-24 space-y-5">
      <RiseTitle
        title={title}
        subtitle={[doc?.thvId, doc?.number, !doc ? "Not saved yet" : unsaved ? "Changes not saved" : `Saved ${formatDayTime(doc.savedAt)}`].filter(Boolean).join(" · ")}
        actions={
          <>
            <button type="button" disabled={busy} onClick={leave} className="cb-btn cb-btn-sm"><ArrowLeft className="size-3.5" /> All quotations</button>
            {doc && <button type="button" disabled={busy} onClick={() => void save({ ...draft, id: crypto.randomUUID(), doc: null })} className="cb-btn cb-btn-sm"><Copy className="size-3.5" /> Save as a copy</button>}
            <button type="button" disabled={busy || (Boolean(doc) && !unsaved)} onClick={() => void save()} className="cb-btn cb-btn-ink cb-btn-sm disabled:opacity-60">{busy ? <Loader2 className="size-3.5 animate-spin" /> : <Save className="size-3.5" />} {doc && doc.status !== "draft" ? "Save" : "Save draft"}</button>
          </>
        }
      />
      <AskDialog question={question} onClose={() => setQuestion(null)} />
      {problem && <Notice tone="bad"><span role="alert">{problem}</span></Notice>}
      <Land delay={0.04}><Segmented layoutId="cb-tour-step" value={String(step)} onChange={(v) => setStep(Number(v))} items={STEPS.map((label, i) => ({ id: String(i), label }))} /></Land>

      {step === 0 && <CustomerStep {...props} />}
      {step === 1 && <DaysStep {...props} />}
      {step === 2 && <HotelsStep {...props} />}
      {step === 3 && <ExtrasStep {...props} />}
      {step === 4 && <PriceStep {...props} />}
      {step === 5 && <WordsStep {...props} />}
      {step === 6 && (
        <SendStep
          {...props} ids={{ thvId: doc?.thvId ?? "", number: doc?.number ?? "" }} doc={doc} unsaved={unsaved} save={save} goTo={goTo}
          onDoc={(next) => setDraft((d) => (d.id === next.id ? { ...d, doc: next } : d))}
        />
      )}

      <div className="flex justify-between gap-2 border-t border-[var(--cb-line)] pt-4">
        <button type="button" disabled={step === 0} onClick={() => goTo(step - 1)} className="cb-btn disabled:opacity-40"><ArrowLeft className="size-4" /> Back</button>
        {step < STEPS.length - 1 && <button type="button" onClick={() => goTo(step + 1)} className="cb-btn cb-btn-ink">{STEPS[step + 1]} <ArrowRight className="size-4" /></button>}
      </div>
    </div>
  );
}
