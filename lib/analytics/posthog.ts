"use client";

import posthog from "posthog-js";

export type TravelAnalyticsEvent =
  | "package_viewed"
  | "booking_started"
  | "booking_submitted"
  | "seat_hold_submitted"
  | "quote_requested"
  | "trip_shaper_opened"
  | "whatsapp_clicked"
  | "phone_clicked"
  | "package_filtered";

let initialized = false;

export function markPostHogReady() {
  initialized = true;
}

export function isPostHogReady() {
  return initialized;
}

/**
 * Safe client-side PostHog capture helper.
 * Automatically no-ops on SSR, on /admin routes, or before PostHog is initialized.
 */
export function trackTravelEvent(
  event: TravelAnalyticsEvent,
  properties?: Record<string, string | number | boolean | null | undefined>,
) {
  if (typeof window === "undefined" || !initialized) return;
  if (window.location.pathname.startsWith("/admin")) return;
  try {
    posthog.capture(event, properties);
  } catch {
    // Analytics must never interrupt user flows
  }
}
