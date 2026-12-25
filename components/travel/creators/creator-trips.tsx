"use client";

import { useState } from "react";
import { Pencil, Plus } from "lucide-react";
import { toast } from "sonner";
import { clean } from "@/components/admin/form";
import { Input } from "@/components/ui/input";
import { Sheet, SheetContent, SheetDescription, SheetTitle } from "@/components/ui/sheet";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import type { CreatorBatch, CreatorBatchStatus } from "@/lib/creators/types";
import { parseRupees } from "@/lib/travel/booking";
import { cn } from "@/lib/utils";
import { AskDialog, FIELD, Field, FOCUS, Notice, SELECT, type Question } from "../booking/parts";
import { StatusDot } from "../corbel/primitives";
import { creatorsApi, reasonFor } from "./api";
import { same } from "./draft";

const STATES: Record<CreatorBatchStatus, { name: string; about: string; tone: "success" | "info" | "neutral" }> = {
  open: { name: "Open", about: "On the website. People can apply.", tone: "success" },
  upcoming: { name: "Coming soon", about: "On the website. People can already apply.", tone: "info" },
  closed: { name: "Closed", about: "Not on the website. Nobody new can choose it.", tone: "neutral" },
};
const LATER = "To be announced for each batch";
const LISTS = [["highlights", "What is included"], ["experiences", "What they will do"], ["welcomeKit", "Welcome kit"], ["exclusions", "Not included and good to know"]] as const;

type Draft = Pick<CreatorBatch, "title" | "destination" | "durationLabel" | "status" | "travelDatesLabel" | "feeDisplayText" | "summary" | "featured"> & Record<(typeof LISTS)[number][0] | "seats" | "fee", string>;

function draftOf(batch: CreatorBatch | null): Draft {
  const text = (lines?: string[]) => (lines ?? []).join("\n");
  return {
    title: batch?.title ?? "", destination: batch?.destination ?? "", durationLabel: batch?.durationLabel ?? "2 Nights / 3 Days", status: batch?.status ?? "open",
    travelDatesLabel: batch?.travelDatesLabel ?? LATER, feeDisplayText: batch?.feeDisplayText ?? LATER, summary: batch?.summary ?? "", featured: batch?.featured ?? false,
    highlights: text(batch?.highlights), experiences: text(batch?.experiences), welcomeKit: text(batch?.welcomeKit), exclusions: text(batch?.exclusions),
    seats: batch?.maxSeats ? String(batch.maxSeats) : "", fee: batch?.participationFeeInr ? String(batch.participationFeeInr) : "",
  };
}

export function CreatorTrips({ batches, onSaved }: { batches: CreatorBatch[]; onSaved: () => void }) {
  const [editing, setEditing] = useState<CreatorBatch | "new" | null>(null);
  const [draft, setDraft] = useState<Draft>(() => draftOf(null));
  const [saving, setSaving] = useState(false);
  const [problem, setProblem] = useState("");
  const [question, setQuestion] = useState<Question | null>(null);
  const saved = editing && editing !== "new" ? editing : null;
  const set = (patch: Partial<Draft>) => setDraft((now) => ({ ...now, ...patch }));

  function open(target: CreatorBatch | "new") {
    setDraft(draftOf(target === "new" ? null : target));
    setProblem("");
    setEditing(target);
  }

  function leave() {
    if (saving) return;
    if (same(draft, draftOf(saved))) return setEditing(null);
    setQuestion({ title: "Leave without saving?", text: "Your changes to this trip will be lost.", back: "Keep editing", confirm: "Leave", run: () => setEditing(null) });
  }

  async function save() {
    const seats = draft.seats.trim() ? parseRupees(draft.seats) : null;
    const fee = draft.fee.trim() ? parseRupees(draft.fee) : null;
    if (draft.destination.trim().length < 2) return setProblem("Add the destination.");
    if (draft.title.trim().length < 3) return setProblem("Add a title for the trip.");
    if (draft.durationLabel.trim().length < 2) return setProblem("Add how long the trip is.");
    if (draft.seats.trim() && (!seats || seats > 500)) return setProblem("Type the seats as a number from 1 to 500.");
    if (draft.fee.trim() && fee === null) return setProblem("Type the fee in whole rupees, such as 2,500.");
    for (const [key, label] of LISTS) {
      const long = clean(draft[key].split("\n")).findIndex((line) => line.length > (key === "welcomeKit" ? 140 : key === "exclusions" ? 240 : 200));
      if (long >= 0) return setProblem(`${label}, line ${long + 1} is too long. Split it into two lines.`);
    }
    setSaving(true);
    setProblem("");
    try {
      const { seats: _seats, fee: _fee, ...rest } = draft;
      void _seats; void _fee;
      await creatorsApi("/batches", { method: "POST", body: {
        ...rest, ...(saved ? { id: saved.id, slug: saved.slug } : {}),
        travelDatesLabel: draft.travelDatesLabel.trim() || LATER, feeDisplayText: draft.feeDisplayText.trim() || LATER, maxSeats: seats, participationFeeInr: fee,
        ...Object.fromEntries(LISTS.map(([key]) => [key, clean(draft[key].split("\n"))])),
      } });
      toast.success(`${draft.destination.trim()} trip saved${draft.status === "closed" ? "" : " and on the website"}`);
      setEditing(null);
      onSaved();
    } catch (cause) {
      setProblem(reasonFor(cause));
    } finally {
      setSaving(false);
    }
  }

  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-[var(--cb-muted)]">The trips creators can choose when they apply.</p>
        <button type="button" onClick={() => open("new")} className="cb-btn cb-btn-ink"><Plus className="size-4" /> Add creator trip</button>
      </div>
      {!batches.some((b) => b.status !== "closed") && <Notice tone="warn">Every trip is closed. The website says so, and people can still apply for a future trip.</Notice>}
      <ul className="cb-pane divide-y divide-[var(--cb-line)] overflow-hidden">
        {batches.map((b) => (
          <li key={b.id} className="cb-row relative flex flex-wrap items-center justify-between gap-x-6 gap-y-2 px-4 py-4 sm:px-5">
            <span className="min-w-0 flex-1 basis-60">
              <button type="button" onClick={() => open(b)} className={cn("block max-w-full rounded text-left text-base font-semibold after:absolute after:inset-0", FOCUS)}><span className="sr-only">Edit </span>{b.destination}, {b.durationLabel}</button>
              <span className="block text-sm text-[var(--cb-muted)]">{b.title}</span>
              <span className="block text-sm text-[var(--cb-muted)]">Dates: {b.travelDatesLabel}</span>
            </span>
            <span className="flex flex-wrap items-center gap-2">
              {b.featured && <StatusDot status="info" label="Main trip" />}
              <StatusDot status={STATES[b.status].tone} label={STATES[b.status].name} />
              <span aria-hidden="true" className="cb-btn cb-btn-sm"><Pencil className="size-3.5" /> Edit</span>
            </span>
          </li>
        ))}
      </ul>

      <Sheet open={Boolean(editing)} onOpenChange={(o) => !o && leave()}>
        <SheetContent className="gap-0 overflow-y-auto data-[side=right]:w-full data-[side=right]:sm:max-w-2xl">
          <form className="space-y-4 p-5 sm:p-6" onSubmit={(e) => { e.preventDefault(); void save(); }}>
            <div className="pr-10">
              <SheetTitle className="font-display text-xl font-bold">{saved ? `Edit ${saved.destination}` : "Add creator trip"}</SheetTitle>
              <SheetDescription>This is what people read on the Creators page of the website.</SheetDescription>
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Destination"><Input value={draft.destination} onChange={(e) => set({ destination: e.target.value })} placeholder="e.g. Goa" className={FIELD} /></Field>
              <Field label="Length"><Input value={draft.durationLabel} onChange={(e) => set({ durationLabel: e.target.value })} className={FIELD} /></Field>
              <Field label="Title" className="sm:col-span-2"><Input value={draft.title} onChange={(e) => set({ title: e.target.value })} placeholder="e.g. Explore Goa, creator group trip" className={FIELD} /></Field>
              <Field label="Status" className="sm:col-span-2">
                <select value={draft.status} onChange={(e) => set({ status: e.target.value as CreatorBatchStatus })} className={SELECT}>{Object.entries(STATES).map(([value, s]) => <option key={value} value={value}>{s.name}</option>)}</select>
                <span className="mt-1 block text-[13px] font-normal text-[var(--cb-muted)]">{STATES[draft.status].about}</span>
              </Field>
              <Field label="Travel dates, as shown"><Input maxLength={140} value={draft.travelDatesLabel} onChange={(e) => set({ travelDatesLabel: e.target.value })} className={FIELD} /></Field>
              <Field label="Fee, as shown"><Input maxLength={140} value={draft.feeDisplayText} onChange={(e) => set({ feeDisplayText: e.target.value })} className={FIELD} /></Field>
              <Field label="Fee in rupees" optional>
                <Input inputMode="numeric" value={draft.fee} onChange={(e) => set({ fee: e.target.value })} className={FIELD} />
                <span className="mt-1 block text-[13px] font-normal text-[var(--cb-muted)]">For the team. Fills in the fee when you register someone.</span>
              </Field>
              <Field label="Seats" optional>
                <Input inputMode="numeric" value={draft.seats} onChange={(e) => set({ seats: e.target.value })} className={FIELD} />
                <span className="mt-1 block text-[13px] font-normal text-[var(--cb-muted)]">For the team only.</span>
              </Field>
            </div>
            <Field label="Short description" optional><Textarea rows={3} maxLength={600} value={draft.summary} onChange={(e) => set({ summary: e.target.value })} className="mt-1 text-sm font-normal" /></Field>
            {LISTS.map(([key, label]) => <Field key={key} label={`${label}, one on each line`}><Textarea rows={4} value={draft[key]} onChange={(e) => set({ [key]: e.target.value })} className="mt-1 text-sm font-normal" /></Field>)}
            <label className="flex cursor-pointer items-center justify-between gap-4 rounded-2xl bg-[var(--cb-well)] px-4 py-3">
              <span><span className="block text-sm font-semibold">Main trip on the Creators page</span><span className="block text-[13px] text-[var(--cb-muted)]">Shown first and in full. It replaces the current main trip.</span></span>
              <Switch checked={draft.featured} onCheckedChange={(featured) => set({ featured })} />
            </label>
            {problem && <div role="alert"><Notice tone="bad">{problem}</Notice></div>}
            <div className="sticky bottom-0 -mx-5 -mb-5 flex justify-end gap-2 border-t border-[var(--cb-line)] bg-[var(--cb-float)] px-5 py-3 sm:-mx-6 sm:-mb-6 sm:px-6">
              <button type="button" onClick={leave} disabled={saving} className="cb-btn">Cancel</button>
              <button type="submit" disabled={saving} className="cb-btn cb-btn-ink disabled:opacity-60">{saving ? "Saving…" : "Save trip"}</button>
            </div>
          </form>
          <AskDialog question={question} onClose={() => setQuestion(null)} />
        </SheetContent>
      </Sheet>
    </>
  );
}
