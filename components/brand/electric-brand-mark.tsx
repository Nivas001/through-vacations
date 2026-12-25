"use client";

import dynamic from "next/dynamic";
import { useEffect, useRef, useState } from "react";
import { cn } from "@/lib/utils";
import { webGL2Available } from "@/lib/webgl";

const ElectricLogo = dynamic(() => import("./electric-logo"), { ssr: false });

/** A decorative brand accent for roomy desktop sections only. */
export function ElectricBrandMark({ className }: { className?: string }) {
  const container = useRef<HTMLDivElement>(null);
  const [active, setActive] = useState(false);

  useEffect(() => {
    const node = container.current;
    if (!node || !webGL2Available()) return;

    const desktop = window.matchMedia("(min-width: 1024px)");
    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
    let visible = false;
    const update = () => setActive(desktop.matches && !reducedMotion.matches && visible);
    const observer = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      update();
    }, { rootMargin: "120px" });

    observer.observe(node);
    desktop.addEventListener("change", update);
    reducedMotion.addEventListener("change", update);
    return () => {
      observer.disconnect();
      desktop.removeEventListener("change", update);
      reducedMotion.removeEventListener("change", update);
    };
  }, []);

  return (
    <div ref={container} aria-hidden="true" className={cn("pointer-events-none hidden shrink-0 lg:block", className)}>
      {active && (
        <ElectricLogo
          src="/media/logo.jpg"
          color="#f5f9ff"
          glowColor="#79a9ff"
          scale={0.72}
          intensity={0.7}
          glow={0.4}
          thickness={1.2}
          strands={2}
          bend={0.35}
          crackle={0.55}
          arcs={0.2}
          flicker={0.12}
          fill={0.08}
          speed={0.7}
          interactive={false}
        />
      )}
    </div>
  );
}
