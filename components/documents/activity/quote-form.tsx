"use client";

import { useState } from "react";
import { FileCheck2, Loader2, Lock, Plus, Trash2 } from "lucide-react";
import { toast } from "sonner";
import {
  ACTIVITY_COSTS, activityCover, activityQuoteInternal, activityQuoteProblems, activityTitle, blankActivityQuote, blankActivityQuoteCosts, blankQuoteActivity, blankRates, INCLUDES, priceActivities, voucherFromActivityQuote,
  type ActivityRates, type QuoteActivity,
} from "@/lib/documents/activity";
import { COMPANY, formatINR } from "@/lib/site";
import { plusDays } from "@/lib/travel/group-trips";
import { indiaDate } from "@/lib/travel/types";
import { FOCUS, Notice, Pane, SELECT } from "../../travel/booking/parts";
import type { DocumentForm, StepProps } from "../editor";
import { Check, NumberField, TextField } from "../fields";
import { CostsHiddenNote } from "../hidden-costs";
import { useMakeVoucher } from "../make-voucher";
import { makeActivityQuotationPdf, makeInternalPdf } from "../pdf/make";
import { PersonPane } from "../person";
import { QuoteWording } from "../quote-wording";
import { CoversPane, PaymentsPane, SellingPane, SupplierPane } from "../sale-panes";
import { putBack } from "../tour/parts";
import { ActivityFields, ParticipantsPane } from "./steps";
import { activityVoucherForm } from "./voucher-form";

type Props = StepProps<"activity">;

const Customer = ({ details, set, settings }: Props) => (
  <div className="space-y-5">
    <PersonPane value={details} settings={settings} onChange={set}>
      <TextField label="Valid until" type="date" value={details.validUntil} onChange={(validUntil) => set({ validUntil })} />
      <TextField label="Enquiry number" optional value={details.enquiryRef} maxLength={80} onChange={(enquiryRef) => set({ enquiryRef })} />
      <TextField label="Destination" value={details.destination} maxLength={200} placeholder="Pondicherry" onChange={(destination) => set({ destination })} />
      <TextField label="Quotation title" optional value={details.title} maxLength={200} placeholder={activityTitle({ ...details, title: "" }) || "Weekend by the sea"} onChange={(title) => set({ title })} />
    </PersonPane>
    <ParticipantsPane value={details} set={set} />
  </div>
);

function Activities({ details, set }: Props) {
  const remove = (item: QuoteActivity, at: number) => {
    set((d) => ({ activities: d.activities.filter((a) => a.id !== item.id) }));
    toast(`${item.name || "Activity"} deleted.`, { action: { label: "Undo", onClick: () => set((d) => ({ activities: putBack(d.activities, at, item) })) } });
  };
  return (
    <div className="space-y-5">
      {details.activities.map((item, i) => {
        const some = item.adults !== null || item.children !== null;
        const update = (make: (activity: QuoteActivity) => Partial<QuoteActivity>) => set((d) => ({ activities: d.activities.map((a) => (a.id === item.id ? { ...a, ...make(a) } : a)) }));
        return (
          <Pane key={item.id} title={item.name || `Activity ${i + 1}`} aside={<button type="button" aria-label={`Delete ${item.name || `activity ${i + 1}`}`} disabled={details.activities.length === 1} onClick={() => remove(item, i)} className="cb-btn cb-btn-sm disabled:opacity-40"><Trash2 className="size-3.5" /></button>}>
            <ActivityFields activity={item} update={update} />
            <div className="mt-4"><Check on={some} onChange={(on) => update(() => (on ? { adults: details.adults ?? 0, children: details.children ?? 0 } : { adults: null, children: null }))}>Only some of the group join this one</Check></div>
            {some && (
              <div className="mt-2 grid grid-cols-2 gap-4 sm:max-w-sm">
                <NumberField label="Adults joining" value={item.adults} onChange={(adults) => update(() => ({ adults: adults ?? 0 }))} />
                <NumberField label="Children joining" value={item.children} onChange={(children) => update(() => ({ children: children ?? 0 }))} />
              </div>
            )}
          </Pane>
        );
      })}
      <button type="button" disabled={details.activities.length >= 60} onClick={() => set((d) => ({ activities: [...d.activities, { ...blankQuoteActivity(), date: d.activities.at(-1)?.date ?? "" }] }))} className="cb-btn cb-btn-ink"><Plus className="size-4" /> Add another activity</button>
    </div>
  );
}

function Price(props: Props) {
  const { details, costs, set, setCosts, costsHidden } = props;
  const result = priceActivities(details, costs);
  const lump = costs.lump !== null;
  return (
    <div className="space-y-5">
      {costsHidden ? <CostsHiddenNote belowCost={props.doc?.belowCost} /> : <Notice tone="plain" className="flex items-start gap-2.5"><Lock className="mt-0.5 size-4 shrink-0" /> <span>Costs, profit, the providers and the private note are never shown to the customer.</span></Notice>}
      {!costsHidden && (
        <Pane title="What the providers charge you" aside={<strong className="font-display text-xl tabular-nums">{formatINR(result.supplier)}</strong>}>
          <div className="mt-3"><Check on={lump} onChange={(on) => setCosts((c) => ({ ...c, lump: on ? 0 : null }))}>One price for everything</Check></div>
          {lump ? <NumberField money label="Provider's price for everything" className="mt-2 sm:w-64" value={costs.lump || null} onChange={(value) => setCosts((c) => ({ ...c, lump: value ?? 0 }))} /> : (
            <div className="mt-3 space-y-4">
              {details.activities.map((item, i) => {
                const rates = costs.activities[item.id] ?? blankRates();
                const line = result.activities[i];
                const setRates = (patch: Partial<ActivityRates>) => setCosts((c) => ({ ...c, activities: { ...c.activities, [item.id]: { ...(c.activities[item.id] ?? blankRates()), ...patch } } }));
                return (
                  <div key={item.id} role="group" aria-label={`Cost of ${item.name || `activity ${i + 1}`}`} className="rounded-2xl border border-[var(--cb-line)] p-4">
                    <div className="flex flex-wrap items-baseline justify-between gap-2"><h3 className="text-sm font-bold">{item.name || `Activity ${i + 1}`}</h3><span className="text-sm tabular-nums">{formatINR(line.total)}</span></div>
                    <div className="mt-3 grid grid-cols-2 gap-4 lg:grid-cols-3">
                      <NumberField money label={`One adult (× ${line.adults})`} value={rates.adult} onChange={(adult) => setRates({ adult })} />
                      <NumberField money label={`One child (× ${line.children})`} value={rates.child} onChange={(child) => setRates({ child })} />
                      {(Object.keys(ACTIVITY_COSTS) as (keyof typeof ACTIVITY_COSTS)[]).map((key) => <NumberField key={key} money label={`${ACTIVITY_COSTS[key]}, total`} optional value={rates[key]} onChange={(value) => setRates({ [key]: value })} />)}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </Pane>
      )}
      <SellingPane
        costs={costs} setCosts={setCosts} result={result} costsHidden={costsHidden} show={details.showBreakdown} onShow={(showBreakdown) => set({ showBreakdown })}
        more={result.perPerson > 0 && <Check on={details.showPerPerson} onChange={(showPerPerson) => set({ showPerPerson })}>Also show the price for one person, {formatINR(result.perPerson)} (adults and children, not infants)</Check>}
      />
      <CoversPane names={INCLUDES} covers={details.covers} later="Ask us for the price" onChange={(covers) => set((d) => ({ covers: covers(d.covers) }))} />
      <PaymentsPane payment={details.payment} onChange={(patch) => set((d) => ({ payment: { ...d.payment, ...patch } }))} />
      {!costsHidden && <SupplierPane name="Supplier" costs={costs} setCosts={setCosts} />}
    </div>
  );
}

export const activityQuoteForm: DocumentForm<"activity"> = {
  kind: "activity",
  blank: (settings) => ({ details: blankActivityQuote(settings), costs: blankActivityQuoteCosts() }),
  reuse: ({ details, costs }, settings) => ({
    details: {
      ...details, clientId: "", guest: "", phone: "", whatsapp: "", email: "", enquiryRef: "", names: [], date: indiaDate(), validUntil: plusDays(indiaDate(), settings.validDays),
      activities: details.activities.map((a) => ({ ...a, date: "" })), payment: { ...details.payment, advanceDue: "", balanceDue: "" },
    },
    costs: { ...costs, note: "" },
  }),
  title: (details) => details.guest || activityTitle(details),
  steps: [
    { label: "Customer", render: (props) => <Customer {...props} /> },
    { label: "Activities", render: (props) => <Activities {...props} /> },
    { label: "Price", render: (props) => <Price {...props} /> },
    { label: "Wording", render: (props) => <QuoteWording {...props} found={activityCover(props.details)} policies="Activity policies" /> },
  ],
  sending: {
    problems: ({ details, costs }, today) => activityQuoteProblems(details, costs, today),
    priceStep: 2,
    makePdf: makeActivityQuotationPdf,
    contact: (d) => ({ email: d.email, whatsapp: d.whatsapp || d.phone }),
    whatsapp: ({ details, costs }, { thvId, url }) => {
      const { price } = priceActivities(details, costs);
      return [
        `Hello ${details.guest},`, "", `Here is your quotation for ${activityTitle(details) || "your activities"} from Through Vacations.`, `THV ID: ${thvId}`, ...(price ? [`Total: ${formatINR(price)}`] : []),
        ...(url ? ["", "See it, ask a question or accept it here:", url] : []), "", [details.consultant.name, details.consultant.phone].filter(Boolean).join(", "),
      ].join("\n");
    },
    copies: [
      { needs: "costs", label: "Internal copy", about: "Costs, profit and providers, for your team only.", make: ({ details, costs }, settings, ids) => makeInternalPdf(activityQuoteInternal(details, costs, ids), { ...settings.company, name: COMPANY.brand, legalName: COMPANY.legalName, tagline: COMPANY.tagline }) },
    ],
    next: function MakeVoucher({ form, settings, save }) {
      const [busy, setBusy] = useState(false);
      const [chosen, setChosen] = useState("");
      const { open, notice } = useMakeVoucher(activityVoucherForm, "activity-vouchers", settings);
      const all = form.details.activities.filter((a) => a.name.trim());
      const pick = all.find((a) => a.id === chosen) ?? all[0];
      if (!pick) return null;
      async function make() {
        setBusy(true);
        const doc = await save();
        const item = doc?.details.activities.find((a) => a.id === pick.id);
        if (doc && item) open(voucherFromActivityQuote(doc.details, doc.costs, item, doc, settings), doc.id);
        setBusy(false);
      }
      return (
        <Pane title={all.length > 1 ? "Activity vouchers" : "Activity voucher"}>
          <p className="mt-1 text-sm text-[var(--cb-muted)]">{all.length > 1 ? "Make a voucher for each activity, because each has its own provider, time and place to report." : "Make the customer's voucher from this quotation. You only add the provider's confirmation."}</p>
          {notice}
          <div className="mt-3 flex flex-wrap gap-2">
            {all.length > 1 && <select aria-label="Activity" className={`${SELECT} ${FOCUS} !mt-0 min-w-0 flex-1 basis-52`} value={pick.id} onChange={(e) => setChosen(e.target.value)}>{all.map((a) => <option key={a.id} value={a.id}>{a.name}</option>)}</select>}
            <button type="button" disabled={busy} onClick={() => void make()} className="cb-btn">{busy ? <Loader2 className="size-4 animate-spin" /> : <FileCheck2 className="size-4" />} Make activity voucher</button>
          </div>
        </Pane>
      );
    },
  },
};
