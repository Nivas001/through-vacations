"use client";

import { useEffect, useId, useRef, useState } from "react";
import { Check, ChevronDown } from "lucide-react";
import { cn } from "@/lib/utils";

/**
 * OpenDesigner-calibrated form primitives for the Creator Studio Dark surface.
 * Enforces: WCAG AA contrast (>= 4.5:1), >= 44px tap targets, visible focus rings,
 * and explicit semantic cursors (cursor-text, cursor-pointer, cursor-not-allowed).
 */

export function StudioField({
  label,
  htmlFor,
  required,
  hint,
  error,
  children,
  className,
}: {
  label: string;
  htmlFor?: string;
  required?: boolean;
  hint?: string;
  error?: string;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <div className={cn("min-w-0 space-y-1.5", className)}>
      <div className="flex items-baseline justify-between gap-2">
        <label
          htmlFor={htmlFor}
          className="block text-xs font-semibold tracking-wide text-zinc-200"
        >
          {label}
          {required && <span className="ml-0.5 text-[#ffd23f]">*</span>}
        </label>
        {hint && <span className="text-[11px] text-zinc-400">{hint}</span>}
      </div>
      {children}
      {error && (
        <p role="alert" className="text-xs font-medium text-rose-400">
          {error}
        </p>
      )}
    </div>
  );
}

export function StudioInput({
  leftIcon,
  prefix,
  className,
  disabled,
  ...props
}: React.InputHTMLAttributes<HTMLInputElement> & {
  leftIcon?: React.ReactNode;
  prefix?: string;
}) {
  return (
    <div
      className={cn(
        "group relative flex min-h-11 items-center rounded-xl border border-white/12 bg-[#0d0f14] transition-colors",
        "hover:border-white/25 focus-within:border-[#ffd23f] focus-within:ring-2 focus-within:ring-[#ffd23f]/25",
        disabled && "cursor-not-allowed opacity-55 hover:border-white/12",
      )}
    >
      {leftIcon && (
        <span className="pointer-events-none pl-3.5 text-zinc-400 transition-colors group-focus-within:text-[#ffd23f]">
          {leftIcon}
        </span>
      )}
      {prefix && (
        <span className="pointer-events-none pl-3.5 font-mono text-xs font-semibold text-zinc-400 select-none">
          {prefix}
        </span>
      )}
      <input
        disabled={disabled}
        className={cn(
          "h-11 w-full bg-transparent px-3.5 text-sm text-zinc-100 placeholder:text-zinc-500 focus:outline-none",
          props.type === "date" ? "cursor-pointer [color-scheme:dark]" : "cursor-text",
          disabled && "cursor-not-allowed",
          leftIcon && "pl-2.5",
          prefix && "pl-1.5",
          className,
        )}
        {...props}
      />
    </div>
  );
}

export function StudioTextarea({
  className,
  disabled,
  ...props
}: React.TextareaHTMLAttributes<HTMLTextAreaElement>) {
  return (
    <textarea
      disabled={disabled}
      className={cn(
        "w-full cursor-text rounded-xl border border-white/12 bg-[#0d0f14] px-3.5 py-3 text-sm leading-relaxed text-zinc-100 placeholder:text-zinc-500 transition-colors",
        "hover:border-white/25 focus:border-[#ffd23f] focus:ring-2 focus:ring-[#ffd23f]/25 focus:outline-none",
        disabled && "cursor-not-allowed opacity-55",
        className,
      )}
      {...props}
    />
  );
}

export type StudioSelectOption = {
  value: string;
  label: string;
  description?: string;
};

/**
 * Custom accessible dropdown for Creator Studio Dark — replaces raw OS <select>
 * with tactile hover states, keyboard navigation, and explicit cursor-pointer feedback.
 */
export function StudioSelect({
  value,
  onChange,
  options,
  placeholder = "Select an option",
  disabled,
  id,
  className,
}: {
  value: string;
  onChange: (value: string) => void;
  options: StudioSelectOption[];
  placeholder?: string;
  disabled?: boolean;
  id?: string;
  className?: string;
}) {
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);
  const listId = useId();

  const selected = options.find((o) => o.value === value);

  useEffect(() => {
    if (!open) return;
    function onDocClick(e: MouseEvent) {
      if (rootRef.current && !rootRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    }
    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape") setOpen(false);
    }
    document.addEventListener("mousedown", onDocClick);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDocClick);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  return (
    <div ref={rootRef} className={cn("relative", className)}>
      <button
        id={id}
        type="button"
        disabled={disabled}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={listId}
        onClick={() => !disabled && setOpen((o) => !o)}
        className={cn(
          "flex min-h-11 w-full cursor-pointer items-center justify-between gap-2 rounded-xl border border-white/12 bg-[#0d0f14] px-3.5 py-2.5 text-left text-sm transition-colors",
          "hover:border-white/25 focus-visible:border-[#ffd23f] focus-visible:ring-2 focus-visible:ring-[#ffd23f]/25 focus-visible:outline-none",
          open && "border-[#ffd23f] ring-2 ring-[#ffd23f]/25",
          disabled && "cursor-not-allowed opacity-55",
        )}
      >
        <span className={cn("truncate", selected ? "text-zinc-100" : "text-zinc-500")}>
          {selected ? selected.label : placeholder}
        </span>
        <ChevronDown
          className={cn(
            "size-4 shrink-0 text-zinc-400 transition-transform duration-200",
            open && "rotate-180 text-[#ffd23f]",
          )}
        />
      </button>

      {open && (
        <ul
          id={listId}
          role="listbox"
          className="absolute right-0 left-0 z-40 mt-1.5 max-h-64 overflow-y-auto rounded-xl border border-white/15 bg-[#12151e] p-1.5 shadow-2xl ring-1 ring-black/60"
        >
          {options.map((opt) => {
            const active = opt.value === value;
            return (
              <li key={opt.value} role="option" aria-selected={active}>
                <button
                  type="button"
                  onClick={() => {
                    onChange(opt.value);
                    setOpen(false);
                  }}
                  className={cn(
                    "flex w-full cursor-pointer items-center justify-between gap-2 rounded-lg px-3 py-2.5 text-left text-sm transition-colors",
                    active
                      ? "bg-[#ffd23f]/15 font-semibold text-[#ffd23f]"
                      : "text-zinc-200 hover:bg-white/8 hover:text-white",
                  )}
                >
                  <span className="min-w-0">
                    <span className="block truncate">{opt.label}</span>
                    {opt.description && (
                      <span className="block truncate text-[11px] text-zinc-400">
                        {opt.description}
                      </span>
                    )}
                  </span>
                  {active && <Check className="size-4 shrink-0 text-[#ffd23f]" />}
                </button>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}

/**
 * Self-contained accordion row — never stretches sibling cards or adjacent photos.
 */
export function StudioAccordionItem({
  badge,
  title,
  icon,
  defaultOpen = false,
  children,
  className,
}: {
  badge?: string;
  title: string;
  icon?: React.ReactNode;
  defaultOpen?: boolean;
  children: React.ReactNode;
  className?: string;
}) {
  const [open, setOpen] = useState(defaultOpen);
  const contentId = useId();

  return (
    <div
      className={cn(
        "overflow-hidden rounded-2xl border transition-colors",
        open
          ? "border-[#ffd23f]/40 bg-[#141722]"
          : "border-white/10 bg-[#11131b] hover:border-white/20",
        className,
      )}
    >
      <button
        type="button"
        aria-expanded={open}
        aria-controls={contentId}
        onClick={() => setOpen((o) => !o)}
        className="flex min-h-13 w-full cursor-pointer items-center justify-between gap-4 px-5 py-4 text-left transition-colors focus-visible:ring-2 focus-visible:ring-[#ffd23f]/40 focus-visible:outline-none focus-visible:ring-inset"
      >
        <span className="flex min-w-0 items-center gap-3">
          {badge && (
            <span
              className={cn(
                "inline-flex shrink-0 items-center justify-center rounded-lg px-2 py-0.5 font-mono text-[11px] font-bold transition-colors",
                open
                  ? "bg-[#ffd23f] text-[#09090b]"
                  : "bg-white/8 text-[#ffd23f]",
              )}
            >
              {badge}
            </span>
          )}
          {icon && <span className="shrink-0">{icon}</span>}
          <span className="text-sm font-bold text-zinc-100 sm:text-[15px]">{title}</span>
        </span>
        <ChevronDown
          className={cn(
            "size-4 shrink-0 text-zinc-400 transition-transform duration-200",
            open && "rotate-180 text-[#ffd23f]",
          )}
        />
      </button>

      {open && (
        <div
          id={contentId}
          className="border-t border-white/10 px-5 pt-3.5 pb-5 text-sm leading-relaxed text-zinc-300"
        >
          {children}
        </div>
      )}
    </div>
  );
}
