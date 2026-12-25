import { Lock } from "lucide-react";
import { Notice } from "../travel/booking/parts";

/** Shown in place of the costs, so nobody thinks they are missing. */
export function CostsHiddenNote({ belowCost }: { belowCost?: boolean }) {
  return (
    <>
      <Notice tone="plain" className="flex items-start gap-2.5"><Lock className="mt-0.5 size-4 shrink-0" /> <span>Type what the customer pays. What it costs the company is hidden from you, and stays as it was when you save.</span></Notice>
      {belowCost && <Notice tone="bad"><span role="alert">The saved price is lower than what this costs the company. Check with an owner before you send it.</span></Notice>}
    </>
  );
}
