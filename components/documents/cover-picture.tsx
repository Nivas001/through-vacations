"use client";

import { useState } from "react";
import { ImagePlus, Loader2 } from "lucide-react";
import { uploadImage } from "@/lib/data/media";
import { COVERS, isCoverName, type Cover, type CoverName } from "@/lib/documents/cover";
import { Notice, Pane } from "../travel/booking/parts";
import { reasonOf } from "./api";
import { SelectField } from "./fields";

const OWN = "own";

/** The photo on a quotation's first page: the destination's, one from the list, or the team's own. */
export function CoverPicture({ value = "", found, onChange }: { value?: Cover; found: CoverName; onChange: (cover: Cover) => void }) {
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState("");
  const own = Boolean(value) && !isCoverName(value);
  const shown = value || found;

  async function add(file: File) {
    setBusy(true);
    setProblem("");
    try {
      onChange(await uploadImage(file));
    } catch (cause) {
      setProblem(reasonOf(cause));
    }
    setBusy(false);
  }

  return (
    <Pane title="Cover photo">
      <div className="mt-3 flex flex-wrap items-start gap-4">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={isCoverName(shown) ? `/media/covers/${shown}.jpg` : shown} alt={own ? "Your cover photo" : `Cover photo: ${COVERS[shown as CoverName]}`} className="aspect-[4/3] w-full rounded-xl object-cover sm:w-56" />
        <div className="w-full sm:w-80">
          <SelectField
            label="Photo on the first page" value={own ? OWN : value} blank={`Match the destination (${COVERS[found]})`}
            choices={[...(own ? [[OWN, "Your own photo"] as const] : []), ...Object.entries(COVERS)]} onChange={(cover) => { if (cover !== OWN) onChange(cover); }}
          />
          <label className="mt-3 inline-flex min-h-11 cursor-pointer items-center gap-2 rounded-xl border border-[var(--cb-line-2)] px-4 text-sm font-medium focus-within:outline-2 focus-within:outline-solid focus-within:outline-[var(--cb-text)] hover:bg-[var(--cb-well)]">
            {busy ? <Loader2 className="size-4 animate-spin" /> : <ImagePlus className="size-4" />} {busy ? "Adding…" : own ? "Use a different photo" : "Use your own photo"}
            <input type="file" accept="image/*" disabled={busy} className="sr-only" onChange={(e) => { const file = e.target.files?.[0]; e.target.value = ""; if (file) void add(file); }} />
          </label>
          <p className="mt-2 text-[13px] text-[var(--cb-muted)]">A wide photo with open sky at the top looks best.</p>
          {problem && <Notice tone="bad" className="mt-2"><span role="alert">{problem}</span></Notice>}
        </div>
      </div>
    </Pane>
  );
}
