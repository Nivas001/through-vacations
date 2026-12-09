"use client";

import { useCallback, useEffect, useState } from "react";
import { Download, RefreshCw } from "lucide-react";
import { Input } from "@/components/ui/input";
import { ListSkeleton } from "@/components/ui/loading-skeletons";
import { Textarea } from "@/components/ui/textarea";
import { downloadCsv } from "@/lib/travel/csv-export";
import { indiaDate } from "@/lib/travel/types";
import { Land, RiseTitle, Segmented, StatusDot } from "./corbel/primitives";
import { TestimonialsAdminManager } from "./testimonials-admin";

type ServiceEnquiry = {
  id: string;
  reference: string;
  kind: "flight" | "passport" | "b2b" | "contact" | "callback";
  status: string;
  branch: string;
  name: string;
  email: string;
  phone: string;
  summary: string;
  details: Record<string, unknown>;
  internal_notes: string;
  follow_up: string | null;
  created_at: string;
};

type SubscriberRow = { id: string; email: string; createdAt: string };

const statuses = ["new", "contacted", "quoted", "confirmed", "closed", "archived"] as const;
const kinds = ["all", "b2b", "flight", "passport", "contact", "callback"] as const;

function enquiryTone(status: string): "success" | "warn" | "info" | "neutral" {
  if (status === "confirmed") return "success";
  if (status === "quoted" || status === "contacted") return "warn";
  if (status === "new") return "info";
  return "neutral";
}

export function ServiceEnquiriesPanel() {
  const [filter, setFilter] = useState<(typeof kinds)[number]>("all");
  const [items, setItems] = useState<ServiceEnquiry[] | null>(null);
  const [error, setError] = useState("");
  const [version, setVersion] = useState(0);

  const reload = useCallback(() => setVersion((v) => v + 1), []);

  useEffect(() => {
    const controller = new AbortController();
    fetch(`/api/services?kind=${filter}`, { cache: "no-store", signal: controller.signal })
      .then(async (res) => {
        const data = (await res.json()) as { enquiries?: ServiceEnquiry[]; error?: string };
        if (!res.ok) throw new Error(data.error || "Could not load service enquiries.");
        if (!controller.signal.aborted) {
          setItems(data.enquiries ?? []);
          setError("");
        }
      })
      .catch((cause) => {
        if (!controller.signal.aborted) setError(cause instanceof Error ? cause.message : "Could not load enquiries.");
      });
    return () => controller.abort();
  }, [filter, version]);

  return (
    <section className="space-y-6">
      <RiseTitle
        title="Service Enquiries"
        subtitle="B2B partnerships, flight bookings, passport assistance, callbacks, and contact desk messages."
        actions={
          <button type="button" onClick={reload} className="cb-btn cb-btn-sm">
            <RefreshCw className="size-3.5" /> Refresh
          </button>
        }
      />

      <Land delay={0.05}>
        <Segmented
          layoutId="cb-enq-kind"
          value={filter}
          onChange={(k) => {
            if (k !== filter) {
              setItems(null);
              setError("");
              setFilter(k);
            }
          }}
          items={kinds.map((k) => ({ id: k, label: k === "all" ? "All Services" : k.toUpperCase() }))}
        />
      </Land>

      {error && <p role="alert" className="rounded-2xl bg-[var(--cb-down-soft)] p-3 text-sm text-[var(--cb-down)]">{error}</p>}
      {items === null && !error && <ListSkeleton label="Loading service enquiries…" />}
      {items?.length === 0 && (
        <p className="cb-pane p-8 text-center text-sm text-[var(--cb-muted)]">
          No {filter === "all" ? "service" : filter.toUpperCase()} enquiries yet.
        </p>
      )}

      <ul className="grid gap-3">
        {items?.map((item, idx) => (
          <Land key={item.id} delay={Math.min(idx * 0.03, 0.25)}>
            <EnquiryRow item={item} onSaved={reload} />
          </Land>
        ))}
      </ul>
    </section>
  );
}

function EnquiryRow({ item, onSaved }: { item: ServiceEnquiry; onSaved: () => void }) {
  const [status, setStatus] = useState(item.status);
  const [notes, setNotes] = useState(item.internal_notes || "");
  const [followUp, setFollowUp] = useState(item.follow_up || "");
  const [busy, setBusy] = useState(false);

  async function save() {
    setBusy(true);
    try {
      await fetch("/api/services", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "update_enquiry", id: item.id, status, internalNotes: notes, followUp }),
      });
      onSaved();
    } finally {
      setBusy(false);
    }
  }

  return (
    <details className="cb-pane p-4 sm:p-5">
      <summary className="flex cursor-pointer flex-wrap items-center justify-between gap-2">
        <span className="flex items-center gap-2">
          <span className="rounded-full bg-[var(--cb-primary-soft)] px-2.5 py-0.5 font-mono text-[10px] font-bold text-[var(--cb-primary-ink)] uppercase">
            {item.kind}
          </span>
          <span className="font-semibold text-[var(--cb-text)]">{item.summary || item.name}</span>
        </span>
        <span className="flex items-center gap-2.5 text-xs text-[var(--cb-muted)]">
          <StatusDot status={enquiryTone(item.status)} label={item.status} />
          <span className="font-mono text-[11px]">{item.reference}</span>
          <span>{item.created_at.slice(0, 10)}</span>
        </span>
      </summary>
      <div className="mt-4 grid gap-4 border-t border-[var(--cb-line)] pt-4 md:grid-cols-2">
        <div className="space-y-1.5 text-sm">
          <p className="font-bold text-[var(--cb-text)]">{item.name}</p>
          {item.phone && <p><a className="text-[var(--cb-primary)] underline" href={`tel:${item.phone}`}>{item.phone}</a></p>}
          {item.email && <p><a className="text-[var(--cb-primary)] underline" href={`mailto:${item.email}`}>{item.email}</a></p>}
          <pre className="mt-2 max-h-48 overflow-auto rounded-2xl bg-[var(--cb-well)] p-3 text-xs whitespace-pre-wrap text-[var(--cb-text)]">
            {JSON.stringify(item.details, null, 2)}
          </pre>
        </div>
        <div className="space-y-3">
          <div className="grid gap-3 sm:grid-cols-2">
            <label className="text-xs font-bold text-[var(--cb-muted)]">Status
              <select value={status} onChange={(e) => setStatus(e.target.value)} className="mt-1 block h-9 w-full rounded-xl border border-[var(--cb-line-2)] bg-[var(--cb-glass-2)] px-2.5 text-sm">
                {statuses.map((s) => <option key={s} value={s}>{s}</option>)}
              </select>
            </label>
            <label className="text-xs font-bold text-[var(--cb-muted)]">Follow-up date
              <Input type="date" value={followUp} onChange={(e) => setFollowUp(e.target.value)} className="mt-1 h-9" />
            </label>
          </div>
          <label className="block text-xs font-bold text-[var(--cb-muted)]">Internal desk notes
            <Textarea rows={3} value={notes} onChange={(e) => setNotes(e.target.value)} className="mt-1" placeholder="Supplier quote, call outcome, next step..." />
          </label>
          <button type="button" disabled={busy} onClick={save} className="cb-btn cb-btn-ink cb-btn-sm disabled:opacity-50">
            {busy ? "Saving…" : "Save update"}
          </button>
        </div>
      </div>
    </details>
  );
}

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
        title="Reviews & Subscribers"
        subtitle="Moderate published traveller testimonials and export your newsletter & waitlist audience."
      />

      <div className="grid gap-6 xl:grid-cols-[1.35fr_0.65fr] xl:items-start">
        <Land delay={0.05}>
          <TestimonialsAdminManager />
        </Land>

        <Land delay={0.1}>
          <div className="cb-pane p-5 sm:p-6">
            <div className="flex items-center justify-between gap-2">
              <h2 className="font-display text-lg font-bold text-[var(--cb-text)]">
                Newsletter &amp; Waitlist ({subs.length})
              </h2>
              {subs.length > 0 && (
                <button
                  type="button"
                  className="cb-btn cb-btn-sm"
                  onClick={() => downloadCsv(`through-vacations-subscribers-${indiaDate()}.csv`, ["Email", "Joined Date"], subs.map((s) => [s.email, s.createdAt.slice(0, 10)]))}
                >
                  <Download className="size-3.5" /> CSV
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
                    <span className="text-xs text-[var(--cb-muted)] tabular-nums">{s.createdAt.slice(0, 10)}</span>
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
