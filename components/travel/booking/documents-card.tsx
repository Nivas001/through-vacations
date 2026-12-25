"use client";

import { useEffect, useState } from "react";
import { FilePlus2, Loader2 } from "lucide-react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { KIND_INFO, type DocumentKind } from "@/lib/documents/kinds";
import type { RelatedDocument } from "@/lib/documents/store";
import { STATUSES } from "@/lib/documents/tour";
import { adminSectionHref, type AdminSectionId } from "@/lib/travel/admin-sections";
import type { Asked } from "../../documents/start-quotation";
import { documentsApi, reasonOf } from "../../documents/api";
import { Pane } from "./parts";

const PAGES: Record<DocumentKind, AdminSectionId> = { tour: "quote-builder", hotel: "hotel-quotations", "hotel-voucher": "hotel-vouchers", transport: "transport-quotations", "transport-voucher": "transport-vouchers", activity: "activity-quotations", "activity-voucher": "activity-vouchers", flight: "flight-quotations", train: "train-quotations", "ticket-voucher": "tickets" };

/** The quotation this booking came from, and its vouchers. Shows nothing for a booking that has none. */
export function DocumentsCard({ reference }: { reference: string }) {
  const [documents, setDocuments] = useState<RelatedDocument[]>([]);
  useEffect(() => {
    const controller = new AbortController();
    documentsApi<{ documents: RelatedDocument[] }>(`booking?reference=${encodeURIComponent(reference)}`, { signal: controller.signal }).then((r) => setDocuments(r.documents)).catch(() => undefined);
    return () => controller.abort();
  }, [reference]);
  if (!documents.length) return null;
  return (
    <Pane title="Quotation and vouchers">
      <ul className="mt-2 divide-y divide-[var(--cb-line)]">
        {documents.map((d) => (
          <li key={d.id} className="flex items-center justify-between gap-3 py-2.5 text-sm">
            <span className="min-w-0"><span className="block font-medium break-words">{KIND_INFO[d.kind].name} {d.number}</span><span className="block text-[13px] break-words text-[var(--cb-muted)]">{[d.title, STATUSES[d.status]].filter(Boolean).join(", ")}</span></span>
            <a href={`${adminSectionHref(PAGES[d.kind])}?open=${encodeURIComponent(d.id)}`} target="_blank" rel="noopener" className="cb-btn cb-btn-sm shrink-0">Open<span className="sr-only"> {d.number}</span></a>
          </li>
        ))}
      </ul>
    </Pane>
  );
}

/** Starts a tour quotation with what this person already told us. */
export function MakeQuotationButton({ asked }: { asked: Asked }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  async function start() {
    setBusy(true);
    try {
      // The check keeps the quotation forms and their PDF tools out of the server's own code, which has to start quickly.
      const forms = typeof window === "undefined" ? null : await import("../../documents/start-quotation");
      if (await forms?.startQuotation(asked)) router.push(adminSectionHref("quote-builder"));
      else toast.error("Another tour quotation is open and not saved. Save or close it first, then try again.");
    } catch (cause) {
      toast.error(reasonOf(cause));
    } finally {
      setBusy(false);
    }
  }
  return <button type="button" disabled={busy} onClick={() => void start()} className="cb-btn">{busy ? <Loader2 className="size-4 animate-spin" /> : <FilePlus2 className="size-4" />} Make quotation</button>;
}
