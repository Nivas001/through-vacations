"use client";

import { ChevronDown } from "lucide-react";
import { useId, useState, type ReactNode } from "react";

/** Keep the full service description in flow on wider screens. */
export function ServiceDetails({ label, children }: { label: string; children: ReactNode }) {
  const [open, setOpen] = useState(false);
  const id = useId();
  return (
    <>
      <button
        type="button"
        aria-controls={id}
        aria-expanded={open}
        onClick={() => setOpen(!open)}
        className="mt-3 flex min-h-11 w-full items-center justify-between border-t pt-2 text-left text-sm font-bold text-brand lg:hidden"
      >
        {label}
        <ChevronDown className={open ? "size-4 rotate-180" : "size-4"} />
      </button>
      <div id={id} className={open ? "contents" : "hidden lg:contents"}>{children}</div>
    </>
  );
}
