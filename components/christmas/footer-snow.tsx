"use client";

import { useEffect, useRef } from "react";
import { Sparkles } from "lucide-react";
import { usePublicTheme } from "@/components/layout/public-theme-provider";

type SnowParticle = {
  x: number;
  y: number;
  vx: number;
  vy: number;
  r: number;
  alpha: number;
  phase: number;
  /** Ambient antigravity frost sparks gently float upward against the pouring snow. */
  antigravity: boolean;
  tint: string;
};

/**
 * Antigravity Pouring Snow footer layer + snowy pine trees & twinkling lights.
 * - Continuously pours layered snow across the footer
 * - Ambient antigravity frost-sparks float weightlessly upward
 * - Moving the cursor across the footer creates a gentle antigravity lift & swirl
 * Only renders when the Christmas Snow theme is active.
 */
export function FooterSnowCanvas() {
  const { palette } = usePublicTheme();
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    if (palette !== "christmas") return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const footer = canvas.closest("footer");
    if (!footer) return;

    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    let width = 0;
    let height = 0;
    let dpr = 1;
    let rafId = 0;
    let inView = true;
    const pointer = { x: -9999, y: -9999, active: false };
    const particles: SnowParticle[] = [];

    const resize = () => {
      const rect = footer.getBoundingClientRect();
      width = Math.max(1, rect.width);
      height = Math.max(1, rect.height);
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    const seedParticles = () => {
      particles.length = 0;
      const count = Math.min(110, Math.max(55, Math.floor(width / 13)));
      for (let i = 0; i < count; i++) {
        const antigravity = i % 6 === 0;
        particles.push({
          x: Math.random() * width,
          y: Math.random() * height,
          vx: (Math.random() - 0.5) * 0.35,
          vy: antigravity
            ? -(0.28 + Math.random() * 0.55)
            : 0.65 + Math.random() * 1.45,
          r: antigravity ? 1.2 + Math.random() * 1.8 : 1.1 + Math.random() * 3.1,
          alpha: antigravity ? 0.32 + Math.random() * 0.45 : 0.25 + Math.random() * 0.6,
          phase: Math.random() * Math.PI * 2,
          antigravity,
          tint: antigravity
            ? i % 12 === 0
              ? "#ffd86b"
              : "#93e5ff"
            : i % 4 === 0
              ? "#dbeafe"
              : "#ffffff",
        });
      }
    };

    resize();
    seedParticles();

    const drawFrame = (t: number) => {
      ctx.clearRect(0, 0, width, height);

      for (const p of particles) {
        if (!reducedMotion) {
          p.phase += 0.015;
          const sway = Math.sin(p.phase + t * 0.0004) * (p.antigravity ? 0.32 : 0.45);
          p.x += p.vx + sway;
          p.y += p.vy;

          // Interactive antigravity field around the cursor: lifts and swirls flakes gently
          if (pointer.active) {
            const dx = p.x - pointer.x;
            const dy = p.y - pointer.y;
            const distSq = dx * dx + dy * dy;
            const radius = 135;
            if (distSq < radius * radius && distSq > 1) {
              const dist = Math.sqrt(distSq);
              const force = (1 - dist / radius) * 1.35;
              p.x += (dx / dist) * force * 0.9;
              p.y -= force * 1.45;
            }
          }

          // Wrap around cleanly
          if (p.antigravity) {
            if (p.y < -12) {
              p.y = height + 8;
              p.x = Math.random() * width;
            }
          } else if (p.y > height + 12) {
            p.y = -8;
            p.x = Math.random() * width;
          }
          if (p.x < -12) p.x = width + 10;
          if (p.x > width + 12) p.x = -10;
        }

        ctx.save();
        ctx.globalAlpha = p.alpha;
        ctx.fillStyle = p.tint;
        if (p.antigravity || p.r > 2.6) {
          ctx.shadowBlur = p.antigravity ? 10 : 6;
          ctx.shadowColor = p.tint;
        }
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      if (!reducedMotion && inView) {
        rafId = window.requestAnimationFrame(drawFrame);
      }
    };

    const onPointerMove = (e: PointerEvent) => {
      const rect = footer.getBoundingClientRect();
      pointer.x = e.clientX - rect.left;
      pointer.y = e.clientY - rect.top;
      pointer.active = true;
    };
    const onPointerLeave = () => {
      pointer.active = false;
    };

    const ro = new ResizeObserver(() => {
      resize();
      if (particles.length === 0) seedParticles();
      if (reducedMotion) drawFrame(0);
    });
    ro.observe(footer);

    const io = new IntersectionObserver(
      (entries) => {
        inView = entries[0]?.isIntersecting ?? true;
        if (inView && !reducedMotion) {
          window.cancelAnimationFrame(rafId);
          rafId = window.requestAnimationFrame(drawFrame);
        }
      },
      { threshold: 0.02 },
    );
    io.observe(footer);

    footer.addEventListener("pointermove", onPointerMove, { passive: true });
    footer.addEventListener("pointerleave", onPointerLeave);

    if (reducedMotion) {
      drawFrame(0);
    } else {
      rafId = window.requestAnimationFrame(drawFrame);
    }

    return () => {
      window.cancelAnimationFrame(rafId);
      ro.disconnect();
      io.disconnect();
      footer.removeEventListener("pointermove", onPointerMove);
      footer.removeEventListener("pointerleave", onPointerLeave);
    };
  }, [palette]);

  if (palette !== "christmas") return null;

  return (
    <div aria-hidden="true" className="pointer-events-none absolute inset-0 z-0 overflow-hidden">
      {/* Antigravity pouring snow canvas */}
      <canvas ref={canvasRef} className="h-full w-full" />

      {/* Subtle snowy hills & twinkling Christmas tree silhouettes at the footer base */}
      <svg
        viewBox="0 0 1200 130"
        preserveAspectRatio="none"
        className="absolute inset-x-0 bottom-0 h-20 w-full opacity-90 sm:h-24"
      >
        <defs>
          <linearGradient id="xmas-ft-drift" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#e0f2fe" stopOpacity="0.22" />
            <stop offset="100%" stopColor="#ffffff" stopOpacity="0.06" />
          </linearGradient>
        </defs>
        {/* Soft snow drifts */}
        <path
          d="M0 112 Q180 86 380 108 T780 104 T1200 96 V130 H0 Z"
          fill="url(#xmas-ft-drift)"
        />
        <path
          d="M0 120 Q240 100 520 118 T980 112 T1200 118 V130 H0 Z"
          fill="#ffffff"
          fillOpacity="0.1"
        />

        {/* Left Christmas tree with twinkling ornaments */}
        <g transform="translate(56 26)">
          <path d="M26 0 L39 24 H32 L44 48 H36 L50 76 H2 L16 48 H8 L20 24 H13 Z" fill="#0d4a34" fillOpacity="0.82" />
          <path d="M26 0 L34 15 H18 Z" fill="#e0f2fe" fillOpacity="0.32" />
          <rect x="22" y="76" width="8" height="10" rx="1.5" fill="#4b2e19" fillOpacity="0.7" />
          <path d="M26 -6 L27.6 -1.4 L32.2 0 L27.6 1.4 L26 6 L24.4 1.4 L19.8 0 L24.4 -1.4 Z" fill="#ffd86b" className="xmas-twinkle" />
          <circle cx="21" cy="28" r="2.2" fill="#ff5464" className="xmas-bulb-a" />
          <circle cx="32" cy="38" r="2.2" fill="#ffd86b" className="xmas-bulb-b" />
          <circle cx="18" cy="54" r="2.2" fill="#7dd3fc" className="xmas-bulb-c" />
          <circle cx="35" cy="60" r="2.2" fill="#34d399" className="xmas-bulb-a" />
        </g>

        {/* Right Christmas trees duo */}
        <g transform="translate(1078 22)">
          <path d="M28 0 L42 26 H34 L48 52 H39 L54 82 H2 L17 52 H8 L22 26 H14 Z" fill="#0d4a34" fillOpacity="0.82" />
          <path d="M28 0 L37 16 H19 Z" fill="#e0f2fe" fillOpacity="0.32" />
          <rect x="24" y="82" width="8" height="10" rx="1.5" fill="#4b2e19" fillOpacity="0.7" />
          <path d="M28 -6 L29.6 -1.4 L34.2 0 L29.6 1.4 L28 6 L26.4 1.4 L21.8 0 L26.4 -1.4 Z" fill="#ffd86b" className="xmas-twinkle-slow" />
          <circle cx="22" cy="30" r="2.2" fill="#ffd86b" className="xmas-bulb-b" />
          <circle cx="34" cy="44" r="2.2" fill="#ff5464" className="xmas-bulb-c" />
          <circle cx="20" cy="62" r="2.2" fill="#7dd3fc" className="xmas-bulb-a" />
          <circle cx="37" cy="68" r="2.2" fill="#ffd86b" className="xmas-bulb-b" />
        </g>
        <g transform="translate(1134 46) scale(0.72)">
          <path d="M26 0 L40 28 H32 L46 58 H6 L20 28 H12 Z" fill="#0b3c2a" fillOpacity="0.78" />
          <circle cx="24" cy="32" r="2.4" fill="#7dd3fc" className="xmas-bulb-c" />
          <circle cx="32" cy="46" r="2.4" fill="#ffd86b" className="xmas-bulb-a" />
        </g>
      </svg>
    </div>
  );
}

/** Small, subtle Winter '26 holiday & pop-culture theme acknowledgment in the footer. */
export function FooterWinterNote() {
  const { palette } = usePublicTheme();
  if (palette !== "christmas") return null;

  return (
    <div className="mt-3 flex flex-wrap items-center gap-1.5 border-t border-white/10 pt-3 text-[0.68rem] leading-relaxed text-sky-100/65">
      <Sparkles className="size-3 shrink-0 text-amber-300" />
      <span>
        <strong className="font-semibold text-sky-100/90">Winter &apos;26 · Christmas &amp; New Year Edition</strong>
        {" — "}snowy escapes &amp; starry nights while the world counts down to New Year &apos;27, GTA VI, Doomsday, Dune &amp; Hush Hush Hush.
      </span>
    </div>
  );
}
