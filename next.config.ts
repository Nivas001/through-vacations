import path from "node:path";
import { initOpenNextCloudflareForDev } from "@opennextjs/cloudflare";
import type { NextConfig } from "next";

const cloudflareBuild = process.env.CLOUDFLARE_BUILD === "1";
const development = process.env.NODE_ENV === "development";

if (development) void initOpenNextCloudflareForDev({ remoteBindings: false });

const contentSecurityPolicy = [
  "default-src 'self'",
  // WebAssembly (not eval) lays out the PDFs made in the admin.
  // Next's prerendered bootstrap, next-themes, and paletteScript use inline script elements.
  `script-src 'self' 'unsafe-inline'${development ? " 'unsafe-eval'" : ""} 'wasm-unsafe-eval'`,
  "script-src-attr 'none'",
  "style-src 'self' 'unsafe-inline'",
  // HTTPS covers OpenStreetMap tiles and externally hosted CMS and account images.
  "img-src 'self' data: blob: https:",
  "font-src 'self'",
  `connect-src 'self'${development ? " ws://localhost:* ws://127.0.0.1:*" : ""}`,
  // blob: shows a PDF that was just made in the browser.
  "frame-src 'self' blob: https://www.google.com",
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
  experimental: {
    optimizePackageImports: ["lucide-react", "date-fns", "recharts", "motion", "@base-ui/react"],
  },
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
          ...(!development
            ? [{ key: "Strict-Transport-Security", value: "max-age=31536000; includeSubDomains" }]
            : []),
        ],
      },
      {
        // A customer's private quotation page: never listed, never stored, and its address is never passed on to another site.
        source: "/q/:path*",
        headers: [
          { key: "X-Robots-Tag", value: "noindex, nofollow, noarchive" },
          { key: "Referrer-Policy", value: "no-referrer" },
          { key: "Cache-Control", value: "private, no-store" },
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
