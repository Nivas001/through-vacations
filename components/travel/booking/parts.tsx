"use client";

import { useState, type ReactNode } from "react";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { cn } from "@/lib/utils";

export const FIELD = "mt-1 h-10 text-sm font-normal";
export const SELECT = "mt-1 block h-10 w-full rounded-xl border border-[var(--cb-line-2)] bg-[var(--cb-glass-2)] px-2.5 text-sm font-normal";
export const FOCUS = "focus-visible:outline-2 focus-visible:outline-solid focus-visible:outline-offset-2 focus-visible:outline-[var(--cb-text)]";

export function Pane({ title, aside, children, className }: { title: string; aside?: ReactNode; children: ReactNode; className?: string }) {
  return (
    <section aria-label={title} className={cn("cb-pane p-4 sm:p-6", className)}>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="font-display text-lg font-bold">{title}</h2>
        {aside}
      </div>
      {children}
    </section>
  );
}

export function Field({ label, optional, error, className, children }: { label: string; optional?: boolean; error?: string; className?: string; children: ReactNode }) {
  return (
    <label className={cn("block text-sm font-medium", className)}>
      {label}{optional && <span className="font-normal text-[var(--cb-muted)]"> (optional)</span>}
      {children}
      {error && <span role="alert" className="mt-1 block text-[13px] font-medium text-[var(--cb-down)]">{error}</span>}
    </label>
  );
}

export function Notice({ tone, children, className }: { tone: "good" | "warn" | "bad" | "plain"; children: ReactNode; className?: string }) {
  const colours = { good: "bg-[var(--cb-up-soft)]", warn: "bg-[var(--cb-warn-soft)]", bad: "bg-[var(--cb-down-soft)]", plain: "bg-[var(--cb-well)]" };
  return <div className={cn("rounded-2xl px-4 py-3 text-sm text-[var(--cb-text)]", colours[tone], className)}>{children}</div>;
}

export type Question = {
  title: string;
  text: ReactNode;
  confirm: string;
  /** A second way forward, shown between "go back" and the main answer. */
  other?: { label: string; run: () => void | Promise<unknown> };
  back?: string;
  run: () => void | Promise<unknown>;
};

/** One question at a time. It stays open, with its buttons off, until the chosen action has finished. */
export function AskDialog({ question, onClose }: { question: Question | null; onClose: () => void }) {
  const [busy, setBusy] = useState(false);
  // The last question stays readable while the dialog fades out.
  const [shown, setShown] = useState(question);
  if (question && question !== shown) setShown(question);

  async function choose(run: Question["run"]) {
    setBusy(true);
    try {
      await run();
    } finally {
      setBusy(false);
      onClose();
    }
  }

  return (
    <Dialog open={Boolean(question)} onOpenChange={(open) => !open && !busy && onClose()}>
      <DialogContent showCloseButton={false} className="p-5 sm:max-w-md">
        <DialogTitle className="font-display text-xl font-bold">{shown?.title}</DialogTitle>
        <DialogDescription render={<div />} className="text-sm">{shown?.text}</DialogDescription>
        <div className="mt-2 flex flex-wrap justify-end gap-2">
          <button type="button" onClick={onClose} disabled={busy} className="cb-btn">{shown?.back ?? "Go back"}</button>
          {shown?.other && <button type="button" onClick={() => void choose(shown.other!.run)} disabled={busy} className="cb-btn">{shown.other.label}</button>}
          {shown && <button type="button" onClick={() => void choose(shown.run)} disabled={busy} className="cb-btn cb-btn-ink disabled:opacity-60">{busy ? "Working…" : shown.confirm}</button>}
        </div>
      </DialogContent>
    </Dialog>
  );
}
