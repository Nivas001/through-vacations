"use client";
import { useEffect, useRef, useState } from "react";
import createGlobe from "cobe";
import { ArrowRight, MapPin, Plane, X } from "lucide-react";
import { airports, type Airport } from "@/lib/airports";
import { haptic } from "@/lib/haptics";
import { cn } from "@/lib/utils";

const toAngles = ([lat, lng]: [number, number]): [number, number] => [Math.PI - ((lng * Math.PI) / 180 - Math.PI / 2), (lat * Math.PI) / 180];

function Chip({ code, big }: { code: string; big?: boolean }) {
  return (
    <span className={cn("inline-flex items-center gap-1.5 rounded-lg bg-sun font-extrabold text-[#070b24] shadow-[0_8px_20px_-8px_rgb(255_210_63/.8)]", big ? "px-5 py-2.5 text-2xl" : "px-2.5 py-1 text-xs")}>
      <Plane className={big ? "size-5" : "size-3.5"} />{code}
    </span>
  );
}

/** Step 1: the globe spins to whichever airport you tap, then you confirm it as your boarding point. */
export function BoardStep({ value, onConfirm }: { value: Airport | null; onConfirm: (a: Airport) => void }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const box = useRef<HTMLDivElement>(null);
  const target = useRef(toAngles((value ?? airports[0]).location));
  const [focus, setFocus] = useState<Airport>(value ?? airports[0]);
  const [asking, setAsking] = useState<Airport | null>(null);

  useEffect(() => {
    const el = canvas.current;
    const wrap = box.current;
    if (!el || !wrap) return;
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    let size = wrap.offsetWidth;
    let [phi, theta] = target.current;
    let globe: ReturnType<typeof createGlobe>;
    try {
      globe = createGlobe(el, {
        devicePixelRatio: dpr, width: size * dpr, height: size * dpr, phi, theta, scale: 1.55,
        dark: 1, diffuse: 1.5, mapSamples: 22000, mapBrightness: 5, mapBaseBrightness: 0.03,
        baseColor: [0.1, 0.13, 0.3], markerColor: [1, 0.82, 0.25], glowColor: [0.12, 0.18, 0.5],
        markers: airports.map((a) => ({ location: a.location, size: 0.022 })),
      });
    } catch {
      return; // no WebGL: the airport list below still works
    }
    let raf = 0;
    const ro = new ResizeObserver(() => { size = wrap.offsetWidth; globe.update({ width: size * dpr, height: size * dpr }); });
    ro.observe(wrap);
    const tick = () => {
      raf = requestAnimationFrame(tick);
      const [tp, tt] = target.current;
      let d = (tp - phi) % (2 * Math.PI);
      if (d > Math.PI) d -= 2 * Math.PI;
      if (d < -Math.PI) d += 2 * Math.PI;
      phi += d * 0.07;
      theta += (tt - theta) * 0.07;
      globe.update({ phi, theta });
    };
    tick();
    requestAnimationFrame(() => (el.style.opacity = "1"));
    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
      globe.destroy();
    };
  }, []);

  const pick = (a: Airport) => {
    haptic("select");
    setFocus(a);
    target.current = toAngles(a.location);
    setAsking(a);
  };

  return (
    <div data-sr-skip className="relative flex min-h-[38rem] flex-col justify-between overflow-hidden rounded-[1.75rem] bg-[#0b0f22] text-white sm:min-h-[42rem]">
      <div ref={box} aria-hidden className="absolute top-[44%] left-1/2 aspect-square w-[max(100%,44rem)] -translate-x-1/2 -translate-y-1/2">
        <canvas ref={canvas} className="size-full opacity-0 transition-opacity duration-1000" />
      </div>
      <div aria-hidden className="pointer-events-none absolute inset-0 bg-[linear-gradient(180deg,#0b0f22_0%,transparent_28%,transparent_62%,#0b0f22_88%)]" />

      <div className="relative p-6 sm:p-10">
        <p className="text-sm font-semibold text-white/60">Step one</p>
        <h2 className="mt-1 text-4xl leading-none font-extrabold sm:text-6xl">Where do you board?</h2>
      </div>

      {/* the airport the globe is on */}
      <div aria-hidden className="pointer-events-none absolute top-[44%] left-1/2 -translate-x-1/2 -translate-y-1/2">
        <span className="absolute inset-0 m-auto size-24 animate-ping rounded-full bg-sun/20 [animation-duration:2.4s]" />
        <span className="relative"><Chip code={focus.code} big /></span>
      </div>

      <div className="relative pb-6 sm:pb-8">
        <ul className="no-scrollbar flex gap-3 overflow-x-auto px-6 pb-1 sm:px-10" aria-label="Boarding airports">
          {airports.map((a) => (
            <li key={a.code} className="shrink-0">
              <button type="button" onClick={() => pick(a)} aria-pressed={focus.code === a.code} className={cn("flex h-[6.25rem] w-32 flex-col items-center justify-center gap-2 rounded-2xl border px-2 text-center transition", focus.code === a.code ? "border-sun bg-white/12" : "border-white/12 bg-white/6 hover:bg-white/12")}>
                <Chip code={a.code} />
                <span className="w-full truncate text-xs font-semibold text-white/85">{a.city}</span>
              </button>
            </li>
          ))}
        </ul>
      </div>

      {/* confirm, as a small dialog over the stage */}
      {asking && (
        <div className="absolute inset-0 z-10 grid place-items-center bg-[#070b24]/70 p-4 backdrop-blur-[2px]">
          <div role="dialog" aria-modal="true" aria-labelledby="board-confirm" className="fade-up w-full max-w-sm rounded-[1.5rem] border border-white/12 bg-[#141830] p-6 text-center shadow-2xl">
            <div className="flex items-center justify-between text-left">
              <h3 id="board-confirm" className="font-sans text-lg font-bold">Confirm airport</h3>
              <button type="button" aria-label="Close" onClick={() => setAsking(null)} className="grid size-9 place-items-center rounded-full text-white/70 hover:bg-white/10"><X className="size-5" /></button>
            </div>
            <div className="mt-5"><Chip code={asking.code} big /></div>
            <p className="mt-4 font-bold">{asking.name}</p>
            <p className="mt-1 inline-flex items-center gap-1.5 text-sm text-white/65"><MapPin className="size-3.5" />{asking.city}, {asking.state}</p>
            <hr className="my-5 border-white/12" />
            <p className="text-sm text-white/65">Start your journey from this airport?</p>
            <div className="mt-4 grid grid-cols-2 gap-3">
              <button type="button" onClick={() => setAsking(null)} className="h-12 rounded-full border border-white/20 font-bold transition hover:bg-white/10">Cancel</button>
              <button type="button" autoFocus onClick={() => { haptic("select"); onConfirm(asking); }} className="inline-flex h-12 items-center justify-center gap-2 rounded-full bg-white font-bold text-[#070b24] transition hover:bg-sun">Confirm <ArrowRight className="size-4" /></button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
