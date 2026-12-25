"use client";

import { Check } from "lucide-react";
import { formatINR } from "@/lib/site";
import { holdEnded, holdEndsAt, paymentSummary } from "@/lib/travel/booking";
import { formatDayTime } from "@/lib/travel/dates";
import { bookingStates, quoteStates, requestStatusLabels, type TravelRequest } from "@/lib/travel/types";
import { cn } from "@/lib/utils";
import { FOCUS, Notice, Pane, type Question } from "./parts";

type Status = TravelRequest["row"]["status"];
const KEEPS_SEATS: Status[] = ["held", "confirmed", "paid", "completed"];

/** What to ask before a status change that is hard to undo or tells the customer something untrue. */
function questionFor(trip: TravelRequest, next: Status, change: () => Promise<unknown>, recordPayment: () => void): Question | null {
  const { paid, total, balance, paidInFull } = paymentSummary(trip);
  const freesSeats = Boolean(trip.departureId) && KEEPS_SEATS.includes(trip.row.status) && !KEEPS_SEATS.includes(next);
  const seats = freesSeats ? "Their seats go back on sale. " : "";
  if (next === "cancelled" || next === "closed") {
    return {
      title: next === "cancelled" ? "Cancel this booking?" : "Close this request?",
      text: `${seats}${trip.hasAccount === false ? "" : `The customer sees “${requestStatusLabels[next]}” in their account. `}No email is sent.${paid > 0 ? ` The ${formatINR(paid)} already recorded stays on the booking.` : ""}`,
      confirm: next === "cancelled" ? "Cancel the booking" : "Close it",
      run: change,
    };
  }
  if (next === "paid" && (!paidInFull || !total)) {
    return {
      title: "Mark as paid?",
      text: total ? `${formatINR(balance ?? 0)} is still to pay in the records. Record that payment and the status changes to Paid by itself. Until then the customer cannot open a paid invoice.` : "This booking has no price yet, so the customer's invoice would have no total. Add the price and record the payment first.",
      confirm: total ? "Record the payment" : "Add the price",
      run: recordPayment,
      other: { label: "Mark as paid anyway", run: change },
    };
  }
  if (freesSeats) return { title: `Change to ${requestStatusLabels[next]}?`, text: `${seats}No email is sent.`, confirm: "Change it", run: change };
  return null;
}

export function StatusCard({ trip, busy, saving, onChange, ask, onRecordPayment }: {
  trip: TravelRequest;
  busy: boolean;
  /** The status being saved right now, if any. */
  saving: string;
  onChange: (next: Status) => Promise<unknown>;
  ask: (question: Question) => void;
  onRecordPayment: () => void;
}) {
  const current = trip.row.status;
  const states: readonly Status[] = trip.kind === "booking" ? bookingStates.filter((s) => s !== "held" || trip.departureId || current === "held") : quoteStates;
  const holdEnd = holdEndsAt(trip);

  function choose(next: Status) {
    if (next === current) return;
    const question = questionFor(trip, next, () => onChange(next), onRecordPayment);
    if (question) ask(question);
    else void onChange(next);
  }

  return (
    <Pane title="Status">
      <p className="mt-1 text-sm text-[var(--cb-muted)]">Saved as soon as you choose{trip.hasAccount === false ? "" : ", and shown in the customer's account"}. No email is sent.</p>
      <div role="group" aria-label="Status" className="mt-3 flex flex-wrap gap-2">
        {states.map((s) => (
          <button
            key={s}
            type="button"
            aria-pressed={s === current}
            disabled={busy}
            onClick={() => choose(s)}
            className={cn("inline-flex h-10 items-center gap-1.5 rounded-full px-4 text-sm font-semibold transition disabled:cursor-default", FOCUS, s === current ? "bg-[var(--cb-pill)] text-[var(--cb-on-pill)]" : "bg-[var(--cb-well)] text-[var(--cb-text)] hover:bg-[var(--cb-line-2)] disabled:opacity-60")}
          >
            {s === current && <Check className="size-4" aria-hidden="true" />}
            {saving === s ? "Saving…" : requestStatusLabels[s]}
          </button>
        ))}
      </div>
      {holdEnd && (holdEnded(trip)
        ? <Notice tone="bad" className="mt-4">The time for these seats ran out on {formatDayTime(holdEnd)}, so others can book them. Choose Confirmed to keep them, if there are enough left.</Notice>
        : <Notice tone="warn" className="mt-4">Seats are blocked until {formatDayTime(holdEnd)}. Confirm the booking before then, or they go back on sale.</Notice>)}
    </Pane>
  );
}
