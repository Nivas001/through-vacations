"use client";

import { useEffect, useState } from "react";
import { ChevronRight, MessageCircle, Phone, RefreshCw, Search } from "lucide-react";
import { ListSkeleton } from "@/components/ui/loading-skeletons";
import { formatDay } from "@/lib/travel/dates";
import {
  ENQUIRY_KIND_NAMES, ENQUIRY_STATUS_NAMES, ENQUIRY_STATUSES, enquiryHeadline, isFollowUpDue, isOpenEnquiry, type EnquiryKind, type EnquiryStatus, type ServiceEnquiry,
} from "@/lib/travel/enquiries";
import { indiaDate } from "@/lib/travel/types";
import { cn } from "@/lib/utils";
import { FOCUS, Notice } from "./booking/parts";
import { Land, RiseTitle, StatusDot } from "./corbel/primitives";
import { EnquirySheet, whatsAppHref } from "./enquiry-sheet";

type View = "open" | "due" | "all" | EnquiryStatus;
const VIEWS: View[] = ["open", "due", ...ENQUIRY_STATUSES, "all"];
const NAMES: Record<View, string> = { ...ENQUIRY_STATUS_NAMES, open: "Open", due: "Follow up now", all: "All" };
/** The most the server returns. */
const LIMIT = 500;

const tone = (status: EnquiryStatus): "success" | "warn" | "info" | "neutral" =>
  status === "confirmed" ? "success" : status === "new" ? "info" : status === "contacted" || status === "quoted" ? "warn" : "neutral";

export function EnquiriesDesk() {
  const [items, setItems] = useState<ServiceEnquiry[] | null>(null);
  const [error, setError] = useState("");
  const [version, setVersion] = useState(0);
  const [view, setView] = useState<View>("open");
  const [kind, setKind] = useState<EnquiryKind | "all">("all");
  const [query, setQuery] = useState("");
  const [openId, setOpenId] = useState<string | null>(null);
  /** The list as it was when one was opened, so Next still works after a new status moves it out of view. */
  const [order, setOrder] = useState<string[]>([]);
  const reload = () => setVersion((v) => v + 1);

  useEffect(() => {
    const controller = new AbortController();
    fetch("/api/services?kind=all", { cache: "no-store", signal: controller.signal })
      .then(async (res) => {
        const data = (await res.json()) as { enquiries?: ServiceEnquiry[] };
        if (!res.ok) throw new Error();
        setItems(data.enquiries ?? []);
        setError("");
      })
      .catch(() => { if (!controller.signal.aborted) setError("The enquiries could not be loaded. Check your internet connection and try again."); });
    return () => controller.abort();
  }, [version]);

  const today = indiaDate();
  const words = query.trim().toLowerCase();
  const digits = words.replace(/\D/g, "");
  const found = (items ?? []).filter((e) =>
    (kind === "all" || e.kind === kind) &&
    (!words || `${e.name} ${e.email} ${e.reference} ${e.summary} ${enquiryHeadline(e)}`.toLowerCase().includes(words) || (digits.length >= 4 && e.phone.replace(/\D/g, "").includes(digits))));
  const inView = (e: ServiceEnquiry, v: View) => (v === "all" ? true : v === "open" ? isOpenEnquiry(e) : v === "due" ? isFollowUpDue(e, today) : e.status === v);
  const list = found.filter((e) => inView(e, view));
  const at = openId ? order.indexOf(openId) : -1;

  return (
    <section className="space-y-6">
      <RiseTitle title="Enquiries" subtitle="Messages and call-back requests from the website." actions={<button type="button" onClick={reload} className="cb-btn cb-btn-sm"><RefreshCw className="size-3.5" /> Refresh</button>} />
      {error && <div role="alert"><Notice tone="bad">{error} <button type="button" onClick={reload} className="font-semibold underline">Try again</button></Notice></div>}
      {!items && !error && <ListSkeleton label="Loading enquiries…" />}

      {items && (
        <>
          <Land delay={0.05} className="space-y-3">
            <div className="flex flex-wrap gap-2">
              <label className="relative min-w-0 flex-1 basis-full sm:max-w-md sm:basis-64">
                <Search className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-[var(--cb-muted)]" />
                <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search name, phone, email or words" aria-label="Search enquiries" className="h-10 w-full border pr-3 pl-10 text-sm" />
              </label>
              <select aria-label="Type of enquiry" value={kind} onChange={(e) => setKind(e.target.value as EnquiryKind | "all")} className="h-10 rounded-xl border px-2.5 text-sm max-sm:flex-1">
                <option value="all">Every type</option>
                {Object.entries(ENQUIRY_KIND_NAMES).map(([value, name]) => <option key={value} value={value}>{name}</option>)}
              </select>
            </div>
            <div role="group" aria-label="Show" className="-mx-4 flex gap-1.5 overflow-x-auto px-4 py-1 [scrollbar-width:none] sm:mx-0 sm:flex-wrap sm:px-0">
              {VIEWS.map((v) => {
                const count = found.filter((e) => inView(e, v)).length;
                const urgent = v === "due" && count > 0;
                return (
                  <button key={v} type="button" aria-pressed={view === v} onClick={() => setView(v)} className={cn("h-9 shrink-0 rounded-full px-3.5 text-[13px] font-semibold transition", FOCUS, view === v ? "bg-[var(--cb-pill)] text-[var(--cb-on-pill)]" : urgent ? "bg-[var(--cb-warn-soft)] text-[var(--cb-text)]" : "bg-[var(--cb-well)] text-[var(--cb-muted)] hover:text-[var(--cb-text)]")}>{NAMES[v]} ({count})</button>
                );
              })}
            </div>
          </Land>

          {list.length === 0 ? (
            <div className="cb-pane p-8 text-center text-sm text-[var(--cb-muted)]">
              {!items.length ? "No enquiries yet. New ones from the website appear here."
                : words || kind !== "all" ? <>Nothing matches. <button type="button" onClick={() => { setQuery(""); setKind("all"); }} className="font-semibold text-[var(--cb-text)] underline">Clear the search</button></>
                  : view === "open" ? "Nothing is waiting for an answer." : "Nothing here."}
            </div>
          ) : (
            <ul className="cb-pane divide-y divide-[var(--cb-line)] overflow-hidden">
              {list.map((e) => (
                <li key={e.id} className="cb-row relative flex items-center gap-4 px-4 py-4 sm:px-5">
                  <div className="min-w-0 flex-1">
                    <p className="flex flex-wrap items-center gap-x-2.5 gap-y-1">
                      <button type="button" onClick={() => { setOrder(list.map((x) => x.id)); setOpenId(e.id); }} className={cn("max-w-full rounded text-left text-base font-semibold break-words after:absolute after:inset-0", FOCUS)}><span className="sr-only">Open enquiry from </span>{e.name}</button>
                      <StatusDot status={tone(e.status)} label={ENQUIRY_STATUS_NAMES[e.status] ?? e.status} />
                    </p>
                    <p className="mt-1 line-clamp-2 text-sm break-words">{enquiryHeadline(e)}</p>
                    <p className="mt-1 text-[13px] text-[var(--cb-muted)]">
                      {ENQUIRY_KIND_NAMES[e.kind] ?? "Enquiry"} · {formatDay(e.created_at)}
                      {e.follow_up && isOpenEnquiry(e) && <span className={cn(isFollowUpDue(e, today) && "font-semibold text-[var(--cb-warn)]")}> · {isFollowUpDue(e, today) ? "Follow-up was due" : "Follow up on"} {formatDay(e.follow_up)}</span>}
                    </p>
                  </div>
                  {e.phone && (
                    <span className="relative z-10 hidden shrink-0 gap-2 sm:flex">
                      <a href={`tel:${e.phone}`} aria-label={`Call ${e.name}`} className="cb-btn cb-btn-sm"><Phone className="size-3.5" /> Call</a>
                      <a href={whatsAppHref(e)} target="_blank" rel="noreferrer" aria-label={`WhatsApp ${e.name}`} className="cb-btn cb-btn-sm"><MessageCircle className="size-3.5" /> WhatsApp</a>
                    </span>
                  )}
                  <ChevronRight aria-hidden="true" className="size-5 shrink-0 text-[var(--cb-faint)]" />
                </li>
              ))}
            </ul>
          )}
          {items.length >= LIMIT && <p className="text-center text-sm text-[var(--cb-muted)]">Only the newest {LIMIT} enquiries are loaded.</p>}
        </>
      )}

      <EnquirySheet
        enquiry={items?.find((e) => e.id === openId) ?? null}
        previous={order[at - 1]}
        next={at >= 0 ? order[at + 1] : undefined}
        onOpen={setOpenId}
        onSaved={(saved) => setItems((now) => now?.map((e) => (e.id === saved.id ? saved : e)) ?? null)}
        onClose={() => setOpenId(null)}
      />
    </section>
  );
}
