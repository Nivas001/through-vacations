"use client";

import { useEffect, useState } from "react";
import { Check, ChevronDown, Moon, Snowflake, Sparkles, Sun } from "lucide-react";
import { useTheme } from "next-themes";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { cn } from "@/lib/utils";
import {
  PALETTES,
  paletteScript,
  usePublicTheme,
  type PaletteId,
} from "./public-theme-provider";

export { PALETTES, paletteScript };

/** Light or dark, plus the public theme dropdown (Default & Christmas Snow when enabled by admin). */
export function Appearance({
  className,
  onDark = true,
  compact,
}: {
  className?: string;
  onDark?: boolean;
  compact?: boolean;
}) {
  const { palette, setPalette, canShowChristmas, isAdminPreviewOnly } = usePublicTheme();
  const { resolvedTheme, setTheme } = useTheme();
  const [mounted, setMounted] = useState(false);

  // resolvedTheme is only known in the browser.
  // eslint-disable-next-line react-hooks/set-state-in-effect
  useEffect(() => setMounted(true), []);

  const dark = mounted && resolvedTheme === "dark";
  const activePalette = PALETTES.find((p) => p.id === palette) ?? PALETTES[0];

  return (
    <div className={cn("flex flex-wrap items-center", compact ? "gap-2" : "gap-x-3 gap-y-2.5", className)}>
      {!compact && (
        <span className="text-xs font-bold tracking-[0.2em] uppercase opacity-80">
          Appearance
        </span>
      )}

      {/* Light / Dark mode toggle */}
      <div
        role="group"
        aria-label="Light or dark"
        className={cn("flex rounded-full p-1", onDark ? "bg-white/10" : "bg-muted")}
      >
        {[
          { id: "light", icon: Sun, label: "Light" },
          { id: "dark", icon: Moon, label: "Dark" },
        ].map(({ id, icon: Icon, label }) => {
          const on = mounted && (id === "dark") === dark;
          return (
            <button
              key={id}
              type="button"
              aria-pressed={on}
              onClick={() => setTheme(id)}
              aria-label={compact ? label : undefined}
              title={compact ? label : undefined}
              className={cn(
                "inline-flex items-center gap-1.5 rounded-full text-xs font-bold transition",
                compact ? "size-7 justify-center" : "h-8 px-3",
                on
                  ? onDark
                    ? "bg-white text-ink"
                    : "bg-card text-foreground shadow"
                  : "opacity-75 hover:opacity-100",
              )}
            >
              <Icon className="size-3.5" />
              {!compact && label}
            </button>
          );
        })}
      </div>

      {/* Theme dropdown (Default + Christmas Snow when enabled by admin) */}
      {canShowChristmas && (
        <DropdownMenu>
          <DropdownMenuTrigger
            className={cn(
              "inline-flex items-center gap-1.5 rounded-full text-xs font-bold transition outline-none focus-visible:ring-2 focus-visible:ring-sun",
              compact ? "h-8 px-2.5" : "h-9 px-3.5",
              onDark
                ? palette === "christmas"
                  ? "bg-emerald-500/20 text-emerald-100 ring-1 ring-emerald-300/40 hover:bg-emerald-500/30"
                  : "bg-white/10 text-white/90 ring-1 ring-white/20 hover:bg-white/15"
                : palette === "christmas"
                  ? "bg-emerald-500/15 text-emerald-900 ring-1 ring-emerald-600/30 dark:text-emerald-200"
                  : "bg-muted text-foreground ring-1 ring-border hover:bg-muted/80",
            )}
            aria-label="Choose website theme"
          >
            {palette === "christmas" ? (
              <Snowflake className="size-3.5 text-sky-300" />
            ) : (
              <span
                className="size-3 rounded-full ring-1 ring-white/40"
                style={{ background: activePalette.brand }}
              />
            )}
            <span>{palette === "christmas" ? "Christmas" : "Default"}</span>
            {isAdminPreviewOnly && (
              <span className="rounded-full bg-amber-400/25 px-1.5 py-0.5 text-[0.6rem] font-extrabold tracking-wider text-amber-200 uppercase">
                Admin
              </span>
            )}
            <ChevronDown className="size-3 opacity-75" />
          </DropdownMenuTrigger>

          <DropdownMenuContent align="end" side="top" sideOffset={8} className="w-64 min-w-64 rounded-2xl p-1.5">
            <DropdownMenuGroup>
              <DropdownMenuLabel className="flex items-center justify-between px-2.5 py-1.5 text-[0.68rem] font-bold tracking-[0.14em] text-muted-foreground uppercase">
                <span>Website Theme</span>
                {isAdminPreviewOnly && (
                  <span className="rounded-full bg-amber-500/15 px-1.5 py-0.5 text-[0.6rem] text-amber-600 dark:text-amber-300">
                    Admin Preview
                  </span>
                )}
              </DropdownMenuLabel>

              {PALETTES.map((p) => {
                const selected = palette === p.id;
                return (
                  <DropdownMenuItem
                    key={p.id}
                    onClick={() => setPalette(p.id as PaletteId)}
                    className={cn(
                      "flex cursor-pointer items-center gap-2.5 rounded-xl px-2.5 py-2",
                      selected && "bg-accent/70 font-semibold",
                    )}
                  >
                    <span
                      className="relative flex size-6 shrink-0 items-center justify-center overflow-hidden rounded-full ring-1 ring-black/15"
                      style={{ background: p.brand }}
                    >
                      <span
                        className="absolute -right-0.5 -bottom-0.5 size-3 rounded-full"
                        style={{ background: p.sun }}
                      />
                      {p.id === "christmas" && (
                        <Snowflake className="relative z-10 size-3 text-white" />
                      )}
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block text-xs leading-tight font-bold">
                        {p.name}
                      </span>
                      <span className="block truncate text-[0.68rem] text-muted-foreground">
                        {p.subtitle}
                      </span>
                    </span>
                    {selected && <Check className="size-4 shrink-0 text-primary" />}
                  </DropdownMenuItem>
                );
              })}
            </DropdownMenuGroup>

            <DropdownMenuSeparator className="my-1.5" />
            <div className="px-2.5 py-1.5 text-[0.66rem] leading-relaxed text-muted-foreground">
              <div className="mb-0.5 flex items-center gap-1 font-bold text-foreground/85">
                <Sparkles className="size-3 text-amber-500" />
                <span>Winter &apos;26 · Christmas &amp; New Year</span>
              </div>
              <p>
                Snowy escapes &amp; festive starlight — keeping the cosy magic alive while we count down to New Year &apos;27, GTA VI, Doomsday, Dune &amp; Hush Hush Hush.
              </p>
            </div>
          </DropdownMenuContent>
        </DropdownMenu>
      )}
    </div>
  );
}
