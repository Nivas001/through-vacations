/** Posts to the email API and turns a refusal into a message the team can read. */
export async function postEmail<T>(body: string, signal?: AbortSignal): Promise<T> {
  const res = await fetch("/api/broadcasts", { method: "POST", headers: { "Content-Type": "application/json" }, body, signal });
  const json = (await res.json().catch(() => ({}))) as T & { error?: string };
  if (!res.ok) throw new Error(json.error || "Something went wrong. Please try again.");
  return json;
}
