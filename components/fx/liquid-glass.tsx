"use client";
import { Fragment, useEffect, useId, useRef, useState, type ComponentProps } from "react";
import { cn } from "@/lib/utils";

/** Paints a displacement map for a rounded rectangle: neutral grey in the middle, pushing the backdrop inward across the bezel. */
function refractionMap(w: number, h: number, radius: number, bezel: number) {
  const sw = Math.ceil(w / 2);
  const sh = Math.ceil(h / 2);
  const canvas = document.createElement("canvas");
  canvas.width = sw;
  canvas.height = sh;
  const ctx = canvas.getContext("2d");
  if (!ctx) return null;
  const img = ctx.createImageData(sw, sh);
  const r = Math.min(radius, w / 2, h / 2);
  for (let y = 0; y < sh; y++) {
    for (let x = 0; x < sw; x++) {
      const px = (x + 0.5) * 2 - w / 2;
      const py = (y + 0.5) * 2 - h / 2;
      const qx = Math.abs(px) - (w / 2 - r);
      const qy = Math.abs(py) - (h / 2 - r);
      const inset = r - (Math.hypot(Math.max(qx, 0), Math.max(qy, 0)) + Math.min(Math.max(qx, qy), 0));
      const t = Math.min(Math.max(inset / bezel, 0), 1);
      const lift = 1 - Math.sqrt(1 - (1 - t) ** 2);
      let nx = qx > qy ? 1 : 0;
      let ny = qx > qy ? 0 : 1;
      if (qx > 0 && qy > 0) {
        const len = Math.hypot(qx, qy);
        nx = qx / len;
        ny = qy / len;
      }
      const i = (y * sw + x) * 4;
      img.data[i] = 128 - Math.sign(px) * nx * lift * 127;
      img.data[i + 1] = 128 - Math.sign(py) * ny * lift * 127;
      img.data[i + 2] = 128;
      img.data[i + 3] = 255;
    }
  }
  ctx.putImageData(img, 0, 0);
  return canvas.toDataURL("image/png");
}

type Refraction = { map: string; w: number; h: number };

/**
 * A sheet of liquid glass. On Chromium with a mouse the backdrop really bends at the rim, with slight colour
 * fringing; everywhere else it falls back to a frosted blur with the same highlights (see .lg in globals.css).
 */
export function LiquidGlass({ radius = 28, bezel = 18, strength = 54, frost = 8, refract = true, className, style, children, onPointerMove, ...props }: ComponentProps<"div"> & { radius?: number; bezel?: number; strength?: number; frost?: number; refract?: boolean }) {
  const ref = useRef<HTMLDivElement>(null);
  const id = `lg${useId().replace(/[^a-zA-Z0-9]/g, "")}`;
  const [refraction, setRefraction] = useState<Refraction | null>(null);

  useEffect(() => {
    const el = ref.current;
    const brands = (navigator as Navigator & { userAgentData?: { brands: { brand: string }[] } }).userAgentData?.brands;
    if (!el || !brands?.some((b) => b.brand === "Chromium")) return;
    if (!window.matchMedia("(pointer: fine) and (prefers-reduced-transparency: no-preference)").matches) return;
    const paint = () => {
      const w = el.offsetWidth;
      const h = el.offsetHeight;
      const map = w && h ? refractionMap(w, h, radius, bezel) : null;
      setRefraction(map ? { map, w, h } : null);
    };
    const observer = new ResizeObserver(paint);
    observer.observe(el);
    return () => observer.disconnect();
  }, [radius, bezel]);

  return (
    <div
      ref={ref}
      className={cn("lg", className)}
      style={{ borderRadius: radius, ...style }}
      onPointerMove={(e) => {
        const box = e.currentTarget.getBoundingClientRect();
        e.currentTarget.style.setProperty("--mx", `${e.clientX - box.left}px`);
        e.currentTarget.style.setProperty("--my", `${e.clientY - box.top}px`);
        onPointerMove?.(e);
      }}
      {...props}
    >
      <span aria-hidden className="lg-lens" style={refraction && refract ? { backdropFilter: `url(#${id})` } : undefined} />
      <span aria-hidden className="lg-rim" />
      {refraction && refract && (
        <svg aria-hidden width="0" height="0" className="absolute">
          <filter id={id} x="0" y="0" width={refraction.w} height={refraction.h} filterUnits="userSpaceOnUse" primitiveUnits="userSpaceOnUse" colorInterpolationFilters="sRGB">
            <feImage href={refraction.map} x="0" y="0" width={refraction.w} height={refraction.h} preserveAspectRatio="none" result="map" />
            {[
              { scale: strength, keep: "1 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 1 0", out: "r" },
              { scale: strength * 1.08, keep: "0 0 0 0 0  0 1 0 0 0  0 0 0 0 0  0 0 0 1 0", out: "g" },
              { scale: strength * 1.16, keep: "0 0 0 0 0  0 0 0 0 0  0 0 1 0 0  0 0 0 1 0", out: "b" },
            ].map((c) => (
              <Fragment key={c.out}>
                <feDisplacementMap in="SourceGraphic" in2="map" scale={c.scale} xChannelSelector="R" yChannelSelector="G" result={`${c.out}d`} />
                <feColorMatrix in={`${c.out}d`} values={c.keep} result={c.out} />
              </Fragment>
            ))}
            <feBlend in="r" in2="g" mode="screen" result="rg" />
            <feBlend in="rg" in2="b" mode="screen" result="bent" />
            {/* Blur and saturation live here: Chromium skips CSS filter functions chained after a url() backdrop. */}
            <feGaussianBlur in="bent" stdDeviation={frost} edgeMode="duplicate" result="soft" />
            <feColorMatrix in="soft" type="saturate" values="1.65" />
          </filter>
        </svg>
      )}
      {children}
    </div>
  );
}
