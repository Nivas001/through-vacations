"use client";

import { useEffect, useState } from "react";
import { travelApi } from "@/lib/travel/client";

export function useTravelFeed<T>(resource: string, interval = 0) {
  const [data, setData] = useState<T | null>(null);
  const [error, setError] = useState("");
  const [version, setVersion] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    let loading = false;
    async function load() {
      if (loading) return;
      loading = true;
      try {
        const result = await travelApi<T>(resource, { signal: controller.signal });
        if (controller.signal.aborted) return;
        setData(result);
        setError("");
      } catch (cause) {
        if (!controller.signal.aborted) setError(cause instanceof Error ? cause.message : "Couldn’t load this page.");
      } finally {
        loading = false;
      }
    }
    function onVisible() {
      if (document.visibilityState === "visible") void load();
    }
    void load();
    if (!interval) return () => controller.abort();
    const timer = window.setInterval(onVisible, interval);
    document.addEventListener("visibilitychange", onVisible);
    return () => {
      controller.abort();
      window.clearInterval(timer);
      document.removeEventListener("visibilitychange", onVisible);
    };
  }, [resource, interval, version]);

  return { data, setData, error, refresh: () => setVersion((value) => value + 1) };
}
