"use client";
import { useEffect, useState } from "react";
import { Check, Moon, Sun } from "lucide-react";
import { useTheme } from "next-themes";
import { cn } from "@/lib/utils";

export const PALETTES = [
  { id: "royal", name: "Royal", brand: "#1e4be6", sun: "#ffd23f" },
  { id: "lagoon", name: "Lagoon", brand: "#0b7d77", sun: "#ff9a6b" },
  { id: "sunset", name: "Sunset", brand: "#c9452f", sun: "#ffc94a" },
  { id: "forest", name: "Forest", brand: "#1f7a4c", sun: "#ffd23f" },
] as const;
type PaletteId = (typeof PALETTES)[number]["id"];
const KEY = "tv-palette";

/** Applied before first paint by the script in app/layout.tsx, so a chosen palette never flashes. */
export const paletteScript = `try{var p=localStorage.getItem("${KEY}");if(p&&p!=="royal")document.documentElement.dataset.palette=p}catch(e){}`;

function usePalette() {
  const [current, setCurrent] = useState<PaletteId>("royal");
  useEffect(() => {
    // Read what the inline script applied; there is no server value to hydrate from.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setCurrent((document.documentElement.dataset.palette as PaletteId) || "royal");
  }, []);
  const choose = (id: PaletteId) => {
    setCurrent(id);
    const root = document.documentElement;
    root.classList.add("palette-swap");
    if (id === "royal") root.removeAttribute("data-palette");
    else root.setAttribute("data-palette", id);
    try {
      localStorage.setItem(KEY, id);
    } catch {}
    window.setTimeout(() => root.classList.remove("palette-swap"), 600);
  };
  return [current, choose] as const;
}

/** Light or dark, and the colour theme. Lives in the footer and the phone menu, out of the navbar. */
export function Appearance({ className, onDark = true, compact }: { className?: string; onDark?: boolean; compact?: boolean }) {
  const [palette, choose] = usePalette();
  const { resolvedTheme, setTheme } = useTheme();
  const [mounted, setMounted] = useState(false);
  // resolvedTheme is only known in the browser.
  // eslint-disable-next-line react-hooks/set-state-in-effect
  useEffect(() => setMounted(true), []);
  const dark = mounted && resolvedTheme === "dark";
  const ring = onDark ? "ring-white" : "ring-foreground";
  return (
    <div className={cn("flex flex-wrap items-center", compact ? "gap-2" : "gap-x-4 gap-y-3", className)}>
      {!compact && <span className="text-xs font-bold tracking-[0.2em] uppercase opacity-80">Appearance</span>}
      <div role="group" aria-label="Light or dark" className={cn("flex rounded-full p-1", onDark ? "bg-white/10" : "bg-muted")}>
        {[{ id: "light", icon: Sun, label: "Light" }, { id: "dark", icon: Moon, label: "Dark" }].map(({ id, icon: Icon, label }) => {
          const on = mounted && (id === "dark") === dark;
          return (
            <button key={id} type="button" aria-pressed={on} onClick={() => setTheme(id)} aria-label={compact ? label : undefined} title={compact ? label : undefined} className={cn("inline-flex items-center gap-1.5 rounded-full text-xs font-bold transition", compact ? "size-7 justify-center" : "h-8 px-3", on ? (onDark ? "bg-white text-ink" : "bg-card text-foreground shadow") : "opacity-75 hover:opacity-100")}>
              <Icon className="size-3.5" />{!compact && label}
            </button>
          );
        })}
      </div>
      <div role="group" aria-label="Colour theme" className={cn("flex items-center", compact ? "gap-1.5" : "gap-2")}>
        {PALETTES.map((p) => (
          <button
            key={p.id}
            type="button"
            title={p.name}
            aria-label={`${p.name} colours`}
            aria-pressed={palette === p.id}
            onClick={() => choose(p.id)}
            className={cn("relative overflow-hidden rounded-full transition hover:scale-110", compact ? "size-5" : "size-8", palette === p.id ? `ring-2 ring-offset-2 ring-offset-transparent ${ring}` : "ring-1 ring-white/30")}
            style={{ background: p.brand }}
          >
            <span className={cn("absolute -right-1 -bottom-1 rounded-full", compact ? "size-2.5" : "size-4")} style={{ background: p.sun }} />
            {palette === p.id && <Check className={cn("absolute inset-0 m-auto text-white", compact ? "size-2.5" : "size-3.5")} />}
          </button>
        ))}
      </div>
    </div>
  );
}
