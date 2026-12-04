import path from "node:path";
import { initOpenNextCloudflareForDev } from "@opennextjs/cloudflare";
import type { NextConfig } from "next";

const cloudflareBuild = process.env.CLOUDFLARE_BUILD === "1";

if (process.env.NODE_ENV === "development") void initOpenNextCloudflareForDev({ remoteBindings: false });

const nextConfig: NextConfig = {
  allowedDevOrigins: ["127.0.0.1"],
  // OpenNext's Cache Components support is incomplete.
  cacheComponents: !cloudflareBuild,
  images: { qualities: [75, 85, 90], formats: ["image/avif", "image/webp"] },
  partialPrefetching: !cloudflareBuild,
  async headers() {
    return [
      {
        source: "/(.*)",
        headers: [
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "X-Frame-Options", value: "SAMEORIGIN" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
        ],
      },
    ];
  },
  async redirects() {
    return [
      { source: "/packages/north-india", destination: "/packages/shimla-manali-amritsar", permanent: true },
      { source: "/destinations/north-india", destination: "/destinations/shimla-manali-amritsar", permanent: true },
      { source: "/journal/north-india-for-two", destination: "/journal/shimla-manali-amritsar-for-two", permanent: true },
    ];
  },
  turbopack: {
    // The parent folder holds the old generated site; pin the root to this app.
    root: path.resolve(import.meta.dirname),
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
