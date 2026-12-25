"use client";

import { useEffect, useState } from "react";
import { Loader2, Plus, Save, Trash2 } from "lucide-react";
import { toast } from "sonner";
import type { NumberSeries, SavedHotel } from "@/lib/documents/store";
import type { DocumentSettings } from "@/lib/documents/tour";
import { AskDialog, Notice, Pane, type Question } from "../travel/booking/parts";
import { RiseTitle } from "../travel/corbel/primitives";
import { keepUnsavedWork, readUnsavedWork } from "../travel/unsaved";
import { documentsApi, postDocuments, reasonOf } from "./api";
import { Lines, NumberField, TextField } from "./fields";
import { BankFields, TermsFields } from "./tour/words-step";

type Saved = { settings: DocumentSettings; savedAt: string | null; series: NumberSeries[] };
type Form = Pick<Saved, "settings" | "series">;
const KEY = "tv:document-settings";
const SERIES_NAMES = { thv: "THV ID", tour: "Tour quotation", hotel: "Hotel quotation", "hotel-voucher": "Hotel voucher", transport: "Transport quotation", "transport-voucher": "Transport voucher", activity: "Activity quotation", "activity-voucher": "Activity voucher", flight: "Flight quotation", train: "Train quotation", "ticket-voucher": "Ticket confirmation" } as const;

export function DocumentSettingsDesk() {
  const [saved, setSaved] = useState<Saved | null>(null);
  const [form, setForm] = useState<Form | null>(null);
  const [problem, setProblem] = useState("");
  const [busy, setBusy] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const formOf = ({ settings, series }: Saved): Form => ({ settings, series });
  const unsaved = Boolean(saved && form && JSON.stringify(form) !== JSON.stringify(formOf(saved)));

  useEffect(() => {
    const controller = new AbortController();
    documentsApi<Saved>("settings", { signal: controller.signal })
      .then((next) => {
        const kept = readUnsavedWork<Form & { savedAt: string | null }>(KEY);
        setSaved(next);
        // Unsaved changes come back only if nobody has saved newer settings since.
        setForm(kept.settings && kept.series && kept.savedAt === next.savedAt ? // Work kept before a new setting was added has none of it yet.
          { settings: { ...next.settings, ...kept.settings }, series: kept.series } : formOf(next));
        setProblem("");
      })
      .catch((cause: unknown) => { if (!controller.signal.aborted) setProblem(reasonOf(cause)); });
    return () => controller.abort();
  }, [attempt]);

  useEffect(() => {
    if (!saved || !form) return;
    keepUnsavedWork(KEY, unsaved ? { ...form, savedAt: saved.savedAt } : null);
    if (!unsaved) return;
    const warn = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [form, saved, unsaved]);

  if (!form || !saved) {
    return problem ? (
      <Notice tone="bad" className="flex flex-wrap items-center justify-between gap-2"><span role="alert">{problem}</span><button type="button" className="cb-btn cb-btn-sm" onClick={() => setAttempt((n) => n + 1)}>Try again</button></Notice>
    ) : <p role="status" className="flex items-center gap-2 text-sm text-[var(--cb-muted)]"><Loader2 className="size-4 animate-spin" /> Loading settings…</p>;
  }

  const { settings, series } = form;
  const set = (patch: Partial<DocumentSettings> | ((s: DocumentSettings) => Partial<DocumentSettings>)) => setForm((f) => f && { ...f, settings: { ...f.settings, ...(typeof patch === "function" ? patch(f.settings) : patch) } });

  async function save() {
    setBusy(true);
    setProblem("");
    try {
      const next = await postDocuments<Saved>("settings", { savedAt: saved!.savedAt, settings, series });
      setSaved(next);
      setForm((now) => (now === form ? formOf(next) : now));
      toast.success("Settings saved. New quotations will use them.");
    } catch (cause) {
      setProblem(reasonOf(cause));
    } finally {
      setBusy(false);
    }
  }

  const { company, consultants, bank, destinationTerms, signature } = settings;
  return (
    <div className="space-y-5">
      <RiseTitle
        title="Document settings" subtitle="Text and details every new quotation starts with. Quotations already made keep their own wording."
        actions={<button type="button" disabled={busy || !unsaved} onClick={() => void save()} className="cb-btn cb-btn-ink disabled:opacity-60">{busy ? <Loader2 className="size-4 animate-spin" /> : <Save className="size-4" />} {unsaved ? "Save settings" : "Saved"}</button>}
      />
      {problem && <Notice tone="bad"><span role="alert">{problem}</span></Notice>}

      <Pane title="Company details on every page">
        <div className="mt-4 grid gap-4 sm:grid-cols-2">
          <TextField label="Phone" value={company.phone} maxLength={40} onChange={(phone) => set((s) => ({ company: { ...s.company, phone } }))} />
          <TextField label="Email" type="email" value={company.email} maxLength={254} onChange={(email) => set((s) => ({ company: { ...s.company, email } }))} />
          <TextField label="Website" value={company.website} maxLength={120} onChange={(website) => set((s) => ({ company: { ...s.company, website } }))} />
          <TextField label="Address" value={company.address} maxLength={300} onChange={(address) => set((s) => ({ company: { ...s.company, address } }))} />
        </div>
      </Pane>

      <Pane title="Travel consultants">
        <p className="mt-1 text-sm text-[var(--cb-muted)]">The first one is chosen on new quotations.</p>
        <div className="mt-4 space-y-3">
          {consultants.map((c, i) => (
            <div key={i} className="flex items-end gap-2">
              <TextField label="Name" className="min-w-0 flex-1" value={c.name} maxLength={100} onChange={(name) => set((s) => ({ consultants: s.consultants.map((x, k) => (k === i ? { ...x, name } : x)) }))} />
              <TextField label="Phone" className="min-w-0 flex-1" value={c.phone} maxLength={40} onChange={(phone) => set((s) => ({ consultants: s.consultants.map((x, k) => (k === i ? { ...x, phone } : x)) }))} />
              <button type="button" aria-label={`Remove ${c.name || "consultant"}`} disabled={consultants.length === 1} onClick={() => set((s) => ({ consultants: s.consultants.filter((_, k) => k !== i) }))} className="cb-btn cb-btn-sm mb-1 disabled:opacity-40"><Trash2 className="size-3.5" /></button>
            </div>
          ))}
        </div>
        <button type="button" onClick={() => set((s) => ({ consultants: [...s.consultants, { name: "", phone: "" }] }))} className="cb-btn cb-btn-sm mt-3"><Plus className="size-3.5" /> Add consultant</button>
      </Pane>

      <Pane title="Bank details">
        <p className="mt-1 text-sm text-[var(--cb-muted)]">Check the account number and UPI ID twice. Customers pay to what is written here.</p>
        <BankFields saved={bank} bank={bank} onChange={(patch) => set((s) => ({ bank: { ...s.bank, ...patch } }))} />
      </Pane>

      <div className="grid gap-5 lg:grid-cols-2">
        <Pane title="Usually included"><div className="mt-4"><Lines label="Usually included" lines={settings.inclusions} onChange={(inclusions) => set({ inclusions })} addLabel="Add more" /></div></Pane>
        <Pane title="Usually not included"><div className="mt-4"><Lines label="Usually not included" lines={settings.exclusions} onChange={(exclusions) => set({ exclusions })} addLabel="Add more" /></div></Pane>
      </div>
      <Pane title="Important notes"><div className="mt-4"><Lines label="Important notes" lines={settings.notes} onChange={(notes) => set({ notes })} addLabel="Add note" /></div></Pane>

      <Pane title="Standard terms and conditions">
        {!settings.terms.some((t) => /cancel/i.test(t.heading + t.lines.join(" "))) && <Notice tone="warn" className="mt-3">There is no cancellation policy yet. Add a section for it once your policy is approved.</Notice>}
        <TermsFields terms={settings.terms} onChange={(update) => set((s) => ({ terms: update(s.terms) }))} />
      </Pane>

      <Pane title="Destination terms">
        <p className="mt-1 text-sm text-[var(--cb-muted)]">Extra terms for one place, added to a quotation when you need them.</p>
        <div className="mt-4 space-y-4">
          {destinationTerms.map((d, i) => (
            <div key={i} role="group" aria-label={d.name || `Destination ${i + 1}`} className="rounded-2xl border border-[var(--cb-line)] p-4">
              <div className="mb-3 flex items-end gap-2">
                <TextField label="Destination" className="min-w-0 flex-1" value={d.name} maxLength={100} placeholder="Maldives" onChange={(name) => set((s) => ({ destinationTerms: s.destinationTerms.map((x, k) => (k === i ? { ...x, name } : x)) }))} />
                <button type="button" aria-label={`Remove ${d.name || "destination"} terms`} onClick={() => set((s) => ({ destinationTerms: s.destinationTerms.filter((_, k) => k !== i) }))} className="cb-btn cb-btn-sm mb-1"><Trash2 className="size-3.5" /></button>
              </div>
              <Lines label={`${d.name || "Destination"} terms`} lines={d.lines} onChange={(lines) => set((s) => ({ destinationTerms: s.destinationTerms.map((x, k) => (k === i ? { ...x, lines } : x)) }))} addLabel="Add condition" />
            </div>
          ))}
        </div>
        <button type="button" onClick={() => set((s) => ({ destinationTerms: [...s.destinationTerms, { name: "", lines: [""] }] }))} className="cb-btn cb-btn-sm mt-3"><Plus className="size-3.5" /> Add destination</button>
      </Pane>

      <Pane title="Hotel policies">
        <p className="mt-1 text-sm text-[var(--cb-muted)]">Start every hotel quotation with these. A heading with nothing under it is not printed.</p>
        <TermsFields terms={settings.hotelPolicies} onChange={(update) => set((s) => ({ hotelPolicies: update(s.hotelPolicies) }))} />
      </Pane>
      <Pane title="Hotel voucher instructions"><div className="mt-4"><Lines label="Hotel voucher instructions" lines={settings.hotelInstructions} onChange={(hotelInstructions) => set({ hotelInstructions })} addLabel="Add instruction" /></div></Pane>
      <Pane title="Transport policies">
        <p className="mt-1 text-sm text-[var(--cb-muted)]">Start every transport quotation with these. A heading with nothing under it is not printed.</p>
        <TermsFields terms={settings.transportPolicies} onChange={(update) => set((s) => ({ transportPolicies: update(s.transportPolicies) }))} />
      </Pane>
      <Pane title="Transport voucher instructions"><div className="mt-4"><Lines label="Transport voucher instructions" lines={settings.transportInstructions} onChange={(transportInstructions) => set({ transportInstructions })} addLabel="Add instruction" /></div></Pane>
      <Pane title="Activity policies">
        <p className="mt-1 text-sm text-[var(--cb-muted)]">Start every activity quotation with these. A heading with nothing under it is not printed.</p>
        <TermsFields terms={settings.activityPolicies} onChange={(update) => set((s) => ({ activityPolicies: update(s.activityPolicies) }))} />
      </Pane>
      <Pane title="Activity voucher instructions"><div className="mt-4"><Lines label="Activity voucher instructions" lines={settings.activityInstructions} onChange={(activityInstructions) => set({ activityInstructions })} addLabel="Add instruction" /></div></Pane>
      <Pane title="Flight conditions">
        <p className="mt-1 text-sm text-[var(--cb-muted)]">Start every flight quotation and ticket with these. A heading with nothing under it is not printed.</p>
        <TermsFields terms={settings.flightPolicies} onChange={(update) => set((s) => ({ flightPolicies: update(s.flightPolicies) }))} />
      </Pane>
      <Pane title="Flight ticket instructions"><div className="mt-4"><Lines label="Flight ticket instructions" lines={settings.flightInstructions} onChange={(flightInstructions) => set({ flightInstructions })} addLabel="Add instruction" /></div></Pane>
      <Pane title="Train conditions">
        <p className="mt-1 text-sm text-[var(--cb-muted)]">Start every train quotation and ticket with these. A heading with nothing under it is not printed.</p>
        <TermsFields terms={settings.trainPolicies} onChange={(update) => set((s) => ({ trainPolicies: update(s.trainPolicies) }))} />
      </Pane>
      <Pane title="Train ticket instructions"><div className="mt-4"><Lines label="Train ticket instructions" lines={settings.trainInstructions} onChange={(trainInstructions) => set({ trainInstructions })} addLabel="Add instruction" /></div></Pane>

      <Pane title="Usual choices">
        <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <NumberField label="Advance, %" value={settings.advancePercent} onChange={(value) => set({ advancePercent: Math.min(100, value ?? 0) })} />
          <NumberField label="Valid for, days" value={settings.validDays} onChange={(value) => set({ validDays: value ?? 1 })} />
          <TextField label="Signed by" optional value={signature.name} maxLength={100} onChange={(name) => set((s) => ({ signature: { ...s.signature, name } }))} />
          <TextField label="Their role" optional value={signature.role} maxLength={100} onChange={(role) => set((s) => ({ signature: { ...s.signature, role } }))} />
        </div>
      </Pane>

      <Pane title="Numbering">
        <p className="mt-1 text-sm text-[var(--cb-muted)]">Numbers are given when a quotation is first saved. The next number can be raised, never lowered, so none is used twice.</p>
        <div className="mt-4 space-y-3">
          {series.map((s, i) => {
            const update = (patch: Partial<NumberSeries>) => setForm((f) => f && { ...f, series: f.series.map((x, k) => (k === i ? { ...x, ...patch } : x)) });
            return (
              <div key={s.name} role="group" aria-label={SERIES_NAMES[s.name]} className="grid grid-cols-2 gap-4 sm:max-w-lg">
                <TextField label={`${SERIES_NAMES[s.name]} starts with`} value={s.prefix} maxLength={12} onChange={(prefix) => update({ prefix })} />
                <NumberField label="Next number" value={s.next} onChange={(next) => update({ next: next ?? 1 })} />
              </div>
            );
          })}
        </div>
      </Pane>

      <SavedHotels />
    </div>
  );
}

function SavedHotels() {
  const [hotels, setHotels] = useState<SavedHotel[] | null>(null);
  const [question, setQuestion] = useState<Question | null>(null);
  useEffect(() => {
    const controller = new AbortController();
    documentsApi<{ hotels: SavedHotel[] }>("hotels", { signal: controller.signal }).then((r) => setHotels(r.hotels)).catch(() => { if (!controller.signal.aborted) setHotels([]); });
    return () => controller.abort();
  }, []);
  if (!hotels?.length) return null;
  const remove = (hotel: SavedHotel) => setQuestion({
    title: `Forget ${hotel.name}?`, text: "It won't be suggested any more. Quotations that use it stay as they are.", confirm: "Forget",
    run: async () => {
      try {
        await documentsApi(`hotels?id=${encodeURIComponent(hotel.id)}`, { method: "DELETE" });
        setHotels((all) => all!.filter((h) => h.id !== hotel.id));
      } catch (cause) {
        toast.error(reasonOf(cause));
      }
    },
  });
  return (
    <Pane title="Saved hotels">
      <AskDialog question={question} onClose={() => setQuestion(null)} />
      <p className="mt-1 text-sm text-[var(--cb-muted)]">Hotels are remembered from your quotations and suggested as you type. The 50 used most recently are shown.</p>
      <ul className="mt-3 divide-y divide-[var(--cb-line)]">
        {hotels.map((h) => (
          <li key={h.id} className="flex items-center justify-between gap-3 py-2 text-sm">
            <span className="min-w-0 break-words"><span className="font-medium">{h.name}</span> <span className="text-[var(--cb-muted)]">{[h.city, h.mapUrl && "map link", h.photos.length > 0 && `${h.photos.length} ${h.photos.length === 1 ? "photo" : "photos"}`].filter(Boolean).join(" · ")}</span></span>
            <button type="button" aria-label={`Forget ${h.name}`} onClick={() => remove(h)} className="cb-btn cb-btn-sm"><Trash2 className="size-3.5" /></button>
          </li>
        ))}
      </ul>
    </Pane>
  );
}
