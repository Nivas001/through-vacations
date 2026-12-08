import { PostHog } from "posthog-node";

let posthogServer: PostHog | null = null;
let warned = false;

// Returns null (and never throws) when PostHog is not configured, so the app boots without PostHog keys.
export function getPostHogServer(): PostHog | null {
  const token = process.env.NEXT_PUBLIC_POSTHOG_PROJECT_TOKEN?.trim();
  if (!token) {
    if (!warned && process.env.NODE_ENV !== "production") {
      warned = true;
      console.warn(
        "NEXT_PUBLIC_POSTHOG_PROJECT_TOKEN variable required by PostHog is missing or un-configured, this causes events to be silently missed. This error stops appearing once NEXT_PUBLIC_POSTHOG_PROJECT_TOKEN is configured",
      );
    }
    return null;
  }
  posthogServer ??= new PostHog(token, {
    host: process.env.NEXT_PUBLIC_POSTHOG_HOST?.trim() || undefined,
    // Server handlers are short-lived: send immediately.
    flushAt: 1,
    flushInterval: 0,
    requestTimeout: 2000,
    fetchRetryCount: 0,
    enableExceptionAutocapture: process.env.NEXT_RUNTIME === "nodejs",
  });
  return posthogServer;
}

/**
 * Captures a server-side event from a route handler and awaits a bounded flush (handlers are torn down after responding).
 * Attribution: the authenticated user id when known; otherwise the distinct/session ids posthog-js forwards in
 * X-POSTHOG-* headers (analytics only, client-controlled); with neither, the event is personless. Never throws.
 */
export async function captureServerEvent(
  request: Request,
  userId: string | null | undefined,
  event: string,
  properties: Record<string, unknown> = {},
): Promise<void> {
  try {
    const posthog = getPostHogServer();
    if (!posthog) return;
    const headerId = request.headers.get("x-posthog-distinct-id")?.trim();
    const sessionId = request.headers.get("x-posthog-session-id")?.trim();
    const distinctId = userId || headerId || undefined;
    posthog.capture({
      distinctId: distinctId ?? crypto.randomUUID(),
      event,
      properties: {
        ...properties,
        ...(sessionId ? { $session_id: sessionId } : {}),
        ...(distinctId ? {} : { $process_person_profile: false }),
      },
    });
    await posthog.flush().catch(() => {});
  } catch {
    // Analytics must never fail the request.
  }
}
