"use client";

import { useRef, type ReactNode } from "react";
import { cn } from "@/lib/utils";

/**
 * React Bits Holo Ticket + Star Border wrapper:
 * - Orbiting conic Star Border when `hot` is true (e.g. Filling Fast departures).
 * - Subtle 3D tilt + holographic specular sheen following the mouse pointer.
 */
export function HoloTicket({
  children,
  hot = false,
  className,
}: {
  children: ReactNode;
  hot?: boolean;
  className?: string;
}) {
  const cardRef = useRef<HTMLDivElement>(null);

  function onMove(e: React.PointerEvent<HTMLDivElement>) {
    if (e.pointerType !== "mouse") return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const el = cardRef.current;
    if (!el) return;
    const r = el.getBoundingClientRect();
    const x = (e.clientX - r.left) / r.width;
    const y = (e.clientY - r.top) / r.height;
    el.style.setProperty("--gx", `${(x * 100).toFixed(1)}%`);
    el.style.setProperty("--gy", `${(y * 100).toFixed(1)}%`);
    el.style.transform = `perspective(950px) rotateX(${((0.5 - y) * 6).toFixed(2)}deg) rotateY(${((x - 0.5) * 6).toFixed(2)}deg) translateZ(0)`;
  }

  function onLeave() {
    if (cardRef.current) cardRef.current.style.transform = "";
  }

  return (
    <div
      className={cn(
        "rb-star-wrap h-full",
        hot ? "bg-transparent shadow-[0_18px_40px_-22px_rgb(30_75_230/.45)]" : "p-0",
        className,
      )}
      data-hot={hot ? "true" : undefined}
    >
      <div
        ref={cardRef}
        onPointerMove={onMove}
        onPointerLeave={onLeave}
        className="group/holo relative z-10 h-full transition-transform duration-200 ease-out will-change-transform"
      >
        {children}
        <span
          aria-hidden
          className="pointer-events-none absolute inset-0 rounded-[1.5rem] opacity-0 transition-opacity duration-300 group-hover/holo:opacity-100"
          style={{
            background:
              "radial-gradient(280px circle at var(--gx, 50%) var(--gy, 35%), rgb(255 210 63 / 0.22), rgb(111 141 255 / 0.12) 42%, transparent 70%)",
            mixBlendMode: "screen",
          }}
        />
      </div>
    </div>
  );
}
