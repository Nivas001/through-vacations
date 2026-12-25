"use client";

import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { formatDay } from "@/lib/travel/dates";
import { indiaDate } from "@/lib/travel/types";
import { cn } from "@/lib/utils";
import { FIELD, Field, FOCUS, Notice, Pane } from "./parts";

export function NoteCard({ maxLength = 4000, saved, hasNote, active, note, followUp, changed, busy, saving, onNote, onFollowUp, onSave }: {
  /** The saved follow-up date, or "". */
  saved: string;
  hasNote: boolean;
  maxLength?: number;
  /** False once the work is finished, when the Dashboard stops reminding. */
  active: boolean;
  note: string;
  followUp: string;
  changed: boolean;
  busy: boolean;
  saving: boolean;
  onNote: (value: string) => void;
  onFollowUp: (value: string) => void;
  onSave: () => void;
}) {
  return (
    <Pane title="Team note">
      <p className="mt-1 text-sm text-[var(--cb-muted)]">Only the team sees this.</p>
      {saved && active && saved <= indiaDate() && <Notice tone="warn" className="mt-3">Follow-up was due on {formatDay(saved)}. Choose a new date or clear it when done.</Notice>}
      <form className="mt-3 space-y-3" onSubmit={(e) => { e.preventDefault(); onSave(); }}>
        <Field label="Note">
          <Textarea rows={4} maxLength={maxLength} value={note} onChange={(e) => onNote(e.target.value)} placeholder="What was agreed, and the next step" className="mt-1 text-sm font-normal" />
        </Field>
        <div>
          <Field label="Follow up on" optional>
            <Input type="date" value={followUp} onChange={(e) => onFollowUp(e.target.value)} className={FIELD} />
          </Field>
          <p className="mt-1.5 flex flex-wrap items-center gap-x-3 text-[13px] text-[var(--cb-muted)]">
            {active ? "Your Dashboard reminds you from that day." : "The Dashboard does not remind you about finished ones."}
            {followUp && <button type="button" onClick={() => onFollowUp("")} className={cn("rounded py-1.5 font-semibold text-[var(--cb-text)] underline underline-offset-2", FOCUS)}>Clear date</button>}
          </p>
        </div>
        <button type="submit" disabled={busy || !changed} className="cb-btn cb-btn-ink disabled:opacity-50">{saving ? "Saving…" : changed || !(hasNote || saved) ? "Save note" : "Saved"}</button>
      </form>
    </Pane>
  );
}
