"use client";

import { useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { ChevronDown, ChevronUp, Gauge, RefreshCw, ShieldAlert } from "lucide-react";
import type { ResendQuotaSummary } from "./types";
import { cn } from "@/lib/utils";

type QuotaWidgetProps = {
  quota?: ResendQuotaSummary;
  resendConfigured: boolean;
  onRefresh: () => void;
  refreshing?: boolean;
};

export function QuotaWidget({ quota, resendConfigured, onRefresh, refreshing }: QuotaWidgetProps) {
  const [expanded, setExpanded] = useState(false);

  const dailyPct = quota ? Math.min(100, Math.round((quota.dailyUsed / Math.max(1, quota.dailyLimit)) * 100)) : 0;
  const monthlyPct = quota ? Math.min(100, Math.round((quota.monthlyUsed / Math.max(1, quota.monthlyLimit)) * 100)) : 0;

  const dailyColor = dailyPct >= 90 ? "bg-rose-500" : dailyPct >= 70 ? "bg-amber-500" : "bg-emerald-500";
  const dailyText =
    dailyPct >= 90
      ? "text-rose-600 dark:text-rose-400"
      : dailyPct >= 70
        ? "text-amber-600 dark:text-amber-400"
        : "text-emerald-600 dark:text-emerald-400";
  const monthlyColor = monthlyPct >= 90 ? "bg-rose-500" : monthlyPct >= 70 ? "bg-amber-500" : "bg-primary";

  return (
    <div className="rounded-xl border bg-card/90 p-3 shadow-xs">
      <div className="flex items-center justify-between gap-1.5">
        <button
          type="button"
          onClick={() => setExpanded((v) => !v)}
          className="flex items-center gap-1.5 text-[0.68rem] font-bold uppercase tracking-wider text-muted-foreground hover:text-foreground"
        >
          <Gauge className="size-3.5 text-primary" />
          Resend Quota
          {expanded ? <ChevronUp className="size-3" /> : <ChevronDown className="size-3" />}
        </button>
        <div className="flex items-center gap-1.5">
          <span
            className={cn(
              "size-2 rounded-full",
              !resendConfigured
                ? "bg-amber-500"
                : dailyPct >= 90
                  ? "bg-rose-500"
                  : dailyPct >= 70
                    ? "bg-amber-500"
                    : "bg-emerald-500",
            )}
            title={resendConfigured ? "Resend connected" : "RESEND_API_KEY missing"}
          />
          <button
            type="button"
            onClick={onRefresh}
            className="rounded p-0.5 text-muted-foreground transition hover:bg-muted hover:text-foreground"
            title="Refresh quota & audiences"
            aria-label="Refresh quota"
          >
            <RefreshCw className={cn("size-3", refreshing && "animate-spin")} />
          </button>
        </div>
      </div>

      {!resendConfigured && (
        <div className="mt-2 flex items-center gap-1.5 rounded-lg bg-amber-500/10 px-2 py-1 text-[0.66rem] font-semibold text-amber-700 dark:text-amber-300">
          <ShieldAlert className="size-3 shrink-0" />
          <span>RESEND_API_KEY not set</span>
        </div>
      )}

      {/* Daily Progress */}
      <div className="mt-2.5 space-y-1">
        <div className="flex items-baseline justify-between text-[0.7rem]">
          <span className="font-medium text-muted-foreground">Today</span>
          <span className={cn("font-mono font-bold", dailyText)}>
            {quota ? `${quota.dailyRemaining}/${quota.dailyLimit} left` : "—"}
          </span>
        </div>
        <div className="h-1.5 w-full overflow-hidden rounded-full bg-muted">
          <motion.div
            className={cn("h-full rounded-full", dailyColor)}
            initial={{ width: 0 }}
            animate={{ width: `${Math.max(dailyPct, quota && quota.dailyUsed > 0 ? 4 : 0)}%` }}
            transition={{ type: "spring", stiffness: 120, damping: 20 }}
          />
        </div>
      </div>

      {/* Monthly Progress */}
      <div className="mt-2 space-y-1">
        <div className="flex items-baseline justify-between text-[0.68rem]">
          <span className="font-medium text-muted-foreground">Month</span>
          <span className="font-mono font-semibold text-foreground/80">
            {quota ? `${quota.monthlyRemaining.toLocaleString("en-IN")}/${quota.monthlyLimit.toLocaleString("en-IN")}` : "—"}
          </span>
        </div>
        <div className="h-1 w-full overflow-hidden rounded-full bg-muted">
          <motion.div
            className={cn("h-full rounded-full", monthlyColor)}
            initial={{ width: 0 }}
            animate={{ width: `${Math.max(monthlyPct, quota && quota.monthlyUsed > 0 ? 3 : 0)}%` }}
            transition={{ type: "spring", stiffness: 120, damping: 20, delay: 0.06 }}
          />
        </div>
      </div>

      <AnimatePresence initial={false}>
        {expanded && quota && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: "auto" }}
            exit={{ opacity: 0, height: 0 }}
            transition={{ duration: 0.18 }}
            className="overflow-hidden"
          >
            <div className="mt-2.5 space-y-1 border-t pt-2 text-[0.66rem] text-muted-foreground">
              <div className="flex justify-between">
                <span>Tier</span>
                <span className="font-semibold text-foreground">{quota.tierName}</span>
              </div>
              <div className="flex justify-between">
                <span>Sent today (Broadcast / Tx)</span>
                <span className="font-mono">
                  {quota.dailyBroadcast} / {quota.dailyTransactional}
                </span>
              </div>
              {quota.dailyFailed > 0 && (
                <div className="flex justify-between text-rose-600 dark:text-rose-400">
                  <span>Failed today</span>
                  <span className="font-mono font-semibold">{quota.dailyFailed}</span>
                </div>
              )}
              <div className="flex justify-between">
                <span>Daily resets</span>
                <span className="font-mono">{quota.dailyResetAt?.slice(11, 16) || "00:00"} UTC</span>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
