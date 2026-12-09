"use client";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { ArrowUpRight, CalendarDays, Compass, Sparkles } from "lucide-react";
import { monthName } from "@/lib/site";
import { cn } from "@/lib/utils";

const STYLES = ["Couples", "Honeymoon", "Family", "Friends", "Solo", "Beach", "Nature", "Culture"];

export function InlineTripFinder({
  destinations,
  tone = "light",
  className,
}: {
  destinations: string[];
  tone?: "light" | "dark";
  className?: string;
}) {
  const router = useRouter();
  const [dest, setDest] = useState("");
  const [month, setMonth] = useState("");
  const [style, setStyle] = useState("");

  function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    const p = new URLSearchParams();
    if (dest) p.set("q", dest);
    if (month) p.set("month", month);
    if (style) p.set("style", style);
    router.push(`/packages${p.size ? `?${p}` : ""}`);
  }

  const isDark = tone === "dark";

  return (
    <form
      role="search"
      aria-label="Search holiday packages"
      onSubmit={onSubmit}
      className={cn(
        "grid grid-cols-1 gap-2 rounded-2xl p-2 sm:grid-cols-3 lg:grid-cols-[1.2fr_1fr_1fr_auto] lg:items-center",
        isDark
          ? "border border-white/15 bg-white/[0.08] text-white shadow-[0_24px_60px_-24px_rgba(0,0,0,0.65)] backdrop-blur-xl"
          : "border border-border/90 bg-card text-foreground shadow-[0_20px_50px_-24px_rgba(10,26,122,0.18)]",
        className,
      )}
    >
      <label
        className={cn(
          "flex cursor-pointer items-center gap-2.5 rounded-xl px-3 py-2.5 transition",
          isDark ? "hover:bg-white/[0.08]" : "hover:bg-secondary/60",
        )}
      >
        <span
          className={cn(
            "grid size-8 shrink-0 place-items-center rounded-lg",
            isDark ? "bg-white/12 text-sun" : "bg-primary/10 text-brand",
          )}
        >
          <Compass className="size-4" aria-hidden />
        </span>
        <span className="min-w-0 flex-1">
          <span
            className={cn(
              "block text-[0.65rem] font-semibold tracking-wide",
              isDark ? "text-white/65" : "text-muted-foreground",
            )}
          >
            Destination
          </span>
          <select
            aria-label="Destination"
            value={dest}
            onChange={(e) => setDest(e.target.value)}
            className={cn(
              "mt-0.5 w-full cursor-pointer truncate bg-transparent text-sm font-semibold focus:outline-none",
              isDark ? "text-white [&>option]:bg-[#0a1338] [&>option]:text-white" : "text-foreground",
            )}
          >
            <option value="">Anywhere in India or abroad</option>
            {destinations.map((d) => (
              <option key={d} value={d}>
                {d}
              </option>
            ))}
          </select>
        </span>
      </label>

      <label
        className={cn(
          "flex cursor-pointer items-center gap-2.5 rounded-xl px-3 py-2.5 transition sm:border-l",
          isDark ? "border-white/12 hover:bg-white/[0.08]" : "border-border/70 hover:bg-secondary/60",
        )}
      >
        <span
          className={cn(
            "grid size-8 shrink-0 place-items-center rounded-lg",
            isDark ? "bg-white/12 text-sun" : "bg-primary/10 text-brand",
          )}
        >
          <CalendarDays className="size-4" aria-hidden />
        </span>
        <span className="min-w-0 flex-1">
          <span
            className={cn(
              "block text-[0.65rem] font-semibold tracking-wide",
              isDark ? "text-white/65" : "text-muted-foreground",
            )}
          >
            Travel month
          </span>
          <select
            aria-label="Travel month"
            value={month}
            onChange={(e) => setMonth(e.target.value)}
            className={cn(
              "mt-0.5 w-full cursor-pointer truncate bg-transparent text-sm font-semibold focus:outline-none",
              isDark ? "text-white [&>option]:bg-[#0a1338] [&>option]:text-white" : "text-foreground",
            )}
          >
            <option value="">Any month</option>
            {Array.from({ length: 12 }, (_, idx) => (
              <option key={idx + 1} value={String(idx + 1)}>
                {monthName(idx + 1)}
              </option>
            ))}
          </select>
        </span>
      </label>

      <label
        className={cn(
          "flex cursor-pointer items-center gap-2.5 rounded-xl px-3 py-2.5 transition sm:border-l",
          isDark ? "border-white/12 hover:bg-white/[0.08]" : "border-border/70 hover:bg-secondary/60",
        )}
      >
        <span
          className={cn(
            "grid size-8 shrink-0 place-items-center rounded-lg",
            isDark ? "bg-white/12 text-sun" : "bg-primary/10 text-brand",
          )}
        >
          <Sparkles className="size-4" aria-hidden />
        </span>
        <span className="min-w-0 flex-1">
          <span
            className={cn(
              "block text-[0.65rem] font-semibold tracking-wide",
              isDark ? "text-white/65" : "text-muted-foreground",
            )}
          >
            Trip style
          </span>
          <select
            aria-label="Trip style"
            value={style}
            onChange={(e) => setStyle(e.target.value)}
            className={cn(
              "mt-0.5 w-full cursor-pointer truncate bg-transparent text-sm font-semibold focus:outline-none",
              isDark ? "text-white [&>option]:bg-[#0a1338] [&>option]:text-white" : "text-foreground",
            )}
          >
            <option value="">Any style</option>
            {STYLES.map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </select>
        </span>
      </label>

      <button
        type="submit"
        className={cn(
          "inline-flex h-12 items-center justify-center gap-2 rounded-xl px-6 text-sm font-bold transition active:scale-[0.98] sm:col-span-3 lg:col-span-1 lg:h-full lg:min-h-[3.25rem]",
          isDark
            ? "bg-sun text-sun-foreground hover:bg-[#ffdc66]"
            : "bg-primary text-primary-foreground hover:bg-primary/90",
        )}
      >
        Find trips
        <ArrowUpRight className="size-4" aria-hidden />
      </button>
    </form>
  );
}
