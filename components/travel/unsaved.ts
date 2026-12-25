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
