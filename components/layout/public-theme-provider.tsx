"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import {
  DEFAULT_PUBLIC_THEME_CONFIG,
  type PublicThemeConfig,
} from "@/lib/travel/types";

export type PaletteId = "royal" | "christmas";

export const PALETTE_STORAGE_KEY = "tv-palette";
export const THEME_DEFAULT_CACHE_KEY = "tv-theme-default";
export const THEME_CONFIG_EVENT = "tv-theme-config-updated";

export const PALETTES: {
  id: PaletteId;
  name: string;
  subtitle: string;
  brand: string;
  sun: string;
}[] = [
  {
    id: "royal",
    name: "Default",
    subtitle: "Signature Royal Blue & Sun",
    brand: "#1e4be6",
    sun: "#ffd23f",
  },
  {
    id: "christmas",
    name: "Christmas Snow",
    subtitle: "Winter snow, stars, pine & lights",
    brand: "#0e6b46",
    sun: "#f5b82e",
  },
];

/** Applied before first paint by the script in app/layout.tsx, so the active theme never flashes. */
export const paletteScript = `try{var p=localStorage.getItem("${PALETTE_STORAGE_KEY}");if(p==="christmas"){document.documentElement.dataset.palette="christmas"}else if(p!=="royal"){var d=localStorage.getItem("${THEME_DEFAULT_CACHE_KEY}");if(d==="christmas"||!d){document.documentElement.dataset.palette="christmas"}}}catch(e){}`;

function readStoredPalette(): PaletteId | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.localStorage.getItem(PALETTE_STORAGE_KEY);
    if (raw === "royal" || raw === "christmas") return raw;
  } catch {
    // ignore storage errors
  }
  return null;
}

function applyPaletteToDom(id: PaletteId, animate = false) {
  if (typeof document === "undefined") return;
  const root = document.documentElement;
  if (animate) root.classList.add("palette-swap");
  if (id === "christmas") {
    root.setAttribute("data-palette", "christmas");
  } else {
    root.removeAttribute("data-palette");
  }
  if (animate) {
    window.setTimeout(() => root.classList.remove("palette-swap"), 600);
  }
}

type PublicThemeContextValue = {
  palette: PaletteId;
  setPalette: (id: PaletteId) => void;
  config: PublicThemeConfig;
  isAdmin: boolean;
  canShowChristmas: boolean;
  isAdminPreviewOnly: boolean;
  loaded: boolean;
};

const PublicThemeContext = createContext<PublicThemeContextValue>({
  palette: "royal",
  setPalette: () => {},
  config: DEFAULT_PUBLIC_THEME_CONFIG,
  isAdmin: false,
  canShowChristmas: true,
  isAdminPreviewOnly: false,
  loaded: false,
});

export function usePublicTheme() {
  return useContext(PublicThemeContext);
}

export function PublicThemeProvider({ children }: { children: React.ReactNode }) {
  const [config, setConfig] = useState<PublicThemeConfig>(DEFAULT_PUBLIC_THEME_CONFIG);
  const [isAdmin, setIsAdmin] = useState(false);
  const [loaded, setLoaded] = useState(false);
  const [palette, setPaletteState] = useState<PaletteId>("royal");

  const resolveAndApply = useCallback(
    (nextConfig: PublicThemeConfig, adminFlag: boolean, animate = false) => {
      const canShow =
        nextConfig.christmasEnabledForPublic ||
        (adminFlag && nextConfig.christmasAdminPreview);

      const defaultTarget: PaletteId =
        canShow &&
        (nextConfig.christmasDefaultForPublic ||
          (adminFlag &&
            !nextConfig.christmasEnabledForPublic &&
            nextConfig.christmasAdminPreview))
          ? "christmas"
          : "royal";

      try {
        window.localStorage.setItem(THEME_DEFAULT_CACHE_KEY, defaultTarget);
      } catch {
        // ignore
      }

      if (!canShow) {
        setPaletteState("royal");
        applyPaletteToDom("royal", animate);
        return;
      }

      const stored = readStoredPalette();
      const chosen: PaletteId = stored ?? defaultTarget;
      setPaletteState(chosen);
      applyPaletteToDom(chosen, animate);
    },
    [],
  );

  useEffect(() => {
    let cancelled = false;

    const load = async () => {
      try {
        const res = await fetch("/api/travel/cms?key=theme", {
          cache: "no-store",
          credentials: "same-origin",
        });
        if (cancelled) return;
        if (!res.ok) {
          resolveAndApply(DEFAULT_PUBLIC_THEME_CONFIG, false);
          setLoaded(true);
          return;
        }
        const json = (await res.json()) as {
          data?: Partial<PublicThemeConfig> | null;
          isAdmin?: boolean;
        };
        if (cancelled) return;
        const merged: PublicThemeConfig = {
          ...DEFAULT_PUBLIC_THEME_CONFIG,
          ...(json.data ?? {}),
        };
        const adminFlag = Boolean(json.isAdmin);
        setConfig(merged);
        setIsAdmin(adminFlag);
        resolveAndApply(merged, adminFlag);
      } catch {
        if (!cancelled) resolveAndApply(DEFAULT_PUBLIC_THEME_CONFIG, false);
      } finally {
        if (!cancelled) setLoaded(true);
      }
    };

    // Sync initial state from what paletteScript already painted before hydration.
    queueMicrotask(() => {
      if (cancelled) return;
      const initialDom =
        document.documentElement.dataset.palette === "christmas" ? "christmas" : "royal";
      setPaletteState(initialDom);
    });
    void load();

    const onUpdated = () => {
      void load();
    };
    window.addEventListener(THEME_CONFIG_EVENT, onUpdated);
    return () => {
      cancelled = true;
      window.removeEventListener(THEME_CONFIG_EVENT, onUpdated);
    };
  }, [resolveAndApply]);

  const canShowChristmas =
    config.christmasEnabledForPublic || (isAdmin && config.christmasAdminPreview);
  const isAdminPreviewOnly =
    !config.christmasEnabledForPublic && isAdmin && config.christmasAdminPreview;

  const setPalette = useCallback(
    (id: PaletteId) => {
      const next: PaletteId = id === "christmas" && !canShowChristmas ? "royal" : id;
      setPaletteState(next);
      applyPaletteToDom(next, true);
      try {
        window.localStorage.setItem(PALETTE_STORAGE_KEY, next);
      } catch {
        // ignore
      }
    },
    [canShowChristmas],
  );

  const value = useMemo<PublicThemeContextValue>(
    () => ({
      palette,
      setPalette,
      config,
      isAdmin,
      canShowChristmas,
      isAdminPreviewOnly,
      loaded,
    }),
    [palette, setPalette, config, isAdmin, canShowChristmas, isAdminPreviewOnly, loaded],
  );

  return (
    <PublicThemeContext.Provider value={value}>
      {children}
    </PublicThemeContext.Provider>
  );
}
