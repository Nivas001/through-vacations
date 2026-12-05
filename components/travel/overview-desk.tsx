"use client";
import { PageSkeleton } from "@/components/ui/loading-skeletons";

import { useMemo } from "react";
import {
  Activity, ArrowUpRight, BellRing, CalendarDays, CreditCard, Megaphone, Sparkles, Users, Wallet,
} from "lucide-react";
import { Bar, BarChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { UserAvatar } from "@/components/profile/avatar-picker";
import { formatINR } from "@/lib/site";
import {
  indiaDate, requestStatusLabels, type CustomerSummary, type FloatingBannerConfig,
  type PublishedDeparture, type TravelRequest,
} from "@/lib/travel/types";
import { cn } from "@/lib/utils";
import { useTravelFeed } from "./use-travel-feed";

export type AdminSectionId =
  | "overview"
  | "bookings"
  | "events"
  | "calendar"
  | "users"
  | "packages"
  | "cms"
  | "banner"
  | "quote-builder"
  | "reviews"
  | "enquiries";

export function OverviewDesk({ onNavigate }: { onNavigate: (section: AdminSectionId) => void }) {
  const { data: reqData, error: reqDataError, refresh: refreshreqData } = useTravelFeed<{ requests: TravelRequest[]; hasMore: boolean }>("requests?offset=0");
  const { data: custData, error: custDataError, refresh: refreshcustData } = useTravelFeed<{ customers: CustomerSummary[] }>("customers");
  const { data: depData, error: depDataError, refresh: refreshdepData } = useTravelFeed<PublishedDeparture[]>("schedule");
  const { data: bannerData } = useTravelFeed<{ key: string; data: FloatingBannerConfig | null }>("cms?key=floating_banner");

  const requests = useMemo(() => reqData?.requests ?? [], [reqData?.requests]);
  const customers = useMemo(() => custData?.customers ?? [], [custData?.customers]);
  const departures = useMemo(() => depData ?? [], [depData]);
  const today = indiaDate();

  const stats = useMemo(() => {
    const revenue = requests.reduce((sum, r) => sum + (r.payments ?? []).reduce((n, p) => n + p.amount, 0), 0);
    const pendingBalance = requests
      .filter((r) => !["cancelled", "closed"].includes(r.row.status))
      .reduce((sum, r) => {
        const paid = (r.payments ?? []).reduce((n, p) => n + p.amount, 0);
        const total = r.confirmedTotal ?? (r.kind === "booking" ? r.row.estimate : null) ?? 0;
        return sum + Math.max(0, total - paid);
      }, 0);
    const activeHolds = requests.filter((r) => r.row.status === "held").length;
    const overdueHolds = requests.filter(
      (r) => r.kind === "booking" && r.row.status === "held" && Boolean(r.row.holdExpiresAt && r.row.holdExpiresAt < new Date().toISOString()),
    ).length;
    const activeBookings = requests.filter((r) => !["cancelled", "closed", "completed"].includes(r.row.status)).length;
    const liveDepartures = departures.filter((d) => d.published && d.status !== "closed" && d.startDate >= today);
    const totalOpenSeats = liveDepartures.reduce(
      (sum, d) => sum + (d.status === "full" ? 0 : Math.max(0, d.seatsTotal - d.seatsBooked - d.websiteSeats)),
      0,
    );
    return {
      revenue,
      pendingBalance,
      activeHolds,
      overdueHolds,
      activeBookings,
      liveDeparturesCount: liveDepartures.length,
      totalOpenSeats,
    };
  }, [requests, departures, today]);

  // 6-month chart data (shadcn-admin Overview BarChart)
  const chartData = useMemo(() => {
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

  const recentRequests = requests.slice(0, 6);
  const activeBanner = bannerData?.data?.enabled ? bannerData.data : null;

  const loadError = reqDataError || custDataError || depDataError;
  if (loadError && (!reqData || !custData || !depData)) return <div role="alert" className="space-y-3 rounded-2xl border p-6"><p>{loadError}</p><Button onClick={() => { refreshreqData(); refreshcustData(); refreshdepData(); }}>Try again</Button></div>;
  if (!reqData || !custData || !depData) return <PageSkeleton variant="dashboard" contained />;

  return (
    <div className="space-y-6">
      {/* Header row */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl font-bold tracking-tight sm:text-3xl">Dashboard</h1>
          <p className="text-sm text-muted-foreground">Live Through Vacations operations powered by Cloudflare D1.</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Button variant="outline" size="sm" onClick={() => onNavigate("banner")}>
            <Megaphone className="size-4" />
            {activeBanner ? "Banner Live" : "Push Site Banner"}
          </Button>
          <Button size="sm" onClick={() => onNavigate("events")}>
            <CalendarDays className="size-4" /> Manage Upcoming Events
          </Button>
        </div>
      </div>

      {/* 4 KPI cards matching shadcn-admin */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Collected</CardTitle>
            <Wallet className="size-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="font-display text-2xl font-bold tabular-nums">{formatINR(stats.revenue)}</div>
            <p className="mt-1 text-xs text-muted-foreground tabular-nums">
              {formatINR(stats.pendingBalance)} balance pending
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Active Bookings &amp; Holds</CardTitle>
            <CreditCard className="size-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="font-display text-2xl font-bold tabular-nums">{stats.activeBookings}</div>
            <p className="mt-1 text-xs text-muted-foreground">
              {stats.activeHolds} seat hold{stats.activeHolds === 1 ? "" : "s"}
              {stats.overdueHolds > 0 && (
                <span className="ml-1 font-semibold text-destructive">· {stats.overdueHolds} overdue</span>
              )}
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Registered Users</CardTitle>
            <Users className="size-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="font-display text-2xl font-bold tabular-nums">{customers.length}</div>
            <p className="mt-1 text-xs text-muted-foreground">
              Synced with Google &amp; Email accounts
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Upcoming Stranger Trips</CardTitle>
            <Activity className="size-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="font-display text-2xl font-bold tabular-nums">{stats.liveDeparturesCount}</div>
            <p className="mt-1 text-xs text-muted-foreground tabular-nums">
              {stats.totalOpenSeats} open seat{stats.totalOpenSeats === 1 ? "" : "s"} live right now
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Main 12-col grid: Chart (4/7) + Recent Activity (3/7) */}
      <div className="grid gap-4 lg:grid-cols-7">
        <Card className="lg:col-span-4">
          <CardHeader>
            <CardTitle>Booking Activity</CardTitle>
            <CardDescription>Website bookings &amp; quote requests across the last 6 months.</CardDescription>
          </CardHeader>
          <CardContent className="pl-2">
            <div className="h-[290px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={chartData}>
                  <XAxis dataKey="label" stroke="#888888" fontSize={12} tickLine={false} axisLine={false} />
                  <YAxis stroke="#888888" fontSize={12} tickLine={false} axisLine={false} allowDecimals={false} />
                  <Tooltip
                    cursor={{ fill: "rgba(30,75,230,0.08)" }}
                    contentStyle={{ borderRadius: 12, border: "1px solid var(--border)", background: "var(--card)", fontSize: 12 }}
                  />
                  <Bar dataKey="bookings" name="Bookings & Quotes" fill="currentColor" radius={[6, 6, 0, 0]} className="fill-primary" />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>

        <Card className="lg:col-span-3">
          <CardHeader className="flex flex-row items-center justify-between">
            <div>
              <CardTitle>Recent Bookings</CardTitle>
              <CardDescription>
                {requests.length > 0 ? `Showing latest ${recentRequests.length} of ${requests.length} requests.` : "New website bookings appear here live."}
              </CardDescription>
            </div>
            <Button variant="ghost" size="sm" onClick={() => onNavigate("bookings")} className="text-xs">
              View all <ArrowUpRight className="size-3.5" />
            </Button>
          </CardHeader>
          <CardContent>
            {recentRequests.length === 0 ? (
              <div className="rounded-xl border border-dashed p-6 text-center text-xs text-muted-foreground">
                No bookings yet — ready for client launch!
              </div>
            ) : (
              <div className="space-y-4">
                {recentRequests.map((r) => {
                  const isBooking = r.kind === "booking";
                  const contact = isBooking ? r.row.lead : r.row;
                  const title = isBooking ? r.row.packageTitle : r.row.destinations;
                  const total = r.confirmedTotal ?? (isBooking ? r.row.estimate : null);
                  return (
                    <div key={r.row.reference} className="flex items-center gap-3">
                      <UserAvatar
                        name={contact.name}
                        className="size-9 rounded-full bg-secondary text-secondary-foreground"
                        textClassName="text-xs"
                      />
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm leading-none font-semibold">{contact.name}</p>
                        <p className="mt-1 truncate text-xs text-muted-foreground">{title}</p>
                      </div>
                      <div className="shrink-0 text-right">
                        <p className="text-sm font-semibold tabular-nums">
                          {total ? formatINR(total) : "Quote"}
                        </p>
                        <span
                          className={cn(
                            "mt-0.5 inline-block rounded-full px-2 py-0.5 text-[0.6rem] font-bold uppercase",
                            r.row.status === "held" ? "bg-amber-500/15 text-amber-700 dark:text-amber-300"
                              : r.row.status === "paid" || r.row.status === "confirmed" ? "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300"
                                : "bg-secondary text-secondary-foreground",
                          )}
                        >
                          {requestStatusLabels[r.row.status]}
                        </span>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Bottom status bar: Floating Banner live status */}
      <Card>
        <CardContent className="flex flex-wrap items-center justify-between gap-4 py-4">
          <div className="flex items-center gap-3">
            <span className={cn("grid size-10 place-items-center rounded-xl", activeBanner ? "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300" : "bg-secondary text-muted-foreground")}>
              {activeBanner ? <Sparkles className="size-5" /> : <BellRing className="size-5" />}
            </span>
            <div>
              <p className="text-sm font-bold">
                Bottom-Right Floating Notification Banner:{" "}
                <span className={activeBanner ? "text-emerald-600 dark:text-emerald-400" : "text-muted-foreground"}>
                  {activeBanner ? "Active" : "Off"}
                </span>
              </p>
              <p className="text-xs text-muted-foreground">
                {activeBanner
                  ? `Showing "${activeBanner.title}" → ${activeBanner.href}`
                  : "Push any upcoming stranger trip from Upcoming Events or customize it in Floating Banner."}
              </p>
            </div>
          </div>
          <Button variant="outline" size="sm" onClick={() => onNavigate("banner")}>
            Configure Banner
          </Button>
        </CardContent>
      </Card>
    </div>
  );
}
