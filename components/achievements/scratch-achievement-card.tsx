"use client";

import { useEffect, useRef, useState, type PointerEvent } from "react";
import { Sparkles } from "lucide-react";
import type { AchievementCatalogItem } from "@/lib/travel/achievements";
import { AchievementCard } from "./achievement-card";

const WIDTH = 315;
const HEIGHT = 440;

export function ScratchAchievementCard({ card, onReveal }: { card: AchievementCatalogItem; onReveal: () => Promise<void> }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const drawing = useRef(false);
  const last = useRef<{ x: number; y: number } | null>(null);
  const busy = useRef(false);
  const [started, setStarted] = useState(false);
  const [error, setError] = useState(false);

  useEffect(() => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext("2d", { willReadFrequently: true });
    if (!canvas || !ctx) return;
    const foil = ctx.createLinearGradient(0, 0, WIDTH, HEIGHT);
    foil.addColorStop(0, "#edf2f9");
    foil.addColorStop(0.23, "#9baabc");
    foil.addColorStop(0.46, "#e9d8ac");
    foil.addColorStop(0.7, "#aab3c8");
    foil.addColorStop(1, "#f6f8ff");
    ctx.fillStyle = foil;
    ctx.fillRect(0, 0, WIDTH, HEIGHT);
    ctx.fillStyle = "rgba(255,255,255,.13)";
    for (let y = -HEIGHT; y < HEIGHT * 2; y += 16) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(WIDTH, y + WIDTH);
      ctx.lineWidth = 3;
      ctx.strokeStyle = "rgba(255,255,255,.11)";
      ctx.stroke();
    }
  }, []);

  function point(event: PointerEvent<HTMLCanvasElement>) {
    const bounds = event.currentTarget.getBoundingClientRect();
    return { x: (event.clientX - bounds.left) * WIDTH / bounds.width, y: (event.clientY - bounds.top) * HEIGHT / bounds.height };
  }

  function scratch(event: PointerEvent<HTMLCanvasElement>) {
    if (!drawing.current || busy.current) return;
    const ctx = canvasRef.current?.getContext("2d", { willReadFrequently: true });
    if (!ctx) return;
    const next = point(event);
    ctx.globalCompositeOperation = "destination-out";
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    ctx.lineWidth = 40;
    ctx.beginPath();
    ctx.moveTo(last.current?.x ?? next.x, last.current?.y ?? next.y);
    ctx.lineTo(next.x, next.y);
    ctx.stroke();
    last.current = next;
    setStarted(true);
  }

  async function reveal() {
    if (busy.current) return;
    busy.current = true;
    try {
      await onReveal();
    } catch {
      setError(true);
      busy.current = false;
    }
  }

  function finish() {
    if (!drawing.current) return;
    drawing.current = false;
    last.current = null;
    const ctx = canvasRef.current?.getContext("2d", { willReadFrequently: true });
    if (!ctx) return;
    const pixels = ctx.getImageData(0, 0, WIDTH, HEIGHT).data;
    let cleared = 0;
    let sampled = 0;
    for (let i = 3; i < pixels.length; i += 32) {
      sampled++;
      if (pixels[i] < 64) cleared++;
    }
    if (cleared / sampled >= 0.42) void reveal();
  }

  return (
    <div className="relative aspect-[63/88] w-full overflow-hidden rounded-2xl">
      <div aria-hidden="true" inert>
        <AchievementCard card={card} />
      </div>
      <canvas
        ref={canvasRef}
        width={WIDTH}
        height={HEIGHT}
        aria-label="Scratch to reveal your new achievement card"
        className="absolute inset-0 size-full cursor-crosshair touch-none rounded-2xl"
        onPointerDown={(event) => { drawing.current = true; event.currentTarget.setPointerCapture(event.pointerId); scratch(event); }}
        onPointerMove={scratch}
        onPointerUp={finish}
        onPointerCancel={finish}
      />
      {!started && (
        <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center p-5 text-center text-slate-900">
          <span className="rounded-full border border-white/70 bg-white/40 px-3 py-1 font-mono text-[0.6rem] font-bold tracking-[0.18em] uppercase">Through Vacations</span>
          <Sparkles className="mt-6 size-9" aria-hidden="true" />
          <span className="mt-3 font-display text-xl font-extrabold sm:text-2xl">A new achievement</span>
          <span className="mt-2 text-xs font-medium">Scratch to reveal your card</span>
        </div>
      )}
      <button
        type="button"
        onClick={() => void reveal()}
        className="absolute right-3 bottom-3 left-3 z-10 min-h-10 rounded-xl border border-white/70 bg-slate-950/80 px-3 text-xs font-bold text-white shadow-lg transition hover:bg-slate-950 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-slate-950"
      >
        {error ? "Retry reveal" : "Reveal without scratching"}
      </button>
    </div>
  );
}
