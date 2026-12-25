import type { Question } from "../../travel/booking/parts";
import type { SavedDocument } from "@/lib/documents/store";
import type { DocumentSettings, TourCosts, TourDetails } from "@/lib/documents/tour";

/** What every step of the form is given. */
export type StepProps = {
  tour: TourDetails;
  costs: TourCosts;
  settings: DocumentSettings;
  set: (change: Partial<TourDetails> | ((tour: TourDetails) => Partial<TourDetails>)) => void;
  setCosts: (change: (costs: TourCosts) => TourCosts) => void;
  costsHidden: boolean;
  doc: SavedDocument<"tour"> | null;
  ask: (question: Question) => void;
};
export const change = <T extends { id: string }>(items: T[], id: string, patch: Partial<T>): T[] => items.map((item) => (item.id === id ? { ...item, ...patch } : item));
export const putBack = <T,>(items: T[], at: number, item: T): T[] => [...items.slice(0, at), item, ...items.slice(at)];
