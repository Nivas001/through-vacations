"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import type { Forms } from "@/lib/documents/rules";
import type { DocumentSettings } from "@/lib/documents/tour";
import { adminSectionHref } from "@/lib/travel/admin-sections";
import { Notice } from "../../travel/booking/parts";
import { handOver, hasUnsavedDraft } from "../editor";
import { hotelVoucherForm } from "./voucher-form";

/** Opens the voucher page with a voucher already filled in. A voucher still waiting to be saved there is never replaced. */
export function useMakeVoucher(settings: DocumentSettings) {
  const router = useRouter();
  const [blocked, setBlocked] = useState(false);
  const page = adminSectionHref("hotel-vouchers");
  return {
    open(filled: Forms["hotel-voucher"], parentId: string) {
      if (hasUnsavedDraft("hotel-voucher")) return setBlocked(true);
      handOver(hotelVoucherForm, settings, filled, parentId);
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
