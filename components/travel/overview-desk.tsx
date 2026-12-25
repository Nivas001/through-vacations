"use client";

import { useEffect, useMemo, useState } from "react";
import { ArrowUpRight, CalendarDays, ChevronRight, Megaphone } from "lucide-react";
import { UserAvatar } from "@/components/profile/avatar-picker";
import { Button } from "@/components/ui/button";
import { PageSkeleton } from "@/components/ui/loading-skeletons";
import { formatINR } from "@/lib/site";
import type { AdminSectionId } from "@/lib/travel/admin-sections";
import {
  indiaDate, requestStatusLabels, type CustomerSummary, type FloatingBannerConfig,
  type PublishedDeparture, type TravelRequest,
} from "@/lib/travel/types";
import type { TravelPackage } from "@/lib/types";
import { cn } from "@/lib/utils";
import { addDays } from "@/lib/data/live";
import { formatDay } from "@/lib/travel/dates";
import { isFollowUpDue, type ServiceEnquiry } from "@/lib/travel/enquiries";
import { CorbelRevenueChart, KpiTile, MiniBars, MiniRing, Spark, type RevenuePoint } from "./corbel/charts";
import { Delta, Land, RiseTitle, StatusDot } from "./corbel/primitives";
import { useCan } from "./team/access";
import { TripManagerSheet } from "./trip-manager-sheet";
import { useTravelFeed } from "./use-travel-feed";

export type { AdminSectionId };

function statusTone(status: TravelRequest["row"]["status"]): "success" | "warn" | "danger" | "info" | "neutral" {
  if (status === "paid" || status === "confirmed" || status === "completed") return "success";
  if (status === "held") return "warn";
  if (status === "cancelled") return "danger";
  if (status === "new" || status === "quoted") return "info";
  return "neutral";
}

export function OverviewDesk({
  onNavigate,
  packages = [],
}: {
  onNavigate: (section: AdminSectionId) => void;
  packages?: TravelPackage[];
}) {
  const {
    data: reqData,
    setData: setReqData,
    error: reqDataError,
    refresh: refreshReqData,
  } = useTravelFeed<{ requests: TravelRequest[]; hasMore: boolean }>("requests?offset=0");
  const {
    data: custData,
    error: custDataError,
    refresh: refreshCustData,
  } = useTravelFeed<{ customers: CustomerSummary[]; total: number }>("customers");
  const {
    data: depData,
    error: depDataError,
    refresh: refreshDepData,
  } = useTravelFeed<PublishedDeparture[]>("schedule");
  const { data: bannerData } = useTravelFeed<{ key: string; data: FloatingBannerConfig | null }>(
    "cms?key=floating_banner",
  );

  const can = useCan();
  const [chartRange, setChartRange] = useState<"7d" | "30d" | "6m">("6m");
  const [enquiries, setEnquiries] = useState<Pick<ServiceEnquiry, "name" | "status" | "follow_up">[]>([]);
  const [reviewsWaiting, setReviewsWaiting] = useState(0);

  // These only add to the to-do list, so the dashboard still works if they cannot be read.
  useEffect(() => {
    const controller = new AbortController();
    const read = <T,>(kind: string) => fetch(`/api/services?kind=${kind}`, { cache: "no-store", signal: controller.signal }).then((r) => (r.ok ? (r.json() as Promise<T>) : null)).catch(() => null);
    void read<{ enquiries?: ServiceEnquiry[] }>("all").then((d) => { if (!controller.signal.aborted) setEnquiries(d?.enquiries ?? []); });
    void read<{ testimonials?: { published: boolean; travelerId?: string | null; createdAt?: string }[] }>("all_testimonials").then((d) => {
      // A review the team chose to hide looks the same as one waiting, so only recent customer reviews count.
      const month = new Date(Date.now() - 30 * 86_400_000).toISOString().slice(0, 10);
      if (!controller.signal.aborted) setReviewsWaiting((d?.testimonials ?? []).filter((t) => !t.published && t.travelerId && (t.createdAt ?? "") >= month).length);
    });
    return () => controller.abort();
  }, []);
  const [managing, setManaging] = useState<TravelRequest | null>(null);

  const requests = useMemo(() => reqData?.requests ?? [], [reqData?.requests]);
  const departures = useMemo(() => depData ?? [], [depData]);
  const today = indiaDate();

  const stats = useMemo(() => {
    const revenue = requests.reduce(
      (sum, r) => sum + (r.payments ?? []).reduce((n, p) => n + p.amount, 0),
      0,
    );
    const pendingBalance = requests
      .filter((r) => !["cancelled", "closed"].includes(r.row.status))
      .reduce((sum, r) => {
        const paid = (r.payments ?? []).reduce((n, p) => n + p.amount, 0);
        const total = r.confirmedTotal ?? (r.kind === "booking" ? r.row.estimate : null) ?? 0;
        return sum + Math.max(0, total - paid);
      }, 0);
    const activeHolds = requests.filter((r) => r.row.status === "held").length;
    const overdueHolds = requests.filter(
      (r) =>
        r.kind === "booking" &&
        r.row.status === "held" &&
        Boolean(r.row.holdExpiresAt && r.row.holdExpiresAt < new Date().toISOString()),
    ).length;
    const activeBookings = requests.filter(
      (r) => !["cancelled", "closed", "completed"].includes(r.row.status),
    ).length;

    const liveDepartures = departures
      .filter((d) => d.published && d.status !== "closed" && d.startDate >= today)
      .sort((a, b) => a.startDate.localeCompare(b.startDate));

    const totalSeatsCapacity = liveDepartures.reduce((sum, d) => sum + Math.max(0, d.seatsTotal), 0);
    const totalSeatsFilled = liveDepartures.reduce(
      (sum, d) => sum + Math.min(d.seatsTotal, d.seatsBooked + d.websiteSeats),
      0,
    );
    const totalOpenSeats = liveDepartures.reduce(
      (sum, d) => sum + (d.status === "full" ? 0 : Math.max(0, d.seatsTotal - d.seatsBooked - d.websiteSeats)),
      0,
    );
    const seatFillPct =
      totalSeatsCapacity > 0 ? Math.round((totalSeatsFilled / totalSeatsCapacity) * 100) : 0;

    return {
      revenue,
      pendingBalance,
      activeHolds,
      overdueHolds,
      activeBookings,
      liveDepartures,
      liveDeparturesCount: liveDepartures.length,
      totalOpenSeats,
      seatFillPct,
    };
  }, [requests, departures, today]);

  // Sparkline 6-month collections series
  const sixMonthSeries = useMemo(() => {
    const months: { key: string; label: string; bookings: number; collected: number }[] = [];
    const now = new Date();
    for (let i = 5; i >= 0; i--) {
      const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
      const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
      const label = d.toLocaleString("en-IN", { month: "short" });
      months.push({ key, label, bookings: 0, collected: 0 });
    }
    for (const r of requests) {
      const mk = (r.row.createdAt || "").slice(0, 7);
      const bucket = months.find((m) => m.key === mk);
      if (bucket) {
        bucket.bookings += 1;
        bucket.collected += (r.payments ?? []).reduce((n, p) => n + p.amount, 0);
      }
    }
    return months;
  }, [requests]);

  // 7-day mini bars series
  const sevenDaySeries = useMemo(() => {
    const days: { key: string; label: string; bookings: number; collected: number }[] = [];
    const now = new Date();
    for (let i = 6; i >= 0; i--) {
      const d = new Date(now);
      d.setDate(now.getDate() - i);
      const key = d.toISOString().slice(0, 10);
      const label = d.toLocaleDateString("en-IN", { day: "numeric", month: "short" });
      days.push({ key, label, bookings: 0, collected: 0 });
    }
    for (const r of requests) {
      const dk = (r.row.createdAt || "").slice(0, 10);
      const bucket = days.find((b) => b.key === dk);
      if (bucket) {
        bucket.bookings += 1;
        bucket.collected += (r.payments ?? []).reduce((n, p) => n + p.amount, 0);
      }
    }
    return days;
  }, [requests]);

  // 30-day chart series
  const thirtyDaySeries = useMemo(() => {
    const days: { key: string; label: string; bookings: number; collected: number }[] = [];
    const now = new Date();
    for (let i = 29; i >= 0; i--) {
      const d = new Date(now);
      d.setDate(now.getDate() - i);
      const key = d.toISOString().slice(0, 10);
      const label = d.toLocaleDateString("en-IN", { day: "numeric", month: "short" });
      days.push({ key, label, bookings: 0, collected: 0 });
    }
    for (const r of requests) {
      const dk = (r.row.createdAt || "").slice(0, 10);
      const bucket = days.find((b) => b.key === dk);
      if (bucket) {
        bucket.bookings += 1;
        bucket.collected += (r.payments ?? []).reduce((n, p) => n + p.amount, 0);
      }
    }
    return days;
  }, [requests]);

  const activeChartData: RevenuePoint[] = useMemo(() => {
    const src = chartRange === "7d" ? sevenDaySeries : chartRange === "30d" ? thirtyDaySeries : sixMonthSeries;
    return src.map((s) => ({ label: s.label, collected: s.collected, bookings: s.bookings }));
  }, [chartRange, sevenDaySeries, thirtyDaySeries, sixMonthSeries]);

  const recentRequests = requests.slice(0, 6);
  const todos = useMemo(() => {
    const names = (list: TravelRequest[]) => list.slice(0, 3).map((r) => (r.kind === "booking" ? r.row.lead.name : r.row.name)).join(", ");
    const fresh = requests.filter((r) => r.row.status === "new");
    const bookings = fresh.filter((r) => r.kind === "booking");
    const quotes = fresh.filter((r) => r.kind === "quote");
    const due = requests.filter((r) => r.followUp && r.followUp <= today && !["cancelled", "closed", "completed"].includes(r.row.status));
    const newEnquiries = enquiries.filter((e) => e.status === "new");
    const enquiriesDue = enquiries.filter((e) => isFollowUpDue(e, today));
    const soon = stats.liveDepartures.filter((d) => d.startDate <= addDays(today, 7));
    const rows: { id: string; count: number; label: string; detail: string; go: AdminSectionId; urgent?: boolean }[] = [
      { id: "holds", count: stats.overdueHolds, label: "Blocked seats have expired", detail: "Confirm them or free the seats", go: "bookings", urgent: true },
      { id: "follow", count: due.length, label: "Follow-ups due on bookings", detail: names(due), go: "bookings", urgent: true },
      { id: "follow-enquiries", count: enquiriesDue.length, label: "Follow-ups due on enquiries", detail: enquiriesDue.slice(0, 3).map((e) => e.name).join(", "), go: "enquiries", urgent: true },
      { id: "bookings", count: bookings.length, label: "New bookings to answer", detail: names(bookings), go: "bookings" },
      { id: "quotes", count: quotes.length, label: "New quote requests", detail: names(quotes), go: "bookings" },
      { id: "enquiries", count: newEnquiries.length, label: "New enquiries", detail: newEnquiries.slice(0, 3).map((e) => e.name).join(", "), go: "enquiries" },
      { id: "reviews", count: reviewsWaiting, label: "Reviews to approve", detail: "Sent in by customers", go: "reviews" },
      { id: "soon", count: soon.length, label: "Trips leaving within a week", detail: soon.map((d) => formatDay(d.startDate)).join(", "), go: "events" },
    ];
    return rows.filter((row) => row.count > 0);
  }, [requests, stats, today, enquiries, reviewsWaiting]);
  const todosForMe = can("website") ? todos : todos.filter((row) => row.go !== "reviews");
  const activeBanner = bannerData?.data?.enabled ? bannerData.data : null;

  const updateLocalRequest = (next: TravelRequest) => {
    setReqData((prev) =>
      prev
        ? {
            ...prev,
            requests: prev.requests.map((r) => (r.row.reference === next.row.reference ? next : r)),
          }
        : prev,
    );
  };

  const loadError = reqDataError || custDataError || depDataError;
  if (loadError && (!reqData || !custData || !depData)) {
    return (
      <div role="alert" className="cb-pane space-y-3 p-6">
        <p className="text-sm font-medium">{loadError}</p>
        <Button
          onClick={() => {
            refreshReqData();
            refreshCustData();
            refreshDepData();
          }}
        >
          Try again
        </Button>
      </div>
    );
  }
  if (!reqData || !custData || !depData) return <PageSkeleton variant="dashboard" contained />;

  return (
    <div className="space-y-6">
      {/* Kinetic Header */}
      <RiseTitle
        title="Dashboard"
        subtitle={formatDay(today)}
        actions={
          <>
            {can("website") && (
              <button type="button" onClick={() => onNavigate("banner")} className="cb-btn cb-btn-sm">
                <Megaphone className="size-3.5" />
                {activeBanner ? "Banner is on" : "Floating banner"}
              </button>
            )}
            <button
              type="button"
              onClick={() => onNavigate("events")}
              className="cb-btn cb-btn-ink cb-btn-sm"
            >
              <CalendarDays className="size-3.5" />
              Group trips
            </button>
          </>
        }
      />

      {/* What needs doing, before any chart */}
      <Land delay={0.02}>
        <section aria-labelledby="todo-heading" className="cb-pane p-5 sm:p-6">
          <h2 id="todo-heading" className="font-display text-lg font-bold">To do now</h2>
          {todosForMe.length === 0 ? (
            <p className="mt-2 text-sm text-[var(--cb-muted)]">Nothing is waiting. New bookings and enquiries will show here.</p>
          ) : (
            <ul className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-2 xl:grid-cols-3">
              {todosForMe.map(({ id, count, label, detail, go, urgent }) => (
                <li key={id}>
                  <button type="button" onClick={() => onNavigate(go)} className="flex min-h-[64px] w-full items-center gap-3.5 rounded-2xl bg-[var(--cb-well)] px-4 py-3 text-left transition hover:bg-[var(--cb-line)]">
                    <span className={cn("grid h-9 min-w-9 shrink-0 place-items-center rounded-full px-2 text-base font-bold tabular-nums", urgent ? "bg-[var(--cb-down-soft)] text-[var(--cb-down)]" : "bg-[var(--cb-pill)] text-[var(--cb-on-pill)]")}>{count}</span>
                    <span className="min-w-0 flex-1">
                      <span className="block text-sm font-semibold text-[var(--cb-text)]">{label}</span>
                      <span className="block truncate text-[13px] text-[var(--cb-muted)]">{detail}</span>
                    </span>
                    <ChevronRight className="size-4 shrink-0 text-[var(--cb-faint)]" />
                  </button>
                </li>
              ))}
            </ul>
          )}
        </section>
      </Land>

      {/* Key numbers */}
      <div className={cn("grid gap-4 sm:grid-cols-2", can("reports") ? "xl:grid-cols-4" : "xl:grid-cols-3")}>
        {can("reports") && (
          <Land delay={0.04}>
            <KpiTile
              tone="sky"
              label="Money received"
              value={stats.revenue}
              formatValue={(n) => formatINR(Math.round(n))}
              sub={`${formatINR(stats.pendingBalance)} still to collect`}
              visual={<Spark values={sixMonthSeries.map((m) => m.collected)} />}
              onClick={() => onNavigate("invoices")}
            />
          </Land>
        )}

        <Land delay={0.09}>
          <KpiTile
            tone="mint"
            label="Active bookings"
            value={stats.activeBookings}
            badge={
              stats.overdueHolds > 0 ? (
                <Delta tone="down">{stats.overdueHolds} expired</Delta>
              ) : (
                undefined
              )
            }
            sub={`${stats.activeHolds} with seats blocked`}
            visual={<MiniBars values={sevenDaySeries.map((d) => d.bookings)} />}
            onClick={() => onNavigate("bookings")}
          />
        </Land>

        <Land delay={0.14}>
          <KpiTile
            tone="lemon"
            label="Group trip seats sold"
            value={stats.seatFillPct}
            formatValue={(n) => `${Math.round(n)}%`}
                        sub={`${stats.totalOpenSeats} seats left on ${stats.liveDeparturesCount} trip${stats.liveDeparturesCount === 1 ? "" : "s"}`}
            visual={<MiniRing percent={stats.seatFillPct} />}
            onClick={() => onNavigate("events")}
          />
        </Land>

        <Land delay={0.19}>
          <KpiTile
            tone="coral"
            label="Customers"
            value={custData.total}
                        sub="With an account on the website"
            onClick={() => onNavigate("users")}
          />
        </Land>
      </div>

      {/* Latest bookings */}
      <Land delay={0.38}>
        <div className="cb-pane overflow-hidden p-5 sm:p-6">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="font-display text-lg font-bold text-[var(--cb-text)]">
                Latest bookings
              </h2>
              <p className="mt-0.5 text-[13px] text-[var(--cb-muted)]">
                {requests.length > 0
                  ? "Open one to record a payment or share trip details."
                  : "New website bookings appear here."}
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate("bookings")}
              className="cb-btn cb-btn-sm"
            >
              View all <ArrowUpRight className="size-3.5" />
            </button>
          </div>

          {recentRequests.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-[var(--cb-line-2)] p-8 text-center text-[13px] text-[var(--cb-muted)]">
              No bookings yet.
            </div>
          ) : (
            <div className="divide-y divide-[var(--cb-line)]">
              {recentRequests.map((r) => {
                const isBooking = r.kind === "booking";
                const contact = isBooking ? r.row.lead : r.row;
                const title = isBooking ? r.row.packageTitle : r.row.destinations;
                const total = r.confirmedTotal ?? (isBooking ? r.row.estimate : null);
                const paid = (r.payments ?? []).reduce((n, p) => n + p.amount, 0);

                return (
                  <button
                    key={r.row.reference}
                    type="button"
                    onClick={() => setManaging(r)}
                    className="cb-row group flex w-full items-center gap-3.5 rounded-2xl px-3 py-3 text-left"
                  >
                    <UserAvatar
                      name={contact.name}
                      className="size-10 shrink-0 rounded-full bg-[var(--cb-well)] text-[var(--cb-text)]"
                      textClassName="text-[13px] font-bold"
                    />
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2">
                        <p className="truncate text-sm font-semibold text-[var(--cb-text)]">
                          {contact.name}
                        </p>
                        <span className="hidden rounded-full bg-[var(--cb-well)] px-2 py-0.5 font-mono text-xs font-semibold text-[var(--cb-muted)] sm:inline">
                          {r.row.reference}
                        </span>
                      </div>
                      <p className="mt-0.5 truncate text-[13px] text-[var(--cb-muted)]">{title}</p>
                    </div>

                    <div className="hidden sm:block">
                      <StatusDot
                        status={statusTone(r.row.status)}
                        label={requestStatusLabels[r.row.status]}
                      />
                    </div>

                    <div className="shrink-0 text-right">
                      <p className="text-sm font-bold text-[var(--cb-text)] tabular-nums">
                        {total ? formatINR(total) : "Quote"}
                      </p>
                      <p className="text-xs text-[var(--cb-muted)] tabular-nums">
                        {paid > 0 ? `${formatINR(paid)} paid` : isBooking ? "Unpaid" : "Enquiry"}
                      </p>
                    </div>

                    <ChevronRight className="size-4 shrink-0 text-[var(--cb-faint)] transition-transform group-hover:translate-x-0.5 group-hover:text-[var(--cb-text)]" />
                  </button>
                );
              })}
            </div>
          )}
        </div>
      </Land>

      <div className="grid gap-4 lg:grid-cols-12">
        {can("reports") && (
          <Land delay={0.22} className="lg:col-span-8">
            <CorbelRevenueChart data={activeChartData} range={chartRange} onRangeChange={setChartRange} formatCurrency={formatINR} />
          </Land>
        )}
        <Land delay={0.26} className={can("reports") ? "lg:col-span-4" : "lg:col-span-12"}>
          <section aria-labelledby="trips-heading" className="cb-pane h-full p-5 sm:p-6">
            <div className="flex items-center justify-between gap-2">
              <h2 id="trips-heading" className="font-display text-lg font-bold">Next group trips</h2>
              <button type="button" onClick={() => onNavigate("events")} className="cb-btn cb-btn-sm">See all</button>
            </div>
            {stats.liveDepartures.length === 0 && <p className="mt-3 text-sm text-[var(--cb-muted)]">No group trips are open.</p>}
            <ul className="mt-4 grid gap-5">
              {stats.liveDepartures.slice(0, 4).map((d) => {
                const filled = Math.min(d.seatsTotal, d.seatsBooked + d.websiteSeats);
                return (
                  <li key={d.id}>
                    <p className="text-sm font-semibold">{d.title || packages.find((p) => p.slug === d.packageSlug)?.title || d.packageSlug}</p>
                    <p className="mt-0.5 text-[13px] text-[var(--cb-muted)]">{formatDay(d.startDate)} · {filled} of {d.seatsTotal} seats sold</p>
                    <div aria-hidden="true" className="mt-2 h-2 overflow-hidden rounded-full bg-[var(--cb-line)]">
                      <div className="h-full rounded-full bg-[var(--cb-pill)]" style={{ width: `${d.seatsTotal ? (filled / d.seatsTotal) * 100 : 0}%` }} />
                    </div>
                  </li>
                );
              })}
            </ul>
          </section>
        </Land>
      </div>

      {/* Booking details open right from the dashboard */}
      <TripManagerSheet request={managing} packages={packages} onUpdated={(next) => { updateLocalRequest(next); setManaging(next); }} onClose={() => setManaging(null)} />
    </div>
  );
}
