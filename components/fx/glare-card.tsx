"use client";

import { useRef, type ReactNode } from "react";
import { cn } from "@/lib/utils";

/**
 * React Bits Glare Hover + subtle 3D Tilted Card wrapper.
 * Mouse-only; gracefully no-ops on touch devices and prefers-reduced-motion.
 */
export function GlareCard({
  children,
  className,
  tilt = true,
  radiusClass = "rounded-[1.25rem] sm:rounded-[1.4rem]",
}: {
  children: ReactNode;
  className?: string;
  tilt?: boolean;
  radiusClass?: string;
}) {
  const ref = useRef<HTMLDivElement>(null);

  function onMove(e: React.PointerEvent<HTMLDivElement>) {
    if (e.pointerType !== "mouse") return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const el = ref.current;
    if (!el) return;
    const r = el.getBoundingClientRect();
    const x = (e.clientX - r.left) / r.width;
    const y = (e.clientY - r.top) / r.height;
    el.style.setProperty("--gx", `${(x * 100).toFixed(1)}%`);
    el.style.setProperty("--gy", `${(y * 100).toFixed(1)}%`);
    if (tilt) {
      el.style.transform = `perspective(950px) rotateX(${((0.5 - y) * 4.5).toFixed(2)}deg) rotateY(${((x - 0.5) * 4.5).toFixed(2)}deg) translateZ(0)`;
    }
  }

  function onLeave() {
    if (ref.current) ref.current.style.transform = "";
  }

  return (
    <div
      ref={ref}
      onPointerMove={onMove}
      onPointerLeave={onLeave}
      className={cn("group/glare relative h-full transition-transform duration-200 ease-out will-change-transform", className)}
    >
      {children}
      <span
        aria-hidden
        className={cn(
          "pointer-events-none absolute inset-0 opacity-0 transition-opacity duration-300 group-hover/glare:opacity-100",
          radiusClass,
        )}
        style={{
          background:
            "radial-gradient(280px circle at var(--gx, 50%) var(--gy, 30%), rgba(255, 255, 255, 0.22), rgba(255, 210, 63, 0.08) 45%, transparent 72%)",
        }}
      />
    </div>
  );
}
