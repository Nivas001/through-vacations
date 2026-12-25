"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import type { DocumentKind } from "@/lib/documents/kinds";
import type { Forms } from "@/lib/documents/rules";
import type { DocumentSettings } from "@/lib/documents/tour";
import { adminSectionHref, type AdminSectionId } from "@/lib/travel/admin-sections";
import { Notice } from "../travel/booking/parts";
import { handOver, hasUnsavedDraft, type DocumentForm } from "./editor";

/** Opens a voucher page with a voucher already filled in. A voucher still waiting to be saved there is never replaced. */
export function useMakeVoucher<K extends DocumentKind>(form: DocumentForm<K>, section: AdminSectionId, settings: DocumentSettings) {
  const router = useRouter();
  const [blocked, setBlocked] = useState(false);
  const page = adminSectionHref(section);
  return {
    open(filled: Forms[K], parentId: string) {
      if (hasUnsavedDraft(form.kind)) return setBlocked(true);
      handOver(form, settings, filled, parentId);
      router.push(page);
    },
    notice: blocked && (
      <Notice tone="warn" className="mt-3 flex flex-wrap items-center justify-between gap-2">
        <span role="alert">Another voucher is open and not saved. Save or close it first, then come back.</span>
        <button type="button" onClick={() => router.push(page)} className="cb-btn cb-btn-sm">Go to that voucher</button>
      </Notice>
    ),
  };
}
