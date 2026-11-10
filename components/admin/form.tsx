"use client";
// Small building blocks shared by the website editors (holidays, trips, journal, FAQs).
import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import { ArrowDown, ArrowUp, Check, ImagePlus, Plus, Trash2, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import FileUpload from "@/components/kokonutui/file-upload";
import { mediaLibrary, uploadImage } from "@/lib/data/media";
import { monthName } from "@/lib/site";
import { cn } from "@/lib/utils";

export const F = ({ label, hint, children, className }: { label: string; hint?: string; children: React.ReactNode; className?: string }) => (
  <label className={cn("block min-w-0 space-y-1.5", className)}>
    <span className="flex items-baseline justify-between gap-2 text-sm leading-none font-medium">{label}{hint && <span className="text-xs font-normal text-muted-foreground">{hint}</span>}</span>
    {children}
  </label>
);

/** For groups of buttons, which must not sit inside a <label>. */
export const G = ({ label, hint, children, className }: { label: string; hint?: string; children: React.ReactNode; className?: string }) => (
  <div role="group" aria-label={label} className={cn("min-w-0 space-y-1.5", className)}>
    <p className="flex items-baseline justify-between gap-2 text-sm leading-none font-medium">{label}{hint && <span className="text-xs font-normal text-muted-foreground">{hint}</span>}</p>
    {children}
  </div>
);

/** A titled block inside an editor sheet. */
export const Block = ({ title, children }: { title: string; children: React.ReactNode }) => (
  <section className="grid gap-4 rounded-2xl border p-4">
    <h3 className="text-xs font-bold tracking-[0.16em] text-muted-foreground uppercase">{title}</h3>
    {children}
  </section>
);

export const nativeSelect = "h-9 w-full rounded-lg border bg-background px-2.5 text-sm outline-none focus-visible:ring-3 focus-visible:ring-ring/50";

export const toNumber = (s: string) => (s.trim() ? Number(s.replace(/\D/g, "")) || null : null);

/** Pick one photo (cover) or several (gallery) from the library, or upload new ones. */
export function ImagePicker({ value, onChange, multiple, label }: { value: string[]; onChange: (v: string[]) => void; multiple?: boolean; label: string }) {
  const [panel, setPanel] = useState<"none" | "library" | "upload">("none");
  // Uploads finish one by one; always append to the latest list.
  const latest = useRef({ value, onChange });
  useEffect(() => { latest.current = { value, onChange }; }, [value, onChange]);
  const uploaded = value.filter((v) => !mediaLibrary.includes(v));
  const choices = [...uploaded, ...mediaLibrary];

  function toggle(src: string) {
    if (!multiple) return onChange([src]);
    onChange(value.includes(src) ? value.filter((x) => x !== src) : [...value, src]);
  }

  async function upload(file: File, { onProgress }: { onProgress: (n: number) => void }) {
    onProgress(25);
    const src = await uploadImage(file);
    onProgress(100);
    const { value: now, onChange: set } = latest.current;
    set(multiple ? [...now, src] : [src]);
  }

  return (
    <G label={label} hint={multiple ? `${value.length} selected` : undefined}>
      <div className="flex flex-wrap items-center gap-2">
        {value.map((src, i) => (
          <span key={src.slice(0, 64) + i} className="group relative size-16 overflow-hidden rounded-lg border bg-muted">
            <Image src={src} alt="" fill sizes="64px" className="object-cover" />
            {multiple && (
              <button type="button" onClick={() => onChange(value.filter((_, k) => k !== i))} aria-label="Remove photo" className="absolute top-0.5 right-0.5 grid size-5 place-items-center rounded-full bg-black/60 text-white opacity-0 transition group-hover:opacity-100 focus-visible:opacity-100">
                <X className="size-3" />
              </button>
            )}
          </span>
        ))}
        <Button type="button" variant={panel === "library" ? "secondary" : "outline"} size="sm" onClick={() => setPanel((p) => (p === "library" ? "none" : "library"))} aria-expanded={panel === "library"}>Photo library</Button>
        <Button type="button" variant={panel === "upload" ? "secondary" : "outline"} size="sm" onClick={() => setPanel((p) => (p === "upload" ? "none" : "upload"))} aria-expanded={panel === "upload"}><ImagePlus /> Upload</Button>
      </div>
      {panel === "library" && (
        <div className="grid max-h-60 grid-cols-4 gap-2 overflow-y-auto rounded-xl border p-2 sm:grid-cols-6">
          {choices.map((src) => {
            const on = value.includes(src);
            return (
              <button key={src.slice(0, 80)} type="button" onClick={() => toggle(src)} aria-pressed={on} aria-label={on ? "Remove photo" : "Use photo"} className={cn("relative aspect-square overflow-hidden rounded-lg ring-2 ring-transparent transition", on && "ring-primary")}>
                <Image src={src} alt="" fill sizes="96px" className="object-cover" />
                {on && <span className="absolute inset-0 grid place-items-center bg-primary/40 text-white"><Check className="size-5" /></span>}
              </button>
            );
          })}
        </div>
      )}
      {panel === "upload" && (
        <FileUpload className="max-w-none" acceptedFileTypes={["image/*"]} maxFileSize={15 * 1024 * 1024} multiple={!!multiple} maxFiles={multiple ? 8 : 1} onUpload={upload} />
      )}
    </G>
  );
}

export function MonthPicker({ value, onChange, label = "Best months" }: { value: number[]; onChange: (v: number[]) => void; label?: string }) {
  return (
    <G label={label}>
      <div className="grid grid-cols-6 gap-1.5">
        {Array.from({ length: 12 }, (_, i) => i + 1).map((m) => {
          const on = value.includes(m);
          return (
            <button key={m} type="button" aria-pressed={on} onClick={() => onChange(on ? value.filter((x) => x !== m) : [...value, m].sort((a, b) => a - b))}
              className={cn("h-8 rounded-lg border text-xs font-semibold transition", on ? "border-primary bg-primary text-primary-foreground" : "hover:border-primary/50")}>
              {monthName(m).slice(0, 3)}
            </button>
          );
        })}
      </div>
    </G>
  );
}

export function Chips<T extends string>({ options, value, onChange, label }: { options: T[]; value: T[]; onChange: (v: T[]) => void; label: string }) {
  return (
    <G label={label}>
      <div className="flex flex-wrap gap-1.5">
        {options.map((s) => {
          const on = value.includes(s);
          return (
            <button key={s} type="button" aria-pressed={on} onClick={() => onChange(on ? value.filter((x) => x !== s) : [...value, s])}
              className={cn("rounded-full border px-3 py-1 text-xs font-semibold transition", on ? "border-primary bg-primary text-primary-foreground" : "hover:border-primary/50")}>
              {s}
            </button>
          );
        })}
      </div>
    </G>
  );
}

/** Ordered list of free-text lines with add, remove and reorder. */
export function LineList({ value, onChange, label, placeholder }: { value: string[]; onChange: (v: string[]) => void; label: string; placeholder?: string }) {
  const set = (i: number, s: string) => onChange(value.map((x, k) => (k === i ? s : x)));
  return (
    <G label={label} hint={`${value.length}`}>
      <ul className="grid gap-1.5">
        {value.map((line, i) => (
          <li key={i} className="flex items-center gap-1">
            <input value={line} onChange={(e) => set(i, e.target.value)} placeholder={placeholder} aria-label={`${label} ${i + 1}`} className="h-9 min-w-0 flex-1 rounded-lg border bg-background px-2.5 text-sm outline-none focus-visible:ring-3 focus-visible:ring-ring/50" />
            <RowTools i={i} n={value.length} onMove={(a, b) => onChange(move(value, a, b))} onRemove={() => onChange(value.filter((_, k) => k !== i))} />
          </li>
        ))}
      </ul>
      <Button type="button" variant="ghost" size="sm" className="w-fit" onClick={() => onChange([...value, ""])}><Plus /> Add line</Button>
    </G>
  );
}

export function RowTools({ i, n, onMove, onRemove }: { i: number; n: number; onMove: (from: number, to: number) => void; onRemove: () => void }) {
  return (
    <span className="flex shrink-0 items-center">
      <Button type="button" variant="ghost" size="icon-sm" aria-label="Move up" disabled={i === 0} onClick={() => onMove(i, i - 1)}><ArrowUp /></Button>
      <Button type="button" variant="ghost" size="icon-sm" aria-label="Move down" disabled={i === n - 1} onClick={() => onMove(i, i + 1)}><ArrowDown /></Button>
      <Button type="button" variant="ghost" size="icon-sm" aria-label="Remove" onClick={onRemove}><Trash2 /></Button>
    </span>
  );
}

export function move<T>(list: T[], from: number, to: number): T[] {
  if (to < 0 || to >= list.length) return list;
  const next = [...list];
  const [x] = next.splice(from, 1);
  next.splice(to, 0, x);
  return next;
}

/** Drop empty lines before saving. */
export const clean = (lines: string[]) => lines.map((s) => s.trim()).filter(Boolean);
