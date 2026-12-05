"use client";
import { ListSkeleton } from "@/components/ui/loading-skeletons";

import { useCallback, useEffect, useState } from "react";
import { Download, RefreshCw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { downloadCsv } from "@/lib/travel/csv-export";
import { indiaDate } from "@/lib/travel/types";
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
    <section className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-1.5">
          {kinds.map((k) => (
            <Button key={k} size="sm" variant={filter === k ? "default" : "outline"} onClick={() => { if (k !== filter) { setItems(null); setError(""); setFilter(k); } }} className="uppercase text-xs">
              {k === "all" ? "All Services" : k}
            </Button>
          ))}
        </div>
        <Button size="sm" variant="outline" onClick={reload}><RefreshCw className="size-3.5" /> Refresh</Button>
      </div>

      {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
      {items === null && !error && <ListSkeleton label="Loading service enquiries…" />}
      {items?.length === 0 && <p className="rounded-2xl border bg-card p-6 text-sm text-muted-foreground">No {filter === "all" ? "service" : filter.toUpperCase()} enquiries yet.</p>}

      <ul className="grid gap-3">
        {items?.map((item) => <EnquiryRow key={item.id} item={item} onSaved={reload} />)}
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
    <details className="rounded-2xl border bg-card p-4">
      <summary className="flex cursor-pointer flex-wrap items-center justify-between gap-2">
        <span>
          <span className="mr-2 rounded-full bg-primary/10 px-2.5 py-0.5 font-mono text-[0.68rem] font-bold text-brand uppercase">{item.kind}</span>
          <span className="font-bold">{item.summary || item.name}</span>
        </span>
        <span className="text-xs text-muted-foreground uppercase">{item.status} · {item.reference} · {item.created_at.slice(0, 10)}</span>
      </summary>
      <div className="mt-4 grid gap-4 border-t pt-4 md:grid-cols-2">
        <div className="space-y-1.5 text-sm">
          <p className="font-bold">{item.name}</p>
          {item.phone && <p><a className="underline" href={`tel:${item.phone}`}>{item.phone}</a></p>}
          {item.email && <p><a className="underline" href={`mailto:${item.email}`}>{item.email}</a></p>}
          <pre className="mt-2 max-h-48 overflow-auto rounded-xl bg-muted/60 p-3 text-xs whitespace-pre-wrap">{JSON.stringify(item.details, null, 2)}</pre>
        </div>
        <div className="space-y-3">
          <div className="grid gap-3 sm:grid-cols-2">
            <label className="text-xs font-bold">Status
              <select value={status} onChange={(e) => setStatus(e.target.value)} className="mt-1 block h-9 w-full rounded-lg border bg-background px-2 text-sm">
                {statuses.map((s) => <option key={s} value={s}>{s}</option>)}
              </select>
            </label>
            <label className="text-xs font-bold">Follow-up date
              <Input type="date" value={followUp} onChange={(e) => setFollowUp(e.target.value)} className="mt-1 h-9" />
            </label>
          </div>
          <label className="block text-xs font-bold">Internal desk notes
            <Textarea rows={3} value={notes} onChange={(e) => setNotes(e.target.value)} className="mt-1" placeholder="Supplier quote, call outcome, next step..." />
          </label>
          <Button size="sm" disabled={busy} onClick={save}>{busy ? "Saving…" : "Save update"}</Button>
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
    <div className="grid gap-8 xl:grid-cols-[1.35fr_0.65fr] xl:items-start">
      <TestimonialsAdminManager />

      <section className="rounded-2xl border bg-card p-5">
        <div className="flex items-center justify-between gap-2">
          <h2 className="ui-heading text-lg">Newsletter &amp; Waitlist ({subs.length})</h2>
          {subs.length > 0 && (
            <Button
              size="sm"
              variant="outline"
              className="h-8 text-xs"
              onClick={() => downloadCsv(`through-vacations-subscribers-${indiaDate()}.csv`, ["Email", "Joined Date"], subs.map((s) => [s.email, s.createdAt.slice(0, 10)]))}
            >
              <Download className="size-3.5" /> CSV
            </Button>
          )}
        </div>
        {!loaded && <ListSkeleton count={3} label="Loading subscribers…" className="mt-3" />}
        {loadError && <p role="alert" className="mt-3 text-sm text-destructive">{loadError} <button type="button" onClick={() => setVersion(v => v + 1)} className="underline">Try again</button></p>}
        <ul className="mt-3 divide-y text-sm">
          {!loaded || loadError ? null : subs.length === 0 ? <li className="py-3 text-muted-foreground">No subscribers yet.</li> : subs.map((s) => (
            <li key={s.id} className="flex items-center justify-between py-2">
              <span className="truncate font-medium">{s.email}</span>
              <span className="text-xs text-muted-foreground">{s.createdAt.slice(0, 10)}</span>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
