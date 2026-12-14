"use client";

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

type PostHogLike = {
  capture: (event: string, properties?: Record<string, unknown>) => void;
};

let initialized = false;
let activeClient: PostHogLike | null = null;

export function registerPostHogClient(client: PostHogLike) {
  activeClient = client;
  initialized = true;
}

export function markPostHogReady() {
  initialized = true;
}

export function isPostHogReady() {
  return initialized && activeClient !== null;
}

/**
 * Safe client-side PostHog capture helper.
 * Automatically no-ops on SSR, on /admin routes, or before PostHog is lazily initialized.
 */
export function trackTravelEvent(
  event: TravelAnalyticsEvent,
  properties?: Record<string, string | number | boolean | null | undefined>,
) {
  if (typeof window === "undefined" || !initialized || !activeClient) return;
  if (window.location.pathname.startsWith("/admin")) return;
  try {
    activeClient.capture(event, properties);
  } catch {
    // Analytics must never interrupt user flows
  }
}
