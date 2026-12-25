"use client";

import { useEffect, useMemo, useState } from "react";
import { ChevronRight, Download, ExternalLink, Mail, RefreshCw, Search } from "lucide-react";
import { toast } from "sonner";
import { ListSkeleton } from "@/components/ui/loading-skeletons";
import { mailProblem } from "@/lib/creators/admin";
import {
  CREATOR_CATEGORIES, CREATOR_STATUSES, type CreatorApplicationRecord, type CreatorApplicationStatus, type CreatorBatch,
  type CreatorDashboardStats, type CreatorNotificationLogRecord,
} from "@/lib/creators/types";
import { downloadCsv } from "@/lib/travel/csv-export";
import { formatDay } from "@/lib/travel/dates";
import { indiaDate } from "@/lib/travel/types";
import { cn } from "@/lib/utils";
import { AskDialog, FOCUS, Notice, type Question } from "./booking/parts";
import { Land, RiseTitle, Segmented, StatusDot } from "./corbel/primitives";
import { followers } from "./creators/application-panes";
import { creatorsApi } from "./creators/api";
import { CreatorSheet } from "./creators/creator-sheet";
import { CreatorTrips } from "./creators/creator-trips";
import { MESSAGE_NAMES, STATUS_NAMES } from "./creators/draft";

type Failed = CreatorNotificationLogRecord & { applicantName: string; token: string };
type Feed = { applications: CreatorApplicationRecord[]; stats: CreatorDashboardStats; failedNotifications: Failed[]; batches: CreatorBatch[] };
const NO_FILTERS = { q: "", status: "all", destination: "all", category: "all", mediaConsent: "all" };
/** The most the server returns at once. */
const LIMIT = 500;

const tone = (status: CreatorApplicationStatus): "success" | "warn" | "danger" | "info" | "neutral" =>
  status === "application_received" ? "info" : status === "not_selected" || status === "withdrawn" ? "neutral"
    : status === "under_review" || status === "shortlisted" || status === "registration_pending" ? "warn" : "success";

export function CreatorsDesk() {
  const [view, setView] = useState<"applications" | "trips">("applications");
  const [filters, setFilters] = useState(NO_FILTERS);
  const [feed, setFeed] = useState<Feed | null>(null);
  const [error, setError] = useState("");
  const [version, setVersion] = useState(0);
  const [openId, setOpenId] = useState<string | null>(null);
  /** The list as it was when someone was opened, so Next still works after a new status moves them out of the filter. */
  const [order, setOrder] = useState<string[]>([]);
  const [destinations, setDestinations] = useState<string[]>([]);
  const [question, setQuestion] = useState<Question | null>(null);
  const reload = () => setVersion((v) => v + 1);
  const filter = (patch: Partial<typeof NO_FILTERS>) => setFilters((now) => ({ ...now, ...patch }));

  const query = useMemo(() => new URLSearchParams(Object.entries(filters).filter(([, v]) => v.trim() && v !== "all")).toString(), [filters]);
  useEffect(() => {
    const controller = new AbortController();
    const timer = window.setTimeout(() => {
      creatorsApi<Feed>(`?${query}`, undefined, controller.signal)
        .then((data) => {
          setFeed(data);
          setError("");
          // Kept from every load, so choosing one destination does not remove the others from the list.
          setDestinations((now) => [...new Set([...now, ...data.batches.map((b) => b.destination), ...data.applications.map((a) => a.preferredDestination)])].sort());
        })
        .catch(() => { if (!controller.signal.aborted) setError("The applications could not be loaded. Check your internet connection and try again."); });
    }, 200);
    return () => { window.clearTimeout(timer); controller.abort(); };
  }, [query, version]);

  const list = feed?.applications ?? [];
  const at = openId ? order.indexOf(openId) : -1;

  function askRetry(log: Failed) {
    setQuestion({
      title: "Send this email again?",
      text: `“${MESSAGE_NAMES[log.templateKey] ?? "Message"}” goes to ${log.recipient} now.`,
      confirm: "Send it",
      run: async () => {
        try {
          await creatorsApi(`/${log.applicationId}/notify`, { method: "POST", body: { channel: "email", templateKey: log.templateKey, retryLogId: log.id } });
          toast.success("Email sent");
        } catch (cause) {
          toast.error(`The email was not sent. ${mailProblem(cause instanceof Error ? cause.message : "")}`);
        }
        reload();
      },
    });
  }

  function exportCsv() {
    downloadCsv(
      `through-vacations-creators-${indiaDate()}.csv`,
      ["Token", "Full Name", "Age", "DOB", "Mobile", "WhatsApp", "Email", "City", "State", "Country", "Primary Platform", "Max Followers", "Instagram URL", "YouTube URL", "Categories", "Experience", "Preferred Destination", "Preferred Month", "2W Licence", "Beach Clean-up", "Media Consent", "Status", "Emergency Contact", "Other Notes", "Applied On"],
      list.map((a) => [
        a.token, a.fullName, a.ageAtApply, a.dob, a.mobileRaw, a.whatsappRaw, a.emailRaw, a.city, a.state, a.country, a.primaryPlatform, a.maxFollowers,
        a.socials.instagram?.url || "", a.socials.youtube?.url || "", a.categories.join(", "), a.experienceLevel, a.preferredDestination, a.preferredMonth,
        a.hasTwoWheelerLicence, a.interestedCommunityActivity ? "Yes" : "No", a.mediaConsentOptIn ? "Yes" : "No", STATUS_NAMES[a.status],
        `${a.emergencyName} (${a.emergencyRelation}) ${a.emergencyPhone}`, a.additionalNotes, formatDay(a.createdAt),
      ]),
    );
    toast.success(`Downloaded ${list.length} ${list.length === 1 ? "application" : "applications"}`);
  }

  const select = "h-10 min-w-0 rounded-xl border px-2.5 text-sm max-sm:flex-1";
  const failed = feed?.failedNotifications ?? [];
  const failedCount = feed?.stats.failedNotifications ?? 0;

  return (
    <section className="space-y-6">
      <RiseTitle
        title="Creators"
        subtitle="Applications from content creators, and the trips they can join."
        actions={
          <>
            <a href="/creator-opportunities" target="_blank" rel="noreferrer" className="cb-btn cb-btn-sm"><ExternalLink className="size-3.5" /> See the page</a>
            {view === "applications" && <button type="button" onClick={exportCsv} disabled={!list.length} className="cb-btn cb-btn-sm disabled:opacity-50"><Download className="size-3.5" /> Download list</button>}
            <button type="button" onClick={reload} className="cb-btn cb-btn-sm"><RefreshCw className="size-3.5" /> Refresh</button>
          </>
        }
      />
      <Land delay={0.05}>
        <Segmented layoutId="cb-creators-view" size="md" value={view} onChange={setView} items={[{ id: "applications", label: `Applications${feed ? ` (${feed.stats.total})` : ""}` }, { id: "trips", label: `Creator trips${feed ? ` (${feed.batches.length})` : ""}` }]} />
      </Land>
      {error && <div role="alert"><Notice tone="bad">{error} <button type="button" onClick={reload} className="font-semibold underline">Try again</button></Notice></div>}
      {!feed && !error && <ListSkeleton label="Loading applications…" />}

      {feed && view === "trips" && <CreatorTrips batches={feed.batches} onSaved={reload} />}
      {feed && view === "applications" && (
        <>
          {failed.length > 0 && (
            <div className="cb-pane p-4 sm:p-5">
              <h2 className="text-base font-bold">{failedCount} {failedCount === 1 ? "email was" : "emails were"} not sent</h2>
              <ul className="mt-2 divide-y divide-[var(--cb-line)]">
                {failed.slice(0, 5).map((n) => (
                  <li key={n.id} className="flex flex-wrap items-center justify-between gap-3 py-2.5">
                    <div className="min-w-0 flex-1 basis-56 text-sm"><p className="font-semibold">{n.applicantName}: {MESSAGE_NAMES[n.templateKey] ?? "Message"}</p><p className="text-[13px] text-[var(--cb-down)]">{mailProblem(n.errorMessage)}</p></div>
                    <button type="button" onClick={() => askRetry(n)} className="cb-btn cb-btn-sm"><Mail className="size-3.5" /> Send again</button>
                  </li>
                ))}
              </ul>
              {failedCount > 5 && <p className="mt-1 text-[13px] text-[var(--cb-muted)]">The newest 5 are shown.</p>}
            </div>
          )}

          <div className="space-y-3">
            <div className="flex flex-wrap gap-2">
              <label className="relative min-w-0 flex-1 basis-full sm:basis-64">
                <Search className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-[var(--cb-muted)]" />
                <input value={filters.q} onChange={(e) => filter({ q: e.target.value })} placeholder="Search name, city, email, phone or number" aria-label="Search applications" className="h-10 w-full border pr-3 pl-10 text-sm" />
              </label>
              <select aria-label="Destination" value={filters.destination} onChange={(e) => filter({ destination: e.target.value })} className={select}>
                <option value="all">Any destination</option>{destinations.map((d) => <option key={d}>{d}</option>)}
              </select>
              <select aria-label="Kind of content" value={filters.category} onChange={(e) => filter({ category: e.target.value })} className={select}>
                <option value="all">Any content</option>{CREATOR_CATEGORIES.map((c) => <option key={c}>{c}</option>)}
              </select>
              <select aria-label="Whether we may use their content" value={filters.mediaConsent} onChange={(e) => filter({ mediaConsent: e.target.value })} className={select}>
                <option value="all">Content use: any</option><option value="yes">We may use content</option><option value="no">We may not use content</option>
              </select>
            </div>
            <div role="group" aria-label="Status" className="-mx-4 flex gap-1.5 overflow-x-auto px-4 py-1 [scrollbar-width:none] sm:mx-0 sm:flex-wrap sm:px-0">
              {(["all", ...CREATOR_STATUSES] as const).map((s) => (
                <button key={s} type="button" aria-pressed={filters.status === s} onClick={() => filter({ status: s })} className={cn("h-9 shrink-0 rounded-full px-3.5 text-[13px] font-semibold transition", FOCUS, filters.status === s ? "bg-[var(--cb-pill)] text-[var(--cb-on-pill)]" : "bg-[var(--cb-well)] text-[var(--cb-muted)] hover:text-[var(--cb-text)]")}>
                  {s === "all" ? "All" : STATUS_NAMES[s]} ({s === "all" ? feed.stats.total : feed.stats[s]})
                </button>
              ))}
            </div>
          </div>

          {list.length === 0 ? (
            <div className="cb-pane p-8 text-center text-sm text-[var(--cb-muted)]">
              {query ? <>No applications match. <button type="button" onClick={() => setFilters(NO_FILTERS)} className="font-semibold text-[var(--cb-text)] underline">Show all</button></> : "No applications yet. They appear here when someone applies on the website."}
            </div>
          ) : (
            <ul className="cb-pane divide-y divide-[var(--cb-line)] overflow-hidden">
              {list.map((a) => (
                <li key={a.id} className="cb-row relative flex items-center gap-4 px-4 py-3.5 sm:px-5">
                  <div className="grid min-w-0 flex-1 gap-x-6 gap-y-0.5 text-sm md:grid-cols-[1.3fr_1fr_1fr]">
                    <div className="min-w-0">
                      <button type="button" onClick={() => { setOrder(list.map((x) => x.id)); setOpenId(a.id); }} className={cn("block max-w-full truncate rounded text-left text-base font-semibold after:absolute after:inset-0", FOCUS)}><span className="sr-only">Open </span>{a.fullName}</button>
                      <p className="truncate text-[var(--cb-muted)]">{a.city}, {a.state} · Age {a.ageAtApply}</p>
                    </div>
                    <div className="min-w-0"><p className="truncate font-medium">{a.primaryPlatform || "Link given"}</p><p className="truncate text-[var(--cb-muted)]">{followers(a.maxFollowers)}</p></div>
                    <div className="min-w-0"><p className="truncate font-medium">{a.preferredDestination}</p><p className="truncate text-[var(--cb-muted)]">Applied {formatDay(a.createdAt)}</p></div>
                    <p className="mt-1.5 md:hidden"><StatusDot status={tone(a.status)} label={STATUS_NAMES[a.status]} /></p>
                  </div>
                  <span className="hidden w-48 shrink-0 md:block"><StatusDot status={tone(a.status)} label={STATUS_NAMES[a.status]} /></span>
                  <ChevronRight aria-hidden="true" className="size-5 shrink-0 text-[var(--cb-faint)]" />
                </li>
              ))}
            </ul>
          )}
          {list.length >= LIMIT && <p className="text-center text-sm text-[var(--cb-muted)]">The newest {LIMIT} are shown. Search or filter to find older ones.</p>}
        </>
      )}

      <CreatorSheet id={openId} previous={order[at - 1]} next={at >= 0 ? order[at + 1] : undefined} batches={feed?.batches ?? []} onOpen={setOpenId} onChanged={reload} onClose={() => setOpenId(null)} />
      <AskDialog question={question} onClose={() => setQuestion(null)} />
    </section>
  );
}
