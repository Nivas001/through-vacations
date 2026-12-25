"use client";
import { useState } from "react";
import { toast } from "sonner";
import { invalidateLiveCache } from "@/lib/data/live";
import { postTravel } from "@/lib/travel/client";
import type { CmsKey } from "@/lib/travel/types";
import { useTravelFeed } from "./use-travel-feed";

/** One website collection: what is saved, what is being edited, and saving it. */
export function useCms<T>(key: CmsKey, fallback: T) {
  const { data, setData, error, refresh } = useTravelFeed<{ key: string; data: T | null }>(`cms?key=${key}`);
  const [draft, setDraft] = useState<T | null>(null);
  const [saving, setSaving] = useState(false);
  const value = draft ?? data?.data ?? fallback;

  async function save(message: string, next: T = value): Promise<boolean> {
    setSaving(true);
    try {
      await postTravel("cms", { key, data: next });
      setData({ key, data: next });
      setDraft(null);
      invalidateLiveCache(`cms:${key}`);
      toast.success(message);
      return true;
    } catch (cause) {
      toast.error(cause instanceof Error ? cause.message : "These changes could not be saved. Please try again.");
      return false;
    } finally {
      setSaving(false);
    }
  }

  return { value, setDraft, save, saving, changed: draft !== null, loaded: Boolean(data), error, refresh };
}
