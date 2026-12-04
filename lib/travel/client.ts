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

export function postTravel<T>(resource: string, body: object) {
  return travelApi<T>(resource, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
}
