import type { MetadataRoute } from "next";
import { siteUrl } from "@/lib/site";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: {
      userAgent: "*",
      allow: "/",
      disallow: ["/admin", "/api/", "/book/", "/hero-preview", "/sign-in", "/sign-up", "/forgot-password", "/reset-password", "/profile", "/my-trip"],
    },
    sitemap: `${siteUrl}/sitemap.xml`,
  };
}
