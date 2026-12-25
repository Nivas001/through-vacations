"use client";

import { useRef, useState } from "react";
import Image from "@/components/ui/loading-image";
import { Bold, LayoutTemplate, Monitor, Smartphone, UserRound } from "lucide-react";
import { BroadcastDesignBuilder } from "@/components/travel/broadcast-design-builder";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import { cn } from "@/lib/utils";
import { applyTemplate, type EmailDraft, type WriteProblems } from "./draft";
import { STARTER_PRESETS } from "./types";

const NAME = "{{name}}";

function Field({ id, label, hint, problem, tools, children }: { id: string; label: string; hint?: string; problem?: string; tools?: React.ReactNode; children: React.ReactNode }) {
  return (
    <div>
      <div className="mb-1.5 flex flex-wrap items-center justify-between gap-x-3 gap-y-1">
        <label htmlFor={id} className="text-sm font-semibold">{label}{hint && <span className="ml-2 font-normal text-muted-foreground">{hint}</span>}</label>
        {tools}
      </div>
      {children}
      {problem && <p id={`${id}-problem`} className="mt-1.5 text-sm font-medium text-[var(--cb-down)]">{problem}</p>}
    </div>
  );
}

const Tool = ({ onClick, icon: Icon, children }: { onClick: () => void; icon: React.ComponentType<{ className?: string }>; children: React.ReactNode }) => (
  <button type="button" onClick={onClick} className="inline-flex min-h-8 items-center gap-1.5 rounded-lg px-2 text-[13px] font-medium text-muted-foreground hover:bg-muted hover:text-foreground"><Icon className="size-3.5" /> {children}</button>
);

export function WriteStep({ draft, change, problems, preview }: {
  draft: EmailDraft;
  change: (patch: Partial<EmailDraft>) => void;
  problems: WriteProblems;
  preview: React.ReactNode;
}) {
  const [templates, setTemplates] = useState(false);
  const [replace, setReplace] = useState<(typeof STARTER_PRESETS)[number] | null>(null);
  const [extras, setExtras] = useState(false);
  const subject = useRef<HTMLInputElement>(null);
  const message = useRef<HTMLTextAreaElement>(null);
  const written = Boolean(draft.message.trim() || draft.headline.trim());

  /** Puts text where the cursor is, or around the selected words, and keeps the cursor beside it. */
  function insert(field: HTMLInputElement | HTMLTextAreaElement | null, key: "subject" | "message", before: string, after = "", sample = "") {
    const value = draft[key];
    const from = field?.selectionStart ?? value.length;
    const to = field?.selectionEnd ?? value.length;
    const middle = value.slice(from, to) || sample;
    change({ [key]: value.slice(0, from) + before + middle + after + value.slice(to) });
    requestAnimationFrame(() => {
      field?.focus();
      field?.setSelectionRange(from + before.length, from + before.length + middle.length);
    });
  }

  function fillFrom(preset: (typeof STARTER_PRESETS)[number]) {
    change(applyTemplate(draft, preset));
    setReplace(null);
    setTemplates(false);
  }

  const described = (id: string, problem?: string) => (problem ? { "aria-invalid": true, "aria-describedby": `${id}-problem` } : {});

  return (
    <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_minmax(0,440px)] xl:items-start">
      <div className="grid gap-5">
        <div>
          <button type="button" aria-expanded={templates} onClick={() => setTemplates(!templates)} className="cb-btn cb-btn-sm"><LayoutTemplate className="size-4" /> {templates ? "Hide templates" : "Start from a template"}</button>
          {templates && (
            <>
              <p className="mt-3 text-sm text-muted-foreground">Templates have example offers, codes and times. Change them before sending.</p>
              <ul className="mt-3 grid gap-2.5 sm:grid-cols-2">
                {STARTER_PRESETS.map((preset) => (
                  <li key={preset.id}>
                    <button type="button" onClick={() => (written ? setReplace(preset) : fillFrom(preset))} className="flex w-full items-center gap-3 rounded-2xl border bg-[var(--cb-float)] p-2.5 text-left transition hover:bg-muted/60">
                      <span className="relative h-14 w-20 shrink-0 overflow-hidden rounded-xl bg-[var(--cb-well)]">{preset.design?.heroImageUrl && <Image src={preset.design.heroImageUrl} alt="" fill sizes="80px" className="object-cover" />}</span>
                      <span className="min-w-0"><span className="block text-sm font-semibold">{preset.title}</span><span className="mt-0.5 block text-[13px] text-muted-foreground">{preset.subtitle}</span></span>
                    </button>
                  </li>
                ))}
              </ul>
              {replace && (
                <div role="alert" className="mt-3 flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-[var(--cb-warn-soft)] p-4 text-sm">
                  <p>“{replace.title}” replaces everything you have written.</p>
                  <span className="flex gap-2"><button type="button" onClick={() => setReplace(null)} className="cb-btn cb-btn-sm">Keep mine</button><button type="button" onClick={() => fillFrom(replace)} className="cb-btn cb-btn-ink cb-btn-sm">Replace it</button></span>
                </div>
              )}
            </>
          )}
        </div>

        <Field id="email-subject" label="Subject" problem={problems.subject} tools={<Tool icon={UserRound} onClick={() => insert(subject.current, "subject", NAME)}>Add their name</Tool>}>
          <Input ref={subject} id="email-subject" value={draft.subject} maxLength={160} onChange={(e) => change({ subject: e.target.value })} placeholder="New Kashmir dates are open" className="h-11 text-base" {...described("email-subject", problems.subject)} />
        </Field>
        <Field id="email-headline" label="Headline" hint="large text at the top" problem={problems.headline}>
          <Input id="email-headline" value={draft.headline} maxLength={180} onChange={(e) => change({ headline: e.target.value })} placeholder="Snow, shikaras and a small group" className="h-11 text-base" {...described("email-headline", problems.headline)} />
        </Field>
        <Field id="email-message" label="Message" problem={problems.message} tools={<span className="flex"><Tool icon={Bold} onClick={() => insert(message.current, "message", "**", "**", "bold text")}>Bold</Tool><Tool icon={UserRound} onClick={() => insert(message.current, "message", NAME)}>Add their name</Tool></span>}>
          <Textarea ref={message} id="email-message" rows={10} value={draft.message} maxLength={8000} onChange={(e) => change({ message: e.target.value })} placeholder={`Hi ${NAME},\n\nLeave a blank line between paragraphs.`} className="min-h-56 text-base leading-relaxed" {...described("email-message", problems.message)} />
          <p className="mt-1.5 text-[13px] text-muted-foreground">{NAME} becomes each person’s first name, or “Traveller” when you don’t have one.</p>
        </Field>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field id="email-button" label="Button text" hint="optional" problem={problems.ctaLabel}><Input id="email-button" value={draft.ctaLabel} maxLength={60} onChange={(e) => change({ ctaLabel: e.target.value })} placeholder="See our trips" className="h-11 text-base" {...described("email-button", problems.ctaLabel)} /></Field>
          <Field id="email-link" label="Button opens" problem={problems.ctaUrl}><Input id="email-link" inputMode="url" value={draft.ctaUrl} maxLength={500} onChange={(e) => change({ ctaUrl: e.target.value })} placeholder="/upcoming" className="h-11 text-base" {...described("email-link", problems.ctaUrl)} /></Field>
        </div>

        <div className="rounded-2xl border p-4">
          <label className="flex cursor-pointer items-center justify-between gap-3 text-sm font-semibold">Show an offer or code<Switch checked={draft.offer} onCheckedChange={(offer) => change({ offer })} /></label>
          {draft.offer && (
            <div className="mt-4 grid gap-4 sm:grid-cols-2">
              <Field id="offer-label" label="Title"><Input id="offer-label" value={draft.highlightLabel} maxLength={60} onChange={(e) => change({ highlightLabel: e.target.value })} placeholder="Your code" className="h-11" /></Field>
              <Field id="offer-value" label="Offer or code"><Input id="offer-value" value={draft.highlightValue} maxLength={140} onChange={(e) => change({ highlightValue: e.target.value })} placeholder="KASHMIR500" className="h-11" /></Field>
              <div className="sm:col-span-2"><Field id="offer-note" label="Conditions" hint="optional"><Input id="offer-note" value={draft.highlightNote} maxLength={260} onChange={(e) => change({ highlightNote: e.target.value })} placeholder="Valid until 31 January 2027" className="h-11" /></Field></div>
            </div>
          )}
        </div>

        <div className="rounded-2xl border p-4">
          <button type="button" aria-expanded={extras} onClick={() => setExtras(!extras)} className="flex w-full items-center justify-between gap-3 text-left text-sm font-semibold">
            <span>Photos, colours and trip cards<span className="block text-[13px] font-normal text-muted-foreground">Everything here is optional</span></span>
            <span className="cb-btn cb-btn-sm">{extras ? "Hide" : "Open"}</span>
          </button>
          {extras && (
            <div className="mt-5 grid gap-5 border-t pt-5">
              <Field id="email-badge" label="Small label beside the logo" hint="optional"><Input id="email-badge" value={draft.badgeText} maxLength={32} onChange={(e) => change({ badgeText: e.target.value })} placeholder="New dates" className="h-11" /></Field>
              <BroadcastDesignBuilder design={draft.design} onChange={(design) => change({ design })} />
            </div>
          )}
        </div>
      </div>
      {preview}
    </div>
  );
}

export function EmailPreview({ html, subject, loading, className }: { html: string; subject: string; loading: boolean; className?: string }) {
  const [phone, setPhone] = useState(false);
  return (
    <section aria-label="Preview" className={cn("rounded-2xl bg-[var(--cb-well)] p-3 sm:p-4", className)}>
      <div className="mb-3 flex items-center justify-between gap-3">
        <p className="min-w-0 truncate text-sm font-semibold">{subject || "Preview"}{loading && <span className="ml-2 font-normal text-muted-foreground">Updating…</span>}</p>
        <div className="flex shrink-0 gap-1">
          {([[false, Monitor, "Computer size"], [true, Smartphone, "Phone size"]] as const).map(([value, Icon, label]) => (
            <button key={label} type="button" aria-label={label} aria-pressed={phone === value} onClick={() => setPhone(value)} className={cn("grid size-10 place-items-center rounded-full", phone === value ? "bg-[var(--cb-pill)] text-[var(--cb-on-pill)]" : "hover:bg-[var(--cb-line)]")}><Icon className="size-[18px]" /></button>
          ))}
        </div>
      </div>
      {html ? (
        <iframe title="Email preview" srcDoc={html} sandbox="" className={cn("mx-auto block h-[560px] w-full rounded-xl border bg-white", phone && "max-w-[360px]")} />
      ) : (
        <p className="grid h-60 place-items-center rounded-xl border border-dashed px-6 text-center text-sm text-muted-foreground">The email appears here once it has a subject, headline and message.</p>
      )}
    </section>
  );
}
