"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { ArrowUpRight, Moon, Sun } from "lucide-react";

const places = [
  { city: "Pondicherry", zone: "Asia/Kolkata" },
  { city: "Maldives", zone: "Indian/Maldives" },
  { city: "Dubai", zone: "Asia/Dubai" },
  { city: "Bangkok", zone: "Asia/Bangkok" },
  { city: "Bali", zone: "Asia/Makassar" },
];

/** Minutes a zone is ahead of India, from the same instant. */
function offsetFromIndia(zone: string, now: Date) {
  const at = (z: string) => {
    const p = Object.fromEntries(new Intl.DateTimeFormat("en-GB", { timeZone: z, hourCycle: "h23", year: "numeric", month: "numeric", day: "numeric", hour: "numeric", minute: "numeric" }).formatToParts(now).map((x) => [x.type, x.value]));
    return Date.UTC(+p.year, +p.month - 1, +p.day, +p.hour, +p.minute);
  };
  return Math.round((at(zone) - at("Asia/Kolkata")) / 60000);
}

const label = (m: number) => (m === 0 ? "Same as India" : `${m > 0 ? "+" : "−"}${Math.floor(Math.abs(m) / 60)}h${Math.abs(m) % 60 ? ` ${Math.abs(m) % 60}m` : ""} from India`);

/** "Right now in…": live local time at a few places we send people, ticking each minute. */
export function FooterClocks() {
  const [now, setNow] = useState<Date | null>(null);
  useEffect(() => {
    // The time only exists in the browser; the server renders placeholders.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setNow(new Date());
    const id = setInterval(() => setNow(new Date()), 15_000);
    return () => clearInterval(id);
  }, []);

  return (
    <div>
      <div className="flex items-center justify-between gap-4">
        <p className="text-xs font-semibold tracking-[0.2em] text-white/60 uppercase">Right now in</p>
        <Link href="/time-zones" className="group inline-flex items-center gap-1 text-xs font-semibold text-white/70 hover:text-white">
          World clock <ArrowUpRight className="size-3.5 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
        </Link>
      </div>
      <ul className="mt-4 grid grid-cols-2 gap-2.5 sm:grid-cols-3 lg:grid-cols-5">
        {places.map(({ city, zone }) => {
          const hour = now ? +new Intl.DateTimeFormat("en-GB", { timeZone: zone, hour: "numeric", hourCycle: "h23" }).format(now) : 12;
          const day = hour >= 6 && hour < 18;
          const Icon = day ? Sun : Moon;
          return (
            <li key={city} className="ft-tile rounded-2xl px-4 py-3.5">
              <p className="flex items-center justify-between gap-2 text-sm font-semibold">
                {city}
                <Icon aria-label={day ? "Daytime" : "Night"} className={day ? "size-4 text-[#ffd23f]" : "size-4 text-[#9db4ff]"} />
              </p>
              <p className="mt-1.5 font-display text-3xl leading-none font-extrabold tracking-[-0.02em] tabular-nums" suppressHydrationWarning>
                {now ? new Intl.DateTimeFormat("en-IN", { timeZone: zone, hour: "numeric", minute: "2-digit", hour12: true }).format(now).replace(/\s?(am|pm)/i, (m) => ` ${m.trim().toUpperCase()}`) : "--:--"}
              </p>
              <p className="mt-1.5 text-xs text-white/60">{now ? label(offsetFromIndia(zone, now)) : " "}</p>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
