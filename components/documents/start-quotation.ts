"use client";

import { blankCosts, blankTour, type DocumentSettings, type TourDetails } from "@/lib/documents/tour";
import { documentsApi } from "./api";
import { handOver, hasUnsavedDraft } from "./editor";
import { tourForm } from "./tour/tour-form";

export type Asked = Partial<Pick<TourDetails, "guest" | "phone" | "email" | "destination" | "adults">> & { /** Kept only when it is a real day, not "March" or "flexible". */ startDate?: string };

/** Fills in a new tour quotation from what someone asked for. It waits on the Tour quotations page. False when another one there is not saved yet. */
export async function startQuotation({ startDate, ...asked }: Asked): Promise<boolean> {
  if (hasUnsavedDraft("tour")) return false;
  const { settings } = await documentsApi<{ settings: DocumentSettings }>("settings");
  const known = Object.fromEntries(Object.entries(asked).filter(([, value]) => value));
  handOver(tourForm, settings, { details: { ...blankTour(settings), ...known, startDate: /^\d{4}-\d{2}-\d{2}$/.test(startDate ?? "") ? startDate! : "" }, costs: blankCosts() }, null);
  return true;
}
