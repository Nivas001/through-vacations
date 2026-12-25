/** Work kept for this browser tab only, because it can hold people's details. `null` clears it. */
export function keepUnsavedWork(key: string, value: object | null) {
  try {
    if (value) sessionStorage.setItem(key, JSON.stringify(value));
    else sessionStorage.removeItem(key);
  } catch {
    // Storage can be full or refused; the question asked before leaving still protects the changes.
  }
}

export function readUnsavedWork<T extends object>(key: string): Partial<T> {
  try {
    const value = JSON.parse(sessionStorage.getItem(key) ?? "null") as Partial<T> | null;
    return value && typeof value === "object" ? value : {};
  } catch {
    return {};
  }
}

const OWNER = "tv:work-of";
/** Unsaved work belongs to whoever typed it. On a shared computer, the next person never sees it. */
export function keepWorkOf(email: string) {
  try {
    if (sessionStorage.getItem(OWNER) === email) return;
    // Work kept before this was recorded has no owner yet, so it stays with the person who has the tab open.
    if (sessionStorage.getItem(OWNER)) for (const key of Object.keys(sessionStorage)) if (/^tv[:-]/.test(key)) sessionStorage.removeItem(key);
    sessionStorage.setItem(OWNER, email);
  } catch {
    // Nothing can be kept here either.
  }
}
