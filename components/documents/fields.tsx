"use client";

import { useEffect, useId, useRef, useState, type ReactNode } from "react";
import { Plus, Trash2 } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import type { Amount } from "@/lib/documents/tour";
import { cn } from "@/lib/utils";
import { Field, FIELD, FOCUS, SELECT } from "../travel/booking/parts";

type Base = { label: string; optional?: boolean; className?: string };

export function TextField({ label, optional, className, value, onChange, ...input }: Base & { value: string; onChange: (value: string) => void } & Omit<React.ComponentProps<"input">, "value" | "onChange">) {
  return <Field label={label} optional={optional} className={className}><Input {...input} className={FIELD} value={value} onChange={(e) => onChange(e.target.value)} /></Field>;
}

export function AreaField({ label, optional, className, value, onChange, rows = 3, placeholder, maxLength }: Base & { value: string; onChange: (value: string) => void; rows?: number; placeholder?: string; maxLength?: number }) {
  return <Field label={label} optional={optional} className={className}><Textarea className="mt-1 text-sm font-normal" rows={rows} value={value} placeholder={placeholder} maxLength={maxLength} onChange={(e) => onChange(e.target.value)} /></Field>;
}

export function SelectField({ label, optional, className, value, onChange, choices, blank }: Base & { value: string; onChange: (value: string) => void; choices: readonly (string | readonly [string, string])[]; blank?: string }) {
  return (
    <Field label={label} optional={optional} className={className}>
      <select className={`${SELECT} ${FOCUS}`} value={value} onChange={(e) => onChange(e.target.value)}>
        {blank !== undefined && <option value="">{blank}</option>}
        {choices.map((choice) => {
          const [id, text] = typeof choice === "string" ? [choice, choice] : choice;
          return <option key={id} value={id}>{text}</option>;
        })}
      </select>
    </Field>
  );
}

/** Whole numbers only. Shows 1,00,000 when left, and plain digits while typing. */
export function NumberField({ label, optional, className, value, onChange, money, placeholder }: Base & { value: number | null; onChange: (value: number | null) => void; money?: boolean; placeholder?: string }) {
  const [typing, setTyping] = useState(false);
  return (
    <Field label={label} optional={optional} className={className}>
      <span className="relative block">
        {money && <span aria-hidden className="absolute top-1/2 left-3 mt-0.5 -translate-y-1/2 text-sm font-normal text-[var(--cb-muted)]">₹</span>}
        <Input
          className={cn(FIELD, "tabular-nums", money && "pl-7")} inputMode="numeric" placeholder={placeholder}
          value={value === null ? "" : typing || !money ? String(value) : value.toLocaleString("en-IN")}
          onFocus={() => setTyping(true)} onBlur={() => setTyping(false)}
          onChange={(e) => {
            const digits = e.target.value.replace(/\D/g, "").slice(0, 9);
            onChange(digits ? Number(digits) : null);
          }}
        />
      </span>
    </Field>
  );
}

/** An amount in rupees or as a percentage. */
export function AmountField({ label, value, onChange, className }: Base & { value: Amount; onChange: (value: Amount) => void }) {
  return (
    <div role="group" aria-label={label} className={cn("text-sm font-medium", className)}>
      {label}
      <div className="flex gap-1.5">
        <select aria-label={`${label}: rupees or percent`} className={`${SELECT} ${FOCUS} !w-16`} value={value.kind} onChange={(e) => onChange({ kind: e.target.value as Amount["kind"], value: null })}>
          <option value="%">%</option><option value="₹">₹</option>
        </select>
        <Input
          aria-label={label} className={cn(FIELD, "tabular-nums")} inputMode="decimal" value={value.value ?? ""}
          onChange={(e) => {
            const digits = e.target.value.replace(value.kind === "%" ? /[^\d.]/g : /\D/g, "").slice(0, 9);
            const number = value.kind === "%" ? Math.min(100, parseFloat(digits)) : Number(digits);
            onChange({ ...value, value: digits && Number.isFinite(number) ? number : null });
          }}
        />
      </div>
    </div>
  );
}

export function Toggle({ on, onChange, children }: { on: boolean; onChange: (on: boolean) => void; children: ReactNode }) {
  return <button type="button" aria-pressed={on} onClick={() => onChange(!on)} className={cn("cb-btn cb-btn-sm", on && "cb-btn-ink")}>{children}</button>;
}

export function Check({ on, onChange, children }: { on: boolean; onChange: (on: boolean) => void; children: ReactNode }) {
  return (
    <label className="flex cursor-pointer items-center gap-2.5 py-1 text-sm">
      <input type="checkbox" checked={on} onChange={(e) => onChange(e.target.checked)} className={`size-4 shrink-0 accent-[var(--cb-text)] ${FOCUS}`} />
      <span>{children}</span>
    </label>
  );
}

/** A list where each line has its own box. Enter adds the next line. */
export function Lines({ label, lines, onChange, addLabel, placeholder }: { label: string; lines: string[]; onChange: (lines: string[]) => void; addLabel: string; placeholder?: string }) {
  const box = useRef<HTMLDivElement>(null);
  const [focus, setFocus] = useState<number | null>(null);
  useEffect(() => {
    if (focus === null) return;
    box.current?.querySelectorAll("input")[focus]?.focus();
  }, [focus]);
  const insert = (at: number) => {
    onChange([...lines.slice(0, at), "", ...lines.slice(at)]);
    setFocus(at);
  };
  return (
    <div ref={box} role="group" aria-label={label}>
      <div className="space-y-2">
        {lines.map((line, i) => (
          <div key={i} className="flex gap-2">
            <Input
              aria-label={`${label}, line ${i + 1}`} className="h-10 text-sm" value={line} maxLength={1000} placeholder={placeholder}
              onFocus={() => setFocus(null)}
              onChange={(e) => onChange(lines.map((old, k) => (k === i ? e.target.value : old)))}
              onPaste={(e) => {
                // A list copied from elsewhere becomes one line each.
                const pasted = e.clipboardData.getData("text").split(/\r?\n/).map((s) => s.replace(/^\s*(?:[-•*●]|\d+[.)])\s*/, "").trim()).filter(Boolean);
                if (pasted.length < 2) return;
                e.preventDefault();
                onChange([...lines.slice(0, i), ...(line ? [line] : []), ...pasted, ...lines.slice(i + 1)].slice(0, 100));
              }}
              onKeyDown={(e) => {
                if (e.key !== "Enter" || e.nativeEvent.isComposing) return;
                e.preventDefault();
                insert(i + 1);
              }}
            />
            <button type="button" aria-label={`Remove line ${i + 1} from ${label.toLowerCase()}`} onClick={() => onChange(lines.filter((_, k) => k !== i))} className="cb-btn cb-btn-sm shrink-0"><Trash2 className="size-3.5" /></button>
          </div>
        ))}
      </div>
      <button type="button" onClick={() => insert(lines.length)} className="cb-btn cb-btn-sm mt-2"><Plus className="size-3.5" /> {addLabel}</button>
    </div>
  );
}

/** A text box that offers things saved before. Typing something new is always fine. */
export function SuggestField<T>({ label, optional, className, value, onChange, find, onPick, show, ...input }: Base & {
  value: string;
  onChange: (value: string) => void;
  find: (search: string, signal: AbortSignal) => Promise<T[]>;
  onPick: (item: T) => void;
  show: (item: T) => { title: string; detail: string };
} & Pick<React.ComponentProps<"input">, "placeholder" | "maxLength" | "inputMode" | "type" | "autoComplete">) {
  const [found, setFound] = useState<T[]>([]);
  const [open, setOpen] = useState(false);
  const wrap = useRef<HTMLDivElement>(null);
  const listId = useId();
  const latest = useRef(find);
  useEffect(() => { latest.current = find; });

  useEffect(() => {
    if (!open || value.trim().length < 2) return;
    const controller = new AbortController();
    const timer = setTimeout(() => {
      // Suggestions are a help, not a need: if they can't load, typing still works.
      latest.current(value, controller.signal).then(setFound).catch(() => setFound([]));
    }, 250);
    return () => { clearTimeout(timer); controller.abort(); };
  }, [value, open]);

  const shown = open && value.trim().length >= 2 ? found : [];
  return (
    <div
      ref={wrap} className={cn("relative", className)}
      onBlur={(e) => { if (!wrap.current?.contains(e.relatedTarget as Node | null)) setOpen(false); }}
      onKeyDown={(e) => {
        if (e.key === "Escape" && shown.length) { e.stopPropagation(); setOpen(false); }
        if (e.key !== "ArrowDown" && e.key !== "ArrowUp") return;
        const stops = [...wrap.current!.querySelectorAll<HTMLElement>("input, [data-suggestion]")];
        const next = stops[stops.indexOf(document.activeElement as HTMLElement) + (e.key === "ArrowDown" ? 1 : -1)];
        if (next && shown.length) { e.preventDefault(); next.focus(); }
      }}
    >
      <Field label={label} optional={optional}>
        <Input {...input} autoComplete="off" aria-controls={shown.length ? listId : undefined} className={FIELD} value={value} onFocus={() => setOpen(true)} onChange={(e) => { setOpen(true); onChange(e.target.value); }} />
      </Field>
      {shown.length > 0 && (
        <ul id={listId} aria-label={`Saved matches for ${label.toLowerCase()}`} className="absolute inset-x-0 top-full z-20 mt-1 max-h-64 overflow-y-auto rounded-2xl border border-[var(--cb-line)] bg-[var(--cb-float)] p-1.5 shadow-lg">
          {shown.map((item, i) => {
            const { title, detail } = show(item);
            return (
              <li key={i}>
                <button type="button" data-suggestion onClick={() => { onPick(item); setOpen(false); }} className={`block w-full rounded-xl px-3 py-2 text-left text-sm hover:bg-[var(--cb-well)] focus:bg-[var(--cb-well)] ${FOCUS}`}>
                  <span className="block font-medium">{title}</span>
                  {detail && <span className="block text-[13px] text-[var(--cb-muted)]">{detail}</span>}
                </button>
              </li>
            );
          })}
        </ul>
      )}
      <span role="status" className="sr-only">{shown.length > 0 ? `${shown.length} saved ${shown.length === 1 ? "match" : "matches"}. Press the down arrow to choose.` : ""}</span>
    </div>
  );
}

export const swap = <T,>(items: T[], i: number, j: number): T[] => {
  if (j < 0 || j >= items.length) return items;
  const next = [...items];
  [next[i], next[j]] = [next[j], next[i]];
  return next;
};
