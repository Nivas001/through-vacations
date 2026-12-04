"use client";
import { useEffect, useMemo, useState } from "react";
import type { Announcement, Branch, FaqItem, Offer, SiteSettings, TravelPackage } from "../types";
import type { Story } from "../mock/stories";
import { packages as catalogue } from "../mock/packages";
import { stories as defaultStories } from "../mock/stories";
import { defaultFaqs } from "../mock/faqs";
import { useDb } from "./store";
import { travelApi } from "@/lib/travel/client";
import type { CmsKey, GalleryPhoto, PublishedDeparture } from "@/lib/travel/types";

function useLiveCms<T>(key: CmsKey, fallback: T): { value: T; loaded: boolean } {
  const [remote, setRemote] = useState<T | null>(null);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    const controller = new AbortController();
    travelApi<{ key: CmsKey; data: T | null }>(`cms?key=${key}`, { signal: controller.signal })
      .then((res) => {
        if (res?.data !== null && res?.data !== undefined) setRemote(res.data);
      })
      .catch(() => {})
      .finally(() => {
        if (!controller.signal.aborted) setLoaded(true);
      });
    return () => controller.abort();
  }, [key]);

  return { value: remote ?? fallback, loaded };
}

/** Every holiday, drafts included: for lookups that must still resolve a hidden trip. */
export function useAllPackages(): TravelPackage[] {
  const [remote, setRemote] = useState<TravelPackage[] | null>(null);

  useEffect(() => {
    const controller = new AbortController();
    travelApi<TravelPackage[]>("packages", { signal: controller.signal })
      .then((rows) => { if (Array.isArray(rows) && rows.length) setRemote(rows); })
      .catch(() => {});
    return () => controller.abort();
  }, []);

  return remote ?? catalogue;
}

/** Published holidays. Reads from D1 /api/travel/packages with SSR catalogue fallback. */
export function useLivePackages(initial?: TravelPackage[]): TravelPackage[] {
  const edited = useDb().packages;
  const [remote, setRemote] = useState<TravelPackage[] | null>(null);

  useEffect(() => {
    const controller = new AbortController();
    travelApi<TravelPackage[]>("packages", { signal: controller.signal })
      .then((rows) => { if (Array.isArray(rows) && rows.length) setRemote(rows); })
      .catch(() => {});
    return () => controller.abort();
  }, []);

  return useMemo(() => {
    const src = remote ?? edited ?? initial ?? catalogue;
    return src.filter((p) => p.published);
  }, [remote, edited, initial]);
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

export type LiveDeparture = PublishedDeparture & { pkg: TravelPackage; seatsLeft: number; endDate: string };

export function useLiveDepartures(packageSlug?: string, enabled = true) {
  const [data, setData] = useState<PublishedDeparture[] | null>(null);
  const [error, setError] = useState("");
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    if (!enabled) return;
    const controller = new AbortController();
    travelApi<PublishedDeparture[]>("departures", { signal: controller.signal })
      .then((rows) => { setData(rows); setError(""); })
      .catch(() => {
        if (!controller.signal.aborted) setError("Upcoming dates are temporarily unavailable.");
      });
    return () => controller.abort();
  }, [attempt, enabled]);

  const livePackages = useLivePackages();

  const departures = useMemo(() => (data ?? []).flatMap((d) => {
    if (packageSlug && d.packageSlug !== packageSlug) return [];
    const pkg = livePackages.find((p) => p.slug === d.packageSlug) ?? catalogue.find((p) => p.slug === d.packageSlug && p.published);
    return pkg ? [{ ...d, pkg, seatsLeft: Math.max(0, d.seatsTotal - d.seatsBooked - d.websiteSeats), endDate: d.endDate || addDays(d.startDate, pkg.nights) }] : [];
  }), [data, packageSlug, livePackages]);

  return { departures, hydrated: data !== null || Boolean(error), error, retry: () => setAttempt((value) => value + 1) };
}

export function addDays(iso: string, n: number) {
  const d = new Date(`${iso}T00:00:00`);
  d.setDate(d.getDate() + n);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}
