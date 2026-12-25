"use client";
// Small building blocks shared by the website editors (holidays, trips, journal, FAQs).
import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import { ArrowDown, ArrowUp, Check, ChevronLeft, ChevronRight, ImagePlus, Images, Link2, Plus, Trash2, X } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import FileUpload from "@/components/kokonutui/file-upload";
import { deleteUpload, listUploads, mediaLibrary, uploadImage, type UploadedPhoto } from "@/lib/data/media";
import { isRemoteImage } from "@/lib/image-src";
import { monthName } from "@/lib/site";
import { cn } from "@/lib/utils";

export const F = ({ label, hint, children, className }: { label: string; hint?: string; children: React.ReactNode; className?: string }) => (
  <label className={cn("block min-w-0 space-y-1.5", className)}>
    <span className="flex items-baseline justify-between gap-2 text-sm leading-none font-medium">{label}{hint && <span className="text-[13px] font-normal text-muted-foreground">{hint}</span>}</span>
    {children}
  </label>
);

/** For groups of buttons, which must not sit inside a <label>. */
export const G = ({ label, hint, children, className }: { label: string; hint?: string; children: React.ReactNode; className?: string }) => (
  <div role="group" aria-label={label} className={cn("min-w-0 space-y-1.5", className)}>
    <p className="flex items-baseline justify-between gap-2 text-sm leading-none font-medium">{label}{hint && <span className="text-[13px] font-normal text-muted-foreground">{hint}</span>}</p>
    {children}
  </div>
);

/** A titled block inside an editor sheet. */
export const Block = ({ title, children }: { title: string; children: React.ReactNode }) => (
  <section className="grid gap-4 rounded-2xl border p-4">
    <h3 className="text-[13px] font-bold tracking-[0.16em] text-muted-foreground uppercase">{title}</h3>
    {children}
  </section>
);

export const nativeSelect = "h-9 w-full rounded-lg border bg-background px-2.5 text-sm outline-none focus-visible:ring-3 focus-visible:ring-ring/50";

export const toNumber = (s: string) => (s.trim() ? Number(s.replace(/\D/g, "")) || null : null);

const photoButton = "absolute grid size-6 place-items-center rounded-full bg-black/65 text-white transition hover:bg-black focus-visible:outline-2 focus-visible:outline-white";

/** Pick one photo (cover) or several in order (gallery): upload, choose from the library, or paste a link. */
export function ImagePicker({ value, onChange, multiple, label, hint, required }: { value: string[]; onChange: (v: string[]) => void; multiple?: boolean; label: string; hint?: string; required?: boolean }) {
  const photos = value.filter(Boolean);
  const [panel, setPanel] = useState<"none" | "library" | "upload" | "link">(photos.length ? "none" : "upload");
  const [uploads, setUploads] = useState<UploadedPhoto[] | null>(null);
  const [link, setLink] = useState("");
  // Uploads finish one by one; always append to the latest list.
  const latest = useRef({ photos, onChange });
  useEffect(() => { latest.current = { photos, onChange }; });

  function add(src: string) {
    const { photos: now, onChange: set } = latest.current;
    const next = multiple ? [...now.filter((x) => x !== src), src] : [src];
    latest.current.photos = next;
    set(next);
  }

  const toggle = (src: string) => (multiple && photos.includes(src) ? onChange(photos.filter((x) => x !== src)) : add(src));

  function openLibrary() {
    setPanel((p) => (p === "library" ? "none" : "library"));
    if (panel !== "library") listUploads().then(setUploads).catch((cause: Error) => { setUploads([]); toast.error(cause.message); });
  }

  async function upload(file: File, { onProgress }: { onProgress: (n: number) => void }) {
    onProgress(25);
    add(await uploadImage(file));
    onProgress(100);
  }

  function addLink() {
    const src = link.trim();
    if (!/^(\/[^/]|https:\/\/)/.test(src)) return toast.error("Paste a photo link that starts with https://");
    add(src);
    setLink("");
  }

  async function removeUpload(photo: UploadedPhoto) {
    if (photos.includes(photo.url)) return toast.error("Take this photo out of the selection first.");
    try {
      await deleteUpload(photo.id);
      setUploads((list) => list?.filter((x) => x.id !== photo.id) ?? null);
      toast.success("Photo deleted from the library");
    } catch (cause) {
      toast.error(cause instanceof Error ? cause.message : "That photo could not be deleted.");
    }
  }

  const choice = (src: string, photo?: UploadedPhoto) => {
    const on = photos.includes(src);
    return (
      <span key={src} className="relative">
        <button type="button" onClick={() => toggle(src)} aria-pressed={on} aria-label={`${on ? "Remove" : "Use"} ${photo?.filename || src.split("/").pop()}`} className={cn("relative block aspect-square w-full overflow-hidden rounded-lg bg-muted ring-2 ring-transparent transition focus-visible:ring-ring", on && "ring-primary")}>
          <Image src={src} alt="" fill sizes="112px" className="object-cover" />
          {on && <span className="absolute inset-0 grid place-items-center bg-primary/40 text-white"><Check className="size-5" /></span>}
        </button>
        {photo && !on && <button type="button" onClick={() => void removeUpload(photo)} aria-label={`Delete ${photo.filename || "photo"} from the library`} className={cn(photoButton, "top-1 right-1")}><Trash2 className="size-3" /></button>}
      </span>
    );
  };

  return (
    <G label={required ? `${label} *` : label} hint={hint ?? (multiple ? `${photos.length} selected` : undefined)}>
      {photos.length > 0 && (
        <ul className={cn("grid gap-2", multiple ? "grid-cols-3 sm:grid-cols-4" : "max-w-xs")}>
          {photos.map((src, i) => (
            <li key={src} className={cn("relative overflow-hidden rounded-xl border bg-muted", multiple ? "aspect-square" : "aspect-[3/2]")}>
              <Image src={src} alt={multiple ? `Photo ${i + 1}` : label} fill sizes={multiple ? "160px" : "320px"} unoptimized={isRemoteImage(src)} className="object-cover" />
              <button type="button" onClick={() => { onChange(photos.filter((_, k) => k !== i)); if (!multiple) setPanel("upload"); }} aria-label={multiple ? `Remove photo ${i + 1}` : `Remove ${label.toLowerCase()}`} className={cn(photoButton, "top-1 right-1")}><X className="size-3.5" /></button>
              {multiple && i > 0 && <button type="button" onClick={() => onChange(move(photos, i, i - 1))} aria-label={`Move photo ${i + 1} earlier`} className={cn(photoButton, "bottom-1 left-1")}><ChevronLeft className="size-3.5" /></button>}
              {multiple && i < photos.length - 1 && <button type="button" onClick={() => onChange(move(photos, i, i + 1))} aria-label={`Move photo ${i + 1} later`} className={cn(photoButton, "right-1 bottom-1")}><ChevronRight className="size-3.5" /></button>}
            </li>
          ))}
        </ul>
      )}
      <div className="flex flex-wrap items-center gap-2">
        <Button type="button" variant={panel === "upload" ? "secondary" : "outline"} size="sm" onClick={() => setPanel((p) => (p === "upload" ? "none" : "upload"))} aria-expanded={panel === "upload"}><ImagePlus /> {photos.length && !multiple ? "Replace photo" : multiple ? "Upload photos" : "Upload photo"}</Button>
        <Button type="button" variant={panel === "library" ? "secondary" : "outline"} size="sm" onClick={openLibrary} aria-expanded={panel === "library"}><Images /> Photo library</Button>
        <Button type="button" variant={panel === "link" ? "secondary" : "outline"} size="sm" onClick={() => setPanel((p) => (p === "link" ? "none" : "link"))} aria-expanded={panel === "link"}><Link2 /> Paste link</Button>
      </div>
      {panel === "library" && (
        <div className="max-h-72 space-y-3 overflow-y-auto rounded-xl border p-3">
          {uploads === null ? <p className="text-[13px] text-muted-foreground">Loading your uploads…</p> : uploads.length > 0 && (
            <>
              <p className="text-[13px] font-semibold">Your uploads</p>
              <div className="grid grid-cols-4 gap-2 sm:grid-cols-6">{uploads.map((photo) => choice(photo.url, photo))}</div>
            </>
          )}
          <p className="text-[13px] font-semibold">Website photos</p>
          <div className="grid grid-cols-4 gap-2 sm:grid-cols-6">{mediaLibrary.map((src) => choice(src))}</div>
        </div>
      )}
      {panel === "upload" && (
        <FileUpload className="max-w-none" acceptedFileTypes={["image/*"]} maxFileSize={25 * 1024 * 1024} multiple={!!multiple} maxFiles={multiple ? 12 : 1} onUpload={upload} />
      )}
      {panel === "link" && (
        <div className="flex gap-2">
          <input value={link} onChange={(e) => setLink(e.target.value)} onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); addLink(); } }} aria-label={`${label} link`} placeholder="https://…" className="h-9 min-w-0 flex-1 rounded-lg border bg-background px-2.5 text-sm outline-none focus-visible:ring-3 focus-visible:ring-ring/50" />
          <Button type="button" size="sm" className="h-9" onClick={addLink}>Use photo</Button>
        </div>
      )}
    </G>
  );
}

const splitCommas = (text: string) => text.split(",").map((x) => x.trim()).filter(Boolean);

/** Short items typed with commas between them. Keeps what is being typed, including the trailing comma. */
export function CommaInput({ value, onChange, label, placeholder }: { value: string[]; onChange: (v: string[]) => void; label: string; placeholder?: string }) {
  const [text, setText] = useState(value.join(", "));
  const shown = splitCommas(text).join("|") === value.join("|") ? text : value.join(", ");
  return <Input aria-label={label} value={shown} placeholder={placeholder} onChange={(e) => { setText(e.target.value); onChange(splitCommas(e.target.value)); }} />;
}

/** One item per line, for longer lists that are often pasted in. Empty lines are dropped on save by `clean`. */
export function Lines({ value, onChange, label, hint = "one per line", rows = 4, placeholder }: { value: string[]; onChange: (v: string[]) => void; label: string; hint?: string; rows?: number; placeholder?: string }) {
  return (
    <F label={label} hint={hint}>
      <Textarea rows={rows} value={value.join("\n")} placeholder={placeholder} onChange={(e) => onChange(e.target.value ? e.target.value.split("\n") : [])} />
    </F>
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
              className={cn("h-8 rounded-lg border text-[13px] font-semibold transition", on ? "border-primary bg-primary text-primary-foreground" : "hover:border-primary/50")}>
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
              className={cn("rounded-full border px-3 py-1 text-[13px] font-semibold transition", on ? "border-primary bg-primary text-primary-foreground" : "hover:border-primary/50")}>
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
