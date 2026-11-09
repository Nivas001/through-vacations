"use client";
import Link from "next/link";
import { useRef, useState } from "react";
import { motion } from "motion/react";
import { ArrowRight, Check, MessageCircle, Send, Share2, Ticket } from "lucide-react";
import { toast } from "sonner";
import { haptic } from "@/lib/haptics";
import { whatsappLink } from "@/lib/site";
import type { Booking, TripPass } from "@/lib/types";
import { Barcode, TicketFace, ticketMessage } from "./trip-ticket";

const STAGE = "#0b0f22";

/** Step 5: the ticket prints, you drag along the tear line, and the stub comes away. */
export function TicketStep({ b, pass }: { b: Booking; pass: TripPass }) {
  const [p, setP] = useState(0); // 0..100 along the perforation
  const [torn, setTorn] = useState(false);
  const notch = useRef(0);
  const k = p / 100;

  const drag = (v: number) => {
    if (torn || Math.abs(v - p) > 30) return; // the knob must be dragged, not jumped to by tapping the line
    setP(v);
    const n = Math.floor(v / 8);
    if (n !== notch.current) {
      notch.current = n;
      haptic("tick");
    }
    if (v >= 98) {
      setTorn(true);
      haptic("success");
    }
  };
  const letGo = () => { if (!torn) { setP(0); notch.current = 0; } };

  const message = ticketMessage(b, pass);
  const digits = b.lead.phone.replace(/\D/g, "");
  const own = digits.length === 10 ? `91${digits}` : digits;
  const share = async () => {
    try {
      if (navigator.share) await navigator.share({ title: `Trip ticket ${b.reference}`, text: message });
      else { await navigator.clipboard.writeText(message); toast.success("Ticket details copied"); }
    } catch { /* the share sheet was dismissed */ }
  };

  return (
    <div data-sr-skip className="overflow-hidden rounded-[1.75rem] p-4 text-white sm:p-10" style={{ background: STAGE }}>
      <motion.div initial={{ y: -90, opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={{ duration: 0.9, ease: [0.2, 0.7, 0.2, 1] }} className="mx-auto max-w-md">
        <div className="rounded-t-[1.5rem] bg-[#141830]">
          <TicketFace b={b} pass={pass} />
        </div>

        {/* tear line */}
        <div className="relative h-11 bg-[#141830]">
          <span aria-hidden className="absolute top-1/2 -left-3 size-6 -translate-y-1/2 rounded-full" style={{ background: STAGE }} />
          <span aria-hidden className="absolute top-1/2 -right-3 size-6 -translate-y-1/2 rounded-full" style={{ background: STAGE }} />
          <span aria-hidden className="absolute inset-x-5 top-1/2 border-t border-dashed border-white/35" />
          {!torn && (
            <input
              type="range"
              min={0}
              max={100}
              step={1}
              value={p}
              onChange={(e) => drag(Number(e.target.value))}
              onPointerUp={letGo}
              onPointerCancel={letGo}
              aria-label="Drag along the line to tear off your ticket"
              className="tear-range absolute inset-x-3 top-0 w-[calc(100%-1.5rem)]"
            />
          )}
        </div>

        {/* the stub peels from the left as the knob travels, then drops away */}
        <motion.div
          animate={torn ? { y: 420, rotate: -14, opacity: 0 } : { y: k * 10, rotate: -k * 5, opacity: 1 }}
          transition={torn ? { duration: 0.9, ease: [0.5, 0, 0.8, 0.4] } : { duration: 0 }}
          style={{ transformOrigin: "100% 0%" }}
          className="rounded-b-[1.5rem] bg-[#141830] px-5 pt-2 pb-5 sm:px-6"
        >
          <Barcode text={b.reference} />
          <p className="mt-2 text-center font-mono text-sm font-bold tracking-[0.2em]">{b.reference}</p>
        </motion.div>
      </motion.div>

      {!torn ? (
        <div className="mx-auto mt-6 max-w-md text-center">
          <p className="font-display text-2xl font-extrabold">Drag the knob to tear your ticket</p>
          <p className="mt-1 text-sm text-white/65">Left to right, all the way along the dotted line.</p>
        </div>
      ) : (
        <motion.div initial={{ y: 24, opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={{ delay: 0.35, duration: 0.6 }} className="relative z-10 mx-auto -mt-28 max-w-md">
          <p className="flex items-center justify-center gap-2 font-display text-2xl font-extrabold text-sun"><span className="grid size-7 place-items-center rounded-full bg-sun text-[#070b24]"><Check className="size-4" /></span>Your ticket is in My Trips</p>
          <div className="mt-5 grid gap-2.5">
            <Link href={`/my-trip?ticket=${b.reference}`} className="inline-flex h-12 items-center justify-center gap-2 rounded-full bg-white font-bold text-[#070b24] transition hover:bg-sun"><Ticket className="size-4" /> Open my ticket <ArrowRight className="size-4" /></Link>
            <div className="grid grid-cols-2 gap-2.5">
              <a href={`https://wa.me/${own}?text=${encodeURIComponent(message)}`} target="_blank" rel="noreferrer" className="inline-flex h-12 items-center justify-center gap-2 rounded-full border border-white/20 text-sm font-bold transition hover:bg-white/10"><Send className="size-4" /> Send to me</a>
              <button type="button" onClick={share} className="inline-flex h-12 items-center justify-center gap-2 rounded-full border border-white/20 text-sm font-bold transition hover:bg-white/10"><Share2 className="size-4" /> Share</button>
            </div>
            <a href={whatsappLink(`Hi! Here is my trip ticket.\n\n${message}`)} target="_blank" rel="noreferrer" className="inline-flex h-12 items-center justify-center gap-2 rounded-full bg-[#25D366] text-sm font-bold text-white transition hover:brightness-105"><MessageCircle className="size-4" /> Send to our planners on WhatsApp</a>
          </div>
        </motion.div>
      )}
      <p className="mx-auto mt-6 max-w-md text-center text-xs text-white/55">This is your trip request, not an airline ticket. Your planner confirms flights, seats, dates and price before anything is booked.</p>
    </div>
  );
}
