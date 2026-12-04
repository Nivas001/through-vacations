"use client";
import type { BranchId } from "@/lib/types";

export type OfficeChoice = BranchId | "auto";

/** Single Puducherry head office — no branch picker needed on public forms. */
export function OfficePicker({ value, onChange }: { value: OfficeChoice; onChange: (v: OfficeChoice) => void }) {
  void value;
  void onChange;
  return null;
}
