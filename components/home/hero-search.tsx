"use client";
import { useRouter } from "next/navigation";
import { useMemo, useState } from "react";
import { motion, useReducedMotion } from "motion/react";
import { Select as SelectPrimitive } from "@base-ui/react/select";
import { ArrowUpRight, CalendarDays, Check, Compass, Sparkles } from "lucide-react";
import { LiquidGlass } from "@/components/fx/liquid-glass";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectTrigger, SelectValue } from "@/components/ui/select";
import { monthName } from "@/lib/site";

const styles = ["Couples", "Honeymoon", "Family", "Friends", "Beach", "Nature", "City", "Culture"];

type Item = { value: string; label: string };

export function HeroSearch({ destinations }: { destinations: string[] }) {
  const router = useRouter();
  const [dest, setDest] = useState("");
  const [month, setMonth] = useState("");
  const [style, setStyle] = useState("");
  const [hot, setHot] = useState(0);
  const [lit, setLit] = useState(false);

  const destItems = useMemo<Item[]>(() => [{ value: "", label: "I'm open to inspiration" }, ...destinations.map((d) => ({ value: d, label: d }))], [destinations]);
  const monthItems = useMemo<Item[]>(() => [{ value: "", label: "Any month" }, ...Array.from({ length: 12 }, (_, i) => ({ value: String(i + 1), label: monthName(i + 1) }))], []);
  const styleItems = useMemo<Item[]>(() => [{ value: "", label: "Any style" }, ...styles.map((s) => ({ value: s, label: s }))], []);

  function go(e: React.FormEvent) {
    e.preventDefault();
    const p = new URLSearchParams();
    if (dest) p.set("q", dest);
    if (month) p.set("month", month);
    if (style) p.set("style", style);
    router.push(`/packages${p.size ? `?${p}` : ""}`);
  }

  const fields = [
    { icon: <Compass className="size-4" />, label: "Where to?", value: dest, onChange: setDest, items: destItems },
    { icon: <CalendarDays className="size-4" />, label: "When?", value: month, onChange: setMonth, items: monthItems },
    { icon: <Sparkles className="size-4" />, label: "Kind of holiday", value: style, onChange: setStyle, items: styleItems },
  ];

  return (
    <LiquidGlass className="glass-rise">
      <form onSubmit={go} data-lit={lit} onPointerLeave={() => setLit(false)} className="grid grid-cols-2 gap-1.5 p-1.5 sm:grid-cols-3 sm:gap-2 sm:p-2.5 lg:grid-cols-[1.15fr_1fr_1fr_auto]">
        {fields.map((f, k) => (
          <div key={f.label} className={k === 0 ? "col-span-2 sm:col-span-1" : undefined}>
            <Field {...f} hot={hot === k} onHot={() => { setHot(k); setLit(true); }} />
          </div>
        ))}
        <Button type="submit" variant="sun" size="lg" className="glass-go col-span-2 h-11 rounded-[13px] px-6 text-xs font-extrabold sm:col-span-3 sm:h-12 sm:rounded-[18px] sm:text-sm lg:col-span-1 lg:h-auto lg:px-8 lg:text-base lg:font-bold">
          Find trips <ArrowUpRight />
        </Button>
      </form>
    </LiquidGlass>
  );
}

function Field({ icon, label, value, onChange, items, hot, onHot }: { icon: React.ReactNode; label: string; value: string; onChange: (v: string) => void; items: Item[]; hot: boolean; onHot: () => void }) {
  const reduced = useReducedMotion();
  return (
    <Select value={value} onValueChange={(v) => onChange(v ?? "")} items={items} modal={false}>
      <SelectTrigger aria-label={label} onPointerEnter={onHot} onFocus={onHot} className="glass-field group">
        {hot && <motion.span layoutId="hero-lens" aria-hidden className="glass-lens" transition={reduced ? { duration: 0 } : { type: "spring", stiffness: 420, damping: 30, mass: 0.9 }} />}
        <span className="relative grid size-7 shrink-0 place-items-center rounded-full bg-white/15 text-sun ring-1 ring-white/30 transition-transform duration-300 group-hover:scale-110 group-hover:-rotate-6 group-data-[popup-open]:scale-110 sm:size-9">{icon}</span>
        <span className="relative flex min-w-0 flex-1 flex-col gap-0.5 text-left">
          <span className="text-[0.58rem] font-bold tracking-[0.14em] text-white/80 uppercase sm:text-[0.66rem] sm:tracking-[0.16em] sm:text-white/85">{label}</span>
          <SelectValue className="block truncate text-[0.82rem] leading-tight font-semibold text-white sm:text-[0.95rem]" />
        </span>
      </SelectTrigger>
      <SelectContent alignItemWithTrigger={false} align="start" sideOffset={10} data-lenis-prevent className="glass-pop w-auto min-w-(--anchor-width) p-1.5">
        {items.map((it, i) => (
          <SelectPrimitive.Item key={it.value} value={it.value} style={{ ["--i" as string]: Math.min(i, 10) }} className="glass-option flex cursor-pointer items-center justify-between gap-6 rounded-xl px-3 py-2.5 text-sm font-medium text-white outline-none select-none data-[highlighted]:bg-white/18 data-[selected]:font-bold">
            <SelectPrimitive.ItemText>{it.label}</SelectPrimitive.ItemText>
            <SelectPrimitive.ItemIndicator><Check className="size-4 text-sun" /></SelectPrimitive.ItemIndicator>
          </SelectPrimitive.Item>
        ))}
      </SelectContent>
    </Select>
  );
}
