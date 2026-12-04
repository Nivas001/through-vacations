import { Plane } from "lucide-react";
import type { Booking, TripPass } from "@/lib/types";
import { cn } from "@/lib/utils";

const statusLabel: Record<Booking["status"], string> = { held: "Seats blocked", new: "Requested", contacted: "In planning", confirmed: "Confirmed", paid: "Paid", completed: "Completed", cancelled: "Cancelled" };

/** A barcode-style pattern drawn from the reference. Decorative: nothing scans it, the reference is printed under it. */
export function Barcode({ text, className }: { text: string; className?: string }) {
  let seed = 7;
  for (const c of text) seed = (seed * 31 + c.charCodeAt(0)) % 9973;
  const bars: { x: number; w: number }[] = [];
  let x = 0;
  while (x < 300) {
    seed = (seed * 137 + 41) % 9973;
    const w = 2 + (seed % 5);
    bars.push({ x, w });
    x += w + 2 + ((seed >> 3) % 4);
  }
  return (
    <svg viewBox="0 0 300 60" preserveAspectRatio="none" className={cn("block h-16 w-full", className)} aria-hidden>
      {bars.map((b) => <rect key={b.x} x={b.x} y={0} width={b.w} height={60} fill="currentColor" />)}
    </svg>
  );
}

const Field = ({ k, v, end }: { k: string; v: string; end?: boolean }) => (
  <div className={cn("min-w-0", end && "text-right")}>
    <dt className="text-[0.68rem] text-white/50">{k}</dt>
    <dd className="truncate text-sm font-bold">{v}</dd>
  </div>
);

export const ticketDate = (iso: string) => new Date(iso).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" });

/** The top of the ticket: route and details. The tear line and stub are added by whoever shows it. */
export function TicketFace({ b, pass }: { b: Booking; pass: TripPass }) {
  const people = `${b.adults} adult${b.adults > 1 ? "s" : ""}${b.children ? `, ${b.children} child${b.children > 1 ? "ren" : ""}` : ""}`;
  return (
    <div className="p-5 sm:p-6">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-[0.68rem] font-bold tracking-[0.2em] text-white/60">TRIP TICKET</p>
          <p className="mt-0.5 truncate text-sm font-semibold text-white/85">{b.packageTitle}</p>
        </div>
        <span className={cn("shrink-0 rounded-full border px-3 py-1 text-xs font-bold", b.status === "cancelled" ? "border-rose-400/40 text-rose-300" : "border-emerald-400/40 text-emerald-300")}>{statusLabel[b.status]}</span>
      </div>
      <div className="mt-5 flex items-center justify-between gap-3">
        <div className="min-w-0"><p className="font-display text-4xl leading-none font-extrabold sm:text-5xl">{pass.fromCode}</p><p className="mt-1 truncate text-xs text-white/60">{pass.fromCity}</p></div>
        <div className="flex min-w-0 flex-1 items-center gap-1.5 text-white/60" aria-hidden>
          <span className="flex-1 border-t border-dashed border-white/35" /><Plane className="size-4 shrink-0 fill-current text-white" /><span className="flex-1 border-t border-dashed border-white/35" />
        </div>
        <div className="min-w-0 text-right"><p className="font-display text-4xl leading-none font-extrabold sm:text-5xl">{pass.toCode}</p><p className="mt-1 truncate text-xs text-white/60">{pass.toCity}</p></div>
      </div>
      <hr className="my-5 border-white/12" />
      <dl className="grid grid-cols-3 gap-x-3 gap-y-4">
        <Field k="Cabin" v={pass.cabin} />
        <Field k="Seats" v={pass.seats.join(", ")} />
        <Field k="Date" v={ticketDate(b.startDate)} end />
        <Field k="Travellers" v={people} />
        <Field k="Trip" v={`${pass.days} days`} />
        <Field k="Distance" v={pass.distanceKm ? `≈ ${pass.distanceKm.toLocaleString("en-IN")} km` : "On request"} end />
      </dl>
    </div>
  );
}

/** The whole ticket as a card, stub attached. `notch` matches whatever is behind it. */
export function TripTicket({ b, pass, notch = "var(--background)", className }: { b: Booking; pass: TripPass; notch?: string; className?: string }) {
  return (
    <div className={cn("overflow-hidden rounded-[1.5rem] bg-[#141830] text-white shadow-[0_24px_50px_-24px_rgb(7_11_36/.7)]", className)}>
      <TicketFace b={b} pass={pass} />
      <div className="relative h-5" aria-hidden>
        <span className="absolute top-1/2 -left-3 size-6 -translate-y-1/2 rounded-full" style={{ background: notch }} />
        <span className="absolute top-1/2 -right-3 size-6 -translate-y-1/2 rounded-full" style={{ background: notch }} />
        <span className="absolute inset-x-5 top-1/2 border-t border-dashed border-white/30" />
      </div>
      <div className="px-5 pt-2 pb-5 sm:px-6">
        <Barcode text={b.reference} />
        <p className="mt-2 text-center font-mono text-sm font-bold tracking-[0.2em]">{b.reference}</p>
      </div>
    </div>
  );
}

/** Ticket details as text, for WhatsApp and the share sheet. */
export function ticketMessage(b: Booking, pass: TripPass) {
  return [
    `Through Vacations trip ticket ${b.reference}`,
    b.packageTitle,
    `${pass.fromCode} (${pass.fromCity}) to ${pass.toCode} (${pass.toCity}), ${ticketDate(b.startDate)}`,
    `${pass.cabin}, seats ${pass.seats.join(", ")} (preference)`,
    `${b.adults + b.children} traveller${b.adults + b.children > 1 ? "s" : ""}, ${pass.days} days`,
    "Status: requested. A planner will confirm flights, seats and price.",
  ].join("\n");
}
