"use client";

import { useState } from "react";
import { ImagePlus, Loader2, X } from "lucide-react";
import { uploadImage } from "@/lib/data/media";
import { FOCUS, Notice } from "../travel/booking/parts";
import { reasonOf } from "./api";

/** Up to three photos of a hotel or an activity. `onAdd` is called as each one arrives, so other changes made meanwhile are kept. */
export function HotelPhotos({ photos, hotel, onAdd, onRemove }: { photos: string[]; hotel: string; onAdd: (url: string) => void; onRemove: (url: string) => void }) {
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState("");

  async function add(files: File[]) {
    setBusy(true);
    setProblem("");
    for (const file of files.slice(0, 3 - photos.length)) {
      try {
        onAdd(await uploadImage(file));
      } catch (cause) {
        setProblem(reasonOf(cause));
      }
    }
    setBusy(false);
  }

  return (
    <div>
      <p className="text-sm font-medium">Photos <span className="font-normal text-[var(--cb-muted)]">(optional, up to 3)</span></p>
      <div className="mt-1.5 flex flex-wrap gap-2">
        {photos.map((url, i) => (
          <div key={url} className="relative">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={url} alt={`Photo ${i + 1} of ${hotel || "this"}`} className="h-20 w-28 rounded-xl object-cover" />
            <button type="button" aria-label={`Remove photo ${i + 1}`} onClick={() => onRemove(url)} className={`absolute -top-1.5 -right-1.5 grid size-7 place-items-center rounded-full bg-[var(--cb-text)] text-[var(--cb-bg)] ${FOCUS}`}><X className="size-3.5" /></button>
          </div>
        ))}
        {photos.length < 3 && (
          <label className="grid h-20 w-28 cursor-pointer place-items-center content-center gap-1 rounded-xl border border-dashed border-[var(--cb-line-2)] text-[13px] text-[var(--cb-muted)] focus-within:outline-2 focus-within:outline-solid focus-within:outline-[var(--cb-text)] hover:bg-[var(--cb-well)]">
            {busy ? <Loader2 className="size-4 animate-spin" /> : <ImagePlus className="size-4" />} {busy ? "Adding…" : "Add photo"}
            <input type="file" accept="image/*" multiple disabled={busy} className="sr-only" onChange={(e) => { const files = [...(e.target.files ?? [])]; e.target.value = ""; if (files.length) void add(files); }} />
          </label>
        )}
      </div>
      {problem && <Notice tone="bad" className="mt-2"><span role="alert">{problem}</span></Notice>}
    </div>
  );
}

/** The map link, with help on where to find it and a warning when it is not a link. */
export const isBadMapLink = (url: string) => Boolean(url) && !/^https:\/\/\S+\.\S+/.test(url.trim());
export const mapHelp = (bad: boolean) => (
  <p className={`mt-1 text-[13px] ${bad ? "font-medium text-[var(--cb-down)]" : "text-[var(--cb-muted)]"}`}>{bad ? "Paste the full link, starting with https://" : "In Google Maps, open the place, press Share, and copy the link. Without a link, nothing is shown."}</p>
);
