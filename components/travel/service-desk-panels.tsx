"use client";

import { useEffect, useState } from "react";
import { Download } from "lucide-react";
import { ListSkeleton } from "@/components/ui/loading-skeletons";
import { downloadCsv } from "@/lib/travel/csv-export";
import { formatDay } from "@/lib/travel/dates";
import { indiaDate } from "@/lib/travel/types";
import { Land, RiseTitle } from "./corbel/primitives";
import { TestimonialsAdminManager } from "./testimonials-admin";

type SubscriberRow = { id: string; email: string; createdAt: string };

export function ReviewsAndSubscribersPanel() {
  const [loaded, setLoaded] = useState(false);
  const [loadError, setLoadError] = useState("");
  const [version, setVersion] = useState(0);
  const [subs, setSubs] = useState<SubscriberRow[]>([]);

  useEffect(() => {
    const controller = new AbortController();
    fetch("/api/services?kind=subscribers", { cache: "no-store", signal: controller.signal })
      .then(async (sRes) => {
        if (!sRes.ok) throw new Error("Could not load subscribers.");
        if (!controller.signal.aborted) {
          const d = (await sRes.json()) as { subscribers?: SubscriberRow[] };
          setSubs(d.subscribers ?? []);
          setLoadError("");
        }
      })
      .catch(() => { if (!controller.signal.aborted) setLoadError("Could not load subscribers."); })
      .finally(() => { if (!controller.signal.aborted) setLoaded(true); });
    return () => controller.abort();
  }, [version]);

  return (
    <section className="space-y-6">
      <RiseTitle
        title="Reviews"
        subtitle="Choose which reviews visitors see, and download your newsletter list."
      />

      <div className="grid gap-6 xl:grid-cols-[1.35fr_0.65fr] xl:items-start">
        <Land delay={0.05}>
          <TestimonialsAdminManager />
        </Land>

        <Land delay={0.1}>
          <div className="cb-pane p-5 sm:p-6">
            <div className="flex items-center justify-between gap-2">
              <h2 className="font-display text-lg font-bold text-[var(--cb-text)]">
                Newsletter list ({subs.length})
              </h2>
              {subs.length > 0 && (
                <button
                  type="button"
                  className="cb-btn cb-btn-sm"
                  onClick={() => downloadCsv(`through-vacations-subscribers-${indiaDate()}.csv`, ["Email", "Joined Date"], subs.map((s) => [s.email, s.createdAt.slice(0, 10)]))}
                >
                  <Download className="size-3.5" /> Download
                </button>
              )}
            </div>
            {!loaded && <ListSkeleton count={3} label="Loading subscribers…" className="mt-3" />}
            {loadError && (
              <p role="alert" className="mt-3 text-sm text-[var(--cb-down)]">
                {loadError} <button type="button" onClick={() => setVersion((v) => v + 1)} className="underline">Try again</button>
              </p>
            )}
            <ul className="mt-3 divide-y divide-[var(--cb-line)] text-sm">
              {!loaded || loadError ? null : subs.length === 0 ? (
                <li className="py-3 text-[var(--cb-muted)]">No subscribers yet.</li>
              ) : (
                subs.map((s) => (
                  <li key={s.id} className="cb-row flex items-center justify-between rounded-xl px-2 py-2.5">
                    <span className="truncate font-medium text-[var(--cb-text)]">{s.email}</span>
                    <span className="text-[13px] text-[var(--cb-muted)] tabular-nums">{formatDay(s.createdAt)}</span>
                  </li>
                ))
              )}
            </ul>
          </div>
        </Land>
      </div>
    </section>
  );
}
