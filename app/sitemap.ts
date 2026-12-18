import type { MetadataRoute } from "next";
import { getDestinations, getPackages } from "@/lib/data/packages";
import { stories } from "@/lib/mock/stories";
import { absoluteUrl, SITE_CONTENT_DATE } from "@/lib/seo";
import { siteUrl } from "@/lib/site";
import { departures as listDepartures, travelDb } from "@/lib/travel/db";
import type { PublishedDeparture } from "@/lib/travel/types";

async function loadUpcomingDepartures(): Promise<PublishedDeparture[]> {
  if (process.env.NEXT_PHASE === "phase-production-build") return [];
  try {
    const db = await travelDb();
    const today = new Date().toISOString().slice(0, 10);
    return await listDepartures(db, today);
  } catch {
    return [];
  }
}

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const contentDate = new Date(SITE_CONTENT_DATE);
  const liveDate = new Date();

  const corePages: Array<{ path: string; priority: number; freq: "daily" | "weekly" | "monthly" }> = [
    { path: "", priority: 1.0, freq: "daily" },
    { path: "/pondicherry-tours", priority: 0.95, freq: "weekly" },
    { path: "/domestic", priority: 0.95, freq: "weekly" },
    { path: "/international", priority: 0.95, freq: "weekly" },
    { path: "/combos", priority: 0.95, freq: "weekly" },
    { path: "/upcoming", priority: 0.95, freq: "daily" },
    { path: "/services", priority: 0.9, freq: "weekly" },
    { path: "/packages", priority: 0.85, freq: "weekly" },
    { path: "/destinations", priority: 0.85, freq: "weekly" },
    { path: "/creator-opportunities", priority: 0.85, freq: "weekly" },
    { path: "/creator-opportunities/apply", priority: 0.75, freq: "weekly" },
    { path: "/creator-opportunities/track", priority: 0.45, freq: "monthly" },
    { path: "/plan", priority: 0.8, freq: "weekly" },
    { path: "/offers", priority: 0.8, freq: "weekly" },
    { path: "/couples", priority: 0.8, freq: "weekly" },
    { path: "/trip-shaper", priority: 0.75, freq: "weekly" },
    { path: "/testimonials", priority: 0.75, freq: "weekly" },
    { path: "/gallery", priority: 0.7, freq: "weekly" },
    { path: "/journal", priority: 0.7, freq: "weekly" },
    { path: "/about", priority: 0.7, freq: "monthly" },
    { path: "/how-it-works", priority: 0.7, freq: "monthly" },
    { path: "/faq", priority: 0.7, freq: "monthly" },
    { path: "/contact", priority: 0.7, freq: "monthly" },
    { path: "/travel-information", priority: 0.6, freq: "monthly" },
    { path: "/time-zones", priority: 0.5, freq: "monthly" },
    { path: "/terms", priority: 0.4, freq: "monthly" },
    { path: "/privacy", priority: 0.4, freq: "monthly" },
    { path: "/cancellation-policy", priority: 0.4, freq: "monthly" },
    { path: "/refund-policy", priority: 0.4, freq: "monthly" },
    { path: "/disclaimer", priority: 0.4, freq: "monthly" },
    { path: "/credits", priority: 0.3, freq: "monthly" },
  ];

  const [packages, destinations, upcoming] = await Promise.all([
    getPackages(),
    getDestinations(),
    loadUpcomingDepartures(),
  ]);

  const packageImages = new Map(packages.map((p) => [p.slug, p.image]));

  return [
    ...corePages.map((p) => ({
      url: `${siteUrl}${p.path}`,
      lastModified: p.freq === "daily" ? liveDate : contentDate,
      changeFrequency: p.freq,
      priority: p.priority,
    })),
    ...upcoming.map((dep) => {
      const img = packageImages.get(dep.packageSlug);
      return {
        url: `${siteUrl}/upcoming/${dep.id}`,
        lastModified: liveDate,
        changeFrequency: "daily" as const,
        priority: 0.85,
        ...(img ? { images: [absoluteUrl(img)] } : {}),
      };
    }),
    ...packages.map((p) => ({
      url: `${siteUrl}/packages/${p.slug}`,
      lastModified: contentDate,
      changeFrequency: "weekly" as const,
      priority: 0.85,
      ...(p.image ? { images: [absoluteUrl(p.image)] } : {}),
    })),
    ...destinations.map((d) => ({
      url: `${siteUrl}/destinations/${d.slug}`,
      lastModified: contentDate,
      changeFrequency: "monthly" as const,
      priority: 0.7,
      ...(d.image ? { images: [absoluteUrl(d.image)] } : {}),
    })),
    ...stories.map((s) => ({
      url: `${siteUrl}/journal/${s.slug}`,
      lastModified: contentDate,
      changeFrequency: "monthly" as const,
      priority: 0.6,
      ...(s.image ? { images: [absoluteUrl(s.image)] } : {}),
    })),
  ];
}
