"use client";

import { usePathname, useSearchParams } from "next/navigation";
import { useEffect, useRef } from "react";
import { registerPostHogClient, trackTravelEvent } from "@/lib/analytics/posthog";

const BUILD_TIME_KEY = process.env.NEXT_PUBLIC_POSTHOG_KEY || "";
const BUILD_TIME_HOST = process.env.NEXT_PUBLIC_POSTHOG_HOST || "https://us.i.posthog.com";

type PostHogClient = {
  init: (key: string, config: Record<string, unknown>) => void;
  capture: (event: string, properties?: Record<string, unknown>) => void;
};

/**
 * Privacy-safe PostHog Web Analytics & Session Replay provider.
 * - Lazily imports posthog-js after idle so analytics never blocks initial hydration or LCP
 * - Routes all traffic through first-party `/ingest` proxy (CSP-safe & ad-blocker resilient)
 * - Excludes `/admin` routes completely
 * - Masks all form inputs in session replays & respects Do-Not-Track
 * - Tracks SPA pageviews + key travel funnel events (package views, booking starts, WhatsApp/Phone clicks)
 */
export function PostHogProvider() {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const clientRef = useRef<PostHogClient | null>(null);
  const lastUrlRef = useRef<string | null>(null);

  useEffect(() => {
    if (typeof window === "undefined") return;
    if (window.location.pathname.startsWith("/admin")) return;
    if (clientRef.current) return;

    let cancelled = false;
    let idleId: number | null = null;
    let timerId: ReturnType<typeof setTimeout> | null = null;

    async function boot() {
      let key = BUILD_TIME_KEY;
      let uiHost = BUILD_TIME_HOST.includes("eu.") ? "https://eu.posthog.com" : "https://us.posthog.com";

      if (!key) {
        try {
          const res = await fetch("/api/analytics/config");
          if (res.ok) {
            const cfg = (await res.json()) as { enabled?: boolean; key?: string | null; uiHost?: string };
            if (cfg.enabled && cfg.key) {
              key = cfg.key;
              if (cfg.uiHost) uiHost = cfg.uiHost;
            }
          }
        } catch {
          return;
        }
      }

      if (cancelled || !key) return;

      // The check keeps this library out of the server's own code, where it is never used.
      const mod = typeof window === "undefined" ? null : await import("posthog-js");
      if (cancelled || !mod) return;
      const posthog = mod.default as unknown as PostHogClient;
      posthog.init(key, {
        api_host: "/ingest",
        ui_host: uiHost,
        capture_pageview: false,
        capture_pageleave: true,
        autocapture: true,
        respect_dnt: true,
        persistence: "localStorage+cookie",
        session_recording: {
          maskAllInputs: true,
          maskTextSelector: "[data-ph-mask]",
        },
        loaded: () => {
          registerPostHogClient(posthog);
        },
      });
      registerPostHogClient(posthog);
      clientRef.current = posthog;
      const currentUrl = window.location.href;
      lastUrlRef.current = currentUrl;
      posthog.capture("$pageview", { $current_url: currentUrl });
      captureRouteFunnelEvent(window.location.pathname);
    }

    const scheduleBoot = () => {
      void boot();
    };

    if (typeof window.requestIdleCallback === "function") {
      idleId = window.requestIdleCallback(scheduleBoot, { timeout: 2500 });
    } else {
      timerId = globalThis.setTimeout(scheduleBoot, 2000);
    }

    return () => {
      cancelled = true;
      if (idleId !== null && typeof window.cancelIdleCallback === "function") window.cancelIdleCallback(idleId);
      if (timerId !== null) globalThis.clearTimeout(timerId);
    };
  }, []);

  // Track SPA route changes
  useEffect(() => {
    const posthog = clientRef.current;
    if (!posthog || typeof window === "undefined") return;
    if (!pathname || pathname.startsWith("/admin")) return;
    const query = searchParams?.toString();
    const url = `${window.location.origin}${pathname}${query ? `?${query}` : ""}`;
    if (lastUrlRef.current === url) return;
    lastUrlRef.current = url;
    posthog.capture("$pageview", { $current_url: url });
    captureRouteFunnelEvent(pathname);
  }, [pathname, searchParams]);

  // Delegated listener for WhatsApp & Phone CTA clicks across the entire public site
  useEffect(() => {
    if (typeof window === "undefined") return;
    const onClick = (event: MouseEvent) => {
      if (window.location.pathname.startsWith("/admin")) return;
      const target = event.target as HTMLElement | null;
      const anchor = target?.closest?.("a[href]") as HTMLAnchorElement | null;
      if (!anchor) return;
      const href = anchor.getAttribute("href") || "";
      const label = (anchor.textContent || anchor.getAttribute("aria-label") || "").trim().slice(0, 80);

      if (href.includes("wa.me") || href.includes("api.whatsapp.com")) {
        trackTravelEvent("whatsapp_clicked", {
          path: window.location.pathname,
          label: label || "WhatsApp CTA",
        });
      } else if (href.startsWith("tel:")) {
        trackTravelEvent("phone_clicked", {
          path: window.location.pathname,
          label: label || "Phone CTA",
        });
      }
    };
    document.addEventListener("click", onClick, { capture: true, passive: true });
    return () => document.removeEventListener("click", onClick, { capture: true });
  }, []);

  return null;
}

function captureRouteFunnelEvent(pathname: string) {
  const pkgMatch = pathname.match(/^\/packages\/([^/]+)$/);
  if (pkgMatch) {
    trackTravelEvent("package_viewed", { slug: decodeURIComponent(pkgMatch[1]), path: pathname });
    return;
  }
  const bookMatch = pathname.match(/^\/book\/([^/]+)$/);
  if (bookMatch) {
    trackTravelEvent("booking_started", { slug: decodeURIComponent(bookMatch[1]), path: pathname });
    return;
  }
  if (pathname === "/trip-shaper") {
    trackTravelEvent("trip_shaper_opened", { path: pathname });
  }
}
