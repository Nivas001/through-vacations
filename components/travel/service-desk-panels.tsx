"use client";

import { useCallback, useEffect, useId, useState } from "react";
import { Download, Mail, MessageCircle, Phone, RefreshCw } from "lucide-react";
import { toast } from "sonner";
import { Input } from "@/components/ui/input";
import { ListSkeleton } from "@/components/ui/loading-skeletons";
import { Textarea } from "@/components/ui/textarea";
import { formatIndianPhoneDisplay, toWhatsAppDigits } from "@/lib/phone";
import { downloadCsv } from "@/lib/travel/csv-export";
import { formatDay } from "@/lib/travel/dates";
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
        title="Enquiries"
        subtitle="Messages, call-back requests, flights, passports and travel agents."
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
          items={kinds.map((k) => ({ id: k, label: k === "all" ? "All" : KIND_LABELS[k] }))}
        />
      </Land>

      {error && <p role="alert" className="rounded-2xl bg-[var(--cb-down-soft)] p-3 text-sm text-[var(--cb-down)]">{error}</p>}
      {items === null && !error && <ListSkeleton label="Loading service enquiries…" />}
      {items?.length === 0 && (
        <p className="cb-pane p-8 text-center text-sm text-[var(--cb-muted)]">
          {filter === "all" ? "No enquiries yet. New ones from the website appear here." : `No enquiries of this type yet.`}
        </p>
      )}

      <ul className="grid gap-3">
        {items?.map((item) => <EnquiryRow key={item.id} item={item} onSaved={reload} />)}
      </ul>
    </section>
  );
}

const KIND_LABELS: Record<ServiceEnquiry["kind"], string> = { b2b: "Travel agent", flight: "Flight", passport: "Passport", contact: "Message", callback: "Call back" };
const STATUS_LABELS: Record<string, string> = { new: "New", contacted: "Contacted", quoted: "Quoted", confirmed: "Confirmed", closed: "Closed", archived: "Archived" };

/** "departDate" becomes "Depart date"; dates and yes/no answers read naturally. */
function detailRows(details: Record<string, unknown>): [string, string][] {
  const hidden = new Set(["name", "email", "phone", "website", "kind", "source"]);
  return Object.entries(details).flatMap(([key, value]): [string, string][] => {
    if (hidden.has(key) || value === null || value === undefined || value === "" || (Array.isArray(value) && !value.length)) return [];
    const label = key.replace(/([a-z])([A-Z])/g, "$1 $2").replaceAll("_", " ").toLowerCase();
    const text = typeof value === "boolean" ? (value ? "Yes" : "No") : Array.isArray(value) ? value.map(String).join(", ") : typeof value === "object" ? detailRows(value as Record<string, unknown>).map(([k, v]) => `${k}: ${v}`).join(", ") : formatDay(String(value));
    return text ? [[label.charAt(0).toUpperCase() + label.slice(1), text]] : [];
  });
}

function EnquiryRow({ item, onSaved }: { item: ServiceEnquiry; onSaved: () => void }) {
  const [open, setOpen] = useState(false);
  const [status, setStatus] = useState(item.status);
  const [notes, setNotes] = useState(item.internal_notes || "");
  const [followUp, setFollowUp] = useState(item.follow_up || "");
  const [busy, setBusy] = useState(false);
  const panel = useId();
  const rows = detailRows(item.details ?? {});
  const whatsapp = item.phone ? toWhatsAppDigits(item.phone) : "";

  async function save() {
    setBusy(true);
    try {
      const res = await fetch("/api/services", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "update_enquiry", id: item.id, status, internalNotes: notes, followUp }),
      });
      const data = (await res.json().catch(() => ({}))) as { error?: string };
      if (!res.ok) throw new Error(data.error || "This update could not be saved.");
      toast.success("Enquiry updated");
      onSaved();
    } catch (cause) {
      toast.error(cause instanceof Error ? cause.message : "This update could not be saved.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <li className="cb-pane p-4 sm:p-5">
      <div className="flex flex-wrap items-start justify-between gap-x-6 gap-y-3">
        <div className="min-w-0 flex-1 basis-64">
          <p className="flex flex-wrap items-center gap-2 text-base font-semibold text-[var(--cb-text)]">
            {item.name}
            <StatusDot status={enquiryTone(item.status)} label={STATUS_LABELS[item.status] ?? item.status} />
          </p>
          <p className="mt-1 text-sm text-[var(--cb-text)]">{item.summary}</p>
          <p className="mt-1 text-[13px] text-[var(--cb-muted)]">
            {KIND_LABELS[item.kind]} · {formatDay(item.created_at)}{item.follow_up ? ` · Follow up on ${formatDay(item.follow_up)}` : ""}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {item.phone && <a className="cb-btn cb-btn-sm" href={`tel:${item.phone}`}><Phone className="size-3.5" /> {formatIndianPhoneDisplay(item.phone)}</a>}
          {whatsapp && <a className="cb-btn cb-btn-sm" href={`https://wa.me/${whatsapp}?text=${encodeURIComponent(`Hi ${item.name}, this is Through Vacations about your enquiry.`)}`} target="_blank" rel="noreferrer"><MessageCircle className="size-3.5" /> WhatsApp</a>}
          {item.email && <a className="cb-btn cb-btn-sm" href={`mailto:${item.email}`}><Mail className="size-3.5" /> Email</a>}
          <button type="button" aria-expanded={open} aria-controls={panel} onClick={() => setOpen(!open)} className="cb-btn cb-btn-ink cb-btn-sm">{open ? "Close" : "Open"}</button>
        </div>
      </div>
      {open && (
        <div id={panel} className="mt-4 grid gap-6 border-t border-[var(--cb-line)] pt-4 md:grid-cols-2">
          <dl className="grid content-start gap-x-4 gap-y-2.5 text-sm sm:grid-cols-[9rem_1fr]">
            {rows.map(([label, value]) => (
              <div key={label} className="contents">
                <dt className="text-[var(--cb-muted)]">{label}</dt>
                <dd className="font-medium break-words text-[var(--cb-text)] max-sm:-mt-2">{value}</dd>
              </div>
            ))}
            <dt className="text-[var(--cb-muted)]">Reference</dt>
            <dd className="font-medium text-[var(--cb-text)] max-sm:-mt-2">{item.reference}</dd>
          </dl>
          <div className="space-y-3">
            <div className="grid gap-3 sm:grid-cols-2">
              <label className="text-sm font-medium">Status
                <select value={status} onChange={(e) => setStatus(e.target.value)} className="mt-1 block h-10 w-full rounded-xl border border-[var(--cb-line-2)] bg-[var(--cb-glass-2)] px-2.5 text-sm">
                  {statuses.map((s) => <option key={s} value={s}>{STATUS_LABELS[s]}</option>)}
                </select>
              </label>
              <label className="text-sm font-medium">Follow up on
                <Input type="date" value={followUp} onChange={(e) => setFollowUp(e.target.value)} className="mt-1 h-10" />
              </label>
            </div>
            <label className="block text-sm font-medium">Notes for the team
              <Textarea rows={3} value={notes} onChange={(e) => setNotes(e.target.value)} className="mt-1" placeholder="What was agreed, and the next step" />
            </label>
            <button type="button" disabled={busy} onClick={save} className="cb-btn cb-btn-ink cb-btn-sm disabled:opacity-50">{busy ? "Saving…" : "Save update"}</button>
          </div>
        </div>
      )}
    </li>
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
