"use client";

import { useMemo, useState } from "react";
import { ArrowUpRight, CalendarDays, ChevronRight, Megaphone, Sparkles } from "lucide-react";
import { UserAvatar } from "@/components/profile/avatar-picker";
import { Button } from "@/components/ui/button";
import { PageSkeleton } from "@/components/ui/loading-skeletons";
import { Sheet, SheetContent } from "@/components/ui/sheet";
import { formatINR } from "@/lib/site";
import type { AdminSectionId } from "@/lib/travel/admin-sections";
import {
  indiaDate, requestStatusLabels, type CustomerSummary, type FloatingBannerConfig,
  type PublishedDeparture, type TravelRequest,
} from "@/lib/travel/types";
import type { TravelPackage } from "@/lib/types";
import {
  CorbelRevenueChart, Donut, Equaliser, Gauge, Heatmap, KpiTile, MiniBars, MiniRing, Spark,
  type DonutSlice, type HeatmapCell, type RevenuePoint,
} from "./corbel/charts";
import { Delta, Land, RiseTitle, StatusDot } from "./corbel/primitives";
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
  } = useTravelFeed<{ customers: CustomerSummary[] }>("customers");
  const {
    data: depData,
    error: depDataError,
    refresh: refreshDepData,
  } = useTravelFeed<PublishedDeparture[]>("schedule");
  const { data: bannerData } = useTravelFeed<{ key: string; data: FloatingBannerConfig | null }>(
    "cms?key=floating_banner",
  );

  const [chartRange, setChartRange] = useState<"7d" | "30d" | "6m">("6m");
  const [managing, setManaging] = useState<TravelRequest | null>(null);

  const requests = useMemo(() => reqData?.requests ?? [], [reqData?.requests]);
  const customers = useMemo(() => custData?.customers ?? [], [custData?.customers]);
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
      liveDeparturesCount: liveDepartures.length,
      nextDeparture: liveDepartures[0] ?? null,
      totalSeatsCapacity,
      totalSeatsFilled,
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

  // 56-day (8-week) demand heatmap
  const heatmapCells: HeatmapCell[] = useMemo(() => {
    const counts = new Map<string, number>();
    for (const r of requests) {
      const dk = (r.row.createdAt || "").slice(0, 10);
      if (dk) counts.set(dk, (counts.get(dk) ?? 0) + 1);
    }
    const cells: HeatmapCell[] = [];
    const now = new Date();
    for (let i = 55; i >= 0; i--) {
      const d = new Date(now);
      d.setDate(now.getDate() - i);
      const key = d.toISOString().slice(0, 10);
      cells.push({
        date: key,
        label: d.toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" }),
        count: counts.get(key) ?? 0,
      });
    }
    return cells;
  }, [requests]);

  // Status & Trip Mix Donut
  const donutSlices: DonutSlice[] = useMemo(() => {
    let confirmedPaid = 0;
    let held = 0;
    let newPending = 0;
    let quotes = 0;
    for (const r of requests) {
      if (r.row.status === "cancelled" || r.row.status === "closed") continue;
      if (r.kind === "quote") {
        quotes += 1;
      } else if (r.row.status === "paid" || r.row.status === "confirmed" || r.row.status === "completed") {
        confirmedPaid += 1;
      } else if (r.row.status === "held") {
        held += 1;
      } else {
        newPending += 1;
      }
    }
    return [
      { id: "confirmed", label: "Paid & Confirmed", value: confirmedPaid, color: "var(--cb-c1)" },
      { id: "held", label: "Active Seat Holds", value: held, color: "var(--cb-c5)" },
      { id: "pending", label: "New & In Progress", value: newPending, color: "var(--cb-c3)" },
      { id: "quotes", label: "Custom Quotes", value: quotes, color: "var(--cb-c4)" },
    ];
  }, [requests]);

  const recentRequests = requests.slice(0, 7);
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
        subtitle="Live Through Vacations travel command centre powered by Cloudflare D1."
        actions={
          <>
            <button
              type="button"
              onClick={() => onNavigate("banner")}
              className="cb-btn cb-btn-sm"
            >
              <Megaphone className="size-3.5" />
              {activeBanner ? "Banner Live" : "Push Site Banner"}
            </button>
            <button
              type="button"
              onClick={() => onNavigate("events")}
              className="cb-btn cb-btn-ink cb-btn-sm"
            >
              <CalendarDays className="size-3.5" />
              Manage Upcoming Events
            </button>
          </>
        }
      />

      {/* Row 1: 4 Corbel Signature Animated KPI Tiles */}
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Land delay={0.04}>
          <KpiTile
            tone="sky"
            label="Total Collected"
            value={stats.revenue}
            formatValue={(n) => formatINR(Math.round(n))}
            badge={<Delta tone="up">D1 Live</Delta>}
            sub={`${formatINR(stats.pendingBalance)} balance pending`}
            visual={<Spark values={sixMonthSeries.map((m) => m.collected)} />}
            onClick={() => onNavigate("invoices")}
          />
        </Land>

        <Land delay={0.09}>
          <KpiTile
            tone="mint"
            label="Active Bookings & Holds"
            value={stats.activeBookings}
            badge={
              stats.overdueHolds > 0 ? (
                <Delta tone="down">{stats.overdueHolds} overdue</Delta>
              ) : (
                <Delta tone="neutral">{stats.activeHolds} holds</Delta>
              )
            }
            sub={`${stats.activeHolds} active seat hold${stats.activeHolds === 1 ? "" : "s"}`}
            visual={<MiniBars values={sevenDaySeries.map((d) => d.bookings)} />}
            onClick={() => onNavigate("bookings")}
          />
        </Land>

        <Land delay={0.14}>
          <KpiTile
            tone="lemon"
            label="Stranger Trips Seat Fill"
            value={stats.seatFillPct}
            formatValue={(n) => `${Math.round(n)}%`}
            badge={<Delta tone="up">{stats.liveDeparturesCount} live</Delta>}
            sub={`${stats.totalOpenSeats} open seat${stats.totalOpenSeats === 1 ? "" : "s"} remaining`}
            visual={<MiniRing percent={stats.seatFillPct} />}
            onClick={() => onNavigate("events")}
          />
        </Land>

        <Land delay={0.19}>
          <KpiTile
            tone="coral"
            label="Registered Travellers"
            value={customers.length}
            badge={<Delta tone="neutral">Synced</Delta>}
            sub="Google & Email traveller accounts"
            visual={<Equaliser />}
            onClick={() => onNavigate("users")}
          />
        </Land>
      </div>

      {/* Row 2: Main Revenue Chart (8 cols) + Seat-Fill Gauge (4 cols) */}
      <div className="grid gap-4 lg:grid-cols-12">
        <Land delay={0.22} className="lg:col-span-8">
          <CorbelRevenueChart
            data={activeChartData}
            range={chartRange}
            onRangeChange={setChartRange}
            formatCurrency={formatINR}
          />
        </Land>

        <Land delay={0.26} className="lg:col-span-4">
          <div className="cb-ocean flex h-full flex-col justify-between p-5 sm:p-6">
            <div className="flex items-start justify-between gap-2">
              <div>
                <h2 className="font-display text-lg font-bold">Departure Capacity</h2>
                <p className="mt-0.5 text-xs text-[var(--cb-muted)]">
                  Live seat occupancy across upcoming Stranger Trips.
                </p>
              </div>
              <Sparkles className="size-4 shrink-0 text-[var(--cb-muted)]" />
            </div>

            <div className="my-4">
              <Gauge
                percent={stats.seatFillPct}
                valueLabel={`${stats.seatFillPct}%`}
                label="Seats Filled"
                sublabel={`${stats.totalSeatsFilled} of ${stats.totalSeatsCapacity} seats reserved`}
              />
            </div>

            <div className="rounded-2xl bg-[var(--cb-well)] px-3.5 py-2.5 text-xs">
              {stats.nextDeparture ? (
                <div className="flex items-center justify-between gap-2">
                  <div className="min-w-0">
                    <p className="text-[10px] font-bold uppercase tracking-wider text-[var(--cb-faint)]">
                      Next Departure
                    </p>
                    <p className="truncate font-semibold">
                      {stats.nextDeparture.title ||
                        packages.find((p) => p.slug === stats.nextDeparture?.packageSlug)?.title ||
                        stats.nextDeparture.packageSlug}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => onNavigate("events")}
                    className="shrink-0 rounded-full bg-white/15 px-2.5 py-1 text-[11px] font-semibold transition hover:bg-white/25"
                  >
                    {stats.nextDeparture.startDate}
                  </button>
                </div>
              ) : (
                <p className="text-[var(--cb-muted)]">No upcoming published departures yet.</p>
              )}
            </div>
          </div>
        </Land>
      </div>

      {/* Row 3: Demand Heatmap (6 cols) + Status/Mix Donut (6 cols) */}
      <div className="grid gap-4 lg:grid-cols-12">
        <Land delay={0.3} className="lg:col-span-6">
          <div className="cb-pane h-full p-5 sm:p-6">
            <div className="mb-4 flex items-center justify-between gap-2">
              <div>
                <h2 className="font-display text-lg font-bold text-[var(--cb-text)]">
                  Booking Demand Heatmap
                </h2>
                <p className="mt-0.5 text-xs text-[var(--cb-muted)]">
                  Daily website bookings &amp; custom quote requests over the last 8 weeks.
                </p>
              </div>
            </div>
            <Heatmap cells={heatmapCells} />
          </div>
        </Land>

        <Land delay={0.34} className="lg:col-span-6">
          <div className="cb-pane h-full p-5 sm:p-6">
            <div className="mb-4 flex items-center justify-between gap-2">
              <div>
                <h2 className="font-display text-lg font-bold text-[var(--cb-text)]">
                  Pipeline Mix
                </h2>
                <p className="mt-0.5 text-xs text-[var(--cb-muted)]">
                  Active requests split by payment confirmation, holds, and quotes.
                </p>
              </div>
              <button
                type="button"
                onClick={() => onNavigate("analytics")}
                className="cb-btn cb-btn-sm"
              >
                Analytics <ArrowUpRight className="size-3.5" />
              </button>
            </div>
            <Donut
              slices={donutSlices}
              centerValue={String(donutSlices.reduce((s, d) => s + d.value, 0))}
              centerLabel="Active"
            />
          </div>
        </Land>
      </div>

      {/* Row 4: Recent Bookings Stream with Direct TripManagerSheet */}
      <Land delay={0.38}>
        <div className="cb-pane overflow-hidden p-5 sm:p-6">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="font-display text-lg font-bold text-[var(--cb-text)]">
                Recent Bookings &amp; Enquiries
              </h2>
              <p className="mt-0.5 text-xs text-[var(--cb-muted)]">
                {requests.length > 0
                  ? `Showing latest ${recentRequests.length} of ${requests.length}. Click any row to manage payments, itinerary & vouchers.`
                  : "New website bookings appear here live."}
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
            <div className="rounded-2xl border border-dashed border-[var(--cb-line-2)] p-8 text-center text-xs text-[var(--cb-muted)]">
              No bookings yet — ready for client launch!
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
                      textClassName="text-xs font-bold"
                    />
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2">
                        <p className="truncate text-sm font-semibold text-[var(--cb-text)]">
                          {contact.name}
                        </p>
                        <span className="hidden rounded-full bg-[var(--cb-well)] px-2 py-0.5 font-mono text-[10px] font-semibold text-[var(--cb-muted)] sm:inline">
                          {r.row.reference}
                        </span>
                      </div>
                      <p className="mt-0.5 truncate text-xs text-[var(--cb-muted)]">{title}</p>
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
                      <p className="text-[11px] text-[var(--cb-muted)] tabular-nums">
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

      {/* Direct TripManagerSheet drawer right from Overview */}
      <Sheet open={Boolean(managing)} onOpenChange={(o) => !o && setManaging(null)}>
        <SheetContent
          side="top"
          showCloseButton={false}
          className="h-dvh w-full gap-0 overflow-hidden bg-slate-100 p-0 dark:bg-slate-950 data-[side=top]:h-dvh"
        >
          {managing && (
            <TripManagerSheet
              key={managing.row.reference}
              request={managing}
              packages={packages}
              onUpdated={(next) => {
                updateLocalRequest(next);
                setManaging(next);
              }}
              onClose={() => setManaging(null)}
            />
          )}
        </SheetContent>
      </Sheet>
    </div>
  );
}
