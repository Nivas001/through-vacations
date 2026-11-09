"use client";
import { useRef } from "react";
import { motion, useReducedMotion, useScroll, useTransform, type MotionValue } from "motion/react";
import { cn } from "@/lib/utils";

/** Apple-style statement: words start dim and light up one by one as the paragraph scrolls past. *word* marks a blue word. */
export function ScrollWords({ text, eyebrow, className }: { text: string; eyebrow?: string; className?: string }) {
  const ref = useRef<HTMLParagraphElement>(null);
  const reduce = useReducedMotion();
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start 0.85", "end 0.45"] });
  const words = text.split(" ");

  return (
    <section className={cn("mx-auto max-w-5xl px-5 sm:px-6", className)}>
      {eyebrow && <p className="mb-6 text-sm font-semibold tracking-[0.18em] text-brand uppercase">{eyebrow}</p>}
      <p ref={ref} className="font-display text-[2rem] leading-[1.12] font-extrabold tracking-[-0.03em] sm:text-5xl lg:text-[3.6rem]">
        {words.map((w, k) => {
          const accent = w.startsWith("*");
          const word = w.replace(/\*/g, "");
          return (
            <span key={k}>
              {reduce ? (
                <span className={accent ? "text-brand" : undefined}>{word}</span>
              ) : (
                <Word progress={scrollYProgress} range={[k / words.length, (k + 1) / words.length]} accent={accent}>{word}</Word>
              )}
              {k < words.length - 1 && " "}
            </span>
          );
        })}
      </p>
    </section>
  );
}

function Word({ children, progress, range, accent }: { children: string; progress: MotionValue<number>; range: [number, number]; accent: boolean }) {
  const opacity = useTransform(progress, range, [0.16, 1]);
  return <motion.span style={{ opacity }} className={cn("reveal-word", accent && "text-brand")}>{children}</motion.span>;
}
