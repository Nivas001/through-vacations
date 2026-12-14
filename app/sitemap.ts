import type { MetadataRoute } from "next";
import { getDestinations, getPackages } from "@/lib/data/packages";
import { stories } from "@/lib/mock/stories";
import { siteUrl } from "@/lib/site";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const now = new Date();
  const corePages: Array<{ path: string; priority: number; freq: "daily" | "weekly" | "monthly" }> = [
    { path: "", priority: 1.0, freq: "daily" },
    { path: "/pondicherry-tours", priority: 0.95, freq: "weekly" },
    { path: "/domestic", priority: 0.95, freq: "weekly" },
    { path: "/international", priority: 0.95, freq: "weekly" },
    { path: "/combos", priority: 0.95, freq: "weekly" },
    { path: "/upcoming", priority: 0.95, freq: "daily" },
    { path: "/creator-opportunities", priority: 0.85, freq: "weekly" },
    { path: "/creator-opportunities/track", priority: 0.5, freq: "monthly" },
    { path: "/services", priority: 0.9, freq: "weekly" },
    { path: "/packages", priority: 0.85, freq: "weekly" },
    { path: "/destinations", priority: 0.85, freq: "weekly" },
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

  return [
    ...corePages.map((p) => ({ url: `${siteUrl}${p.path}`, lastModified: now, changeFrequency: p.freq, priority: p.priority })),
    ...(await getPackages()).map((p) => ({ url: `${siteUrl}/packages/${p.slug}`, lastModified: now, changeFrequency: "weekly" as const, priority: 0.85 })),
    ...(await getDestinations()).map((d) => ({ url: `${siteUrl}/destinations/${d.slug}`, lastModified: now, changeFrequency: "monthly" as const, priority: 0.7 })),
    ...stories.map((s) => ({ url: `${siteUrl}/journal/${s.slug}`, lastModified: now, changeFrequency: "monthly" as const, priority: 0.6 })),
  ];
}
