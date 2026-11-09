"use client";
import { useRef } from "react";
import { motion } from "motion/react";
import { ArrowRight, Baby, Minus, Plus, Users } from "lucide-react";
import { haptic } from "@/lib/haptics";
import { cn } from "@/lib/utils";

export type Cabin = "Premium" | "Economy";
const PREMIUM_ROWS = [1, 2, 3, 4];
const ECONOMY_ROWS = Array.from({ length: 12 }, (_, i) => i + 5);
export const cabinOf = (seat: string): Cabin => (parseInt(seat, 10) <= PREMIUM_ROWS.length ? "Premium" : "Economy");

function Seat({ id, on, big, onPick }: { id: string; on: boolean; big?: boolean; onPick: (id: string) => void }) {
  return (
    <button
      type="button"
      onClick={() => onPick(id)}
      aria-pressed={on}
      aria-label={`Seat ${id}, ${cabinOf(id)}`}
      className={cn("group grid shrink-0 place-items-center transition active:scale-90", big ? "size-[3.4rem] sm:size-16" : "size-10 sm:size-11")}
    >
      <svg viewBox="0 0 40 44" className="size-full" aria-hidden>
        <rect x="3" y="14" width="5" height="20" rx="2.5" fill={on ? "#c79a00" : "#4b5270"} />
        <rect x="32" y="14" width="5" height="20" rx="2.5" fill={on ? "#c79a00" : "#4b5270"} />
        <rect x="8" y="2" width="24" height="26" rx="6" fill={on ? "#ffd23f" : "#616a8e"} className={on ? "" : "transition group-hover:fill-[#8089b0]"} />
        <rect x="11" y="9" width="18" height="24" rx="4" fill={on ? "#ffe27d" : "#8d96bc"} className={on ? "" : "transition group-hover:fill-[#aab3d6]"} />
        <rect x="9" y="33" width="22" height="7" rx="3" fill={on ? "#ffd23f" : "#616a8e"} />
      </svg>
    </button>
  );
}

function Counter({ icon, label, value, min, max, onChange }: { icon: React.ReactNode; label: string; value: number; min: number; max: number; onChange: (n: number) => void }) {
  return (
    <div className="flex items-center justify-between gap-3 rounded-2xl bg-white/8 px-3 py-2">
      <span className="flex items-center gap-2 text-sm font-semibold">{icon}{label}</span>
      <span className="flex items-center gap-2">
        <button type="button" aria-label={`Fewer ${label}`} disabled={value <= min} onClick={() => { haptic("tick"); onChange(value - 1); }} className="grid size-9 place-items-center rounded-full bg-white/12 disabled:opacity-30"><Minus className="size-4" /></button>
        <span className="w-5 text-center font-bold tabular-nums">{value}</span>
        <button type="button" aria-label={`More ${label}`} disabled={value >= max} onClick={() => { haptic("tick"); onChange(value + 1); }} className="grid size-9 place-items-center rounded-full bg-white/12 disabled:opacity-30"><Plus className="size-4" /></button>
      </span>
    </div>
  );
}

function Rows({ rows, left, right, big, chosen, onPick }: { rows: number[]; left: string[]; right: string[]; big?: boolean; chosen: string[]; onPick: (id: string) => void }) {
  const width = big ? "w-[3.4rem] sm:w-16" : "w-10 sm:w-11";
  const side = (r: number, letters: string[]) => (
    <div className="flex items-center justify-center gap-1 sm:gap-1.5">
      {letters.map((l) => <Seat key={l} id={`${r}${l}`} big={big} on={chosen.includes(`${r}${l}`)} onPick={onPick} />)}
    </div>
  );
  return (
    <div className="grid gap-1.5">
      <div className="grid grid-cols-[1fr_2rem_1fr] text-center text-[0.65rem] font-bold tracking-widest text-white/45 sm:grid-cols-[1fr_2.75rem_1fr]">
        <span className="flex justify-center gap-1 sm:gap-1.5">{left.map((l) => <span key={l} className={width}>{l}</span>)}</span><span />
        <span className="flex justify-center gap-1 sm:gap-1.5">{right.map((l) => <span key={l} className={width}>{l}</span>)}</span>
      </div>
      {rows.map((r) => (
        <div key={r} className="grid grid-cols-[1fr_2rem_1fr] items-center sm:grid-cols-[1fr_2.75rem_1fr]">
          {side(r, left)}
          <span className="text-center text-[0.65rem] font-bold text-white/40 tabular-nums">{r}</span>
          {side(r, right)}
        </div>
      ))}
    </div>
  );
}

/** Step 2: a top-down cabin. Tap seats in Premium or Economy, one per traveller. */
export function SeatStep({ fromCode, adults, kids, setAdults, setKids, seats, setSeats, onContinue }: {
  fromCode: string;
  adults: number;
  kids: number;
  setAdults: (n: number) => void;
  setKids: (n: number) => void;
  seats: string[];
  setSeats: (s: string[]) => void;
  onContinue: () => void;
}) {
  const need = adults + kids;
  const chosen = seats.slice(-need);
  const premium = useRef<HTMLDivElement>(null);
  const economy = useRef<HTMLDivElement>(null);
  const cabin = chosen[0] ? cabinOf(chosen[0]) : null;

  const pick = (id: string) => {
    haptic("tick");
    if (chosen.includes(id)) return setSeats(chosen.filter((s) => s !== id));
    // One cabin per ticket: moving to the other cabin starts the selection again.
    const same = chosen.filter((s) => cabinOf(s) === cabinOf(id));
    setSeats([...same, id].slice(-need));
  };
  return (
    <div data-sr-skip className="rounded-[1.75rem] bg-[#0b0f22] text-white">
      <div className="p-6 sm:p-10">
        <p className="text-sm font-semibold text-white/60">Step two · boarding from {fromCode}</p>
        <h2 className="mt-1 text-4xl leading-none font-extrabold sm:text-6xl">Pick your seats</h2>
        <div className="mt-6 grid gap-2 sm:grid-cols-2 lg:max-w-2xl">
          <Counter icon={<Users className="size-4" />} label="Adults" value={adults} min={1} max={9} onChange={setAdults} />
          <Counter icon={<Baby className="size-4" />} label="Children" value={kids} min={0} max={6} onChange={setKids} />
        </div>
        <div className="mt-3 flex flex-wrap gap-2">
          <button type="button" onClick={() => premium.current?.scrollIntoView({ behavior: "smooth", block: "start" })} className={cn("h-10 rounded-full border px-5 text-sm font-bold transition", cabin === "Premium" ? "border-sun bg-sun text-[#070b24]" : "border-white/20 hover:bg-white/10")}>Premium</button>
          <button type="button" onClick={() => economy.current?.scrollIntoView({ behavior: "smooth", block: "start" })} className={cn("h-10 rounded-full border px-5 text-sm font-bold transition", cabin === "Economy" ? "border-sun bg-sun text-[#070b24]" : "border-white/20 hover:bg-white/10")}>Economy</button>
        </div>
      </div>

      {/* the aircraft, nose first */}
      <motion.div initial={{ y: 70, opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={{ duration: 0.9, ease: [0.2, 0.7, 0.2, 1] }} className="mx-auto w-full max-w-[34rem] px-2 sm:px-4">
        <svg viewBox="0 0 400 190" className="block w-full" aria-hidden>
          <path d="M1 190C12 92 112 2 200 2s188 90 199 188Z" fill="#151a35" stroke="#343b5e" strokeWidth="2" />
          <path d="M150 62c30-22 70-22 100 0l-14 20c-24-13-48-13-72 0Z" fill="#0b0f22" stroke="#343b5e" strokeWidth="2" />
        </svg>
        <div className="border-x-2 border-[#343b5e] bg-[#151a35] px-1 pb-10 sm:px-3">
          <div ref={premium} className="scroll-mt-28">
            <p className="py-5 text-center text-xs font-bold tracking-[0.3em] text-sun">PREMIUM <span className="text-white/45">· ROWS 1 TO 4</span></p>
            <Rows rows={PREMIUM_ROWS} left={["A", "B"]} right={["C", "D"]} big chosen={chosen} onPick={pick} />
          </div>
          <div className="mt-6 flex items-center justify-between text-[0.65rem] font-bold tracking-widest text-white/40"><span>‹ EXIT</span><span>EXIT ›</span></div>
          <div ref={economy} className="scroll-mt-28">
            <p className="py-5 text-center text-xs font-bold tracking-[0.3em] text-white/80">ECONOMY <span className="text-white/45">· ROWS 5 TO 16</span></p>
            <Rows rows={ECONOMY_ROWS} left={["A", "B", "C"]} right={["D", "E", "F"]} chosen={chosen} onPick={pick} />
          </div>
        </div>
      </motion.div>

      {/* always within reach while scrolling the cabin */}
      <div className="sticky bottom-20 z-10 mx-auto max-w-[34rem] px-3 pt-3 pb-4 lg:bottom-3">
        <div className="flex items-center gap-3 rounded-full border border-white/12 bg-[#1b2040]/95 p-2 pl-5 shadow-2xl backdrop-blur">
          <p className="min-w-0 flex-1 truncate text-sm font-semibold">{chosen.length ? `${cabin} · ${chosen.join(", ")}` : `Choose ${need} seat${need > 1 ? "s" : ""}`}{chosen.length > 0 && chosen.length < need && ` · ${need - chosen.length} more`}</p>
          <button type="button" disabled={chosen.length !== need} onClick={() => { haptic("select"); onContinue(); }} className="inline-flex h-11 shrink-0 items-center gap-2 rounded-full bg-white px-5 text-sm font-bold text-[#070b24] transition hover:bg-sun disabled:opacity-35">Continue <ArrowRight className="size-4" /></button>
        </div>
      </div>
      <p className="px-6 pb-6 text-center text-xs text-white/55">Cabin and seats are your preference. Availability and the final seat numbers depend on the airline and are confirmed by your planner.</p>
    </div>
  );
}
