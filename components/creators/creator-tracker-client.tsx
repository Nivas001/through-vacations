"use client";

import Link from "next/link";
import { useState } from "react";
import {
  ArrowLeft,
  BadgeCheck,
  Calendar,
  CheckCircle2,
  Clock,
  Loader2,
  Mail,
  MapPin,
  MessageSquare,
  Search,
  ShieldCheck,
  Sparkles,
  Ticket,
  XCircle,
} from "lucide-react";
import {
  CREATOR_STATUS_DESCRIPTIONS,
  isPartneredCreatorStatus,
  type CreatorApplicationStatus,
  type CreatorTrackResult,
} from "@/lib/creators/types";
import { cn } from "@/lib/utils";
import { StudioField, StudioInput } from "./creator-studio-controls";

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
  under_review: "Under Review",
  shortlisted: "Shortlisted",
  selected: "Selected",
  not_selected: "Not Selected",
  registration_pending: "Reg. Pending",
  registration_confirmed: "Confirmed",
  completed: "Completed",
  withdrawn: "Withdrawn",
};

function formatDisplayDate(iso: string) {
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

export function CreatorTrackerClient({ initialToken = "" }: { initialToken?: string }) {
  const [token, setToken] = useState(initialToken);
  const [contact, setContact] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<CreatorTrackResult | null>(null);

  async function handleLookup(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError(null);

    try {
      const res = await fetch("/api/creators/track", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          token: token.trim().toUpperCase(),
          contact: contact.trim(),
        }),
      });
      const data = (await res.json().catch(() => null)) as {
        application?: CreatorTrackResult;
        error?: string;
      } | null;

      if (!res.ok || !data?.application) {
        setResult(null);
        setError(data?.error || "No matching application found.");
        return;
      }
      setResult(data.application);
    } catch {
      setError("Could not reach the tracking service. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  const activeIdx = result ? HAPPY_PATH.indexOf(result.status) : -1;
  const isTerminalAlt = result && (result.status === "not_selected" || result.status === "withdrawn");
  const isPartnered = result ? isPartneredCreatorStatus(result.status) : false;

  return (
    <div className="min-h-[80vh] bg-[#f8f9fb] py-14 text-slate-900 sm:py-20">
      <div className="mx-auto max-w-3xl px-4 sm:px-6">
        <Link
          href="/creator-opportunities"
          className="inline-flex cursor-pointer items-center gap-1.5 text-xs font-semibold text-slate-500 transition hover:text-[#1e4be6]"
        >
          <ArrowLeft className="size-3.5" /> Back to Creator Programme
        </Link>

        <div className="mt-5">
          <p className="font-mono text-xs font-bold tracking-[0.18em] text-[#1e4be6] uppercase">
            Through Vacations Creator Studio
          </p>
          <h1 className="mt-2 font-display text-3xl font-extrabold tracking-tight text-slate-950 sm:text-4xl">
            Track Your Application
          </h1>
          <p className="mt-2.5 text-sm leading-relaxed text-slate-600">
            Enter your Application Token Number along with your registered email address or mobile number to verify your identity and check live review progress.
          </p>
        </div>

        <form
          onSubmit={handleLookup}
          className="mt-8 rounded-[2rem] border border-slate-200/90 bg-white p-6 shadow-sm sm:p-8"
        >
          <div className="grid gap-5 sm:grid-cols-2">
            <StudioField label="Application Token Number" htmlFor="track-token" required>
              <StudioInput
                id="track-token"
                leftIcon={<Ticket className="size-4" />}
                value={token}
                onChange={(e) => setToken(e.target.value)}
                placeholder="TV-CR-2026-0001"
                required
                className="font-mono uppercase"
              />
            </StudioField>

            <StudioField label="Registered Email or Mobile" htmlFor="track-contact" required>
              <StudioInput
                id="track-contact"
                leftIcon={<Mail className="size-4" />}
                value={contact}
                onChange={(e) => setContact(e.target.value)}
                placeholder="you@example.com or +91 9876543210"
                required
              />
            </StudioField>
          </div>

          {error && (
            <div
              role="alert"
              className="mt-5 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm font-medium text-rose-700"
            >
              {error}
            </div>
          )}

          <div className="mt-6 flex flex-wrap items-center justify-between gap-4 border-t border-slate-100 pt-5">
            <div className="flex items-center gap-2 text-xs text-slate-500">
              <ShieldCheck className="size-4 text-emerald-600" />
              Verified lookup — only safe status fields are shown.
            </div>
            <button
              type="submit"
              disabled={loading}
              className="inline-flex h-11 cursor-pointer items-center gap-2 rounded-full bg-[#1e4be6] px-7 text-sm font-bold text-white shadow-sm transition hover:bg-[#1a3fc4] disabled:cursor-not-allowed disabled:opacity-60"
            >
              {loading ? <Loader2 className="size-4 animate-spin" /> : <Search className="size-4" />}
              Check Status
            </button>
          </div>
        </form>

        {result && (
          <div className="mt-8 overflow-hidden rounded-[2rem] border border-slate-200 bg-white shadow-md">
            <div className="border-b border-slate-100 bg-gradient-to-r from-[#1e4be6] via-[#1a3fc4] to-[#132d8f] px-6 py-6 text-white sm:px-8">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <div className="font-mono text-xs font-bold text-[#ffd23f]">{result.token}</div>
                  <div className="mt-1 flex flex-wrap items-center gap-2.5">
                    <h2 className="font-display text-2xl font-extrabold text-white">
                      {result.applicantName}
                    </h2>
                    {isPartnered && (
                      <span className="inline-flex items-center gap-1 rounded-full bg-[#ffd23f] px-3 py-0.5 text-[11px] font-extrabold text-slate-950">
                        <BadgeCheck className="size-3.5" /> Partnered Creator
                      </span>
                    )}
                  </div>
                </div>
                <span
                  className={cn(
                    "inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-bold",
                    isPartnered
                      ? "bg-emerald-400/20 text-emerald-200"
                      : isTerminalAlt
                        ? "bg-rose-400/20 text-rose-200"
                        : "bg-white/15 text-white",
                  )}
                >
                  {isPartnered ? (
                    <Sparkles className="size-3.5" />
                  ) : isTerminalAlt ? (
                    <XCircle className="size-3.5" />
                  ) : (
                    <Clock className="size-3.5" />
                  )}
                  {result.statusLabel}
                </span>
              </div>

              <div className="mt-4 flex flex-wrap gap-4 text-xs text-white/85">
                <span className="inline-flex items-center gap-1.5">
                  <MapPin className="size-3.5 text-[#ffd23f]" /> {result.preferredDestination}
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <Calendar className="size-3.5 text-[#ffd23f]" /> Applied {formatDisplayDate(result.submittedAt)}
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <Clock className="size-3.5 text-[#ffd23f]" /> Updated {formatDisplayDate(result.updatedAt)}
                </span>
              </div>
            </div>

            <div className="space-y-6 p-6 sm:p-8">
              <p className="text-sm leading-relaxed text-slate-600">
                {CREATOR_STATUS_DESCRIPTIONS[result.status]}
              </p>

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
                              "flex size-8 items-center justify-center rounded-full border text-xs font-bold transition",
                              done
                                ? current
                                  ? "border-[#1e4be6] bg-[#1e4be6] text-white ring-4 ring-[#1e4be6]/15"
                                  : "border-emerald-500 bg-emerald-500 text-white"
                                : "border-slate-200 bg-slate-50 text-slate-400",
                            )}
                          >
                            {done ? <CheckCircle2 className="size-4" /> : idx + 1}
                          </div>
                          <span
                            className={cn(
                              "mt-2 text-[10px] leading-tight font-semibold",
                              current ? "font-extrabold text-[#1e4be6]" : done ? "text-slate-800" : "text-slate-400",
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

              {result.publicMessage && (
                <div className="rounded-2xl border border-blue-200 bg-blue-50/70 p-4">
                  <div className="flex items-center gap-1.5 font-mono text-[11px] font-bold tracking-wider text-[#1e4be6] uppercase">
                    <MessageSquare className="size-3.5" /> Latest Update from Through Vacations
                  </div>
                  <p className="mt-1.5 text-sm text-slate-800">{result.publicMessage}</p>
                </div>
              )}

              {isPartnered && (
                <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-emerald-200 bg-emerald-50 p-4 text-xs text-emerald-900">
                  <span>
                    Your <strong>Partnered Creator</strong> badge is live in your Through Vacations account profile!
                  </span>
                  <Link
                    href="/profile?tab=creator"
                    className="inline-flex cursor-pointer items-center gap-1 rounded-full bg-emerald-600 px-3.5 py-1.5 font-bold text-white transition hover:bg-emerald-700"
                  >
                    View in Profile
                  </Link>
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
