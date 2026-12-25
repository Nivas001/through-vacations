"use client";

import { Award, FileText, Printer } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { PAYMENT_LABELS } from "@/lib/creators/admin";
import type { CreatorBatch, CreatorDeliverablesRecord, CreatorRegistrationRecord } from "@/lib/creators/types";
import { formatINR } from "@/lib/site";
import { parseRupees } from "@/lib/travel/booking";
import { FIELD, Field, Notice, Pane, SELECT } from "../booking/parts";
import { feeSummary, type ContentDraft, type RegistrationDraft } from "./draft";

const badAmount = (text: string) => (text.trim() && parseRupees(text) === null ? "Use whole rupees, such as 2,500." : undefined);
const CHECK = "flex cursor-pointer items-start gap-2.5 text-sm font-medium";
const BOX = "mt-0.5 size-4 accent-[var(--cb-text)]";

export function RegistrationPane({ appId, draft, saved, batches, changed, busy, saving, onChange, onSave, onVoucher }: {
  appId: string;
  draft: RegistrationDraft;
  saved: CreatorRegistrationRecord | null;
  batches: CreatorBatch[];
  changed: boolean;
  busy: boolean;
  saving: boolean;
  onChange: (patch: Partial<RegistrationDraft>) => void;
  onSave: () => void;
  onVoucher: () => void;
}) {
  const money = feeSummary(draft);
  const known = batches.some((b) => b.id === draft.batchId);
  function chooseTrip(id: string) {
    const batch = batches.find((b) => b.id === id);
    if (!batch) return;
    onChange({ batchId: batch.id, label: batch.title, ...(!draft.fee && batch.participationFeeInr ? { fee: String(batch.participationFeeInr) } : {}) });
  }
  return (
    <Pane title="Trip and fee">
      <form className="mt-3 space-y-3" onSubmit={(e) => { e.preventDefault(); onSave(); }}>
        <div className="grid gap-3 sm:grid-cols-2">
          <Field label="Creator trip">
            <select value={known ? draft.batchId! : ""} onChange={(e) => chooseTrip(e.target.value)} className={SELECT}>
              {!known && <option value="">Choose a trip</option>}
              {batches.map((b) => <option key={b.id} value={b.id}>{b.destination}, {b.durationLabel}</option>)}
            </select>
          </Field>
          <Field label="Travel dates">
            <Input value={draft.dates} maxLength={120} onChange={(e) => onChange({ dates: e.target.value })} placeholder="e.g. 18 to 19 Jan 2027" className={FIELD} />
          </Field>
          <Field label="Name on the voucher" className="sm:col-span-2">
            <Input value={draft.label} maxLength={140} onChange={(e) => onChange({ label: e.target.value })} className={FIELD} />
          </Field>
          <Field label="Fee (₹)" optional error={badAmount(draft.fee)}>
            <Input inputMode="numeric" value={draft.fee} onChange={(e) => onChange({ fee: e.target.value })} placeholder="Empty if free" className={FIELD} />
          </Field>
          <Field label="Received so far (₹)" error={badAmount(draft.received)}>
            <Input inputMode="numeric" value={draft.received} onChange={(e) => onChange({ received: e.target.value })} placeholder="0" className={FIELD} />
          </Field>
          <Field label="Payment reference" optional className="sm:col-span-2">
            <Input value={draft.reference} maxLength={120} onChange={(e) => onChange({ reference: e.target.value })} placeholder="e.g. UPI or bank reference" className={FIELD} />
          </Field>
        </div>
        <Notice tone={money.over > 0 ? "bad" : money.status === "pending" || money.status === "partial" ? "warn" : money.status === "paid" ? "good" : "plain"}>
          <strong className="font-semibold">{PAYMENT_LABELS[money.status]}</strong>
          {money.left > 0 && !draft.refunded && <span>. {formatINR(money.left)} still to pay</span>}
          {money.over > 0 && <span>. {formatINR(money.over)} more than the fee was received. Check the amounts.</span>}
        </Notice>
        {(money.received ?? 0) > 0 && <label className={CHECK}><input type="checkbox" checked={draft.refunded} onChange={(e) => onChange({ refunded: e.target.checked })} className={BOX} /> This money was given back</label>}
        <button type="submit" disabled={busy || !changed} className="cb-btn cb-btn-ink disabled:opacity-50">{saving ? "Saving…" : changed || !saved ? "Save trip and fee" : "Saved"}</button>
      </form>
      <div className="mt-5 border-t border-[var(--cb-line)] pt-5">
        <h3 className="text-base font-bold">Confirmation voucher</h3>
        <p className="mt-1 text-sm text-[var(--cb-muted)]">{saved?.voucherCode ? `Issued, number ${saved.voucherCode}. It prints what is saved above.` : "A printed confirmation of the trip, dates and fee. It is not emailed, so send it yourself."}</p>
        <div className="mt-3">
          {saved?.voucherCode
            ? <a href={`/admin/creators/document/${appId}?type=voucher`} target="_blank" rel="noreferrer" className="cb-btn"><Printer className="size-4" /> Open voucher</a>
            : <button type="button" onClick={onVoucher} disabled={busy} className="cb-btn disabled:opacity-60"><FileText className="size-4" /> Issue voucher</button>}
        </div>
      </div>
    </Pane>
  );
}

export function ContentPane({ appId, draft, saved, changed, busy, saving, onChange, onSave, onCertificate }: {
  appId: string;
  draft: ContentDraft;
  saved: CreatorDeliverablesRecord | null;
  changed: boolean;
  busy: boolean;
  saving: boolean;
  onChange: (patch: Partial<ContentDraft>) => void;
  onSave: () => void;
  onCertificate: () => void;
}) {
  return (
    <Pane title="Content they owe us">
      <form className="mt-3 space-y-3" onSubmit={(e) => { e.preventDefault(); onSave(); }}>
        <Field label="What was agreed"><Textarea rows={2} maxLength={1000} value={draft.agreed} onChange={(e) => onChange({ agreed: e.target.value })} className="mt-1 text-sm font-normal" /></Field>
        <Field label="Links to their posts, one on each line"><Textarea rows={3} value={draft.links} onChange={(e) => onChange({ links: e.target.value })} placeholder="Paste reel or video links here" className="mt-1 text-sm font-normal" /></Field>
        <div className="grid gap-3 sm:grid-cols-3">
          <Field label="Due by" optional><Input type="date" value={draft.deadline} onChange={(e) => onChange({ deadline: e.target.value })} className={FIELD} /></Field>
          <Field label="Received">
            <select value={draft.received} onChange={(e) => onChange({ received: e.target.value as ContentDraft["received"] })} className={SELECT}>
              <option value="pending">Nothing yet</option><option value="partial">Some of it</option><option value="received">All of it</option>
            </select>
          </Field>
          <Field label="Our check">
            <select value={draft.approval} onChange={(e) => onChange({ approval: e.target.value as ContentDraft["approval"] })} className={SELECT}>
              <option value="pending">Not checked</option><option value="changes_requested">Changes asked for</option><option value="approved">Approved</option>
            </select>
          </Field>
        </div>
        <label className={CHECK}><input type="checkbox" checked={draft.stories} onChange={(e) => onChange({ stories: e.target.checked })} className={BOX} /> They posted the agreed stories</label>
        <label className={CHECK}><input type="checkbox" checked={draft.consent} onChange={(e) => onChange({ consent: e.target.checked })} className={BOX} /> They agreed that we may use their content</label>
        <label className={CHECK}><input type="checkbox" checked={draft.completed} onChange={(e) => onChange({ completed: e.target.checked })} className={BOX} /> They finished the trip</label>
        <button type="submit" disabled={busy || !changed} className="cb-btn cb-btn-ink disabled:opacity-50">{saving ? "Saving…" : changed || !saved ? "Save content" : "Saved"}</button>
      </form>
      <div className="mt-5 border-t border-[var(--cb-line)] pt-5">
        <h3 className="text-base font-bold">Certificate</h3>
        <p className="mt-1 text-sm text-[var(--cb-muted)]">{saved?.certificateCode ? `Issued, number ${saved.certificateCode}.` : "Issue it once the trip is over and their content is approved. It is not emailed, so send it yourself."}</p>
        <div className="mt-3">
          {saved?.certificateCode
            ? <a href={`/admin/creators/document/${appId}?type=certificate`} target="_blank" rel="noreferrer" className="cb-btn"><Printer className="size-4" /> Open certificate</a>
            : <button type="button" onClick={onCertificate} disabled={busy} className="cb-btn disabled:opacity-60"><Award className="size-4" /> Issue certificate</button>}
        </div>
      </div>
    </Pane>
  );
}
