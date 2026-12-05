"use client";

import { motion, useReducedMotion } from "motion/react";
import { cn } from "@/lib/utils";

/**
 * React Bits Blur Text reveal — animates words from soft blur into sharp focus when scrolled into view,
 * preserving Through Vacations' `*accent*` editorial italic syntax.
 */
export function BlurText({
  text,
  accentClassName,
}: {
  text: string;
  accentClassName?: string;
}) {
  const reduce = useReducedMotion();
  const segments = text.split(/(\*[^*]+\*)/g).filter(Boolean);

  if (reduce) {
    return (
      <>
        {segments.map((part, i) =>
          part.startsWith("*") ? (
            <em key={i} className={cn("marker-highlight", accentClassName)}>
              {part.slice(1, -1)}
            </em>
          ) : (
            part
          ),
        )}
      </>
    );
  }

  let wordIndex = 0;

  return (
    <>
      {segments.map((part, segIdx) => {
        const isAccent = part.startsWith("*");
        const clean = isAccent ? part.slice(1, -1) : part;
        const tokens = clean.split(/(\s+)/);

        return tokens.map((tok, tokIdx) => {
          if (!tok) return null;
          if (/^\s+$/.test(tok)) return <span key={`${segIdx}-${tokIdx}`}>{tok}</span>;

          const idx = wordIndex++;
          const node = (
            <motion.span
              key={`${segIdx}-${tokIdx}`}
              className={cn("inline-block will-change-[transform,opacity,filter]", isAccent && "marker-highlight", isAccent && accentClassName)}
              initial={{ opacity: 0, y: 8, filter: "blur(3px)" }}
              whileInView={{ opacity: 1, y: 0, filter: "blur(0px)" }}
              viewport={{ once: true, amount: "some" }}
              transition={{ duration: isAccent ? 0.65 : 0.34, delay: Math.min(idx * 0.035, 0.24), ease: [0.22, 1, 0.36, 1] }}
            >
              {tok}
            </motion.span>
          );
          return node;
        });
      })}
    </>
  );
}
