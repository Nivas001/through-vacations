"use client";

import type { Cover, CoverName } from "@/lib/documents/cover";
import type { Bank, DocumentSettings, TermsGroup } from "@/lib/documents/tour";
import { Pane } from "../travel/booking/parts";
import { CoverPicture } from "./cover-picture";
import { Check, Lines } from "./fields";
import { BankFields, TermsFields } from "./tour/words-step";

type Wording = { cover?: Cover; inclusions: string[]; exclusions: string[]; policies: TermsGroup[]; bank: Bank & { show: boolean }; terms: TermsGroup[]; signature: boolean };

/** The wording every one-price quotation ends with: cover, what is covered, policies, bank and terms. */
export const QuoteWording = ({ details, set, settings, found, policies }: { details: Wording; set: (change: Partial<Wording> | ((details: Wording) => Partial<Wording>)) => void; settings: DocumentSettings; found: CoverName; policies: string }) => (
  <div className="space-y-5">
    <CoverPicture value={details.cover} found={found} onChange={(cover) => set({ cover })} />
    <div className="grid gap-5 lg:grid-cols-2">
      <Pane title="Included"><div className="mt-4"><Lines label="Included" lines={details.inclusions} onChange={(inclusions) => set({ inclusions })} addLabel="Add more" /></div></Pane>
      <Pane title="Not included"><div className="mt-4"><Lines label="Not included" lines={details.exclusions} onChange={(exclusions) => set({ exclusions })} addLabel="Add more" /></div></Pane>
    </div>
    <Pane title={policies}>
      <p className="mt-1 text-sm text-[var(--cb-muted)]">A heading with nothing under it is not printed.</p>
      <TermsFields terms={details.policies} onChange={(update) => set((d) => ({ policies: update(d.policies) }))} />
    </Pane>
    <Pane title="Bank details">
      <div className="mt-3"><Check on={details.bank.show} onChange={(show) => set((d) => ({ bank: { ...d.bank, show } }))}>Show bank details on this quotation</Check></div>
      {details.bank.show && <BankFields saved={settings.bank} bank={details.bank} onChange={(patch) => set((d) => ({ bank: { ...d.bank, ...patch } }))} />}
    </Pane>
    <Pane title="Terms and conditions">
      <TermsFields terms={details.terms} onChange={(update) => set((d) => ({ terms: update(d.terms) }))} />
      {settings.signature.name && <div className="mt-4"><Check on={details.signature} onChange={(signature) => set({ signature })}>End with a signature line for {settings.signature.name}</Check></div>}
    </Pane>
  </div>
);
