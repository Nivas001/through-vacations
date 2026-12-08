import path from "node:path";
import { initOpenNextCloudflareForDev } from "@opennextjs/cloudflare";
import type { NextConfig } from "next";

const cloudflareBuild = process.env.CLOUDFLARE_BUILD === "1";
const development = process.env.NODE_ENV === "development";

if (development) void initOpenNextCloudflareForDev({ remoteBindings: false });

// Proxy PostHog through this origin, to the region in NEXT_PUBLIC_POSTHOG_HOST: us.i.posthog.com or eu.i.posthog.com.
const posthogApiHost = new URL(process.env.NEXT_PUBLIC_POSTHOG_HOST || "https://us.i.posthog.com").hostname;
const posthogAssetHost = posthogApiHost.replace(".i.posthog.com", "-assets.i.posthog.com");

const contentSecurityPolicy = [
  "default-src 'self'",
  // Next's prerendered bootstrap, next-themes, and paletteScript use inline script elements.
  `script-src 'self' 'unsafe-inline'${development ? " 'unsafe-eval'" : ""}`,
  "script-src-attr 'none'",
  "style-src 'self' 'unsafe-inline'",
  // HTTPS covers OpenStreetMap tiles and externally hosted CMS and account images.
  "img-src 'self' data: blob: https:",
  "font-src 'self'",
  `connect-src 'self'${development ? " ws://localhost:* ws://127.0.0.1:*" : ""}`,
  "frame-src 'self' https://www.google.com",
  // PostHog session replay runs its recorder in a blob: worker.
  "worker-src 'self' blob:",
  "frame-ancestors 'self'",
  "object-src 'none'",
  "base-uri 'none'",
  "form-action 'self'",
].join("; ");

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
          { key: "Content-Security-Policy", value: contentSecurityPolicy },
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "X-Frame-Options", value: "SAMEORIGIN" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
        ],
      },
    ];
  },
  // Required to support PostHog trailing slash API requests.
  skipTrailingSlashRedirect: true,
  async rewrites() {
    return [
      { source: "/ingest/static/:path*", destination: `https://${posthogAssetHost}/static/:path*` },
      { source: "/ingest/array/:path*", destination: `https://${posthogAssetHost}/array/:path*` },
      { source: "/ingest/:path*", destination: `https://${posthogApiHost}/:path*` },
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
