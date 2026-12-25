"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { ArrowLeft, ArrowRight, Copy, Loader2, Save } from "lucide-react";
import { toast } from "sonner";
import { KIND_INFO, type DocumentKind } from "@/lib/documents/kinds";
import type { Forms } from "@/lib/documents/rules";
import type { SavedDocument } from "@/lib/documents/store";
import type { DocumentSettings } from "@/lib/documents/tour";
import { formatDayTime } from "@/lib/travel/dates";
import { AskDialog, Notice, type Question } from "../travel/booking/parts";
import { Land, RiseTitle, Segmented } from "../travel/corbel/primitives";
import { keepUnsavedWork, readUnsavedWork } from "../travel/unsaved";
import { useCan } from "../travel/team/access";
import { postDocuments, reasonOf } from "./api";
import { SendStep, type Sending } from "./send-step";

/** `base` is the form as last saved or started, so anything different is unsaved. */
export type Draft<K extends DocumentKind> = {
  id: string; parentId: string | null;
  /** The document this was copied from by someone who could not see its costs. The server carries them over. */
  copyOf?: string;
  doc: SavedDocument<K> | null; base: Forms[K]; form: Forms[K];
};

/** What every step of a form is given. */
export type StepProps<K extends DocumentKind> = {
  details: Forms[K]["details"];
  costs: Forms[K]["costs"];
  settings: DocumentSettings;
  set: (change: Partial<Forms[K]["details"]> | ((details: Forms[K]["details"]) => Partial<Forms[K]["details"]>)) => void;
  setCosts: (change: (costs: Forms[K]["costs"]) => Forms[K]["costs"]) => void;
  ask: (question: Question) => void;
  /** The costs are blank because this person may not see them, not because nobody typed any. */
  costsHidden: boolean;
  doc: SavedDocument<K> | null;
};

/** One kind of document: its steps, and how it is checked and sent. */
export type DocumentForm<K extends DocumentKind> = {
  kind: K;
  blank: (settings: DocumentSettings) => Forms[K];
  /** The same document for someone else, with the first customer's details taken out. */
  reuse: (form: Forms[K], settings: DocumentSettings) => Forms[K];
  title: (details: Forms[K]["details"]) => string;
  steps: { label: string; render: (props: StepProps<K>) => ReactNode }[];
  sending: Sending<K>;
};

const same = (a: object, b: object) => JSON.stringify(a) === JSON.stringify(b);
const draftKey = (kind: DocumentKind) => `tv:${kind}-draft`;

export function newDraft<K extends DocumentKind>(form: DocumentForm<K>, settings: DocumentSettings, filled?: Forms[K], parentId: string | null = null): Draft<K> {
  const base = form.blank(settings);
  return { id: crypto.randomUUID(), parentId, doc: null, base, form: filled ?? base };
}
export function draftOf<K extends DocumentKind>(doc: SavedDocument<K>): Draft<K> {
  const form = { details: doc.details, costs: doc.costs } as Forms[K];
  return { id: doc.id, parentId: doc.parentId, doc, base: form, form };
}
/** Hands a filled-in form to another page, such as a voucher made from a quotation. It waits there as unsaved work. */
export function handOver<K extends DocumentKind>(form: DocumentForm<K>, settings: DocumentSettings, filled: Forms[K], parentId: string | null) {
  keepUnsavedWork(draftKey(form.kind), newDraft(form, settings, filled, parentId));
}
export const hasUnsavedDraft = (kind: DocumentKind) => Boolean(readUnsavedWork<{ id: string }>(draftKey(kind)).id);

export function keptDraft<K extends DocumentKind>(kind: K): Draft<K> | null {
  const kept = readUnsavedWork<Draft<K>>(draftKey(kind));
  // Tour drafts kept before the other kinds existed called their details "tour".
  const read = (form?: Forms[K] & { tour?: object }) => (form?.costs && (form.details ?? form.tour) ? { details: form.details ?? form.tour, costs: form.costs } as Forms[K] : null);
  const base = read(kept.base);
  const form = read(kept.form);
  return kept.id && base && form ? { id: kept.id, parentId: kept.parentId ?? null, copyOf: kept.copyOf, // Kept by an earlier version of this page, it may lack what was added since.
    doc: kept.doc ? { ...kept.doc, kind, parentId: kept.doc.parentId ?? null, related: kept.doc.related ?? [] } : null, base, form } : null;
}

export function DocumentEditor<K extends DocumentKind>({ form: kindForm, start, settings, onClose }: { form: DocumentForm<K>; start: Draft<K>; settings: DocumentSettings; onClose: () => void }) {
  const [draft, setDraft] = useState(start);
  const [step, setStep] = useState(0);
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState("");
  const [question, setQuestion] = useState<Question | null>(null);
  const top = useRef<HTMLDivElement>(null);
  const { form, doc } = draft;
  const { kind, steps, sending } = kindForm;
  const { noun, resource } = KIND_INFO[kind];
  const unsaved = !same(form, draft.base);
  const mayPrice = useCan()("costs");
  const costsHidden = !mayPrice || Boolean(doc?.costsHidden || draft.copyOf);

  // Unsaved work survives a refresh or a visit to another page in this tab.
  useEffect(() => {
    keepUnsavedWork(draftKey(kind), unsaved ? draft : null);
    if (!unsaved) return;
    const warn = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [draft, unsaved, kind]);

  const set: StepProps<K>["set"] = (patch) => setDraft((d) => ({ ...d, form: { ...d.form, details: { ...d.form.details, ...(typeof patch === "function" ? patch(d.form.details) : patch) } } }));
  const setCosts: StepProps<K>["setCosts"] = (update) => setDraft((d) => ({ ...d, form: { ...d.form, costs: update(d.form.costs) } }));

  async function save(sent: Draft<K> = draft): Promise<SavedDocument<K> | null> {
    if (sent.doc && same(sent.form, sent.base)) return sent.doc;
    setBusy(true);
    setProblem("");
    try {
      const saved = await postDocuments<SavedDocument<K>>(resource, { id: sent.id, savedAt: sent.doc?.savedAt ?? null, parentId: sent.parentId, copyOf: sent.copyOf ?? null, costsHidden, ...sent.form });
      const next = draftOf(saved);
      // Anything typed while it was saving stays, and still counts as unsaved.
      setDraft((now) => (same(now.form, draft.form) ? next : { ...next, form: now.form }));
      toast.success(`Saved as ${noun !== "quotation" ? saved.number : saved.thvId}.`);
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
      text: `This ${noun} has changes that are not saved.`,
      confirm: "Save and close",
      run: async () => { if (await save()) onClose(); },
      other: { label: "Don't save", run: () => { keepUnsavedWork(draftKey(kind), null); onClose(); } },
    });
  }

  function goTo(next: number) {
    setStep(next);
    top.current?.scrollIntoView({ block: "start" });
  }

  const labels = [...steps.map((s) => s.label), "Check & send"];
  const props: StepProps<K> = { ...(form as { details: Forms[K]["details"]; costs: Forms[K]["costs"] }), settings, set, setCosts, ask: setQuestion, costsHidden, doc };
  return (
    <div ref={top} className="scroll-mt-24 space-y-5">
      <RiseTitle
        title={kindForm.title(form.details) || `New ${KIND_INFO[kind].name.toLowerCase()}`}
        subtitle={[doc?.thvId, doc?.number, !doc ? "Not saved yet" : unsaved ? "Changes not saved" : `Saved ${formatDayTime(doc.savedAt)}`].filter(Boolean).join(" · ")}
        actions={
          <>
            <button type="button" disabled={busy} onClick={leave} className="cb-btn cb-btn-sm"><ArrowLeft className="size-3.5" /> All {noun}s</button>
            {doc && <button type="button" disabled={busy} onClick={() => void save({ ...draft, id: crypto.randomUUID(), doc: null, copyOf: doc.costsHidden ? doc.id : undefined })} className="cb-btn cb-btn-sm"><Copy className="size-3.5" /> Save as a copy</button>}
            <button type="button" disabled={busy || (Boolean(doc) && !unsaved)} onClick={() => void save()} className="cb-btn cb-btn-ink cb-btn-sm disabled:opacity-60">{busy ? <Loader2 className="size-3.5 animate-spin" /> : <Save className="size-3.5" />} {doc && doc.status !== "draft" ? "Save" : "Save draft"}</button>
          </>
        }
      />
      <AskDialog question={question} onClose={() => setQuestion(null)} />
      {problem && <Notice tone="bad"><span role="alert">{problem}</span></Notice>}
      <Land delay={0.04}><Segmented layoutId={`cb-${kind}-step`} value={String(step)} onChange={(v) => setStep(Number(v))} items={labels.map((label, i) => ({ id: String(i), label }))} /></Land>

      {step < steps.length ? steps[step].render(props) : (
        <SendStep kind={kind} form={form} settings={settings} sending={sending} doc={doc} unsaved={unsaved} save={save} goTo={goTo} onDoc={(next) => setDraft((d) => (d.id === next.id ? { ...d, doc: next } : d))} />
      )}

      <div className="flex justify-between gap-2 border-t border-[var(--cb-line)] pt-4">
        <button type="button" disabled={step === 0} onClick={() => goTo(step - 1)} className="cb-btn disabled:opacity-40"><ArrowLeft className="size-4" /> Back</button>
        {step < steps.length && <button type="button" onClick={() => goTo(step + 1)} className="cb-btn cb-btn-ink">{labels[step + 1]} <ArrowRight className="size-4" /></button>}
      </div>
    </div>
  );
}
