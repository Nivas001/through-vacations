"use client";

import { useEffect, useState } from "react";
import { Clock } from "lucide-react";
import Counter from "@/components/react-bits/counter";
import { Skeleton } from "@/components/ui/skeleton";
import { getDepartureCountdown, type DepartureCountdownParts } from "@/lib/departure-countdown";

export function DepartureCountdown({ startDate }: { startDate: string }) {
  // A new departure starts with a stable loading state, even during client navigation.
  return <Countdown key={startDate} startDate={startDate} />;
}

function Countdown({ startDate }: { startDate: string }) {
  const [remaining, setRemaining] = useState<DepartureCountdownParts | null>(null);

  useEffect(() => {
    const update = () => setRemaining(getDepartureCountdown(startDate, Date.now()));
    update();
    const timer = window.setInterval(update, 1000);
    const onVisible = () => { if (document.visibilityState === "visible") update(); };
    document.addEventListener("visibilitychange", onVisible);
    return () => {
      window.clearInterval(timer);
      document.removeEventListener("visibilitychange", onVisible);
    };
  }, [startDate]);

  const units = [
    ["Days", remaining?.days ?? 0], ["Hours", remaining?.hours ?? 0],
    ["Mins", remaining?.minutes ?? 0], ["Secs", remaining?.seconds ?? 0],
  ] as const;
  const counting = remaining?.state === "counting";
  const label = !remaining ? "Loading departure countdown" : counting
    ? `${remaining.days} days, ${remaining.hours} hours, ${remaining.minutes} minutes, ${remaining.seconds} seconds until departure day (Indian Standard Time)`
    : remaining.state === "today" ? "Today is departure day"
    : remaining.state === "departed" ? "This trip has departed" : "Departure countdown unavailable";

  return (
    <div role="timer" aria-live="off" aria-label={label} className="w-full max-w-sm rounded-2xl border border-white/25 bg-[#08132d]/85 px-4 py-3 text-white shadow-lg backdrop-blur-md sm:w-auto sm:min-w-72 sm:px-5 sm:py-4">
      <p aria-hidden="true" className="mb-3 flex items-center gap-2 text-[0.6rem] font-bold tracking-[0.16em] text-white/75 uppercase sm:text-[0.65rem]">
        <Clock className="size-3.5 text-sun" /> {remaining?.state === "today" ? "Departure day" : remaining?.state === "departed" ? "Journey underway" : "Countdown to departure"}
        <span className="ml-auto text-[0.55rem] text-white/55">IST</span>
      </p>
      {!remaining || counting ? (
        <div aria-hidden="true" className="grid grid-cols-4 gap-2 sm:gap-3">
          {units.map(([unit, value]) => (
            <div key={unit} className="min-w-0 text-center">
              <div className="flex h-10 items-center justify-center font-display font-extrabold tabular-nums sm:h-12">
                {remaining ? <Counter value={value} minDigits={2} locale="en-IN" format={{ useGrouping: false }} direction="down" duration={0.45} bounce={0.1} stagger={0.015} intro={false} motionBlur={false} fade={0.12} fontSize="clamp(1.65rem, 5vw, 2.35rem)" fontWeight={800} /> : <Skeleton className="h-8 w-11 bg-white/15" />}
              </div>
              <span className="mt-1 block text-[0.6rem] font-semibold tracking-wide text-white/65">{unit}</span>
            </div>
          ))}
        </div>
      ) : <p aria-hidden="true" className="flex min-h-[3.75rem] items-center font-display text-2xl font-extrabold">{remaining.state === "today" ? "We leave today!" : remaining.state === "departed" ? "Have a wonderful trip" : "Date to be confirmed"}</p>}
    </div>
  );
}
