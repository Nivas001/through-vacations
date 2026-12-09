"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { AnimatePresence, motion } from "motion/react";
import { ArrowDownRight, ArrowUpRight, Check } from "lucide-react";
import { cn } from "@/lib/utils";
import { CORBEL_PALETTES, useCorbelTheme, type CorbelPaletteId } from "./theme-context";

export const CORBEL_EASE = [0.22, 1, 0.36, 1] as const;

export function RiseTitle({
  title,
  subtitle,
  actions,
  className,
}: {
  title: string;
  subtitle?: string;
  actions?: ReactNode;
  className?: string;
}) {
  return (
    <div className={cn("flex flex-wrap items-end justify-between gap-4", className)}>
      <div className="min-w-0">
        <motion.h1
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, ease: CORBEL_EASE }}
          className="font-display text-2xl font-bold tracking-tight text-[var(--cb-text)] sm:text-3xl"
        >
          {title}
        </motion.h1>
        {subtitle && (
          <motion.p
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.06, ease: CORBEL_EASE }}
            className="mt-1 text-sm text-[var(--cb-muted)]"
          >
            {subtitle}
          </motion.p>
        )}
      </div>
      {actions && (
        <motion.div
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.45, delay: 0.1, ease: CORBEL_EASE }}
          className="flex flex-wrap items-center gap-2"
        >
          {actions}
        </motion.div>
      )}
    </div>
  );
}

export function Land({
  children,
  delay = 0,
  className,
}: {
  children: ReactNode;
  delay?: number;
  className?: string;
}) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 16, scale: 0.99 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      transition={{ duration: 0.52, delay, ease: CORBEL_EASE }}
      className={className}
    >
      {children}
    </motion.div>
  );
}

export function Count({
  value,
  format = (n) => Math.round(n).toLocaleString("en-IN"),
  duration = 750,
  className,
}: {
  value: number;
  format?: (n: number) => string;
  duration?: number;
  className?: string;
}) {
  const [display, setDisplay] = useState(value);
  const fromRef = useRef(0);

  useEffect(() => {
    const startVal = fromRef.current;
    const diff = value - startVal;
    if (diff === 0) return;

    const startTime = performance.now();
    let rafId = 0;

    const tick = (now: number) => {
      const t = Math.min(1, (now - startTime) / duration);
      // easeOutQuart
      const eased = 1 - Math.pow(1 - t, 4);
      const next = startVal + diff * eased;
      setDisplay(next);
      if (t < 1) {
        rafId = requestAnimationFrame(tick);
      } else {
        fromRef.current = value;
        setDisplay(value);
      }
    };

    rafId = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(rafId);
      fromRef.current = value;
    };
  }, [value, duration]);

  return <span className={cn("tabular-nums", className)}>{format(display)}</span>;
}

export function Odometer({ value, className }: { value: number; className?: string }) {
  const chars = Math.max(0, Math.round(value)).toLocaleString("en-IN").split("");
  return (
    <span className={cn("inline-flex items-baseline overflow-hidden tabular-nums leading-none", className)}>
      {chars.map((ch, idx) => (
        <span key={`${idx}-${ch === "," ? "sep" : "d"}`} className="relative inline-block">
          <AnimatePresence mode="popLayout" initial={false}>
            <motion.span
              key={ch}
              initial={{ y: "80%", opacity: 0 }}
              animate={{ y: "0%", opacity: 1 }}
              exit={{ y: "-80%", opacity: 0 }}
              transition={{ duration: 0.35, ease: CORBEL_EASE }}
              className="inline-block"
            >
              {ch}
            </motion.span>
          </AnimatePresence>
        </span>
      ))}
    </span>
  );
}

export function Delta({
  tone = "up",
  children,
  showArrow = false,
  className,
}: {
  tone?: "up" | "down" | "warn" | "neutral";
  children: ReactNode;
  showArrow?: boolean;
  className?: string;
}) {
  return (
    <span
      className={cn(
        "cb-delta",
        tone === "down" && "is-down",
        tone === "warn" && "is-warn",
        tone === "neutral" && "is-neutral",
        className,
      )}
    >
      {showArrow && tone === "up" && <ArrowUpRight className="size-3 shrink-0" />}
      {showArrow && tone === "down" && <ArrowDownRight className="size-3 shrink-0" />}
      {children}
    </span>
  );
}

export function Segmented<T extends string>({
  items,
  value,
  onChange,
  layoutId = "cb-seg",
  size = "sm",
  className,
}: {
  items: { id: T; label: string }[];
  value: T;
  onChange: (next: T) => void;
  layoutId?: string;
  size?: "sm" | "md";
  className?: string;
}) {
  return (
    <div
      role="tablist"
      className={cn(
        "inline-flex items-center rounded-full bg-[var(--cb-well)] p-1",
        className,
      )}
    >
      {items.map((item) => {
        const active = item.id === value;
        return (
          <button
            key={item.id}
            type="button"
            role="tab"
            aria-selected={active}
            onClick={() => onChange(item.id)}
            className={cn(
              "relative z-10 rounded-full font-semibold transition-colors",
              size === "sm" ? "px-3 py-1 text-xs" : "px-3.5 py-1.5 text-[13px]",
              active ? "text-[var(--cb-on-pill)]" : "text-[var(--cb-muted)] hover:text-[var(--cb-text)]",
            )}
          >
            {active && (
              <motion.span
                layoutId={layoutId}
                transition={{ type: "spring", stiffness: 460, damping: 36 }}
                className="absolute inset-0 -z-10 rounded-full bg-[var(--cb-pill)] shadow-sm"
              />
            )}
            {item.label}
          </button>
        );
      })}
    </div>
  );
}

export function StatusDot({
  status,
  label,
  className,
}: {
  status: "success" | "warn" | "danger" | "info" | "neutral";
  label: string;
  className?: string;
}) {
  const dotColor =
    status === "success"
      ? "bg-[var(--cb-up)]"
      : status === "warn"
        ? "bg-[var(--cb-warn)]"
        : status === "danger"
          ? "bg-[var(--cb-down)]"
          : status === "info"
            ? "bg-[var(--cb-primary)]"
            : "bg-[var(--cb-faint)]";

  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full bg-[var(--cb-well)] px-2.5 py-0.5 text-[11px] font-semibold text-[var(--cb-text)]",
        className,
      )}
    >
      <span className={cn("size-1.5 shrink-0 rounded-full", dotColor)} aria-hidden="true" />
      <span>{label}</span>
    </span>
  );
}

export function LivePulsePill({
  value,
  label,
  title,
  onClick,
  className,
}: {
  value: number;
  label: string;
  title?: string;
  onClick?: () => void;
  className?: string;
}) {
  const content = (
    <>
      <span className="cb-ping relative size-[7px] shrink-0 rounded-full bg-current" aria-hidden="true" />
      <Odometer value={value} className="text-[13px] font-bold" />
      <span className="hidden text-xs font-medium md:inline">{label}</span>
    </>
  );

  const sharedClass = cn(
    "inline-flex h-[34px] items-center gap-2 rounded-full bg-[var(--cb-mint)] pl-3 pr-3.5 text-[#14202a] transition hover:brightness-95",
    "[.cb[data-palette=mono][data-theme=dark]_&]:bg-[var(--cb-glass-2)] [.cb[data-palette=mono][data-theme=dark]_&]:text-[var(--cb-text)]",
    "[.cb[data-palette=mono]:not([data-theme=dark])_&]:shadow-[inset_0_0_0_1px_var(--cb-line-2)]",
    className,
  );

  if (onClick) {
    return (
      <button type="button" onClick={onClick} title={title} className={sharedClass}>
        {content}
      </button>
    );
  }
  return (
    <div title={title} className={sharedClass}>
      {content}
    </div>
  );
}

export function PalettePicker({
  onSelect,
  compact = false,
}: {
  onSelect?: (id: CorbelPaletteId) => void;
  compact?: boolean;
}) {
  const { palette, setPalette } = useCorbelTheme();

  return (
    <div className={cn("grid gap-1.5", compact ? "grid-cols-2" : "grid-cols-2 sm:grid-cols-4")}>
      {CORBEL_PALETTES.map((p) => {
        const active = p.id === palette;
        return (
          <button
            key={p.id}
            type="button"
            onClick={() => {
              setPalette(p.id);
              onSelect?.(p.id);
            }}
            className={cn(
              "flex items-center justify-between gap-2 rounded-xl px-2.5 py-2 text-left text-xs font-semibold transition",
              active
                ? "bg-[var(--cb-pill)] text-[var(--cb-on-pill)] shadow-sm"
                : "bg-[var(--cb-well)] text-[var(--cb-text)] hover:bg-[var(--cb-line)]",
            )}
          >
            <span className="flex items-center gap-1.5">
              <span className="flex -space-x-1">
                {p.swatches.map((hex, i) => (
                  <span
                    key={i}
                    className="size-3 rounded-full ring-1 ring-black/15"
                    style={{ backgroundColor: hex }}
                  />
                ))}
              </span>
              <span>{p.label}</span>
            </span>
            {active && <Check className="size-3.5 shrink-0" />}
          </button>
        );
      })}
    </div>
  );
}
