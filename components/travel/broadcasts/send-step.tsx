"use client";

import { AlertTriangle, CalendarClock, FlaskConical, Send } from "lucide-react";
import { cn } from "@/lib/utils";
import { fromIstInput, hasSampleOffer, people, tomorrowIst, toIstInput, type EmailDraft } from "./draft";
import { formatIstDateTime, type BroadcastMeta } from "./types";

export function SendStep({ draft, change, meta, count, who, goTo, sendTest, testing, preview }: {
  draft: EmailDraft;
  change: (patch: Partial<EmailDraft>) => void;
  meta: BroadcastMeta;
  count: number;
  /** "Contact lists: Hotels, NGOs" and so on. */
  who: string;
  goTo: (step: number) => void;
  sendTest: () => void;
  testing: boolean;
  preview: React.ReactNode;
}) {
  const at = fromIstInput(draft.at);
  const over = draft.when === "now" ? count - meta.quota.dailyRemaining : 0;
  const soon = (hours: number) => {
    const d = new Date(Date.now() + hours * 3_600_000);
    d.setMinutes(Math.ceil(d.getMinutes() / 15) * 15, 0, 0);
    return toIstInput(d);
  };
  const row = "flex items-start justify-between gap-4 py-3.5";
  const editLink = "min-h-10 shrink-0 px-2 text-sm font-medium underline underline-offset-4";

  return (
    <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_minmax(0,440px)] xl:items-start">
      <div className="grid gap-6">
        <dl className="divide-y rounded-2xl border bg-[var(--cb-float)] px-4 sm:px-5">
          <div className={row}><div className="min-w-0"><dt className="text-[13px] text-muted-foreground">To</dt><dd className="mt-0.5 text-base font-semibold">{people(count)}</dd><dd className="text-sm break-words text-muted-foreground">{who}</dd></div><button type="button" onClick={() => goTo(0)} className={editLink}>Change<span className="sr-only"> people</span></button></div>
          <div className={row}><div className="min-w-0"><dt className="text-[13px] text-muted-foreground">Subject</dt><dd className="mt-0.5 text-base font-semibold break-words">{draft.subject}</dd></div><button type="button" onClick={() => goTo(1)} className={editLink}>Change<span className="sr-only"> the email</span></button></div>
        </dl>

        {!meta.resendConfigured && <Notice>Email sending is not set up here, so this can only be saved as a draft.</Notice>}
        {hasSampleOffer(draft) && <Notice action={<button type="button" onClick={() => goTo(1)} className="cb-btn cb-btn-sm">Change it</button>}>The offer “{draft.highlightValue}” is only an example from the template. Put your real offer in, or switch it off.</Notice>}
        {over > 0 && (
          <Notice action={<button type="button" onClick={() => change({ when: "schedule", at: tomorrowIst(9) })} className="cb-btn cb-btn-sm">Send tomorrow at 9 am</button>}>
            You can send {meta.quota.dailyRemaining} more {meta.quota.dailyRemaining === 1 ? "email" : "emails"} today, so {people(over)} would not get this one.
          </Notice>
        )}

        <fieldset>
          <legend className="text-sm font-semibold">When should it go?</legend>
          <div className="mt-2.5 grid gap-3 sm:grid-cols-2">
            {([["now", Send, "Now", "Starts as soon as you confirm"], ["schedule", CalendarClock, "Later", "Pick a day and time"]] as const).map(([id, Icon, label, note]) => (
              <label key={id} className={cn("flex cursor-pointer items-start gap-3 rounded-2xl border p-4 has-focus-visible:ring-2 has-focus-visible:ring-ring", draft.when === id ? "border-[var(--cb-pill)] bg-[var(--cb-well)] ring-1 ring-[var(--cb-pill)]" : "bg-[var(--cb-float)] hover:bg-muted/50")}>
                <input type="radio" name="when" checked={draft.when === id} onChange={() => change({ when: id })} className="sr-only" />
                <Icon className="mt-0.5 size-5 shrink-0" />
                <span><span className="block text-base font-semibold">{label}</span><span className="block text-[13px] text-muted-foreground">{note}</span></span>
              </label>
            ))}
          </div>
          {draft.when === "schedule" && (
            <div className="mt-3 rounded-2xl border p-4">
              <label className="text-sm font-semibold" htmlFor="email-at">Day and time in India</label>
              <div className="mt-1.5 flex flex-wrap gap-2">
                <input id="email-at" type="datetime-local" value={draft.at} min={toIstInput(new Date())} onChange={(e) => change({ at: e.target.value })} className="h-11 border px-3 text-base" />
                {([["In 2 hours", () => soon(2)], ["Tomorrow 9 am", () => tomorrowIst(9)], ["Tomorrow 6 pm", () => tomorrowIst(18)]] as const).map(([label, value]) => <button key={label} type="button" onClick={() => change({ at: value() })} className="cb-btn cb-btn-sm self-center">{label}</button>)}
              </div>
              <p className="mt-2 text-[13px] text-muted-foreground">{at ? `Goes out within 15 minutes of ${formatIstDateTime(at.toISOString())}.` : "Choose a day and time."}</p>
            </div>
          )}
        </fieldset>

        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border p-4">
          <p className="text-sm"><span className="font-semibold">See it in your own inbox first</span><span className="block text-[13px] text-muted-foreground">Only {meta.adminEmail || "you"} will get the test.</span></p>
          <button type="button" onClick={sendTest} disabled={testing || !meta.resendConfigured} className="cb-btn cb-btn-sm disabled:opacity-50"><FlaskConical className="size-4" /> {testing ? "Sending…" : "Send me a test"}</button>
        </div>
      </div>
      {preview}
    </div>
  );
}

function Notice({ children, action }: { children: React.ReactNode; action?: React.ReactNode }) {
  return (
    <div role="status" className="flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-[var(--cb-warn-soft)] p-4 text-sm">
      <p className="flex min-w-0 flex-1 basis-60 items-start gap-2.5"><AlertTriangle className="mt-0.5 size-4 shrink-0 text-[var(--cb-warn)]" /><span>{children}</span></p>
      {action}
    </div>
  );
}
