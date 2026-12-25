"use client";
import { useEffect, useMemo, useState } from "react";
import type { Announcement, Branch, FaqItem, Offer, SiteSettings, TravelPackage } from "../types";
import type { Story } from "../mock/stories";
import { packages as catalogue } from "../mock/packages";
import { stories as defaultStories } from "../mock/stories";
import { defaultFaqs } from "../mock/faqs";
import { useDb, useHydrated } from "./store";
import { travelApi } from "@/lib/travel/client";
import { nightsBetween, tripLength } from "@/lib/travel/group-trips";
import type { CmsKey, GalleryPhoto, PublishedDeparture } from "@/lib/travel/types";

const CACHE_TTL_MS = 60_000;

type CacheEntry<T> = {
  data: T | undefined;
  loaded: boolean;
  error: boolean;
  fetchedAt: number;
  inflight: Promise<void> | null;
  listeners: Set<() => void>;
};

const resourceCache = new Map<string, CacheEntry<unknown>>();

function getEntry<T>(key: string): CacheEntry<T> {
  let entry = resourceCache.get(key) as CacheEntry<T> | undefined;
  if (!entry) {
    entry = { data: undefined, loaded: false, error: false, fetchedAt: 0, inflight: null, listeners: new Set() };
    resourceCache.set(key, entry as CacheEntry<unknown>);
  }
  return entry;
}

function notifyEntry<T>(entry: CacheEntry<T>) {
  entry.listeners.forEach((fn) => fn());
}

function fetchShared<T>(key: string, fetcher: () => Promise<T>, force = false): void {
  const entry = getEntry<T>(key);
  const fresh = entry.loaded && !entry.error && Date.now() - entry.fetchedAt < CACHE_TTL_MS;
  if (!force && (fresh || entry.inflight)) return;

  const task = fetcher()
    .then((value) => {
      entry.data = value;
      entry.error = false;
      entry.fetchedAt = Date.now();
    })
    .catch(() => {
      entry.error = true;
    })
    .finally(() => {
      entry.loaded = true;
      entry.inflight = null;
      notifyEntry(entry);
    });

  entry.inflight = task;
}

/** Clear one or all cached client-side live data entries. */
export function invalidateLiveCache(key?: string) {
  if (key) {
    const entry = resourceCache.get(key);
    if (entry) {
      entry.fetchedAt = 0;
      entry.loaded = false;
    }
    return;
  }
  resourceCache.forEach((entry) => {
    entry.fetchedAt = 0;
    entry.loaded = false;
  });
}

function useSharedResource<T>(
  key: string,
  fetcher: () => Promise<T>,
  options: { enabled?: boolean; deferMs?: number } = {},
): { data: T | undefined; loaded: boolean; error: boolean; retry: () => void } {
  const { enabled = true, deferMs = 0 } = options;
  const entry = getEntry<T>(key);
  const hydrated = useHydrated();
  const [, setVersion] = useState(0);

  useEffect(() => {
    const onUpdate = () => setVersion((v) => v + 1);
    entry.listeners.add(onUpdate);
    if (enabled) {
      if (deferMs > 0 && !entry.loaded && !entry.inflight && typeof window !== "undefined") {
        let idleId: number | null = null;
        let timerId: ReturnType<typeof setTimeout> | null = null;
        const run = () => fetchShared(key, fetcher);
        if (typeof window.requestIdleCallback === "function") {
          idleId = window.requestIdleCallback(run, { timeout: deferMs });
        } else {
          timerId = globalThis.setTimeout(run, deferMs);
        }
        return () => {
          entry.listeners.delete(onUpdate);
          if (idleId !== null && typeof window.cancelIdleCallback === "function") window.cancelIdleCallback(idleId);
          if (timerId !== null) globalThis.clearTimeout(timerId);
        };
      }
      fetchShared(key, fetcher);
    }
    return () => {
      entry.listeners.delete(onUpdate);
    };
    // fetcher is tied to key; intentionally keyed on key/enabled/deferMs
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key, enabled, deferMs]);

  const retry = () => fetchShared(key, fetcher, true);
  // A sibling can finish fetching before a later Suspense boundary hydrates.
  // Use the same initial snapshot as the server until this consumer mounts.
  if (!hydrated) return { data: undefined, loaded: false, error: false, retry };
  return { data: entry.data, loaded: entry.loaded, error: entry.error, retry };
}

function useLiveCms<T>(key: CmsKey, fallback: T): { value: T; loaded: boolean } {
  const { data, loaded } = useSharedResource<T | null>(`cms:${key}`, async () => {
    const res = await travelApi<{ key: CmsKey; data: T | null }>(`cms?key=${key}`);
    return res?.data ?? null;
  });

  return { value: data !== null && data !== undefined ? data : fallback, loaded };
}

/** Every holiday, drafts included: for lookups that must still resolve a hidden trip. */
export function useAllPackages(): TravelPackage[] {
  const { data } = useSharedResource<TravelPackage[]>("packages", async () => {
    const rows = await travelApi<TravelPackage[]>("packages");
    return Array.isArray(rows) && rows.length ? rows : catalogue;
  });
  return data && data.length ? data : catalogue;
}

/** Published holidays. Reads from deduplicated D1 /api/travel/packages cache with SSR catalogue fallback. */
export function useLivePackages(initial?: TravelPackage[]): TravelPackage[] {
  const edited = useDb().packages;
  // When SSR already provided the full catalogue, defer background revalidation until idle so LCP/hydration stays unblocked.
  const deferMs = initial && initial.length >= 10 ? 1500 : 0;
  const { data } = useSharedResource<TravelPackage[]>(
    "packages",
    async () => {
      const rows = await travelApi<TravelPackage[]>("packages");
      return Array.isArray(rows) && rows.length ? rows : catalogue;
    },
    { deferMs },
  );

  return useMemo(() => {
    const src = data && data.length ? data : edited ?? initial ?? catalogue;
    return src.filter((p) => p.published);
  }, [data, edited, initial]);
}

/** One published holiday by slug, or null when it is unknown or hidden. */
export function useLivePackage(slug: string, initial: TravelPackage | null): TravelPackage | null {
  const list = useLivePackages(initial ? [initial] : undefined);
  return list.find((p) => p.slug === slug && p.published) ?? initial;
}

export function useLiveStories(initial: Story[] = defaultStories): Story[] {
  const fallback = useDb().stories ?? initial;
  const { value } = useLiveCms<Story[]>("stories", fallback);
  return Array.isArray(value) && value.length ? value : fallback;
}

export function useLiveFaqs(): FaqItem[] {
  const fallback = useDb().faqs ?? defaultFaqs;
  const { value } = useLiveCms<FaqItem[]>("faqs", fallback);
  return useMemo(() => (Array.isArray(value) ? value : fallback).filter((f) => f.published && f.q.trim()), [value, fallback]);
}

export function useLiveSettings(): SiteSettings {
  const fallback = useDb().settings;
  const { value } = useLiveCms<SiteSettings>("settings", fallback);
  return value ?? fallback;
}

export function useLiveOffersList(): { offers: Offer[]; loaded: boolean } {
  const fallback = useDb().offers;
  const { value, loaded } = useLiveCms<Offer[]>("offers", fallback);
  return { offers: Array.isArray(value) ? value : fallback, loaded };
}

export function useLiveAnnouncement(): Announcement {
  const fallback = useDb().announcement;
  const { value } = useLiveCms<Announcement>("announcement", fallback);
  return value ?? fallback;
}

export function useLiveGallery(fallback: GalleryPhoto[] = []): GalleryPhoto[] {
  const { value } = useLiveCms<GalleryPhoto[]>("gallery", fallback);
  return Array.isArray(value) && value.length ? value : fallback;
}

export function useLiveBranches(): Branch[] {
  return useDb().branches;
}

/** Contact links built from live D1 site settings. */
export function useContactLinks() {
  const s = useLiveSettings();
  return useMemo(
    () => ({
      settings: s,
      tel: `tel:${s.phone.replace(/\s/g, "")}`,
      mail: `mailto:${s.email}`,
      whatsapp: (message = "Hi Through Vacations! I'd like to plan a trip.") => `https://wa.me/${s.whatsapp.replace(/\D/g, "")}?text=${encodeURIComponent(message)}`,
    }),
    [s],
  );
}

export type LiveDeparture = PublishedDeparture & { pkg: TravelPackage; seatsLeft: number; endDate: string; durationLabel: string };

export function useLiveDepartures(packageSlug?: string, enabled = true) {
  const { data, loaded, error, retry } = useSharedResource<PublishedDeparture[]>(
    "departures",
    () => travelApi<PublishedDeparture[]>("departures"),
    { enabled },
  );

  const livePackages = useLivePackages();

  const departures = useMemo(() => (data ?? []).flatMap((d) => {
    if (packageSlug && d.packageSlug !== packageSlug) return [];
    const pkg = livePackages.find((p) => p.slug === d.packageSlug) ?? catalogue.find((p) => p.slug === d.packageSlug && p.published);
    if (!pkg) return [];
    const endDate = d.endDate || addDays(d.startDate, pkg.nights);
    // A trip can be longer or shorter than its package.
    const durationLabel = nightsBetween(d.startDate, endDate) === pkg.nights ? pkg.durationLabel : tripLength(d.startDate, endDate);
    return [{ ...d, pkg, seatsLeft: Math.max(0, d.seatsTotal - d.seatsBooked - d.websiteSeats), endDate, durationLabel }];
  }), [data, packageSlug, livePackages]);

  return {
    departures,
    hydrated: loaded,
    error: error ? "Upcoming dates are temporarily unavailable." : "",
    retry,
  };
}

export function addDays(iso: string, n: number) {
  const d = new Date(`${iso}T00:00:00`);
  d.setDate(d.getDate() + n);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}
