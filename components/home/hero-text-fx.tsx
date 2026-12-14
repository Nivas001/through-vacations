"use client";

import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { useHydrated } from "@/lib/data/store";
import { cn } from "@/lib/utils";

const LOWER_GLYPHS = "abcdefghjkmnpqrstuvwxyz";
const UPPER_GLYPHS = "ABCDEFGHJKLMNPQRSTUVWXYZ";
const CIPHER_GLYPHS = "ABCDEFGHJKLMNPQRSTUVWXYZ0123456789";

/**
 * ReactBits-inspired Glyph Lottery:
 * Preserves exact native kerning of `word` via an invisible sizer span while each
 * character spins through a vertical slot-machine reel and locks in with spring bounce.
 */
export function GlyphLottery({
  word,
  className,
}: {
  word: string;
  className?: string;
}) {
  const reduce = useReducedMotion();
  const chars = Array.from(word);

  if (useHydrated() && reduce) {
    return (
      <span
        className={cn(
          "bg-gradient-to-r from-[#1e4be6] via-[#2b62ff] to-[#1e4be6] bg-clip-text text-transparent dark:from-[#5c84ff] dark:via-[#85a5ff] dark:to-[#5c84ff]",
          className,
        )}
      >
        {word}
      </span>
    );
  }

  return (
    <span className={cn("inline-flex items-baseline overflow-hidden py-[0.05em]", className)} aria-label={word}>
      <AnimatePresence mode="popLayout" initial={true}>
        <motion.span
          key={word}
          className="inline-flex items-baseline"
          initial={{ opacity: 1 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0, y: "-40%", filter: "blur(3px)", transition: { duration: 0.2, ease: "easeIn" } }}
        >
          {chars.map((char, idx) => {
            const pool = char === char.toUpperCase() && char !== char.toLowerCase() ? UPPER_GLYPHS : LOWER_GLYPHS;
            const seed = char.charCodeAt(0) * 31 + idx * 17;
            const g1 = pool[(seed + 3) % pool.length];
            const g2 = pool[(seed + 11) % pool.length];
            const g3 = pool[(seed + 19) % pool.length];
            const reel = [g1, g2, g3, char];

            return (
              <span
                key={`${word}-${idx}`}
                aria-hidden="true"
                className="relative inline-block h-[1em] overflow-hidden align-bottom leading-[0.94]"
              >
                {/* Invisible native-width sizer preserves tight Barlow Condensed kerning */}
                <span className="invisible block leading-[0.94]">{char === " " ? "\u00A0" : char}</span>

                <motion.span
                  initial={{ y: "0%", filter: "blur(2.5px)", opacity: 0.6 }}
                  animate={{ y: "-75%", filter: "blur(0px)", opacity: 1 }}
                  transition={{
                    y: {
                      type: "spring",
                      stiffness: 190,
                      damping: 20,
                      mass: 0.8,
                      delay: idx * 0.028,
                    },
                    filter: { duration: 0.3, delay: idx * 0.028 + 0.06 },
                    opacity: { duration: 0.2, delay: idx * 0.028 },
                  }}
                  className="absolute inset-x-0 top-0 inline-flex flex-col items-center"
                >
                  {reel.map((glyph, rIdx) => (
                    <span
                      key={rIdx}
                      className="block h-[1em] bg-gradient-to-r from-[#1e4be6] via-[#2b62ff] to-[#1e4be6] bg-clip-text leading-[0.94] text-transparent dark:from-[#5c84ff] dark:via-[#85a5ff] dark:to-[#5c84ff]"
                    >
                      {glyph === " " ? "\u00A0" : glyph}
                    </span>
                  ))}
                </motion.span>
              </span>
            );
          })}
        </motion.span>
      </AnimatePresence>
    </span>
  );
}

/**
 * ReactBits-inspired Cipher Reveal:
 * Decodes short monospace route codes & destination titles sequentially through
 * crisp aviation/travel glyphs whenever `text` updates.
 */
export function CipherReveal({
  text,
  durationMs = 320,
  className,
}: {
  text: string;
  durationMs?: number;
  className?: string;
}) {
  const reduce = useReducedMotion();
  const [display, setDisplay] = useState(text);
  const rafRef = useRef<number | null>(null);

  useEffect(() => {
    if (reduce) return;

    const start = performance.now();
    const chars = Array.from(text);
    const len = chars.length;

    const tick = (now: number) => {
      const elapsed = Math.max(0, now - start);
      const progress = Math.min(1, elapsed / durationMs);
      const locked = Math.floor(progress * len);

      let out = "";
      for (let i = 0; i < len; i++) {
        const ch = chars[i];
        if (i < locked || ch === " " || ch === "·" || ch === "₹" || ch === ",") {
          out += ch;
        } else {
          const rawIdx = Math.floor(elapsed * 0.06 + i * 7);
          const idx = ((rawIdx % CIPHER_GLYPHS.length) + CIPHER_GLYPHS.length) % CIPHER_GLYPHS.length;
          out += CIPHER_GLYPHS[idx];
        }
      }
      setDisplay(out);

      if (progress < 1) {
        rafRef.current = requestAnimationFrame(tick);
      } else {
        setDisplay(text);
      }
    };

    rafRef.current = requestAnimationFrame(tick);
    return () => {
      if (rafRef.current !== null) cancelAnimationFrame(rafRef.current);
    };
  }, [text, durationMs, reduce]);

  return <span className={className}>{reduce ? text : display}</span>;
}
