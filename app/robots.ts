import type { MetadataRoute } from "next";
import { siteUrl } from "@/lib/site";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: {
      userAgent: "*",
      allow: "/",
      disallow: [
        "/admin",
        "/api/",
        "/book/",
        "/hero-preview",
        "/hero-lab",
        "/blur-highlight-preview",
        "/sign-in",
        "/sign-up",
        "/forgot-password",
        "/reset-password",
        "/profile",
        "/my-trip",
        "/invoice/",
        "/verify-invoice",
        "/ingest/",
      ],
    },
    sitemap: `${siteUrl}/sitemap.xml`,
    host: siteUrl,
  };
}
