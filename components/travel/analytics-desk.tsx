"use client";

import { useCallback, useEffect, useState } from "react";
import { motion } from "motion/react";
import {
  Activity, AlertCircle, BarChart3, ExternalLink, Globe, Monitor, MousePointerClick, PhoneCall, RefreshCw,
  TrendingUp, Video,
} from "lucide-react";
import { Area, AreaChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { Button } from "@/components/ui/button";
import { PageSkeleton } from "@/components/ui/loading-skeletons";
import { formatINR } from "@/lib/site";
import { cn } from "@/lib/utils";
import { Donut, Equaliser, KpiTile, MiniBars, MiniRing, Spark } from "./corbel/charts";
import { CORBEL_EASE, Delta, Land, RiseTitle, Segmented } from "./corbel/primitives";

type AnalyticsOverview = {
  days: number;
  posthogConnected: boolean;
  projectKeySet: boolean;
  projectId: string;
  uiHost: string;
  posthogError: string | null;
  summary: {
    visitors: number;
    pageviews: number;
    packageViews: number;
    bookingStarts: number;
    whatsappClicks: number;
    phoneClicks: number;
  };
  daily: { day: string; pageviews: number; visitors: number }[];
  topPages: { path: string; views: number; visitors: number }[];
  referrers: { source: string; visitors: number; views: number }[];
  devices: { device: string; visitors: number }[];
  countries: { country: string; visitors: number }[];
  d1Stats: {
    totalRequests: number;
    bookings: number;
    quotes: number;
    paidBookings: number;
    revenueCollected: number;
    newSubscribers: number;
  };
};

type RangeId = "7" | "30" | "90";

const DONUT_COLORS = ["var(--cb-c1)", "var(--cb-c3)", "var(--cb-c4)", "var(--cb-c5)", "var(--cb-c2)"];

export function AnalyticsDesk() {
  const [days, setDays] = useState<number>(30);
  const [data, setData] = useState<AnalyticsOverview | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [reloadNonce, setReloadNonce] = useState(0);

  const load = useCallback((nextDays?: number) => {
    setLoading(true);
    setError(null);
    if (nextDays !== undefined) setDays(nextDays);
    setReloadNonce((n) => n + 1);
  }, []);

  useEffect(() => {
    let cancelled = false;
    async function run() {
      try {
        const res = await fetch(`/api/analytics/overview?days=${days}`, { cache: "no-store" });
        if (!res.ok) {
          const body = (await res.json().catch(() => null)) as { error?: string } | null;
          throw new Error(body?.error || `HTTP ${res.status}`);
        }
        const json = (await res.json()) as AnalyticsOverview;
        if (!cancelled) setData(json);
      } catch (err) {
        if (!cancelled) setError(err instanceof Error ? err.message : "Failed to load analytics.");
      } finally {
        if (!cancelled) setLoading(false);
      }
    }
    void run();
    return () => {
      cancelled = true;
    };
  }, [days, reloadNonce]);

  if (loading && !data) {
    return <PageSkeleton variant="dashboard" contained />;
  }

  if (error && !data) {
    return (
      <div className="cb-pane flex flex-col items-center justify-center p-12 text-center">
        <AlertCircle className="size-8 text-[var(--cb-down)]" />
        <h2 className="mt-3 font-display text-xl font-bold text-[var(--cb-text)]">
          Could not load analytics
        </h2>
        <p className="mt-1 text-sm text-[var(--cb-muted)]">{error}</p>
        <Button className="mt-4" onClick={() => void load(days)}>
          <RefreshCw className="mr-1.5 size-4" /> Retry
        </Button>
      </div>
    );
  }

  if (!data) return null;

  const projectBase = `${data.uiHost}/project/${data.projectId}`;
  const conversionNum =
    data.summary.visitors > 0 ? (data.d1Stats.totalRequests / data.summary.visitors) * 100 : 0;
  const conversionRate = conversionNum.toFixed(1);
  const totalContactClicks = data.summary.whatsappClicks + data.summary.phoneClicks;

  const funnelSteps = [
    { label: "Unique Visitors", value: data.summary.visitors, color: "var(--cb-c1)" },
    { label: "Package Views", value: data.summary.packageViews, color: "var(--cb-c2)" },
    { label: "Booking Starts", value: data.summary.bookingStarts, color: "var(--cb-c3)" },
    { label: "Bookings and quotes", value: data.d1Stats.totalRequests, color: "var(--cb-c5)" },
    { label: "Paid bookings", value: data.d1Stats.paidBookings, color: "var(--cb-up)" },
  ];
  const funnelMax = Math.max(1, ...funnelSteps.map((s) => s.value));

  const dailyVisitors = data.daily.slice(-14).map((d) => d.visitors);
  const dailyPageviews = data.daily.slice(-7).map((d) => d.pageviews);
  const deviceSlices = data.devices.map((d, idx) => ({
    id: d.device,
    label: d.device,
    value: d.visitors,
    color: DONUT_COLORS[idx % DONUT_COLORS.length],
  }));

  return (
    <div className="space-y-6">
      {/* Kinetic Header & Segmented Range */}
      <RiseTitle
        title="Web Traffic & Behavior Analytics"
        subtitle={`Live PostHog visitor intelligence (Project #${data.projectId}) combined with Cloudflare D1 booking & revenue funnel.`}
        actions={
          <>
            <Segmented<RangeId>
              layoutId="cb-analytics-range"
              value={String(days) as RangeId}
              onChange={(next) => load(Number(next))}
              items={[
                { id: "7", label: "7D" },
                { id: "30", label: "30D" },
                { id: "90", label: "90D" },
              ]}
            />
            <button
              type="button"
              onClick={() => void load(days)}
              disabled={loading}
              className="cb-btn cb-btn-sm"
            >
              <RefreshCw className={cn("size-3.5", loading && "animate-spin")} />
              Refresh
            </button>
          </>
        }
      />

      {/* PostHog Quick Deep-Links */}
      <Land delay={0.04} className="flex flex-wrap items-center gap-2">
        <a
          href={`${projectBase}/replay/home`}
          target="_blank"
          rel="noopener noreferrer"
          className="cb-btn cb-btn-sm"
        >
          <Video className="size-3.5" /> Session Replays <ExternalLink className="size-3 opacity-60" />
        </a>
        <a
          href={`${projectBase}/heatmaps`}
          target="_blank"
          rel="noopener noreferrer"
          className="cb-btn cb-btn-sm"
        >
          <MousePointerClick className="size-3.5" /> Click Heatmaps <ExternalLink className="size-3 opacity-60" />
        </a>
        <a
          href={`${projectBase}/web`}
          target="_blank"
          rel="noopener noreferrer"
          className="cb-btn cb-btn-sm"
        >
          <BarChart3 className="size-3.5" /> Full PostHog Web Analytics{" "}
          <ExternalLink className="size-3 opacity-60" />
        </a>
      </Land>

      {/* Connection Status Banner */}
      {!data.posthogConnected && (
        <Land delay={0.06}>
          <div className="cb-pane border-l-4 border-l-[var(--cb-warn)] p-4 text-sm text-[var(--cb-text)]">
            <p className="font-semibold">
              {data.posthogError
                ? "PostHog Query API returned an error"
                : "PostHog Query API is not connected in this environment"}
            </p>
            <p className="mt-1 text-xs leading-relaxed text-[var(--cb-muted)]">
              {data.posthogError
                ? `${data.posthogError} — ensure POSTHOG_PERSONAL_API_KEY has the "Query: Read" scope on project ${data.projectId}.`
                : "Set POSTHOG_PERSONAL_API_KEY and NEXT_PUBLIC_POSTHOG_KEY in web/.env.local (or Cloudflare production secrets) to load live traffic charts. Your D1 booking & revenue stats below are already live."}
            </p>
          </div>
        </Land>
      )}

      {/* 4 Animated Corbel KPI Tiles */}
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Land delay={0.08}>
          <KpiTile
            tone="sky"
            label="Unique Visitors"
            value={data.summary.visitors}
            badge={<Delta tone="neutral">{days}D</Delta>}
            sub="Public site · /admin excluded"
            visual={<Spark values={dailyVisitors} />}
          />
        </Land>

        <Land delay={0.12}>
          <KpiTile
            tone="mint"
            label="Pageviews"
            value={data.summary.pageviews}
            badge={<Delta tone="up">{data.summary.packageViews} pkg</Delta>}
            sub={`${data.summary.packageViews.toLocaleString("en-IN")} package detail views`}
            visual={<MiniBars values={dailyPageviews} />}
          />
        </Land>

        <Land delay={0.16}>
          <KpiTile
            tone="lemon"
            label="WhatsApp & Call CTAs"
            value={totalContactClicks}
            badge={<Delta tone="neutral">Direct</Delta>}
            sub={
              <span className="inline-flex items-center gap-1.5">
                <span>{data.summary.whatsappClicks} WhatsApp</span>
                <span>·</span>
                <span className="inline-flex items-center gap-0.5">
                  <PhoneCall className="size-3" /> {data.summary.phoneClicks} Calls
                </span>
              </span>
            }
            visual={<Equaliser />}
          />
        </Land>

        <Land delay={0.2}>
          <KpiTile
            tone="coral"
            label="Revenue & Conversion"
            value={data.d1Stats.revenueCollected}
            formatValue={(n) => formatINR(Math.round(n))}
            badge={<Delta tone="up">{conversionRate}%</Delta>}
            sub={`${data.d1Stats.totalRequests} leads · ${data.d1Stats.newSubscribers} new subscribers`}
            visual={<MiniRing percent={Math.min(100, Math.round(conversionNum * 10))} />}
          />
        </Land>
      </div>

      {/* Traffic Trend + Travel Conversion Funnel */}
      <div className="grid gap-4 lg:grid-cols-12">
        <Land delay={0.24} className="lg:col-span-8">
          <div className="cb-pane h-full p-5 sm:p-6">
            <div className="mb-4 flex items-center justify-between gap-2">
              <div>
                <h2 className="flex items-center gap-2 font-display text-lg font-bold text-[var(--cb-text)]">
                  <TrendingUp className="size-4 text-[var(--cb-primary)]" />
                  Daily Traffic Trend ({days} Days)
                </h2>
                <p className="mt-0.5 text-xs text-[var(--cb-muted)]">
                  Pageviews and unique visitors routed through your first-party /ingest proxy.
                </p>
              </div>
            </div>

            {data.daily.length === 0 ? (
              <div className="flex h-64 items-center justify-center rounded-2xl border border-dashed border-[var(--cb-line-2)] text-xs text-[var(--cb-muted)]">
                No pageviews recorded in this window yet. Visit the public site to see live events appear.
              </div>
            ) : (
              <div className="h-64 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={data.daily} margin={{ top: 8, right: 8, left: -16, bottom: 0 }}>
                    <defs>
                      <linearGradient id="cbPvGrad" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="var(--cb-c1)" stopOpacity={0.3} />
                        <stop offset="95%" stopColor="var(--cb-c1)" stopOpacity={0.02} />
                      </linearGradient>
                      <linearGradient id="cbVisGrad" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="var(--cb-c3)" stopOpacity={0.28} />
                        <stop offset="95%" stopColor="var(--cb-c3)" stopOpacity={0.02} />
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" stroke="var(--cb-line)" vertical={false} />
                    <XAxis
                      dataKey="day"
                      stroke="var(--cb-faint)"
                      tick={{ fontSize: 11 }}
                      tickLine={false}
                      axisLine={false}
                      tickFormatter={(v: string) => v.slice(5)}
                    />
                    <YAxis
                      stroke="var(--cb-faint)"
                      tick={{ fontSize: 11 }}
                      tickLine={false}
                      axisLine={false}
                      allowDecimals={false}
                    />
                    <Tooltip
                      contentStyle={{
                        borderRadius: 14,
                        border: "1px solid var(--cb-line-2)",
                        background: "var(--cb-float)",
                        color: "var(--cb-text)",
                        boxShadow: "var(--cb-shadow-pop)",
                        fontSize: 12,
                      }}
                    />
                    <Area
                      type="monotone"
                      dataKey="pageviews"
                      name="Pageviews"
                      stroke="var(--cb-c1)"
                      fill="url(#cbPvGrad)"
                      strokeWidth={2.2}
                    />
                    <Area
                      type="monotone"
                      dataKey="visitors"
                      name="Unique Visitors"
                      stroke="var(--cb-c3)"
                      fill="url(#cbVisGrad)"
                      strokeWidth={2.2}
                    />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            )}
          </div>
        </Land>

        <Land delay={0.28} className="lg:col-span-4">
          <div className="cb-pane h-full p-5 sm:p-6">
            <h2 className="flex items-center gap-2 font-display text-lg font-bold text-[var(--cb-text)]">
              <Activity className="size-4 text-[var(--cb-primary)]" />
              Travel Conversion Funnel
            </h2>
            <p className="mt-0.5 text-xs text-[var(--cb-muted)]">
              End-to-end journey from site visit to paid trip.
            </p>

            <div className="mt-5 space-y-4">
              {funnelSteps.map((step, idx) => {
                const pct = step.value === 0 ? 0 : Math.max(6, Math.round((step.value / funnelMax) * 100));
                return (
                  <div key={step.label} className="space-y-1.5">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-semibold text-[var(--cb-text)]">{step.label}</span>
                      <span className="font-mono font-bold text-[var(--cb-text)] tabular-nums">
                        {step.value.toLocaleString("en-IN")}
                      </span>
                    </div>
                    <div className="h-2.5 w-full overflow-hidden rounded-full bg-[var(--cb-well)]">
                      <motion.div
                        initial={{ width: 0 }}
                        animate={{ width: `${pct}%` }}
                        transition={{ duration: 0.7, delay: 0.1 + idx * 0.08, ease: CORBEL_EASE }}
                        className="h-full rounded-full"
                        style={{ backgroundColor: step.color }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </Land>
      </div>

      {/* Top Pages & Traffic Sources */}
      <div className="grid gap-4 lg:grid-cols-2">
        <Land delay={0.32}>
          <div className="cb-pane h-full p-5 sm:p-6">
            <h2 className="font-display text-lg font-bold text-[var(--cb-text)]">
              Top Viewed Pages &amp; Packages
            </h2>
            <p className="mt-0.5 text-xs text-[var(--cb-muted)]">
              Most visited routes on throughvacations.com
            </p>
            <div className="mt-4">
              {data.topPages.length === 0 ? (
                <p className="py-6 text-center text-xs text-[var(--cb-muted)]">No pageview data yet.</p>
              ) : (
                <div className="divide-y divide-[var(--cb-line)]">
                  {data.topPages.map((row) => (
                    <div
                      key={row.path}
                      className="cb-row flex items-center justify-between gap-3 rounded-xl px-2 py-2.5 text-sm"
                    >
                      <span className="truncate font-mono text-xs text-[var(--cb-text)]">{row.path}</span>
                      <div className="flex shrink-0 items-center gap-3 text-xs tabular-nums">
                        <span className="font-bold text-[var(--cb-text)]">
                          {row.views.toLocaleString("en-IN")} views
                        </span>
                        <span className="text-[var(--cb-muted)]">
                          {row.visitors.toLocaleString("en-IN")} uniq
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </Land>

        <Land delay={0.36}>
          <div className="cb-pane h-full p-5 sm:p-6">
            <h2 className="font-display text-lg font-bold text-[var(--cb-text)]">
              Traffic Sources &amp; Referrers
            </h2>
            <p className="mt-0.5 text-xs text-[var(--cb-muted)]">
              Where visitors are discovering Through Vacations
            </p>
            <div className="mt-4">
              {data.referrers.length === 0 ? (
                <p className="py-6 text-center text-xs text-[var(--cb-muted)]">No referrer data yet.</p>
              ) : (
                <div className="divide-y divide-[var(--cb-line)]">
                  {data.referrers.map((row) => (
                    <div
                      key={row.source}
                      className="cb-row flex items-center justify-between gap-3 rounded-xl px-2 py-2.5 text-sm"
                    >
                      <span className="truncate font-semibold text-[var(--cb-text)]">{row.source}</span>
                      <div className="flex shrink-0 items-center gap-3 text-xs tabular-nums">
                        <span className="font-bold text-[var(--cb-text)]">
                          {row.visitors.toLocaleString("en-IN")} visitors
                        </span>
                        <span className="text-[var(--cb-muted)]">
                          {row.views.toLocaleString("en-IN")} views
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </Land>
      </div>

      {/* Devices Donut & Top Countries */}
      <div className="grid gap-4 lg:grid-cols-2">
        <Land delay={0.4}>
          <div className="cb-pane h-full p-5 sm:p-6">
            <h2 className="mb-4 flex items-center gap-2 font-display text-lg font-bold text-[var(--cb-text)]">
              <Monitor className="size-4 text-[var(--cb-primary)]" /> Devices
            </h2>
            {deviceSlices.length === 0 ? (
              <p className="py-4 text-center text-xs text-[var(--cb-muted)]">No device breakdown yet.</p>
            ) : (
              <Donut
                slices={deviceSlices}
                centerValue={String(deviceSlices.reduce((s, d) => s + d.value, 0))}
                centerLabel="Visitors"
              />
            )}
          </div>
        </Land>

        <Land delay={0.44}>
          <div className="cb-pane h-full p-5 sm:p-6">
            <h2 className="mb-4 flex items-center gap-2 font-display text-lg font-bold text-[var(--cb-text)]">
              <Globe className="size-4 text-[var(--cb-primary)]" /> Top Countries
            </h2>
            {data.countries.length === 0 ? (
              <p className="py-4 text-center text-xs text-[var(--cb-muted)]">No location breakdown yet.</p>
            ) : (
              <div className="flex flex-wrap gap-2">
                {data.countries.map((c) => (
                  <div
                    key={c.country}
                    className="flex items-center gap-2 rounded-full bg-[var(--cb-well)] px-3.5 py-1.5 text-xs"
                  >
                    <span className="font-semibold text-[var(--cb-text)]">{c.country}</span>
                    <span className="font-mono font-bold text-[var(--cb-muted)] tabular-nums">
                      {c.visitors.toLocaleString("en-IN")}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </Land>
      </div>
    </div>
  );
}
