"use client";

import Link from "next/link";
import { useState } from "react";
import {
  ArrowUpRight,
  BadgeCheck,
  Calendar,
  Check,
  CheckCircle2,
  Clock,
  Copy,
  Loader2,
  MapPin,
  MessageCircle,
  MessageSquare,
  Search,
  Sparkles,
  XCircle,
} from "lucide-react";
import { toast } from "sonner";
import { whatsappLink } from "@/lib/site";
import {
  CREATOR_STATUS_DESCRIPTIONS,
  type CreatorApplicationStatus,
  type CreatorTrackResult,
  type UserCreatorSummary,
} from "@/lib/creators/types";
import { cn } from "@/lib/utils";

const HAPPY_PATH: CreatorApplicationStatus[] = [
  "application_received",
  "under_review",
  "shortlisted",
  "selected",
  "registration_pending",
  "registration_confirmed",
  "completed",
];

const SHORT_LABELS: Record<CreatorApplicationStatus, string> = {
  application_received: "Received",
  under_review: "Reviewing",
  shortlisted: "Shortlisted",
  selected: "Selected",
  not_selected: "Not Selected",
  registration_pending: "Reg. Pending",
  registration_confirmed: "Confirmed",
  completed: "Completed",
  withdrawn: "Withdrawn",
};

function fmtDate(iso: string) {
  try {
    return new Date(iso).toLocaleDateString("en-IN", {
      day: "numeric",
      month: "short",
      year: "numeric",
    });
  } catch {
    return iso;
  }
}

/**
 * Premium verified badge rendered ONLY in /profile header for selected/confirmed/completed creators.
 */
export function PartneredCreatorBadge({ className }: { className?: string }) {
  return (
    <span
      title="Official Selected Partner — Through Vacations Creator Programme"
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full border border-amber-400/50 bg-gradient-to-r from-[#11131a] via-[#1b1f2c] to-[#11131a] px-3 py-1 text-[11px] font-extrabold tracking-wide text-[#ffd23f] shadow-sm",
        className,
      )}
    >
      <BadgeCheck className="size-3.5 shrink-0 fill-[#ffd23f] text-[#11131a]" />
      <span>Partnered Creator</span>
    </span>
  );
}

function ApplicationMilestoneCard({ app }: { app: UserCreatorSummary | CreatorTrackResult }) {
  const [copied, setCopied] = useState(false);
  const activeIdx = HAPPY_PATH.indexOf(app.status);
  const isTerminalAlt = app.status === "not_selected" || app.status === "withdrawn";
  const isSelected = ["selected", "registration_pending", "registration_confirmed", "completed"].includes(app.status);

  async function copyToken() {
    try {
      await navigator.clipboard.writeText(app.token);
      setCopied(true);
      toast.success(`Token ${app.token} copied`);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      toast.error("Could not copy token automatically.");
    }
  }

  return (
    <article
      className={cn(
        "overflow-hidden rounded-[1.5rem] border bg-card shadow-xs",
        isSelected ? "border-amber-400/50" : "border-border",
      )}
    >
      <div
        className={cn(
          "flex flex-wrap items-center justify-between gap-3 border-b px-5 py-4 sm:px-6",
          isSelected
            ? "border-amber-400/20 bg-gradient-to-r from-[#0d1018] via-[#151a28] to-[#0d1018] text-white"
            : "border-border bg-muted/40",
        )}
      >
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={copyToken}
              title="Click to copy Application Token"
              className={cn(
                "inline-flex cursor-copy items-center gap-1.5 rounded-lg px-2.5 py-1 font-mono text-xs font-extrabold tracking-wider transition",
                isSelected
                  ? "bg-white/10 text-[#ffd23f] hover:bg-white/15"
                  : "bg-background text-brand hover:bg-brand/10",
              )}
            >
              {app.token}
              {copied ? <Check className="size-3.5 text-emerald-400" /> : <Copy className="size-3.5 opacity-75" />}
            </button>
            <span
              className={cn(
                "inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-bold",
                isSelected
                  ? "bg-emerald-400/20 text-emerald-300"
                  : isTerminalAlt
                    ? "bg-rose-500/15 text-rose-600 dark:text-rose-300"
                    : "bg-brand/10 text-brand",
              )}
            >
              {isSelected ? (
                <Sparkles className="size-3" />
              ) : isTerminalAlt ? (
                <XCircle className="size-3" />
              ) : (
                <Clock className="size-3" />
              )}
              {app.statusLabel}
            </span>
          </div>
          <h4 className={cn("mt-2 font-display text-lg font-extrabold", isSelected ? "text-white" : "text-foreground")}>
            {"batchTitle" in app && app.batchTitle ? app.batchTitle : app.programmeName}
          </h4>
        </div>

        <div className={cn("flex flex-wrap items-center gap-3 text-xs", isSelected ? "text-white/75" : "text-muted-foreground")}>
          <span className="inline-flex items-center gap-1">
            <MapPin className="size-3.5" /> {app.preferredDestination}
          </span>
          <span className="inline-flex items-center gap-1">
            <Calendar className="size-3.5" /> Applied {fmtDate(app.submittedAt)}
          </span>
        </div>
      </div>

      <div className="space-y-5 p-5 sm:p-6">
        <p className="text-sm leading-relaxed text-muted-foreground">
          {CREATOR_STATUS_DESCRIPTIONS[app.status]}
        </p>

        {/* 7-Stage Visual Milestone Stepper */}
        {!isTerminalAlt && (
          <div className="overflow-x-auto pb-1">
            <ol className="grid min-w-[540px] grid-cols-7 gap-2">
              {HAPPY_PATH.map((st, idx) => {
                const done = idx <= activeIdx;
                const current = idx === activeIdx;
                return (
                  <li key={st} className="flex flex-col items-center text-center">
                    <div
                      className={cn(
                        "flex size-7 items-center justify-center rounded-full border text-[11px] font-bold transition",
                        done
                          ? current
                            ? "border-brand bg-brand text-white ring-4 ring-brand/15"
                            : "border-emerald-500 bg-emerald-500 text-white"
                          : "border-border bg-muted/60 text-muted-foreground",
                      )}
                    >
                      {done ? <CheckCircle2 className="size-3.5" /> : idx + 1}
                    </div>
                    <span
                      className={cn(
                        "mt-1.5 text-[10px] leading-tight font-semibold",
                        current ? "text-foreground font-extrabold" : done ? "text-foreground/80" : "text-muted-foreground",
                      )}
                    >
                      {SHORT_LABELS[st]}
                    </span>
                  </li>
                );
              })}
            </ol>
          </div>
        )}

        {app.publicMessage && (
          <div className="rounded-xl border border-brand/20 bg-brand/5 p-3.5">
            <div className="flex items-center gap-1.5 text-[11px] font-bold tracking-wider text-brand uppercase">
              <MessageSquare className="size-3.5" /> Update from Through Vacations Team
            </div>
            <p className="mt-1 text-sm text-foreground">{app.publicMessage}</p>
          </div>
        )}

        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border pt-4 text-xs text-muted-foreground">
          <span>Last updated {fmtDate(app.updatedAt)}</span>
          <div className="flex flex-wrap items-center gap-2">
            <Link
              href={`/creator-opportunities/track?token=${encodeURIComponent(app.token)}`}
              className="inline-flex cursor-pointer items-center gap-1 rounded-full border border-border bg-background px-3 py-1.5 text-xs font-semibold text-foreground transition hover:border-brand hover:text-brand"
            >
              Open Full Tracker <ArrowUpRight className="size-3.5" />
            </Link>
            <a
              href={whatsappLink(`Hi Through Vacations! Reaching out regarding my Creator Programme application (${app.token}).`)}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex cursor-pointer items-center gap-1 rounded-full bg-[#25D366] px-3 py-1.5 text-xs font-bold text-white transition hover:brightness-95"
            >
              <MessageCircle className="size-3.5" /> Creator Desk
            </a>
          </div>
        </div>
      </div>
    </article>
  );
}

export function ProfileCreatorPanel({
  applications,
  isPartneredCreator,
  userEmail,
}: {
  applications: UserCreatorSummary[];
  isPartneredCreator: boolean;
  userEmail: string;
}) {
  const [lookupToken, setLookupToken] = useState("");
  const [lookupContact, setLookupContact] = useState(userEmail);
  const [loading, setLoading] = useState(false);
  const [lookupError, setLookupError] = useState<string | null>(null);
  const [manualResult, setManualResult] = useState<CreatorTrackResult | null>(null);

  async function handleManualLookup(e: React.FormEvent) {
    e.preventDefault();
    if (!lookupToken.trim() || !lookupContact.trim()) {
      setLookupError("Enter both your Application Token and registered email or mobile number.");
      return;
    }
    setLoading(true);
    setLookupError(null);
    try {
      const res = await fetch("/api/creators/track", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          token: lookupToken.trim().toUpperCase(),
          contact: lookupContact.trim(),
        }),
      });
      const data = (await res.json().catch(() => null)) as {
        application?: CreatorTrackResult;
        error?: string;
      } | null;
      if (!res.ok || !data?.application) {
        setManualResult(null);
        setLookupError(data?.error || "No matching application found for those details.");
        return;
      }
      setManualResult(data.application);
    } catch {
      setLookupError("Unable to reach the tracking service right now.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <section className="space-y-6">
      {isPartneredCreator && (
        <div className="overflow-hidden rounded-[1.75rem] border border-amber-400/40 bg-gradient-to-br from-[#090b10] via-[#131724] to-[#0c101b] p-6 text-white shadow-lg sm:p-8">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <PartneredCreatorBadge />
              <h3 className="mt-3 font-display text-2xl font-extrabold tracking-tight sm:text-3xl">
                Welcome to the Through Vacations Creator Roster
              </h3>
              <p className="mt-1.5 max-w-2xl text-sm text-white/75">
                You&apos;ve been officially selected for the Through Vacations Creator Programme. Track your batch status, registration milestones, and team updates right here.
              </p>
            </div>
            <Link
              href="/creator-opportunities"
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-full bg-[#ffd23f] px-5 py-2.5 text-xs font-extrabold text-[#09090b] transition hover:bg-[#ffd23f]/90"
            >
              Creator Hub <ArrowUpRight className="size-3.5" />
            </Link>
          </div>
        </div>
      )}

      {applications.length > 0 && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="font-display text-xl font-extrabold">Your Creator Applications</h3>
              <p className="text-xs text-muted-foreground">
                Automatically matched with your signed-in account email and phone number.
              </p>
            </div>
            <Link
              href="/creator-opportunities#apply"
              className="inline-flex cursor-pointer items-center gap-1 text-xs font-bold text-brand hover:underline"
            >
              Apply for another batch <ArrowUpRight className="size-3.5" />
            </Link>
          </div>
          {applications.map((app) => (
            <ApplicationMilestoneCard key={app.token} app={app} />
          ))}
        </div>
      )}

      {/* Embedded Token Tracker Fallback */}
      <div className="rounded-[1.5rem] border border-border bg-card p-5 sm:p-6">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <p className="text-[11px] font-bold tracking-[0.16em] text-brand uppercase">
              Token Lookup
            </p>
            <h4 className="mt-0.5 font-display text-lg font-extrabold">
              Track an Application by Token
            </h4>
            <p className="mt-1 text-xs text-muted-foreground">
              Applied using a different email or phone? Enter your Token (`TV-CR-2026-XXXX`) below to check live progress.
            </p>
          </div>
        </div>

        <form onSubmit={handleManualLookup} className="mt-4 grid gap-3 sm:grid-cols-[1fr_1fr_auto] sm:items-end">
          <div>
            <label htmlFor="profile-creator-token" className="block text-xs font-semibold text-foreground">
              Application Token
            </label>
            <input
              id="profile-creator-token"
              type="text"
              value={lookupToken}
              onChange={(e) => setLookupToken(e.target.value)}
              placeholder="TV-CR-2026-0001"
              className="mt-1.5 h-11 w-full cursor-text rounded-xl border border-border bg-background px-3.5 font-mono text-sm text-foreground uppercase placeholder:text-muted-foreground/70 focus:border-brand focus:ring-2 focus:ring-brand/20 focus:outline-none"
            />
          </div>
          <div>
            <label htmlFor="profile-creator-contact" className="block text-xs font-semibold text-foreground">
              Registered Email or Mobile
            </label>
            <input
              id="profile-creator-contact"
              type="text"
              value={lookupContact}
              onChange={(e) => setLookupContact(e.target.value)}
              placeholder="you@example.com or +91..."
              className="mt-1.5 h-11 w-full cursor-text rounded-xl border border-border bg-background px-3.5 text-sm text-foreground placeholder:text-muted-foreground/70 focus:border-brand focus:ring-2 focus:ring-brand/20 focus:outline-none"
            />
          </div>
          <button
            type="submit"
            disabled={loading}
            className="inline-flex h-11 cursor-pointer items-center justify-center gap-2 rounded-xl bg-brand px-5 text-sm font-bold text-white transition hover:bg-brand/90 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {loading ? <Loader2 className="size-4 animate-spin" /> : <Search className="size-4" />}
            Check Status
          </button>
        </form>

        {lookupError && (
          <p role="alert" className="mt-3 rounded-xl border border-destructive/30 bg-destructive/10 px-3.5 py-2.5 text-xs font-medium text-destructive">
            {lookupError}
          </p>
        )}

        {manualResult && (
          <div className="mt-4">
            <ApplicationMilestoneCard app={manualResult} />
          </div>
        )}
      </div>
    </section>
  );
}
