"use client";
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import { useSession } from "@/lib/auth/client";
import { postTravel, travelApi } from "@/lib/travel/client";

export type CatalogItem = { slug: string; title: string; destination: string; image: string; nights: number };

type Ctx = { saved: string[]; toggle: (slug: string) => void; has: (slug: string) => boolean; catalog: CatalogItem[]; open: boolean; setOpen: (o: boolean) => void };
const SavedCtx = createContext<Ctx | null>(null);
const KEY = "tv-saved";

function readLocal(): string[] {
  try {
    const raw = JSON.parse(localStorage.getItem(KEY) ?? "[]");
    return Array.isArray(raw) ? raw.filter((s): s is string => typeof s === "string") : [];
  } catch {
    return [];
  }
}

function writeLocal(next: string[]) {
  try { localStorage.setItem(KEY, JSON.stringify(next)); } catch {}
}

/** Cross-device wishlist: synced with Cloudflare D1 when logged in, localStorage for guests. */
export function SavedProvider({ catalog, children }: { catalog: CatalogItem[]; children: React.ReactNode }) {
  const { data: session } = useSession();
  const userId = session?.user?.id ?? null;
  const [saved, setSaved] = useState<string[]>([]);
  const [open, setOpen] = useState(false);
  const syncedUserRef = useRef<string | null>(null);

  useEffect(() => {
    const local = readLocal();
    if (!userId) {
      syncedUserRef.current = null;
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setSaved(local);
      return;
    }
    if (syncedUserRef.current === userId) return;
    syncedUserRef.current = userId;
    let active = true;
    const op = local.length
      ? postTravel<{ slugs: string[] }>("saved", { merge: local })
      : travelApi<{ slugs: string[] }>("saved");
    op.then((res) => {
      if (!active || !Array.isArray(res?.slugs)) return;
      setSaved(res.slugs);
      writeLocal(res.slugs);
    }).catch(() => {
      if (active) setSaved(local);
    });
    return () => { active = false; };
  }, [userId]);

  const toggle = useCallback((slug: string) => {
    setSaved((cur) => {
      const next = cur.includes(slug) ? cur.filter((s) => s !== slug) : [...cur, slug];
      writeLocal(next);
      return next;
    });
    if (userId) {
      postTravel<{ slugs: string[] }>("saved", { slug })
        .then((res) => {
          if (Array.isArray(res?.slugs)) {
            setSaved(res.slugs);
            writeLocal(res.slugs);
          }
        })
        .catch(() => {});
    }
  }, [userId]);

  const value = useMemo<Ctx>(
    () => ({ saved, toggle, has: (s) => saved.includes(s), catalog, open, setOpen }),
    [saved, toggle, catalog, open],
  );
  return <SavedCtx.Provider value={value}>{children}</SavedCtx.Provider>;
}

const FALLBACK_SAVED_CTX: Ctx = {
  saved: [],
  toggle: () => {},
  has: () => false,
  catalog: [],
  open: false,
  setOpen: () => {},
};

export function useSaved() {
  return useContext(SavedCtx) ?? FALLBACK_SAVED_CTX;
}
