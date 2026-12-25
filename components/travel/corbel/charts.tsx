"use client";

import { useState, type ReactNode } from "react";
import { motion } from "motion/react";
import {
  Area, AreaChart, Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis,
} from "recharts";
import { cn } from "@/lib/utils";
import { CORBEL_EASE, Count, Segmented } from "./primitives";

export type KpiTone = "sky" | "mint" | "lemon" | "coral" | "ocean" | "glass";

export function KpiTile({
  label,
  value,
  formatValue,
  sub,
  badge,
  visual,
  tone = "glass",
  onClick,
  className,
}: {
  label: string;
  value: number;
  formatValue?: (n: number) => string;
  sub?: ReactNode;
  badge?: ReactNode;
  visual?: ReactNode;
  tone?: KpiTone;
  onClick?: () => void;
  className?: string;
}) {
  const toneClass =
    tone === "glass"
      ? "cb-pane"
      : tone === "ocean"
        ? "cb-ocean"
        : cn("cb-tile", `cb-${tone}`);

  const Comp = onClick ? motion.button : motion.div;

  return (
    <Comp
      type={onClick ? "button" : undefined}
      onClick={onClick}
      whileHover={{ y: -2 }}
      transition={{ duration: 0.22, ease: CORBEL_EASE }}
      className={cn(
        toneClass,
        "flex h-full w-full flex-col justify-between gap-3 p-5 text-left",
        onClick && "cursor-pointer",
        className,
      )}
    >
      <div className="flex items-start justify-between gap-2">
        <span className="text-[13px] font-semibold tracking-wide text-[var(--cb-muted)]">
          {label}
        </span>
        {badge}
      </div>

      <div className="flex items-end justify-between gap-3">
        <div className="min-w-0">
          <div className="font-display text-2xl font-bold tracking-tight text-[var(--cb-text)] sm:text-[28px]">
            <Count value={value} format={formatValue} />
          </div>
          {sub && (
            <div className="mt-1.5 text-[13px] font-medium text-[var(--cb-muted)]">
              {sub}
            </div>
          )}
        </div>
        {visual && <div className="shrink-0">{visual}</div>}
      </div>
    </Comp>
  );
}

/** Animated SVG sparkline micro-chart */
export function Spark({
  values,
  width = 86,
  height = 36,
  className,
}: {
  values: number[];
  width?: number;
  height?: number;
  className?: string;
}) {
  const pts = values.length >= 2 ? values : [0, ...values, 0];
  const min = Math.min(...pts);
  const max = Math.max(...pts);
  const span = max - min || 1;
  const pad = 3;

  const coords = pts.map((v, i) => {
    const x = pad + (i / (pts.length - 1)) * (width - pad * 2);
    const y = height - pad - ((v - min) / span) * (height - pad * 2);
    return [x, y] as const;
  });

  const linePath = coords
    .map(([x, y], i) => `${i === 0 ? "M" : "L"}${x.toFixed(1)},${y.toFixed(1)}`)
    .join(" ");

  const areaPath = `${linePath} L${coords[coords.length - 1][0].toFixed(1)},${height} L${coords[0][0].toFixed(1)},${height} Z`;

  return (
    <svg
      width={width}
      height={height}
      viewBox={`0 0 ${width} ${height}`}
      className={cn("overflow-visible", className)}
      aria-hidden="true"
    >
      <motion.path
        d={areaPath}
        fill="var(--cb-c1)"
        fillOpacity={0.14}
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ duration: 0.6, delay: 0.15 }}
      />
      <motion.path
        d={linePath}
        fill="none"
        stroke="var(--cb-c1)"
        strokeWidth={2}
        strokeLinecap="round"
        strokeLinejoin="round"
        initial={{ pathLength: 0, opacity: 0.4 }}
        animate={{ pathLength: 1, opacity: 1 }}
        transition={{ duration: 0.85, ease: CORBEL_EASE }}
      />
    </svg>
  );
}

/** Animated vertical mini bar strip */
export function MiniBars({
  values,
  className,
}: {
  values: number[];
  className?: string;
}) {
  const safe = values.length > 0 ? values : [2, 4, 3, 6, 5, 8, 6];
  const max = Math.max(...safe, 1);

  return (
    <div className={cn("flex h-9 items-end gap-[4px]", className)} aria-hidden="true">
      {safe.map((v, i) => {
        const pct = Math.max(18, Math.round((v / max) * 100));
        const isLast = i === safe.length - 1;
        return (
          <motion.span
            key={i}
            initial={{ height: "12%", opacity: 0.3 }}
            animate={{ height: `${pct}%`, opacity: 1 }}
            transition={{ duration: 0.55, delay: i * 0.045, ease: CORBEL_EASE }}
            className="w-[5px] rounded-full"
            style={{
              backgroundColor: isLast ? "var(--cb-c1)" : "var(--cb-c2)",
            }}
          />
        );
      })}
    </div>
  );
}

/** Animated circular progress ring */
export function MiniRing({
  percent,
  size = 44,
  stroke = 5,
  className,
}: {
  percent: number;
  size?: number;
  stroke?: number;
  className?: string;
}) {
  const clamped = Math.max(0, Math.min(100, percent));
  const r = (size - stroke) / 2;
  const circ = 2 * Math.PI * r;
  const offset = circ - (clamped / 100) * circ;

  return (
    <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} className={cn("-rotate-90", className)} aria-hidden="true">
      <circle
        cx={size / 2}
        cy={size / 2}
        r={r}
        fill="none"
        stroke="var(--cb-line-2)"
        strokeWidth={stroke}
      />
      <motion.circle
        cx={size / 2}
        cy={size / 2}
        r={r}
        fill="none"
        stroke="var(--cb-c1)"
        strokeWidth={stroke}
        strokeLinecap="round"
        strokeDasharray={circ}
        initial={{ strokeDashoffset: circ }}
        animate={{ strokeDashoffset: offset }}
        transition={{ duration: 0.9, ease: CORBEL_EASE }}
      />
    </svg>
  );
}

/** Animated Daily Demand Heatmap */
/** Animated Donut Breakdown Chart */
export type DonutSlice = {
  id: string;
  label: string;
  value: number;
  color: string;
};

export function Donut({
  slices,
  centerLabel,
  centerValue,
  className,
}: {
  slices: DonutSlice[];
  centerLabel: string;
  centerValue: string;
  className?: string;
}) {
  const [activeId, setActiveId] = useState<string | null>(null);
  const total = slices.reduce((sum, s) => sum + s.value, 0);
  const r = 54;
  const circ = 2 * Math.PI * r;

  const segments = slices.reduce<{
    offset: number;
    items: (DonutSlice & { len: number; dashOffset: number; pct: number })[];
  }>(
    (acc, slice) => {
      const pct = total > 0 ? slice.value / total : 0;
      const len = pct * circ;
      acc.items.push({
        ...slice,
        len,
        dashOffset: -acc.offset,
        pct: Math.round(pct * 100),
      });
      acc.offset += len;
      return acc;
    },
    { offset: 0, items: [] },
  ).items;

  const activeSlice = segments.find((s) => s.id === activeId);

  return (
    <div className={cn("flex flex-col items-center gap-5 sm:flex-row", className)}>
      <div className="relative size-[148px] shrink-0">
        <svg viewBox="0 0 140 140" className="size-full -rotate-90">
          <circle cx={70} cy={70} r={r} fill="none" stroke="var(--cb-well)" strokeWidth={16} />
          {total > 0 &&
            segments.map((seg, i) => (
              <motion.circle
                key={seg.id}
                cx={70}
                cy={70}
                r={r}
                fill="none"
                stroke={seg.color}
                strokeWidth={activeId === seg.id ? 19 : 16}
                strokeDasharray={`${Math.max(0, seg.len - 2)} ${circ}`}
                strokeDashoffset={seg.dashOffset}
                strokeLinecap="butt"
                initial={{ opacity: 0 }}
                animate={{ opacity: activeId && activeId !== seg.id ? 0.35 : 1 }}
                transition={{ duration: 0.45, delay: i * 0.07, ease: CORBEL_EASE }}
                onMouseEnter={() => setActiveId(seg.id)}
                onMouseLeave={() => setActiveId(null)}
                className="cursor-pointer transition-[stroke-width]"
              />
            ))}
        </svg>
        <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center text-center">
          <span className="font-display text-xl font-bold text-[var(--cb-text)] tabular-nums">
            {activeSlice ? `${activeSlice.pct}%` : centerValue}
          </span>
          <span className="max-w-[82px] truncate text-xs font-semibold text-[var(--cb-muted)]">
            {activeSlice ? activeSlice.label : centerLabel}
          </span>
        </div>
      </div>

      <div className="w-full flex-1 space-y-2">
        {segments.map((seg) => (
          <button
            key={seg.id}
            type="button"
            onMouseEnter={() => setActiveId(seg.id)}
            onMouseLeave={() => setActiveId(null)}
            className={cn(
              "flex w-full items-center justify-between gap-2 rounded-xl px-2.5 py-1.5 text-left text-[13px] transition",
              activeId === seg.id ? "bg-[var(--cb-well)]" : "hover:bg-[var(--cb-well)]/60",
            )}
          >
            <span className="flex items-center gap-2 truncate">
              <span className="size-2.5 shrink-0 rounded-full" style={{ backgroundColor: seg.color }} />
              <span className="truncate font-semibold text-[var(--cb-text)]">{seg.label}</span>
            </span>
            <span className="shrink-0 font-semibold text-[var(--cb-muted)] tabular-nums">
              {seg.value} <span className="text-[var(--cb-faint)]">({seg.pct}%)</span>
            </span>
          </button>
        ))}
      </div>
    </div>
  );
}

/** Interactive Revenue & Bookings Chart with Segmented Controls */
export type RevenuePoint = {
  label: string;
  collected: number;
  bookings: number;
};

export function CorbelRevenueChart({
  data,
  range,
  onRangeChange,
  formatCurrency,
}: {
  data: RevenuePoint[];
  range: "7d" | "30d" | "6m";
  onRangeChange: (next: "7d" | "30d" | "6m") => void;
  formatCurrency: (n: number) => string;
}) {
  const [metric, setMetric] = useState<"collected" | "bookings">("collected");

  return (
    <div className="cb-pane flex h-full flex-col justify-between p-5 sm:p-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="font-display text-lg font-bold text-[var(--cb-text)]">
            {metric === "collected" ? "Money received" : "Bookings and quotes"}
          </h2>
          <p className="mt-0.5 text-[13px] text-[var(--cb-muted)]">
            {metric === "collected"
              ? "By the month or day the booking was made."
              : "Requests from the website."}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Segmented
            layoutId="cb-rev-metric"
            value={metric}
            onChange={setMetric}
            items={[
              { id: "collected", label: "Money" },
              { id: "bookings", label: "Bookings" },
            ]}
          />
          <Segmented
            layoutId="cb-rev-range"
            value={range}
            onChange={onRangeChange}
            items={[
              { id: "7d", label: "7 days" },
              { id: "30d", label: "30 days" },
              { id: "6m", label: "6 months" },
            ]}
          />
        </div>
      </div>

      <div className="mt-5 h-[265px] w-full">
        <ResponsiveContainer width="100%" height="100%">
          {metric === "collected" ? (
            <AreaChart data={data} margin={{ top: 8, right: 6, left: 0, bottom: 0 }}>
              <defs>
                <linearGradient id="cbRevFill" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="var(--cb-c1)" stopOpacity={0.32} />
                  <stop offset="95%" stopColor="var(--cb-c1)" stopOpacity={0.02} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="var(--cb-line)" vertical={false} />
              <XAxis
                dataKey="label"
                stroke="var(--cb-faint)"
                fontSize={12}
                tickLine={false}
                axisLine={false}
              />
              <YAxis
                stroke="var(--cb-faint)"
                fontSize={12}
                tickLine={false}
                axisLine={false}
                tickFormatter={(v: number) =>
                  v >= 100000 ? `₹${(v / 100000).toFixed(1)}L` : v >= 1000 ? `₹${Math.round(v / 1000)}k` : `₹${v}`
                }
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
                formatter={(value) => [formatCurrency(Number(value ?? 0)), "Collected"]}
              />
              <Area
                type="monotone"
                dataKey="collected"
                stroke="var(--cb-c1)"
                strokeWidth={2.4}
                fill="url(#cbRevFill)"
                animationDuration={700}
              />
            </AreaChart>
          ) : (
            <BarChart data={data} margin={{ top: 8, right: 6, left: 0, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="var(--cb-line)" vertical={false} />
              <XAxis
                dataKey="label"
                stroke="var(--cb-faint)"
                fontSize={12}
                tickLine={false}
                axisLine={false}
              />
              <YAxis
                stroke="var(--cb-faint)"
                fontSize={12}
                tickLine={false}
                axisLine={false}
                allowDecimals={false}
              />
              <Tooltip
                cursor={{ fill: "var(--cb-well)" }}
                contentStyle={{
                  borderRadius: 14,
                  border: "1px solid var(--cb-line-2)",
                  background: "var(--cb-float)",
                  color: "var(--cb-text)",
                  boxShadow: "var(--cb-shadow-pop)",
                  fontSize: 12,
                }}
                formatter={(value) => [Number(value ?? 0), "Bookings & Quotes"]}
              />
              <Bar
                dataKey="bookings"
                fill="var(--cb-c1)"
                radius={[8, 8, 2, 2]}
                animationDuration={650}
              />
            </BarChart>
          )}
        </ResponsiveContainer>
      </div>
    </div>
  );
}
