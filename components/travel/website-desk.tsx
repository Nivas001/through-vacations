"use client";

import { useState } from "react";
import { AlertTriangle, BellRing, CalendarDays, Download, MessageCircle, Plus, Search, Settings2, ShieldCheck, Unlock, Wallet } from "lucide-react";
import { toast } from "sonner";
import { DepartureEditor } from "@/components/admin/departures-admin";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Sheet, SheetContent } from "@/components/ui/sheet";
import { addDays } from "@/lib/data/live";
import { formatINR } from "@/lib/site";
import { postTravel, travelApi } from "@/lib/travel/client";
import { downloadCsv } from "@/lib/travel/csv-export";
import {
  indiaDate, requestStatusLabels, type PublishedDeparture, type TravelRequest,
} from "@/lib/travel/types";
import type { Departure, TravelPackage } from "@/lib/types";
import { cn } from "@/lib/utils";
import { CalendarDesk } from "./calendar-desk";
import { CustomersDesk } from "./customers-desk";
import { PackagesDesk } from "./packages-desk";
import { QuoteBuilder } from "./quote-builder";
import { ReviewsAndSubscribersPanel, ServiceEnquiriesPanel } from "./service-desk-panels";
import { SiteCmsDesk } from "./site-cms-desk";
import { TripManagerSheet } from "./trip-manager-sheet";
import { useTravelFeed } from "./use-travel-feed";

const sections = [
  "Bookings & Seat Holds",
  "Upcoming Events",
  "Calendar",
  "Customers & Badges",
  "Tour Packages",
  "Site CMS",
  "19-Point Quote Builder",
  "Reviews & Subscribers",
  "Contact & Legacy Enquiries",
] as const;

export function WebsiteDesk({ packages }: { packages: TravelPackage[] }) {
  const [section, setSection] = useState<(typeof sections)[number]>("Bookings & Seat Holds");
  return (
    <>
      <nav aria-label="Travel desk sections" className="mb-6 flex flex-wrap gap-2 print:hidden">
        {sections.map((label) => (
          <Button key={label} variant={label === section ? "default" : "outline"} aria-pressed={section === label} onClick={() => setSection(label)}>
            {label}
          </Button>
        ))}
      </nav>
      {section === "Bookings & Seat Holds" && <RequestQueue packages={packages} />}
      {section === "Upcoming Events" && <Schedule packages={packages} />}
      {section === "Calendar" && <CalendarDesk />}
      {section === "Customers & Badges" && <CustomersDesk />}
      {section === "Tour Packages" && <PackagesDesk initial={packages} />}
      {section === "Site CMS" && <SiteCmsDesk packages={packages} />}
      {section === "19-Point Quote Builder" && <QuoteBuilder />}
      {section === "Reviews & Subscribers" && <ReviewsAndSubscribersPanel />}
      {section === "Contact & Legacy Enquiries" && <ServiceEnquiriesPanel />}
    </>
  );
}

const DEFAULT_STRANGER_RULES = [
  "Carry a valid government photo ID (Aadhaar / Passport) matching your booking name.",
  "Arrive at the reporting point 20 minutes before scheduled departure; coach leaves on time.",
  "50% advance payment confirms your blocked seats; balance is due 7 days before departure.",
  "Respect fellow solo travellers, couples, and families — zero tolerance for misconduct.",
  "Itinerary timings may adjust slightly for local weather or road conditions with coordinator guidance.",
];

function Schedule({ packages }: { packages: TravelPackage[] }) {
  const { data, setData, error, refresh } = useTravelFeed<PublishedDeparture[]>("schedule");
  const [editing, setEditing] = useState<Departure | null>(null);
  const [templateSlug, setTemplateSlug] = useState(packages[0]?.slug ?? "");
  const [busy, setBusy] = useState(false);
  const [saveError, setSaveError] = useState("");
  const [showPast, setShowPast] = useState(false);
  const today = indiaDate();
  const dates = data?.filter((date) => showPast || date.startDate >= today);

  function edit(date: Departure) {
    setSaveError("");
    setEditing(date);
  }

  function create(slugOverride?: string) {
    const pkg = packages.find((p) => p.slug === (slugOverride || templateSlug)) ?? packages[0];
    if (!pkg) return;
    const start = addDays(today, 30);
    const end = pkg.days > 1 ? addDays(start, pkg.days - 1) : "";
    edit({
      id: crypto.randomUUID(),
      packageSlug: pkg.slug,
      title: `${pkg.title} — Stranger & Group Edition`,
      startDate: start,
      endDate: end,
      from: pkg.region === "International" ? "Chennai International Airport" : "Chennai / Puducherry",
      seatsTotal: 15,
      seatsBooked: 0,
      price: pkg.price,
      status: "open",
      note: "Open to Solo travellers, Couples, Families & Friends.",
      published: false,
      travellerTypes: ["Solo", "Couples", "Family", "Group"],
      holdHours: 48,
      meetingPoint: pkg.region === "International" ? "Chennai Airport Departure Gate (3 hrs prior)" : "Puducherry Head Office / Chennai Koyambedu",
      cancellationNote: "50% advance confirms blocked seats. Free date shift up to 14 days before departure; standard supplier cancellation applies thereafter.",
      rules: [...DEFAULT_STRANGER_RULES],
    });
  }

  async function save(date: Departure) {
    if (busy) return;
    setBusy(true);
    setSaveError("");
    try {
      const saved = await postTravel<PublishedDeparture>("schedule", date);
      setData((rows) => [...(rows ?? []).filter((row) => row.id !== saved.id), saved].sort((a, b) => a.startDate.localeCompare(b.startDate)));
      setEditing(null);
      toast.success("Upcoming event saved to Cloudflare D1");
    } catch (cause) {
      setSaveError(errorMessage(cause));
    } finally {
      setBusy(false);
    }
  }

  async function remove() {
    if (busy || !editing) return;
    setBusy(true);
    setSaveError("");
    try {
      await travelApi(`schedule?id=${encodeURIComponent(editing.id)}`, { method: "DELETE" });
      setData((rows) => rows?.filter((row) => row.id !== editing.id) ?? []);
      setEditing(null);
      toast.success("Upcoming event deleted");
    } catch (cause) {
      setSaveError(errorMessage(cause));
    } finally {
      setBusy(false);
    }
  }

  return (
    <section>
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <label className="flex items-center gap-2 text-sm font-semibold"><input type="checkbox" checked={showPast} onChange={(event) => setShowPast(event.target.checked)} /> Show past dates</label>
        <div className="flex flex-wrap items-center gap-2">
          <select
            aria-label="Choose package template"
            value={templateSlug}
            onChange={(e) => setTemplateSlug(e.target.value)}
            className="h-9 max-w-[220px] rounded-lg border bg-background px-2.5 text-xs font-semibold"
          >
            {packages.map((p) => (
              <option key={p.slug} value={p.slug}>{p.title} ({p.region})</option>
            ))}
          </select>
          <Button onClick={() => create(templateSlug)} disabled={!data || !packages.length}>
            <Plus className="size-4" /> Create event from template
          </Button>
        </div>
      </div>
      <FeedStatus ready={Boolean(data)} error={error} refresh={refresh} />
      {dates?.length === 0 && <p className="rounded-2xl border bg-card p-6 text-muted-foreground">Add an upcoming stranger / group event and switch on visibility when ready.</p>}
      <ul className="grid gap-3 md:grid-cols-2">
        {dates?.map((date) => {
          const title = date.title || packages.find((pkg) => pkg.slug === date.packageSlug)?.title || date.packageSlug;
          const left = date.status === "closed" || date.status === "full" ? 0 : Math.max(0, date.seatsTotal - date.seatsBooked - date.websiteSeats);
          return (
            <li key={date.id} className="flex flex-wrap items-start justify-between gap-4 rounded-2xl border bg-card p-5">
              <div>
                <p className="flex items-center gap-2 text-sm font-bold text-brand"><CalendarDays className="size-4" /> {date.startDate}</p>
                <h2 className="mt-1 text-xl font-extrabold">{title}</h2>
                <p className="mt-1 text-sm text-muted-foreground">
                  {date.published && date.status !== "closed" ? "Published" : "Hidden"} · <strong>{left} open</strong> · {date.websiteSeats} blocked/booked online · {date.seatsBooked} offline
                </p>
              </div>
              <Button variant="outline" onClick={() => edit(date)} aria-label={`Edit ${title}`}>Edit</Button>
            </li>
          );
        })}
      </ul>
      <Sheet open={Boolean(editing)} onOpenChange={(open) => { if (!open && !busy) setEditing(null); }}>
        <SheetContent className="w-full overflow-y-auto sm:max-w-lg">
          {editing && <DepartureEditor key={editing.id} d={editing} pkgs={packages} isNew={!data?.some((row) => row.id === editing.id)}
            onSave={save} onDelete={remove} shared busy={busy} error={saveError} />}
        </SheetContent>
      </Sheet>
    </section>
  );
}

const filterOptions = ["all", "overdue", "held", "new", "confirmed", "paid", "completed", "cancelled"] as const;

function isHoldExpired(req: TravelRequest) {
  return req.kind === "booking" && req.row.status === "held" && Boolean(req.row.holdExpiresAt && req.row.holdExpiresAt < new Date().toISOString());
}

function RequestQueue({ packages }: { packages: TravelPackage[] }) {
  const [page, setPage] = useState(0);
  return <RequestsPage key={page} page={page} setPage={setPage} packages={packages} />;
}

function RequestsPage({ page, setPage, packages }: PageControls & { packages: TravelPackage[] }) {
  const { data, setData, error, refresh } = useTravelFeed<{ requests: TravelRequest[]; hasMore: boolean }>(`requests?offset=${page * 50}`);
  const [filter, setFilter] = useState<(typeof filterOptions)[number]>("all");
  const [search, setSearch] = useState("");
  const [managing, setManaging] = useState<TravelRequest | null>(null);
  const [releasingRef, setReleasingRef] = useState<string | null>(null);
  const [checkingHolds, setCheckingHolds] = useState(false);

  function update(next: TravelRequest) {
    setData((list) => list && { ...list, requests: list.requests.map((item) => item.row.reference === next.row.reference ? next : item) });
  }

  async function releaseHold(req: TravelRequest) {
    setReleasingRef(req.row.reference);
    try {
      await postTravel("requests", { reference: req.row.reference, status: "cancelled" });
      if (req.kind === "booking") update({ ...req, row: { ...req.row, status: "cancelled" } });
      toast.success("Held seats released back to the event!");
    } catch (cause) {
      toast.error(errorMessage(cause));
    } finally {
      setReleasingRef(null);
    }
  }

  async function runHoldDigest() {
    setCheckingHolds(true);
    try {
      const res = await postTravel<{ expiredCount: number; emailSent: boolean }>("hold-check", { forceEmail: true });
      if (res.expiredCount === 0) {
        toast.success("No expired seat holds right now!");
      } else if (res.emailSent) {
        toast.success(`Emailed digest for ${res.expiredCount} overdue seat hold(s).`);
      } else {
        toast.info(`Found ${res.expiredCount} overdue seat hold(s). (Configure RESEND_API_KEY to email digests.)`);
      }
    } catch (cause) {
      toast.error(errorMessage(cause));
    } finally {
      setCheckingHolds(false);
    }
  }

  const all = data?.requests ?? [];
  const overdueCount = all.filter(isHoldExpired).length;
  const heldCount = all.filter((r) => r.row.status === "held").length;
  const confirmedPaidCount = all.filter((r) => ["confirmed", "paid", "completed"].includes(r.row.status)).length;
  const totalCollected = all.reduce((sum, r) => sum + (r.payments ?? []).reduce((n, p) => n + p.amount, 0), 0);
  const totalBalance = all
    .filter((r) => !["cancelled", "closed"].includes(r.row.status))
    .reduce((sum, r) => {
      const paid = (r.payments ?? []).reduce((n, p) => n + p.amount, 0);
      const total = r.confirmedTotal ?? (r.kind === "booking" ? r.row.estimate : null) ?? 0;
      return sum + Math.max(0, total - paid);
    }, 0);

  const q = search.trim().toLowerCase();
  const visible = all.filter((r) => {
    const matchesStatus = filter === "all" ? true : filter === "overdue" ? isHoldExpired(r) : r.row.status === filter;
    if (!matchesStatus) return false;
    if (!q) return true;
    const isBooking = r.kind === "booking";
    const contact = isBooking ? r.row.lead : r.row;
    const title = isBooking ? r.row.packageTitle : r.row.destinations;
    return `${r.row.reference} ${title} ${contact.name} ${contact.phone} ${contact.email}`.toLowerCase().includes(q);
  });

  function exportRequestsCsv() {
    downloadCsv(
      `through-vacations-bookings-${indiaDate()}.csv`,
      ["Reference", "Type", "Status", "Trip / Destination", "Start Date", "Seats", "Traveller Type", "Customer Name", "Phone", "Email", "Confirmed / Est Total (INR)", "Paid (INR)", "Balance (INR)", "Created At"],
      visible.map((r) => {
        const isBooking = r.kind === "booking";
        const contact = isBooking ? r.row.lead : r.row;
        const paid = (r.payments ?? []).reduce((n, p) => n + p.amount, 0);
        const total = r.confirmedTotal ?? (isBooking ? r.row.estimate : null) ?? 0;
        return [
          r.row.reference,
          r.departureId ? "Stranger Event Hold" : isBooking ? "Tour Booking" : "Custom Quote",
          requestStatusLabels[r.row.status],
          isBooking ? r.row.packageTitle : r.row.destinations,
          isBooking ? r.row.startDate : r.row.dates || "",
          isBooking ? r.row.adults + r.row.children : r.row.travellers,
          isBooking ? r.row.travellerType ?? "" : "",
          contact.name,
          contact.phone,
          contact.email,
          total,
          paid,
          Math.max(0, total - paid),
          r.row.createdAt,
        ];
      }),
    );
    toast.success(`Exported ${visible.length} row(s) to CSV`);
  }

  return (
    <section className="space-y-4">
      {/* Live Operations KPI Strip */}
      {data && (
        <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
          <div className="rounded-2xl border bg-card p-4">
            <p className="font-mono text-[0.65rem] font-bold tracking-[0.16em] text-muted-foreground uppercase">Active Seat Holds</p>
            <p className="mt-1.5 font-display text-3xl font-extrabold tabular-nums">
              {heldCount}
              {overdueCount > 0 && <span className="ml-2 text-xs font-bold text-rose-600 dark:text-rose-400">({overdueCount} overdue)</span>}
            </p>
          </div>
          <div className="rounded-2xl border bg-card p-4">
            <p className="font-mono text-[0.65rem] font-bold tracking-[0.16em] text-muted-foreground uppercase">Confirmed &amp; Paid</p>
            <p className="mt-1.5 font-display text-3xl font-extrabold text-brand tabular-nums">{confirmedPaidCount}</p>
          </div>
          <div className="rounded-2xl border bg-card p-4">
            <p className="font-mono text-[0.65rem] font-bold tracking-[0.16em] text-muted-foreground uppercase">Collected (Page)</p>
            <p className="mt-1.5 font-display text-2xl font-extrabold text-emerald-700 tabular-nums sm:text-3xl dark:text-emerald-400">{formatINR(totalCollected)}</p>
          </div>
          <div className="rounded-2xl border bg-card p-4">
            <p className="font-mono text-[0.65rem] font-bold tracking-[0.16em] text-muted-foreground uppercase">Balance Pending</p>
            <p className="mt-1.5 font-display text-2xl font-extrabold text-amber-700 tabular-nums sm:text-3xl dark:text-amber-300">{formatINR(totalBalance)}</p>
          </div>
        </div>
      )}

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="relative w-full max-w-sm">
          <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            className="h-9 pl-9 text-sm"
            placeholder="Search ref, customer, phone, or trip…"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Button variant="outline" size="sm" disabled={!visible.length} onClick={exportRequestsCsv}>
            <Download className="size-3.5" /> Export CSV ({visible.length})
          </Button>
          <Button variant="outline" size="sm" disabled={checkingHolds} onClick={runHoldDigest}>
            <BellRing className="size-3.5" /> {checkingHolds ? "Checking…" : "Email hold digest"}
          </Button>
          <Button variant="outline" size="sm" onClick={refresh}>Refresh</Button>
        </div>
      </div>

      <div className="flex flex-wrap gap-1.5">
        {filterOptions.map((f) => {
          const count = f === "all" ? all.length : f === "overdue" ? overdueCount : all.filter((r) => r.row.status === f).length;
          const isOverdueAlert = f === "overdue" && count > 0;
          return (
            <button
              key={f}
              type="button"
              onClick={() => setFilter(f)}
              className={cn(
                "h-8 rounded-full border px-3 text-xs font-bold transition",
                filter === f
                  ? isOverdueAlert ? "border-rose-600 bg-rose-600 text-white" : "border-primary bg-primary text-primary-foreground"
                  : isOverdueAlert ? "border-rose-500/40 bg-rose-500/10 text-rose-700 dark:text-rose-300" : "bg-card text-muted-foreground hover:text-foreground",
              )}
            >
              {f === "all" ? "All" : f === "overdue" ? "Overdue holds" : requestStatusLabels[f]} ({count})
            </button>
          );
        })}
      </div>

      <FeedStatus ready={Boolean(data)} error={error} refresh={refresh} />
      {data && visible.length === 0 && <p className="rounded-2xl border bg-card p-6 text-muted-foreground">No bookings or seat holds match this filter.</p>}

      <ul className="grid gap-3">
        {visible.map((req) => {
          const isBooking = req.kind === "booking";
          const contact = isBooking ? req.row.lead : req.row;
          const title = isBooking ? req.row.packageTitle : req.row.destinations;
          const paid = (req.payments ?? []).reduce((n, p) => n + p.amount, 0);
          const total = req.confirmedTotal ?? (isBooking ? req.row.estimate : null);
          const holdExpired = isBooking && req.row.status === "held" && Boolean(req.row.holdExpiresAt && req.row.holdExpiresAt < new Date().toISOString());
          const cleanPhone = contact.phone.replace(/\D/g, "");
          const waHref = cleanPhone
            ? `https://wa.me/${cleanPhone.length === 10 ? `91${cleanPhone}` : cleanPhone}?text=${encodeURIComponent(`Hi ${contact.name}, Through Vacations here regarding your trip ${title} (Ref: ${req.row.reference}).`)}`
            : null;

          return (
            <li key={req.row.reference} className="rounded-2xl border bg-card p-5">
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div className="min-w-0 space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className={cn(
                      "rounded-full px-2.5 py-0.5 text-[0.65rem] font-extrabold uppercase",
                      req.row.status === "held" ? "bg-amber-500/20 text-amber-800 dark:text-amber-300"
                        : req.row.status === "paid" || req.row.status === "confirmed" ? "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300"
                          : req.row.status === "cancelled" ? "bg-destructive/15 text-destructive"
                            : "bg-secondary text-secondary-foreground",
                    )}>
                      {requestStatusLabels[req.row.status]}
                    </span>
                    <span className="font-mono text-xs text-muted-foreground">{req.row.reference}</span>
                    {req.departureId && <span className="rounded-full bg-sun/25 px-2 py-0.5 text-[0.65rem] font-bold">Stranger Event Hold</span>}
                    {holdExpired && (
                      <span className="inline-flex items-center gap-1 rounded-full bg-rose-500/15 px-2 py-0.5 text-[0.65rem] font-extrabold text-rose-700 dark:text-rose-300">
                        <AlertTriangle className="size-3" /> Hold expired — follow up or release
                      </span>
                    )}
                    {req.tripDetails?.publishedToProfile && (
                      <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/15 px-2 py-0.5 text-[0.65rem] font-bold text-emerald-700 dark:text-emerald-300">
                        <ShieldCheck className="size-3" /> Published to Profile
                      </span>
                    )}
                  </div>
                  <h3 className="ui-heading text-lg">{title}</h3>
                  <p className="text-sm text-muted-foreground">
                    <strong className="text-foreground">{contact.name}</strong> · <span className="tabular-nums">{contact.phone}</span>{contact.email ? ` · ${contact.email}` : ""}
                  </p>
                  {isBooking ? (
                    <p className="text-xs text-muted-foreground">
                      Start: <strong>{req.row.startDate}</strong> · {req.row.adults + req.row.children} seat{req.row.adults + req.row.children > 1 ? "s" : ""}
                      {req.row.travellerType ? ` · ${req.row.travellerType}` : ""}
                      {req.row.sharingPreference ? ` (${req.row.sharingPreference})` : ""}
                      {req.row.lead.city ? ` · From ${req.row.lead.city}` : ""}
                    </p>
                  ) : (
                    <p className="text-xs text-muted-foreground">{req.row.travellers} travellers · {req.row.dates || "Flexible dates"}</p>
                  )}
                  {(paid > 0 || total !== null) && (
                    <p className="flex items-center gap-1.5 text-xs font-semibold text-foreground">
                      <Wallet className="size-3.5 text-brand" />
                      Paid {formatINR(paid)}{total !== null ? ` of ${formatINR(total)}` : ""}
                    </p>
                  )}
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  {waHref && (
                    <a href={waHref} target="_blank" rel="noreferrer" className="inline-flex h-9 items-center gap-1.5 rounded-full bg-[#25D366] px-3.5 text-xs font-bold text-white hover:bg-[#1fb85a]">
                      <MessageCircle className="size-3.5" /> WhatsApp
                    </a>
                  )}
                  {req.row.status === "held" && (
                    <Button
                      size="sm"
                      variant="outline"
                      className="h-9 rounded-full border-destructive/40 text-destructive hover:bg-destructive/10"
                      disabled={releasingRef === req.row.reference}
                      onClick={() => releaseHold(req)}
                    >
                      <Unlock className="size-3.5" /> {releasingRef === req.row.reference ? "Releasing…" : "Release seats"}
                    </Button>
                  )}
                  <Button size="sm" className="h-9 rounded-full" onClick={() => setManaging(req)}>
                    <Settings2 className="size-3.5" /> Manage &amp; Add Trip Details
                  </Button>
                </div>
              </div>
              {req.row.notes && <p className="mt-3 rounded-xl bg-muted/50 px-3 py-2 text-xs text-muted-foreground">Customer note: {req.row.notes}</p>}
            </li>
          );
        })}
      </ul>

      <Pagination page={page} setPage={setPage} hasMore={data?.hasMore} />

      <Sheet open={Boolean(managing)} onOpenChange={(o) => !o && setManaging(null)}>
        <SheetContent className="w-full overflow-y-auto sm:max-w-2xl">
          {managing && (
            <TripManagerSheet
              key={managing.row.reference}
              request={managing}
              packages={packages}
              onUpdated={(next) => { update(next); setManaging(next); }}
              onClose={() => setManaging(null)}
            />
          )}
        </SheetContent>
      </Sheet>
    </section>
  );
}

type PageControls = { page: number; setPage: (page: number) => void };
function Pagination({ page, setPage, hasMore }: PageControls & { hasMore?: boolean }) {
  if (!page && !hasMore) return null;
  return (
    <div className="mt-4 flex gap-2">
      <Button variant="outline" disabled={!page} onClick={() => setPage(page - 1)}>Previous</Button>
      <Button variant="outline" disabled={!hasMore} onClick={() => setPage(page + 1)}>Next</Button>
    </div>
  );
}

function FeedStatus({ ready, error, refresh }: { ready: boolean; error: string; refresh: () => void }) {
  if (error) return <p role="alert" className="mb-4 text-destructive">{error} <button type="button" onClick={refresh} className="underline">Try again</button></p>;
  return ready ? null : <p role="status" className="p-4 text-muted-foreground">Loading…</p>;
}

function errorMessage(cause: unknown) {
  return cause instanceof Error ? cause.message : "Something went wrong. Please try again.";
}
