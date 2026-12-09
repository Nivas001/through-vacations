"use client";

import { useState } from "react";
import { Sparkles, X } from "lucide-react";
import { usePublicTheme } from "@/components/layout/public-theme-provider";

const FLAKES = Array.from({ length: 26 }, (_, i) => {
  const left = ((i * 37 + 7) % 98) + 1;
  const size = i % 5 === 0 ? 7 : i % 3 === 0 ? 5 : 3.5;
  const dur = 11 + ((i * 7) % 12);
  const delay = -((i * 19) % 18);
  const dx = (i % 2 === 0 ? 1 : -1) * (14 + ((i * 11) % 28));
  const opacity = i % 4 === 0 ? 0.62 : 0.38;
  return { id: i, left, size, dur, delay, dx, opacity, crystal: i % 5 === 0 };
});

const BULB_COLORS = ["#ffd86b", "#ff5464", "#34d399", "#7dd3fc", "#fbbf24"];
const LIGHTS = Array.from({ length: 21 }, (_, i) => ({
  x: 30 + i * 57,
  y: 12 + Math.sin((i / 20) * Math.PI * 4) * 5 + (i % 2 === 0 ? 3 : 0),
  color: BULB_COLORS[i % BULB_COLORS.length],
  cls: i % 3 === 0 ? "xmas-bulb-a" : i % 3 === 1 ? "xmas-bulb-b" : "xmas-bulb-c",
}));

const CORNER_STARS = [
  { left: "4%", top: "9%", s: 12, slow: false },
  { left: "11%", top: "16%", s: 8, slow: true },
  { left: "89%", top: "11%", s: 13, slow: false },
  { left: "95%", top: "18%", s: 9, slow: true },
  { left: "22%", top: "7%", s: 7, slow: true },
  { left: "77%", top: "8%", s: 8, slow: false },
];

/**
 * Subtle site-wide Christmas & Winter Snow atmosphere:
 * - Delicate festive string lights along the top edge
 * - Soft drifting snowfall & twinkling stars
 * - Dismissible subtle Christmas event badge
 * Only mounts when the active public palette is "christmas".
 */
export function ChristmasAtmosphere() {
  const { palette, config } = usePublicTheme();
  const [badgeDismissed, setBadgeDismissed] = useState(false);

  if (palette !== "christmas") return null;

  const eventLabel = config.eventLabel?.trim() || "Winter & Christmas Edition";

  return (
    <>
      {/* Subtle festive string lights across the top edge */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-x-0 top-0 z-30 h-8 overflow-hidden print:hidden"
      >
        <svg
          viewBox="0 0 1200 32"
          preserveAspectRatio="none"
          className="h-full w-full opacity-80"
        >
          <path
            d="M0 4 Q150 20 300 6 T600 6 T900 6 T1200 4"
            fill="none"
            stroke="currentColor"
            className="text-emerald-900/30 dark:text-sky-200/25"
            strokeWidth="1.2"
          />
          {LIGHTS.map((b, idx) => (
            <g key={idx} className={b.cls} style={{ color: b.color }}>
              <line
                x1={b.x}
                y1={Math.max(4, b.y - 6)}
                x2={b.x}
                y2={b.y - 1}
                stroke="currentColor"
                strokeOpacity="0.45"
                strokeWidth="1"
              />
              <circle cx={b.x} cy={b.y + 1.5} r="2.9" fill="currentColor" />
              <circle cx={b.x} cy={b.y + 1.5} r="6.5" fill="currentColor" opacity="0.18" />
            </g>
          ))}
        </svg>
      </div>

      {/* Gentle ambient snowfall & twinkling corner stars */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 z-20 overflow-hidden print:hidden"
      >
        {CORNER_STARS.map((st, idx) => (
          <svg
            key={idx}
            viewBox="0 0 24 24"
            width={st.s}
            height={st.s}
            style={{ left: st.left, top: st.top }}
            className={`absolute text-amber-300/75 dark:text-amber-200/80 ${st.slow ? "xmas-twinkle-slow" : "xmas-twinkle"}`}
          >
            <path
              d="M12 1 Q13.5 10.5 23 12 Q13.5 13.5 12 23 Q10.5 13.5 1 12 Q10.5 10.5 12 1 Z"
              fill="currentColor"
            />
          </svg>
        ))}

        {FLAKES.map((f) => (
          <span
            key={f.id}
            className="xmas-flake absolute top-0 rounded-full"
            style={
              {
                left: `${f.left}%`,
                width: `${f.size}px`,
                height: `${f.size}px`,
                "--sf-dur": `${f.dur}s`,
                "--sf-delay": `${f.delay}s`,
                "--sf-dx": `${f.dx}px`,
                "--sf-o": f.opacity,
                background: f.crystal
                  ? "radial-gradient(circle, rgba(255,255,255,0.95) 0%, rgba(186,230,253,0.65) 55%, transparent 100%)"
                  : "radial-gradient(circle, rgba(255,255,255,0.9) 0%, rgba(224,242,254,0.45) 70%, transparent 100%)",
                boxShadow: f.crystal
                  ? "0 0 8px rgba(186, 230, 253, 0.7)"
                  : "0 0 4px rgba(255, 255, 255, 0.5)",
              } as React.CSSProperties
            }
          />
        ))}
      </div>

      {/* Subtle Christmas event badge (desktop bottom-left, dismissible) */}
      {!badgeDismissed && (
        <div className="fixed bottom-5 left-5 z-30 hidden items-center gap-2 rounded-full border border-emerald-500/25 bg-card/85 px-3 py-1.5 text-xs shadow-lg backdrop-blur-md lg:inline-flex print:hidden dark:border-emerald-300/20 dark:bg-[#0a182b]/85">
          <svg viewBox="0 0 24 24" className="size-4 shrink-0" aria-hidden="true">
            <path d="M12 2 L13.4 4.8 L16.2 5.2 L14.1 7.1 L14.6 9.8 L12 8.4 L9.4 9.8 L9.9 7.1 L7.8 5.2 L10.6 4.8 Z" fill="#f5b82e" />
            <path d="M12 7 L17 13.5 H14.5 L18.5 19 H5.5 L9.5 13.5 H7 Z" fill="#0e6b46" />
            <rect x="10.8" y="19" width="2.4" height="3" rx="0.6" fill="#7c4a21" />
            <circle cx="10.5" cy="14" r="1" fill="#ff5464" />
            <circle cx="13.8" cy="16.5" r="1" fill="#ffd86b" />
            <circle cx="9.2" cy="17.2" r="0.9" fill="#7dd3fc" />
          </svg>
          <span className="font-semibold tracking-tight text-foreground/90">
            {eventLabel}
          </span>
          <Sparkles className="size-3 text-amber-500" />
          <button
            type="button"
            onClick={() => setBadgeDismissed(true)}
            aria-label="Dismiss festive badge"
            className="ml-0.5 rounded-full p-0.5 text-muted-foreground transition hover:bg-muted hover:text-foreground"
          >
            <X className="size-3" />
          </button>
        </div>
      )}
    </>
  );
}
