"use client";

import { Printer } from "lucide-react";
import { Button } from "@/components/ui/button";

export function PrintDocumentButton({ label = "Print / Save PDF" }: { label?: string }) {
  return (
    <Button
      type="button"
      onClick={() => window.print()}
      className="rounded-full bg-[#1e4be6] text-white hover:bg-[#1e4be6]/90 print:hidden"
    >
      <Printer className="mr-1.5 size-4" /> {label}
    </Button>
  );
}
