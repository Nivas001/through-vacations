"use client";

import { createContext, useCallback, useContext, useLayoutEffect, useSyncExternalStore, type ReactNode } from "react";
import { MotionConfig } from "motion/react";
import { useTheme } from "next-themes";

export type CorbelPaletteId = "mono" | "pastel" | "ocean" | "sage";

export const CORBEL_PALETTES: {
  id: CorbelPaletteId;
  label: string;
  swatches: [string, string, string, string];
}[] = [
  { id: "mono", label: "Mono", swatches: ["#121212", "#ffffff", "#e2e2de", "#a6a6a1"] },
  { id: "pastel", label: "Pastel", swatches: ["#a9d2f1", "#a7e1ca", "#f1e08f", "#f6b4a3"] },
  { id: "ocean", label: "Ocean", swatches: ["#173f5f", "#9fcbef", "#9fdce0", "#8fc6d6"] },
  { id: "sage", label: "Sage", swatches: ["#234a3a", "#bfe0c4", "#ece2a8", "#e9c9a7"] },
];

const STORAGE_KEY = "tv_admin_corbel_palette";
const PALETTE_EVENT = "tv:corbel-palette-change";

type CorbelThemeContextValue = {
  palette: CorbelPaletteId;
  setPalette: (next: CorbelPaletteId) => void;
  isDark: boolean;
  toggleDark: () => void;
};

const CorbelThemeContext = createContext<CorbelThemeContextValue>({
  palette: "mono",
  setPalette: () => {},
  isDark: false,
  toggleDark: () => {},
});

function isValidPalette(v: string | null): v is CorbelPaletteId {
  return v === "mono" || v === "pastel" || v === "ocean" || v === "sage";
}

function subscribePalette(callback: () => void) {
  window.addEventListener("storage", callback);
  window.addEventListener(PALETTE_EVENT, callback);
  return () => {
    window.removeEventListener("storage", callback);
    window.removeEventListener(PALETTE_EVENT, callback);
  };
}

function getClientPalette(): CorbelPaletteId {
  try {
    const saved = window.localStorage.getItem(STORAGE_KEY);
    if (isValidPalette(saved)) return saved;
  } catch {
    // ignore storage errors
  }
  return "mono";
}

function getServerPalette(): CorbelPaletteId {
  return "mono";
}

const emptySubscribe = () => () => {};

export function CorbelThemeProvider({ children }: { children: ReactNode }) {
  const { resolvedTheme, setTheme } = useTheme();
  const mounted = useSyncExternalStore(emptySubscribe, () => true, () => false);
  const palette = useSyncExternalStore(subscribePalette, getClientPalette, getServerPalette);

  const setPalette = useCallback((next: CorbelPaletteId) => {
    try {
      window.localStorage.setItem(STORAGE_KEY, next);
      window.dispatchEvent(new Event(PALETTE_EVENT));
    } catch {
      // ignore storage errors
    }
  }, []);

  const isDark = mounted ? resolvedTheme === "dark" : false;
  const toggleDark = useCallback(() => {
    setTheme(isDark ? "light" : "dark");
  }, [isDark, setTheme]);

  // Panels, dialogs and menus render at the end of <body>, so it carries the desk's colours too.
  useLayoutEffect(() => {
    const { body } = document;
    body.classList.add("cb");
    body.dataset.palette = palette;
    body.dataset.theme = isDark ? "dark" : "light";
    return () => {
      body.classList.remove("cb");
      delete body.dataset.palette;
      delete body.dataset.theme;
    };
  }, [palette, isDark]);

  return (
    <CorbelThemeContext.Provider value={{ palette, setPalette, isDark, toggleDark }}>
      <MotionConfig reducedMotion="user">
        <div
          className="cb relative min-h-screen w-full transition-colors duration-300"
          data-palette={palette}
          data-theme={isDark ? "dark" : "light"}
        >
          {/* Corbel ambient radial mesh */}
          <div className="cb-mesh print:hidden" aria-hidden="true">
            <i />
            <i />
            <i />
          </div>
          <div className="relative z-10 min-h-screen w-full">{children}</div>
        </div>
      </MotionConfig>
    </CorbelThemeContext.Provider>
  );
}

export function useCorbelTheme() {
  return useContext(CorbelThemeContext);
}
