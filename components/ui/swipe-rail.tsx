"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { cn } from "@/lib/utils";

/**
 * Responsive horizontal snap-scroll rail with prev/next arrows and touch swipe.
 * Use when displaying multiple cards so users can smoothly swipe left-to-right
 * without cards occupying full screen height.
 */
export function SwipeRail({
  children,
  label,
  className,
  trackClassName,
  hint = "Swipe",
  desktopGridClassName,
}: {
  children: React.ReactNode;
  label: string;
  className?: string;
  trackClassName?: string;
  hint?: string;
  /** Optional breakpoint grid classes (e.g. "lg:grid lg:grid-cols-4 lg:overflow-visible") to switch from rail to grid on wide screens. */
  desktopGridClassName?: string;
}) {
  const scrollerRef = useRef<HTMLDivElement>(null);
  const [canPrev, setCanPrev] = useState(false);
  const [canNext, setCanNext] = useState(false);

  const syncScrollState = useCallback(() => {
    const el = scrollerRef.current;
    if (!el) return;
    const maxScroll = el.scrollWidth - el.clientWidth;
    setCanPrev(el.scrollLeft > 8);
    setCanNext(maxScroll > 8 && el.scrollLeft < maxScroll - 8);
  }, []);

  useEffect(() => {
    const el = scrollerRef.current;
    if (!el) return;
    syncScrollState();
    const ro = new ResizeObserver(syncScrollState);
    ro.observe(el);
    return () => ro.disconnect();
  }, [syncScrollState, children]);

  function nudge(direction: -1 | 1) {
    const el = scrollerRef.current;
    if (!el) return;
    const distance = Math.max(240, Math.round(el.clientWidth * 0.78));
    el.scrollBy({ left: direction * distance, behavior: "smooth" });
  }

  const showControls = canPrev || canNext;

  return (
    <div className={cn("relative", className)}>
      {showControls && (
        <div className={cn("mb-2.5 flex items-center justify-end gap-2", desktopGridClassName && "lg:hidden")}>
          {hint && (
            <span className="mr-auto font-mono text-[0.65rem] font-bold tracking-[0.14em] text-muted-foreground uppercase sm:hidden">
              {hint} →
            </span>
          )}
          <button
            type="button"
            onClick={() => nudge(-1)}
            disabled={!canPrev}
            aria-label={`Scroll ${label} left`}
            className="grid size-8 place-items-center rounded-full border bg-card text-foreground shadow-xs transition hover:border-primary/60 hover:bg-secondary disabled:opacity-35 sm:size-9"
          >
            <ChevronLeft className="size-4" />
          </button>
          <button
            type="button"
            onClick={() => nudge(1)}
            disabled={!canNext}
            aria-label={`Scroll ${label} right`}
            className="grid size-8 place-items-center rounded-full border bg-card text-foreground shadow-xs transition hover:border-primary/60 hover:bg-secondary disabled:opacity-35 sm:size-9"
          >
            <ChevronRight className="size-4" />
          </button>
        </div>
      )}

      <div
        ref={scrollerRef}
        onScroll={syncScrollState}
        role="region"
        aria-label={label}
        className={cn(
          "no-scrollbar -mx-4 flex snap-x snap-mandatory gap-3 overflow-x-auto scroll-pl-4 px-4 pb-2 sm:mx-0 sm:gap-4 sm:scroll-pl-0 sm:px-0",
          desktopGridClassName,
          trackClassName,
        )}
      >
        {children}
      </div>
    </div>
  );
}
