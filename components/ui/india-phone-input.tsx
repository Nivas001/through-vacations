"use client";

import * as React from "react";
import { extractIndianMobile, isValidIndianMobile } from "@/lib/phone";
import { cn } from "@/lib/utils";

export interface IndiaPhoneInputProps
  extends Omit<React.InputHTMLAttributes<HTMLInputElement>, "value" | "onChange" | "type"> {
  /** Accepts either raw 10 digits ("9876543210") or "+919876543210". */
  value: string;
  /** Emits "+91XXXXXXXXXX" when non-empty (or "" when cleared). */
  onChange: (canonical: string) => void;
  error?: string;
  /** Optional helper text shown when no error is present. */
  hint?: string;
}

/**
 * Standardized Indian mobile number input with a locked "+91" prefix.
 * Strips pasted "+91" / leading "0" / spaces, accepts digits only (max 10),
 * and emits canonical "+91XXXXXXXXXX" (or "" when empty).
 */
export const IndiaPhoneInput = React.forwardRef<HTMLInputElement, IndiaPhoneInputProps>(
  ({ value, onChange, error, hint, className, id, placeholder = "98765 43210", disabled, ...props }, ref) => {
    const digits = extractIndianMobile(value ?? "");
    const valid = digits.length === 10 && isValidIndianMobile(digits);

    function handleChange(e: React.ChangeEvent<HTMLInputElement>) {
      const clean = extractIndianMobile(e.target.value);
      onChange(clean ? `+91${clean}` : "");
    }

    return (
      <div className="w-full">
        <div
          className={cn(
            "flex h-11 w-full items-center overflow-hidden rounded-xl border bg-background transition-colors focus-within:border-ring focus-within:ring-2 focus-within:ring-ring/25",
            error ? "border-destructive focus-within:border-destructive focus-within:ring-destructive/20" : "border-input",
            disabled && "cursor-not-allowed opacity-60",
            className,
          )}
        >
          <span
            aria-hidden="true"
            className="flex h-full shrink-0 select-none items-center gap-1 border-r bg-muted/60 px-3 font-mono text-xs font-bold text-foreground"
          >
            <span className="text-sm leading-none">🇮🇳</span>
            <span>+91</span>
          </span>
          <input
            ref={ref}
            id={id}
            type="tel"
            inputMode="numeric"
            autoComplete="tel-national"
            maxLength={14}
            disabled={disabled}
            aria-invalid={Boolean(error)}
            value={digits}
            onChange={handleChange}
            placeholder={placeholder}
            className="h-full w-full min-w-0 bg-transparent px-3 text-sm font-medium tracking-wide text-foreground placeholder:font-normal placeholder:tracking-normal placeholder:text-muted-foreground focus:outline-none"
            {...props}
          />
          {digits.length > 0 && (
            <span
              className={cn(
                "mr-2.5 shrink-0 font-mono text-[0.65rem] font-bold tabular-nums",
                valid ? "text-emerald-600 dark:text-emerald-400" : "text-muted-foreground",
              )}
            >
              {digits.length}/10
            </span>
          )}
        </div>
        {error ? (
          <p role="alert" className="mt-1 text-xs font-medium text-destructive">
            {error}
          </p>
        ) : hint ? (
          <p className="mt-1 text-[0.72rem] text-muted-foreground">{hint}</p>
        ) : null}
      </div>
    );
  },
);
IndiaPhoneInput.displayName = "IndiaPhoneInput";
