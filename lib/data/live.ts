"use client";
// What the public website reads. Every hook takes the published defaults the server rendered with,
// and swaps in the travel desk's edits once the browser store has loaded. When the database is
// connected, the server will render with the database rows and these hooks become a thin pass-through.
import { useEffect, useMemo, useState } from "react";
import type { Branch, FaqItem, SiteSettings, TravelPackage } from "../types";
import type { Story } from "../mock/stories";
import { packages as catalogue } from "../mock/packages";
import { stories as defaultStories } from "../mock/stories";
import { defaultFaqs } from "../mock/faqs";
import { useDb } from "./store";
import { travelApi } from "@/lib/travel/client";
import type { PublishedDeparture } from "@/lib/travel/types";

/** Every holiday, drafts included: for lookups that must still resolve a hidden trip (bookings, offers). */
export function useAllPackages(): TravelPackage[] {
  return useDb().packages ?? catalogue;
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
  return useDb().stories ?? initial;
}

export function useLiveFaqs(): FaqItem[] {
  const faqs = useDb().faqs ?? defaultFaqs;
  return useMemo(() => faqs.filter((f) => f.published && f.q.trim()), [faqs]);
}

export function useLiveSettings(): SiteSettings {
  return useDb().settings;
}

export function useLiveBranches(): Branch[] {
  return useDb().branches;
}

/** Contact links built from the settings the travel desk saved. */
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
