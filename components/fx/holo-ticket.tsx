"use client";

import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

/**
 * Clean, cross-browser departure ticket wrapper.
 * Uses pure 2D lift + subtle golden/brand ring for filling-fast batches so text
 * stays razor-sharp on hover across Firefox, Chrome, and Safari (no 3D plane
 * clipping or blend-mode washout).
 */
export function HoloTicket({
  children,
  hot = false,
  className,
}: {
  children: ReactNode;
  hot?: boolean;
  className?: string;
}) {
  return (
    <div
      className={cn(
        "h-full rounded-[1.55rem] transition-all duration-300 ease-out hover:-translate-y-1",
        hot
          ? "ring-2 ring-sun/85 shadow-[0_14px_34px_-18px_rgb(30_75_230/.32)] hover:ring-brand/70 hover:shadow-[0_22px_44px_-18px_rgb(30_75_230/.42)]"
          : "hover:shadow-[0_16px_32px_-20px_rgb(15_23_42/.28)]",
        className,
      )}
    >
      {children}
    </div>
  );
}
