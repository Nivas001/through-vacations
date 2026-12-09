import { trackTravelEvent } from "@/lib/analytics/posthog";

export class TravelApiError extends Error {
  constructor(message: string, readonly status: number) {
    super(message);
  }
}

export async function travelApi<T>(resource: string, init?: RequestInit): Promise<T> {
  const response = await fetch(`/api/travel/${resource}`, { cache: "no-store", ...init });
  const body = await response.json().catch(() => null);
  if (!response.ok) {
    throw new TravelApiError(body?.error ?? "The travel desk is temporarily unavailable. Please try again.", response.status);
  }
  return body as T;
}

export async function postTravel<T>(resource: string, body: object) {
  const result = await travelApi<T>(resource, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });

  const payload = body as Record<string, unknown>;
  if (resource === "booking") {
    const isHold = Boolean(payload.departureId);
    trackTravelEvent(isHold ? "seat_hold_submitted" : "booking_submitted", {
      slug: typeof payload.packageSlug === "string" ? payload.packageSlug : undefined,
      seats: typeof payload.seats === "number" ? payload.seats : undefined,
      kind: isHold ? "seat_hold" : "booking",
    });
  } else if (resource === "quote") {
    trackTravelEvent("quote_requested", {
      destination: typeof payload.destination === "string" ? payload.destination : undefined,
    });
  }

  return result;
}
