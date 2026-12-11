"use client";

import { useEffect, useId, useRef, useState } from "react";
import { Check, ChevronDown } from "lucide-react";
import { cn } from "@/lib/utils";

/**
 * OpenDesigner-calibrated Light Mode form primitives for the Creator Studio.
 * Enforces: WCAG AA/AAA contrast (>= 4.5:1), >= 44px tap targets, visible focus rings,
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
          className="block text-xs font-semibold tracking-wide text-slate-800"
        >
          {label}
          {required && <span className="ml-0.5 text-[#1e4be6]">*</span>}
        </label>
        {hint && <span className="text-[11px] font-medium text-slate-500">{hint}</span>}
      </div>
      {children}
      {error && (
        <p role="alert" className="text-xs font-medium text-rose-600">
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
        "group relative flex min-h-11 items-center rounded-xl border border-slate-300 bg-white shadow-[0_1px_2px_rgba(15,23,42,0.03)] transition-colors",
        "hover:border-slate-400 focus-within:border-[#1e4be6] focus-within:ring-3 focus-within:ring-[#1e4be6]/15",
        disabled && "cursor-not-allowed bg-slate-100 opacity-65 hover:border-slate-300",
      )}
    >
      {leftIcon && (
        <span className="pointer-events-none pl-3.5 text-slate-400 transition-colors group-focus-within:text-[#1e4be6]">
          {leftIcon}
        </span>
      )}
      {prefix && (
        <span className="pointer-events-none pl-3.5 font-mono text-xs font-semibold text-slate-500 select-none">
          {prefix}
        </span>
      )}
      <input
        disabled={disabled}
        className={cn(
          "h-11 w-full bg-transparent px-3.5 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none",
          props.type === "date" ? "cursor-pointer [color-scheme:light]" : "cursor-text",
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
        "w-full cursor-text rounded-xl border border-slate-300 bg-white px-3.5 py-3 text-sm leading-relaxed text-slate-900 placeholder:text-slate-400 shadow-[0_1px_2px_rgba(15,23,42,0.03)] transition-colors",
        "hover:border-slate-400 focus:border-[#1e4be6] focus:ring-3 focus:ring-[#1e4be6]/15 focus:outline-none",
        disabled && "cursor-not-allowed bg-slate-100 opacity-65",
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
 * Custom accessible Light Mode dropdown — replaces raw OS <select>
 * with crisp tactile hover states, keyboard support, and explicit cursor-pointer feedback.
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
          "flex min-h-11 w-full cursor-pointer items-center justify-between gap-2 rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-left text-sm shadow-[0_1px_2px_rgba(15,23,42,0.03)] transition-colors",
          "hover:border-slate-400 focus-visible:border-[#1e4be6] focus-visible:ring-3 focus-visible:ring-[#1e4be6]/15 focus-visible:outline-none",
          open && "border-[#1e4be6] ring-3 ring-[#1e4be6]/15",
          disabled && "cursor-not-allowed bg-slate-100 opacity-65",
        )}
      >
        <span className={cn("truncate", selected ? "text-slate-900" : "text-slate-400")}>
          {selected ? selected.label : placeholder}
        </span>
        <ChevronDown
          className={cn(
            "size-4 shrink-0 text-slate-400 transition-transform duration-200",
            open && "rotate-180 text-[#1e4be6]",
          )}
        />
      </button>

      {open && (
        <ul
          id={listId}
          role="listbox"
          className="absolute right-0 left-0 z-40 mt-1.5 max-h-64 overflow-y-auto rounded-xl border border-slate-200 bg-white p-1.5 shadow-xl ring-1 ring-slate-900/5"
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
                      ? "bg-[#1e4be6]/10 font-semibold text-[#1e4be6]"
                      : "text-slate-700 hover:bg-slate-100 hover:text-slate-950",
                  )}
                >
                  <span className="min-w-0">
                    <span className="block truncate">{opt.label}</span>
                    {opt.description && (
                      <span className="block truncate text-[11px] text-slate-500">
                        {opt.description}
                      </span>
                    )}
                  </span>
                  {active && <Check className="size-4 shrink-0 text-[#1e4be6]" />}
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
 * Self-contained Light Mode accordion row — never stretches sibling cards or adjacent photos.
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
        "overflow-hidden rounded-2xl border bg-white transition-all",
        open
          ? "border-[#1e4be6]/35 shadow-sm ring-1 ring-[#1e4be6]/10"
          : "border-slate-200/90 hover:border-slate-300",
        className,
      )}
    >
      <button
        type="button"
        aria-expanded={open}
        aria-controls={contentId}
        onClick={() => setOpen((o) => !o)}
        className="flex min-h-13 w-full cursor-pointer items-center justify-between gap-4 px-5 py-4 text-left transition-colors focus-visible:ring-2 focus-visible:ring-[#1e4be6]/30 focus-visible:outline-none focus-visible:ring-inset"
      >
        <span className="flex min-w-0 items-center gap-3">
          {badge && (
            <span
              className={cn(
                "inline-flex shrink-0 items-center justify-center rounded-lg px-2 py-0.5 font-mono text-[11px] font-bold transition-colors",
                open
                  ? "bg-[#1e4be6] text-white"
                  : "bg-slate-100 text-slate-700",
              )}
            >
              {badge}
            </span>
          )}
          {icon && <span className="shrink-0">{icon}</span>}
          <span className="text-sm font-bold text-slate-900 sm:text-[15px]">{title}</span>
        </span>
        <ChevronDown
          className={cn(
            "size-4 shrink-0 text-slate-400 transition-transform duration-200",
            open && "rotate-180 text-[#1e4be6]",
          )}
        />
      </button>

      {open && (
        <div
          id={contentId}
          className="border-t border-slate-100 bg-slate-50/50 px-5 pt-3.5 pb-5 text-sm leading-relaxed text-slate-600"
        >
          {children}
        </div>
      )}
    </div>
  );
}
