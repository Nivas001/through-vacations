"use client";

import { ArrowDown, ArrowUp, Plus, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { tourCover } from "@/lib/documents/tour-contents";
import type { Bank, TermsGroup } from "@/lib/documents/tour";
import { FOCUS, Pane, SELECT } from "../../travel/booking/parts";
import { CoverPicture } from "../cover-picture";
import { Check, Lines, swap, TextField } from "../fields";
import { putBack, type StepProps } from "./parts";

export function BankFields({ bank, onChange }: { bank: Bank; onChange: (patch: Partial<Bank>) => void }) {
  const fields: [Exclude<keyof Bank, "showQr">, string, number][] = [["holder", "Account holder", 160], ["bank", "Bank name", 160], ["account", "Account number", 40], ["ifsc", "IFSC code", 20], ["branch", "Branch", 160], ["upi", "UPI ID", 100]];
  return (
    <>
      <div className="mt-3 grid gap-4 sm:grid-cols-2">
        {fields.map(([key, label, max]) => <TextField key={key} label={label} value={bank[key]} maxLength={max} autoComplete="off" onChange={(value) => onChange({ [key]: value })} />)}
      </div>
      <div className="mt-2"><Check on={bank.showQr} onChange={(showQr) => onChange({ showQr })}>Show a QR code made from the UPI ID</Check></div>
    </>
  );
}

export function TermsFields({ terms, onChange }: { terms: TermsGroup[]; onChange: (update: (terms: TermsGroup[]) => TermsGroup[]) => void }) {
  return (
    <>
      <div className="mt-4 space-y-4">
        {terms.map((group, i) => {
          const name = group.heading || `Section ${i + 1}`;
          const update = (patch: Partial<TermsGroup>) => onChange((all) => all.map((g, k) => (k === i ? { ...g, ...patch } : g)));
          return (
            <div key={i} role="group" aria-label={name} className="rounded-2xl border border-[var(--cb-line)] p-4">
              <div className="mb-3 flex items-end gap-2">
                <TextField label="Heading" className="min-w-0 flex-1" value={group.heading} maxLength={160} placeholder="Cancellation" onChange={(heading) => update({ heading })} />
                <button type="button" aria-label={`Move ${name} up`} disabled={i === 0} onClick={() => onChange((all) => swap(all, i, i - 1))} className="cb-btn cb-btn-sm mb-1 disabled:opacity-40"><ArrowUp className="size-3.5" /></button>
                <button type="button" aria-label={`Move ${name} down`} disabled={i === terms.length - 1} onClick={() => onChange((all) => swap(all, i, i + 1))} className="cb-btn cb-btn-sm mb-1 disabled:opacity-40"><ArrowDown className="size-3.5" /></button>
                <button
                  type="button" aria-label={`Delete ${name}`} className="cb-btn cb-btn-sm mb-1"
                  onClick={() => {
                    onChange((all) => all.filter((_, k) => k !== i));
                    toast(`${name} deleted.`, { action: { label: "Undo", onClick: () => onChange((all) => putBack(all, i, group)) } });
                  }}
                >
                  <Trash2 className="size-3.5" />
                </button>
              </div>
              <Lines label={name} lines={group.lines} onChange={(lines) => update({ lines })} addLabel="Add condition" />
            </div>
          );
        })}
      </div>
      <button type="button" onClick={() => onChange((all) => [...all, { heading: "", lines: [""] }])} className="cb-btn cb-btn-sm mt-3"><Plus className="size-3.5" /> Add section</button>
    </>
  );
}

/** Which drawing the first page opens with. */
export function WordsStep({ tour, set, settings }: StepProps) {
  return (
    <div className="space-y-5">
      <p className="text-sm text-[var(--cb-muted)]">These start from your saved company text. Changes here affect only this quotation.</p>
      <CoverPicture value={tour.cover} found={tourCover(tour)} onChange={(cover) => set({ cover })} />
      <div className="grid gap-5 lg:grid-cols-2">
        <Pane title="Included"><div className="mt-4"><Lines label="Included" lines={tour.inclusions} onChange={(inclusions) => set({ inclusions })} addLabel="Add more" /></div></Pane>
        <Pane title="Not included"><div className="mt-4"><Lines label="Not included" lines={tour.exclusions} onChange={(exclusions) => set({ exclusions })} addLabel="Add more" /></div></Pane>
      </div>
      <Pane title="Important notes"><div className="mt-4"><Lines label="Important notes" lines={tour.notes} onChange={(notes) => set({ notes })} addLabel="Add note" /></div></Pane>
      <Pane title="Bank details">
        <div className="mt-3"><Check on={tour.bank.show} onChange={(show) => set((t) => ({ bank: { ...t.bank, show } }))}>Show bank details on this quotation</Check></div>
        {tour.bank.show && <BankFields bank={tour.bank} onChange={(patch) => set((t) => ({ bank: { ...t.bank, ...patch } }))} />}
      </Pane>
      <Pane title="Terms and conditions" aside={settings.destinationTerms.length > 0 && (
        <select
          aria-label="Add saved destination terms" className={`${SELECT} ${FOCUS} !mt-0 !w-auto max-w-full`} value=""
          onChange={(e) => {
            const chosen = settings.destinationTerms[Number(e.target.value)];
            if (e.target.value && chosen) set((t) => ({ terms: [...t.terms, { heading: chosen.name, lines: [...chosen.lines] }] }));
          }}
        >
          <option value="">Add destination terms…</option>
          {settings.destinationTerms.map((d, i) => <option key={i} value={i}>{d.name}</option>)}
        </select>
      )}>
        <TermsFields terms={tour.terms} onChange={(update) => set((t) => ({ terms: update(t.terms) }))} />
        {settings.signature.name && <div className="mt-4"><Check on={tour.signature} onChange={(signature) => set({ signature })}>End with a signature line for {settings.signature.name}</Check></div>}
      </Pane>
    </div>
  );
}
