import { blankDraft, type EmailDraft } from "./draft";

type Unsaved = { draft: EmailDraft; step: number };
const KEY = "tv-email-unsaved";

/** Keeps a half-written email for this browser tab only, because it holds customers' addresses. */
export function keepUnsaved(value: Unsaved) {
  try {
    sessionStorage.setItem(KEY, JSON.stringify(value));
  } catch {
    // Storage can be full or refused; the leave-page warning still protects the email.
  }
}

export function clearUnsaved() {
  try {
    sessionStorage.removeItem(KEY);
  } catch {
    // Nothing was kept.
  }
}

export function readUnsaved(): Unsaved | null {
  try {
    const value = JSON.parse(sessionStorage.getItem(KEY) ?? "null") as Unsaved | null;
    return value?.draft ? { draft: { ...blankDraft(), ...value.draft }, step: Math.min(2, Math.max(0, Number(value.step) || 0)) } : null;
  } catch {
    return null;
  }
}
