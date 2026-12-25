/** A reason the server gave, so it can be shown as it is. */
export class CreatorApiError extends Error {}

export async function creatorsApi<T>(path: string, init?: { method: string; body: object; keepalive?: boolean }, signal?: AbortSignal): Promise<T> {
  const response = await fetch(`/api/admin/creators${path}`, {
    cache: "no-store", signal,
    ...(init ? { method: init.method, keepalive: init.keepalive, headers: { "Content-Type": "application/json" }, body: JSON.stringify(init.body) } : {}),
  });
  const data = (await response.json().catch(() => null)) as (T & { error?: string }) | null;
  if (!response.ok || !data) throw new CreatorApiError(data?.error || "The server could not do this. Please try again.");
  return data;
}

export const reasonFor = (cause: unknown) =>
  cause instanceof CreatorApiError ? cause.message : "Nothing was saved. Check your internet connection and try again.";
