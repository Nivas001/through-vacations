export async function documentsApi<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(`/api/documents/${path}`, { cache: "no-store", ...init }).catch(() => {
    if (init?.signal?.aborted) throw new DOMException("Stopped", "AbortError");
    throw new Error("No connection. Check your internet, then try again.");
  });
  const body = (await res.json().catch(() => null)) as (T & { error?: string }) | null;
  if (!res.ok || !body) throw new Error(body?.error ?? "That didn't work. Please try again.");
  return body;
}

export const postDocuments = <T,>(path: string, body: object) =>
  documentsApi<T>(path, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });

export const reasonOf = (cause: unknown) => (cause instanceof Error ? cause.message : "That didn't work. Please try again.");
