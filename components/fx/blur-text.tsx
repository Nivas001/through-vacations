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
            <em key={i} className={cn("accent-word text-brand", accentClassName)}>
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
              className="inline-block will-change-[transform,opacity,filter]"
              initial={{ opacity: 0, y: 10, filter: "blur(7px)" }}
              whileInView={{ opacity: 1, y: 0, filter: "blur(0px)" }}
              viewport={{ once: true, margin: "-40px" }}
              transition={{ duration: 0.48, delay: Math.min(idx * 0.045, 0.36), ease: [0.22, 1, 0.36, 1] }}
            >
              {isAccent ? (
                <em className={cn("accent-word text-brand", accentClassName)}>{tok}</em>
              ) : (
                tok
              )}
            </motion.span>
          );
          return node;
        });
      })}
    </>
  );
}
