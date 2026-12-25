"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useState } from "react";
import {
  AlertTriangle, ArrowLeft, ArrowUpRight, Award, Calendar, Camera, Check, CheckCircle2, ChevronLeft, ChevronRight,
  Copy, Download, ExternalLink, FileText, History, Loader2, Mail, MapPin, MessageCircle, Phone, Plus, RefreshCw,
  Search, Send, Settings2, ShieldCheck, UserCheck, Users, Video, Wallet, X,
} from "lucide-react";
import { toast } from "sonner";
import { clean, F, Lines, toNumber } from "@/components/admin/form";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import {
  BATCH_STATUSES,
  CONTENT_APPROVAL_STATUSES,
  CONTENT_RECEIVED_STATUSES,
  CREATOR_CATEGORIES,
  CREATOR_STATUS_LABELS,
  CREATOR_STATUSES,
  PAYMENT_STATUSES,
  type ContentApprovalStatus,
  type ContentReceivedStatus,
  type CreatorApplicationRecord,
  type CreatorApplicationStatus,
  type CreatorBatch,
  type CreatorBatchStatus,
  type CreatorDashboardStats,
  type CreatorDeliverablesRecord,
  type CreatorNotificationLogRecord,
  type CreatorPaymentStatus,
  type CreatorRegistrationRecord,
  type CreatorStatusAuditRecord,
} from "@/lib/creators/types";
import { formatINR } from "@/lib/site";
import { downloadCsv } from "@/lib/travel/csv-export";
import { isSafeHttpUrl } from "@/lib/url-safety";
import { cn } from "@/lib/utils";

type FailedNotifRow = CreatorNotificationLogRecord & {
  applicantName: string;
  token: string;
};

type ApplicantDetailPayload = {
  application: CreatorApplicationRecord;
  registration: CreatorRegistrationRecord | null;
  deliverables: CreatorDeliverablesRecord | null;
  auditTrail: CreatorStatusAuditRecord[];
  notifications: CreatorNotificationLogRecord[];
  previousApplications: Array<{
    id: string;
    token: string;
    preferredDestination: string;
    status: CreatorApplicationStatus;
    statusLabel: string;
    createdAt: string;
  }>;
  waLinks?: Record<string, string>;
};

const EMPTY_STATS: CreatorDashboardStats = {
  total: 0,
  application_received: 0,
  under_review: 0,
  shortlisted: 0,
  selected: 0,
  not_selected: 0,
  registration_pending: 0,
  registration_confirmed: 0,
  completed: 0,
  withdrawn: 0,
  failedNotifications: 0,
};

function statusBadgeClass(status: CreatorApplicationStatus) {
  switch (status) {
    case "application_received":
      return "border-blue-500/25 bg-blue-500/10 text-blue-700 dark:text-blue-300";
    case "under_review":
      return "border-amber-500/30 bg-amber-500/10 text-amber-700 dark:text-amber-300";
    case "shortlisted":
      return "border-purple-500/30 bg-purple-500/10 text-purple-700 dark:text-purple-300";
    case "selected":
      return "border-emerald-500/35 bg-emerald-500/12 text-emerald-700 dark:text-emerald-300";
    case "registration_pending":
      return "border-orange-500/35 bg-orange-500/10 text-orange-700 dark:text-orange-300";
    case "registration_confirmed":
      return "border-teal-500/35 bg-teal-500/12 text-teal-700 dark:text-teal-300";
    case "completed":
      return "border-emerald-600/35 bg-emerald-600/15 text-emerald-800 dark:text-emerald-200";
    case "not_selected":
    case "withdrawn":
      return "border-border bg-muted text-muted-foreground";
  }
}

function statusDotClass(status: CreatorApplicationStatus) {
  switch (status) {
    case "application_received":
      return "bg-blue-500";
    case "under_review":
      return "bg-amber-500";
    case "shortlisted":
      return "bg-purple-500";
    case "selected":
      return "bg-emerald-500";
    case "registration_pending":
      return "bg-orange-500";
    case "registration_confirmed":
      return "bg-teal-500";
    case "completed":
      return "bg-emerald-600";
    case "not_selected":
    case "withdrawn":
      return "bg-muted-foreground";
  }
}

function fmtDate(iso?: string | null) {
  if (!iso) return "—";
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

function initials(name: string) {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (!parts.length) return "CR";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

type BatchExtra = Pick<CreatorBatch, "highlights" | "experiences" | "welcomeKit" | "exclusions" | "maxSeats" | "participationFeeInr" | "featured">;
const EMPTY_BATCH_EXTRA: BatchExtra = { highlights: [], experiences: [], welcomeKit: [], exclusions: [], maxSeats: null, participationFeeInr: null, featured: false };

const fieldClass =
  "mt-1.5 w-full rounded-xl border border-border bg-background px-3.5 py-2.5 text-sm text-foreground transition outline-none placeholder:text-muted-foreground/70 focus:border-brand focus:ring-2 focus:ring-brand/20";

export function CreatorsDesk() {
  const [loading, setLoading] = useState(true);
  const [applications, setApplications] = useState<CreatorApplicationRecord[]>([]);
  const [stats, setStats] = useState<CreatorDashboardStats>(EMPTY_STATS);
  const [failedNotifications, setFailedNotifications] = useState<FailedNotifRow[]>([]);
  const [batches, setBatches] = useState<CreatorBatch[]>([]);

  // Filters
  const [q, setQ] = useState("");
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [destinationFilter, setDestinationFilter] = useState<string>("all");
  const [categoryFilter, setCategoryFilter] = useState<string>("all");
  const [mediaConsentFilter, setMediaConsentFilter] = useState<string>("all");

  // Full-Content Applicant Dossier View
  const [openAppId, setOpenAppId] = useState<string | null>(null);
  const [detailLoading, setDetailLoading] = useState(false);
  const [detail, setDetail] = useState<ApplicantDetailPayload | null>(null);
  const [activeTab, setActiveTab] = useState<"overview" | "review" | "registration" | "deliverables" | "notifications">("overview");
  const [saving, setSaving] = useState(false);
  const [retryingLogId, setRetryingLogId] = useState<string | null>(null);
  const [copiedToken, setCopiedToken] = useState(false);

  // Editable form states for Dossier
  const [editStatus, setEditStatus] = useState<CreatorApplicationStatus>("application_received");
  const [editPublicMessage, setEditPublicMessage] = useState("");
  const [editInternalNotes, setEditInternalNotes] = useState("");
  const [notifyApplicantOnSave, setNotifyApplicantOnSave] = useState(true);

  // Registration edit state
  const [regBatchLabel, setRegBatchLabel] = useState("");
  const [regDates, setRegDates] = useState("");
  const [regFee, setRegFee] = useState(0);
  const [regPaymentStatus, setRegPaymentStatus] = useState<CreatorPaymentStatus>("not_applicable");
  const [regReceived, setRegReceived] = useState(0);
  const [regPaymentRef, setRegPaymentRef] = useState("");

  // Deliverables edit state
  const [delivAgreed, setDelivAgreed] = useState("");
  const [delivLinksText, setDelivLinksText] = useState("");
  const [delivStoriesDone, setDelivStoriesDone] = useState(false);
  const [delivDeadline, setDelivDeadline] = useState("");
  const [delivReceivedStatus, setDelivReceivedStatus] = useState<ContentReceivedStatus>("pending");
  const [delivApprovalStatus, setDelivApprovalStatus] = useState<ContentApprovalStatus>("pending");
  const [delivMediaConsent, setDelivMediaConsent] = useState(false);
  const [delivCompleted, setDelivCompleted] = useState(false);

  // Batch Manager Dialog
  const [batchDialogOpen, setBatchDialogOpen] = useState(false);
  const [editingBatch, setEditingBatch] = useState<CreatorBatch | null>(null);
  const [batchTitle, setBatchTitle] = useState("");
  const [batchSlug, setBatchSlug] = useState("");
  const [batchDest, setBatchDest] = useState("");
  const [batchDuration, setBatchDuration] = useState("1 Night / 2 Days");
  const [batchStatus, setBatchStatus] = useState<CreatorBatchStatus>("open");
  const [batchDates, setBatchDates] = useState("To be announced for each batch");
  const [batchFeeDisplay, setBatchFeeDisplay] = useState("To be announced for each batch");
  const [batchSummary, setBatchSummary] = useState("");
  const [batchExtra, setBatchExtra] = useState<BatchExtra>(EMPTY_BATCH_EXTRA);
  const [batchSaving, setBatchSaving] = useState(false);

  const loadList = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (q.trim()) params.set("q", q.trim());
      if (statusFilter !== "all") params.set("status", statusFilter);
      if (destinationFilter !== "all") params.set("destination", destinationFilter);
      if (categoryFilter !== "all") params.set("category", categoryFilter);
      if (mediaConsentFilter !== "all") params.set("mediaConsent", mediaConsentFilter);

      const res = await fetch(`/api/admin/creators?${params.toString()}`, { cache: "no-store" });
      if (!res.ok) throw new Error("Failed to load");
      const data = (await res.json()) as {
        applications: CreatorApplicationRecord[];
        stats: CreatorDashboardStats;
        failedNotifications: FailedNotifRow[];
        batches: CreatorBatch[];
      };
      setApplications(data.applications || []);
      setStats(data.stats || EMPTY_STATS);
      setFailedNotifications(data.failedNotifications || []);
      setBatches(data.batches || []);
    } catch {
      toast.error("Could not load Creator Programme records.");
    } finally {
      setLoading(false);
    }
  }, [q, statusFilter, destinationFilter, categoryFilter, mediaConsentFilter]);

  useEffect(() => {
    const t = setTimeout(() => void loadList(), 150);
    return () => clearTimeout(t);
  }, [loadList]);

  const hydrateDetailForms = useCallback((d: ApplicantDetailPayload) => {
    setEditStatus(d.application.status);
    setEditPublicMessage(d.application.publicMessage || "");
    setEditInternalNotes(d.application.internalNotes || "");

    setRegBatchLabel(d.registration?.programmeBatchLabel || d.application.preferredDestination);
    setRegDates(d.registration?.confirmedTravelDates || d.application.preferredMonth);
    setRegFee(d.registration?.participationFeeInr ?? 0);
    setRegPaymentStatus(d.registration?.paymentStatus ?? "not_applicable");
    setRegReceived(d.registration?.amountReceivedInr ?? 0);
    setRegPaymentRef(d.registration?.paymentReference || "");

    setDelivAgreed(
      d.deliverables?.agreedDeliverablesText ||
        "At least 1 Instagram Reel (or short-form video) + 3 Instagram Stories tagging @throughvacations",
    );
    setDelivLinksText((d.deliverables?.reelLinks || []).join("\n"));
    setDelivStoriesDone(Boolean(d.deliverables?.storiesCompleted));
    setDelivDeadline(d.deliverables?.submissionDeadline || "");
    setDelivReceivedStatus(d.deliverables?.contentReceivedStatus ?? "pending");
    setDelivApprovalStatus(d.deliverables?.contentApprovalStatus ?? "pending");
    setDelivMediaConsent(
      d.deliverables ? d.deliverables.mediaUsageConsent : d.application.mediaConsentOptIn,
    );
    setDelivCompleted(Boolean(d.deliverables?.participationCompleted));
  }, []);

  async function openDossier(appId: string, preserveTab = false) {
    setOpenAppId(appId);
    if (!preserveTab) setActiveTab("overview");
    setDetailLoading(true);
    try {
      const res = await fetch(`/api/admin/creators/${appId}`, { cache: "no-store" });
      if (!res.ok) throw new Error("Not found");
      const data = (await res.json()) as ApplicantDetailPayload;
      setDetail(data);
      hydrateDetailForms(data);
    } catch {
      toast.error("Could not load applicant dossier.");
      setOpenAppId(null);
    } finally {
      setDetailLoading(false);
    }
  }

  function closeDossier() {
    setOpenAppId(null);
    setDetail(null);
  }

  async function copyToken(token: string) {
    try {
      await navigator.clipboard.writeText(token);
      setCopiedToken(true);
      toast.success(`Copied ${token}`);
      setTimeout(() => setCopiedToken(false), 1800);
    } catch {
      toast.error("Could not copy token.");
    }
  }

  async function saveReviewChanges(overrideStatus?: CreatorApplicationStatus) {
    if (!detail) return;
    const nextStatus = overrideStatus ?? editStatus;
    setSaving(true);
    try {
      const res = await fetch(`/api/admin/creators/${detail.application.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          status: nextStatus,
          publicMessage: editPublicMessage,
          internalNotes: editInternalNotes,
          notifyApplicant: notifyApplicantOnSave,
        }),
      });
      const data = (await res.json().catch(() => null)) as
        | (ApplicantDetailPayload & { notificationResult?: { ok: boolean; error?: string } | null; error?: string })
        | null;
      if (!res.ok || !data?.application) {
        toast.error(data?.error || "Could not save changes.");
        return;
      }
      setDetail(data);
      hydrateDetailForms(data);
      void loadList();
      if (data.notificationResult && !data.notificationResult.ok) {
        toast.warning(`Saved! Email notification failed: ${data.notificationResult.error || "Check logs"}`);
      } else {
        toast.success(`Updated to ${CREATOR_STATUS_LABELS[nextStatus]}`);
      }
    } finally {
      setSaving(false);
    }
  }

  async function saveRegistration(generateVoucher = false) {
    if (!detail) return;
    setSaving(true);
    try {
      const res = await fetch(`/api/admin/creators/${detail.application.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          registration: {
            programmeBatchLabel: regBatchLabel,
            confirmedTravelDates: regDates,
            participationFeeInr: Number(regFee) || 0,
            paymentStatus: regPaymentStatus,
            amountReceivedInr: Number(regReceived) || 0,
            paymentReference: regPaymentRef,
            generateVoucher,
          },
        }),
      });
      const data = (await res.json().catch(() => null)) as (ApplicantDetailPayload & { error?: string }) | null;
      if (!res.ok || !data?.application) {
        toast.error(data?.error || "Could not save registration details.");
        return;
      }
      setDetail(data);
      hydrateDetailForms(data);
      toast.success(generateVoucher ? "Registration saved & voucher issued!" : "Registration & payment updated.");
    } finally {
      setSaving(false);
    }
  }

  async function saveDeliverables(issueCertificate = false) {
    if (!detail) return;
    const links = delivLinksText
      .split(/\r?\n/)
      .map((s) => s.trim())
      .filter(Boolean);
    setSaving(true);
    try {
      const res = await fetch(`/api/admin/creators/${detail.application.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          deliverables: {
            agreedDeliverablesText: delivAgreed,
            reelLinks: links,
            storiesCompleted: delivStoriesDone,
            submissionDeadline: delivDeadline,
            contentReceivedStatus: delivReceivedStatus,
            contentApprovalStatus: delivApprovalStatus,
            mediaUsageConsent: delivMediaConsent,
            participationCompleted: delivCompleted || issueCertificate,
            issueCertificate,
          },
        }),
      });
      const data = (await res.json().catch(() => null)) as (ApplicantDetailPayload & { error?: string }) | null;
      if (!res.ok || !data?.application) {
        toast.error(data?.error || "Could not save deliverables.");
        return;
      }
      setDetail(data);
      hydrateDetailForms(data);
      toast.success(issueCertificate ? "Deliverables saved & certificate issued!" : "Deliverables updated.");
    } finally {
      setSaving(false);
    }
  }

  async function dispatchNotification(
    appId: string,
    channel: "email" | "whatsapp",
    templateKey?: string,
    retryLogId?: string,
  ) {
    if (retryLogId) setRetryingLogId(retryLogId);
    try {
      const res = await fetch(`/api/admin/creators/${appId}/notify`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ channel, templateKey, retryLogId }),
      });
      const data = (await res.json().catch(() => null)) as {
        ok?: boolean;
        href?: string;
        error?: string;
      } | null;

      if (channel === "whatsapp" && data?.href) {
        window.open(data.href, "_blank", "noopener,noreferrer");
        toast.success("WhatsApp message opened & logged.");
      } else if (res.ok && data?.ok) {
        toast.success("Email notification sent!");
      } else {
        toast.error(data?.error || "Notification failed — logged for retry.");
      }

      void loadList();
      if (detail && detail.application.id === appId) {
        void openDossier(appId, true);
      }
    } finally {
      setRetryingLogId(null);
    }
  }

  function handleExportCsv() {
    const headers = [
      "Token",
      "Full Name",
      "Age",
      "DOB",
      "Mobile",
      "WhatsApp",
      "Email",
      "City",
      "State",
      "Country",
      "Primary Platform",
      "Max Followers",
      "Instagram URL",
      "YouTube URL",
      "Categories",
      "Experience",
      "Preferred Destination",
      "Preferred Month",
      "2W Licence",
      "Beach Clean-up",
      "Media Consent",
      "Status",
      "Emergency Contact",
      "Applied On",
    ];
    const rows = applications.map((a) => [
      a.token,
      a.fullName,
      a.ageAtApply,
      a.dob,
      a.mobileRaw,
      a.whatsappRaw,
      a.emailRaw,
      a.city,
      a.state,
      a.country,
      a.primaryPlatform,
      a.maxFollowers,
      a.socials.instagram?.url || "",
      a.socials.youtube?.url || "",
      a.categories.join(", "),
      a.experienceLevel,
      a.preferredDestination,
      a.preferredMonth,
      a.hasTwoWheelerLicence,
      a.interestedCommunityActivity ? "Yes" : "No",
      a.mediaConsentOptIn ? "Yes" : "No",
      CREATOR_STATUS_LABELS[a.status],
      `${a.emergencyName} (${a.emergencyRelation}) ${a.emergencyPhone}`,
      a.createdAt,
    ]);
    downloadCsv(`through-vacations-creators-${new Date().toISOString().slice(0, 10)}.csv`, headers, rows);
    toast.success(`Exported ${rows.length} creator records to CSV.`);
  }

  function openBatchEditor(batch?: CreatorBatch) {
    if (batch) {
      setEditingBatch(batch);
      setBatchTitle(batch.title);
      setBatchSlug(batch.slug);
      setBatchDest(batch.destination);
      setBatchDuration(batch.durationLabel);
      setBatchStatus(batch.status);
      setBatchDates(batch.travelDatesLabel);
      setBatchFeeDisplay(batch.feeDisplayText);
      setBatchSummary(batch.summary);
      setBatchExtra({
        highlights: batch.highlights, experiences: batch.experiences, welcomeKit: batch.welcomeKit, exclusions: batch.exclusions,
        maxSeats: batch.maxSeats, participationFeeInr: batch.participationFeeInr, featured: batch.featured,
      });
    } else {
      setEditingBatch(null);
      setBatchTitle("");
      setBatchSlug("");
      setBatchDest("");
      setBatchDuration("2 Nights / 3 Days");
      setBatchStatus("open");
      setBatchDates("To be announced for each batch");
      setBatchFeeDisplay("To be announced for each batch");
      setBatchSummary("");
      setBatchExtra(EMPTY_BATCH_EXTRA);
    }
    setBatchDialogOpen(true);
  }

  async function handleSaveBatch(e: React.FormEvent) {
    e.preventDefault();
    setBatchSaving(true);
    try {
      const res = await fetch("/api/admin/creators/batches", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          id: editingBatch?.id,
          slug: batchSlug.trim().toLowerCase(),
          title: batchTitle.trim(),
          destination: batchDest.trim(),
          durationLabel: batchDuration.trim(),
          status: batchStatus,
          travelDatesLabel: batchDates.trim(),
          feeDisplayText: batchFeeDisplay.trim(),
          summary: batchSummary.trim(),
          ...batchExtra,
          highlights: clean(batchExtra.highlights),
          experiences: clean(batchExtra.experiences),
          welcomeKit: clean(batchExtra.welcomeKit),
          exclusions: clean(batchExtra.exclusions),
        }),
      });
      if (!res.ok) {
        const d = (await res.json().catch(() => null)) as { error?: string } | null;
        toast.error(d?.error || "Could not save batch.");
        return;
      }
      toast.success("Creator batch saved!");
      setBatchDialogOpen(false);
      void loadList();
    } finally {
      setBatchSaving(false);
    }
  }

  const uniqueDestinations = useMemo(() => {
    const set = new Set<string>(["Pondicherry"]);
    for (const b of batches) set.add(b.destination);
    for (const a of applications) set.add(a.preferredDestination);
    return Array.from(set).sort();
  }, [batches, applications]);

  const activeFilterCount =
    (q.trim() ? 1 : 0) +
    (statusFilter !== "all" ? 1 : 0) +
    (destinationFilter !== "all" ? 1 : 0) +
    (categoryFilter !== "all" ? 1 : 0) +
    (mediaConsentFilter !== "all" ? 1 : 0);

  const resetFilters = () => {
    setQ("");
    setStatusFilter("all");
    setDestinationFilter("all");
    setCategoryFilter("all");
    setMediaConsentFilter("all");
  };

  const kpiCards: Array<{ key: string; label: string; count: number; dot?: string; accent?: string }> = [
    { key: "all", label: "All", count: stats.total, dot: "bg-brand" },
    { key: "application_received", label: "New", count: stats.application_received, dot: "bg-blue-500" },
    { key: "under_review", label: "In Review", count: stats.under_review, dot: "bg-amber-500" },
    { key: "shortlisted", label: "Shortlisted", count: stats.shortlisted, dot: "bg-purple-500" },
    { key: "selected", label: "Selected", count: stats.selected, dot: "bg-emerald-500", accent: "text-emerald-600 dark:text-emerald-400" },
    { key: "registration_pending", label: "Reg. Pending", count: stats.registration_pending, dot: "bg-orange-500" },
    { key: "registration_confirmed", label: "Confirmed", count: stats.registration_confirmed, dot: "bg-teal-500" },
    { key: "completed", label: "Completed", count: stats.completed, dot: "bg-emerald-600" },
    { key: "not_selected", label: "Not Selected", count: stats.not_selected, dot: "bg-muted-foreground" },
  ];

  // Prev / Next navigation inside full-content dossier
  const currentIndex = useMemo(
    () => (openAppId ? applications.findIndex((a) => a.id === openAppId) : -1),
    [applications, openAppId],
  );
  const prevApp = currentIndex > 0 ? applications[currentIndex - 1] : null;
  const nextApp = currentIndex >= 0 && currentIndex < applications.length - 1 ? applications[currentIndex + 1] : null;

  const balanceDue = Math.max(regFee - regReceived, 0);

  return (
    <div className="space-y-6">
      {/* =====================================================================
          FULL-CONTENT APPLICANT DOSSIER WORKSPACE (replaces side drawer)
         ===================================================================== */}
      {openAppId ? (
        <div className="space-y-5">
          {/* Top workspace bar: Back + Prev/Next + Refresh */}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <Button variant="outline" size="sm" onClick={closeDossier} className="rounded-xl">
                <ArrowLeft className="mr-1.5 size-4" />
                Back to Applications
              </Button>
              {currentIndex >= 0 && (
                <span className="hidden text-xs font-medium text-muted-foreground sm:inline">
                  Applicant {currentIndex + 1} of {applications.length}
                </span>
              )}
            </div>

            <div className="flex items-center gap-1.5">
              <Button
                variant="outline"
                size="sm"
                disabled={!prevApp || detailLoading}
                onClick={() => prevApp && void openDossier(prevApp.id, true)}
                className="rounded-xl"
              >
                <ChevronLeft className="mr-1 size-4" /> Prev
              </Button>
              <Button
                variant="outline"
                size="sm"
                disabled={!nextApp || detailLoading}
                onClick={() => nextApp && void openDossier(nextApp.id, true)}
                className="rounded-xl"
              >
                Next <ChevronRight className="ml-1 size-4" />
              </Button>
            </div>
          </div>

          {detailLoading || !detail ? (
            <div className="flex min-h-[420px] flex-col items-center justify-center gap-3 rounded-3xl border border-border bg-card p-12">
              <Loader2 className="size-7 animate-spin text-brand" />
              <p className="text-sm font-medium text-muted-foreground">Loading creator dossier...</p>
            </div>
          ) : (
            <div className="space-y-6">
              {/* Full-Width Creator Identity Hero Card */}
              <div className="overflow-hidden rounded-3xl border border-border/85 bg-card shadow-xs">
                <div className="flex flex-col gap-5 p-6 lg:flex-row lg:items-start lg:justify-between">
                  <div className="flex items-start gap-4">
                    <div className="grid size-14 shrink-0 place-items-center rounded-2xl bg-brand/10 font-display text-xl font-extrabold text-brand ring-1 ring-brand/20">
                      {initials(detail.application.fullName)}
                    </div>
                    <div className="min-w-0 space-y-1.5">
                      <div className="flex flex-wrap items-center gap-2">
                        <button
                          type="button"
                          onClick={() => void copyToken(detail.application.token)}
                          className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-brand/25 bg-brand/8 px-2.5 py-0.5 font-mono text-xs font-bold text-brand transition hover:bg-brand/15"
                        >
                          <span>{detail.application.token}</span>
                          {copiedToken ? <Check className="size-3" /> : <Copy className="size-3 opacity-70" />}
                        </button>
                        <span
                          className={cn(
                            "inline-flex items-center gap-1.5 rounded-full border px-3 py-0.5 text-xs font-bold",
                            statusBadgeClass(detail.application.status),
                          )}
                        >
                          <span className={cn("size-1.5 rounded-full", statusDotClass(detail.application.status))} />
                          {CREATOR_STATUS_LABELS[detail.application.status]}
                        </span>
                      </div>

                      <h2 className="font-display text-2xl font-extrabold tracking-tight text-foreground sm:text-3xl">
                        {detail.application.fullName}
                      </h2>

                      <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-muted-foreground sm:text-sm">
                        <span className="inline-flex items-center gap-1.5">
                          <MapPin className="size-3.5 text-brand" />
                          {detail.application.city}, {detail.application.state}, {detail.application.country}
                        </span>
                        <span className="inline-flex items-center gap-1.5">
                          <Calendar className="size-3.5" />
                          {detail.application.ageAtApply} yrs (DOB: {detail.application.dob})
                        </span>
                        <span>Applied {fmtDate(detail.application.createdAt)}</span>
                      </div>

                      {detail.application.categories.length > 0 && (
                        <div className="flex flex-wrap gap-1.5 pt-1">
                          {detail.application.categories.map((cat) => (
                            <span
                              key={cat}
                              className="rounded-full border border-border/80 bg-muted/50 px-2.5 py-0.5 text-[11px] font-semibold text-foreground/80"
                            >
                              {cat}
                            </span>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Quick Decision & Communication Bar */}
                  <div className="flex flex-wrap items-center gap-2 lg:justify-end">
                    <Button
                      size="sm"
                      variant="outline"
                      disabled={saving}
                      onClick={() => void saveReviewChanges("shortlisted")}
                      className="rounded-xl"
                    >
                      Shortlist
                    </Button>
                    <Button
                      size="sm"
                      disabled={saving}
                      onClick={() => void saveReviewChanges("selected")}
                      className="rounded-xl bg-emerald-600 text-white hover:bg-emerald-700"
                    >
                      <UserCheck className="mr-1.5 size-4" /> Select Creator
                    </Button>
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() =>
                        void dispatchNotification(
                          detail.application.id,
                          "whatsapp",
                          detail.application.status === "selected" ? "selected" : "status_update",
                        )
                      }
                      className="rounded-xl"
                    >
                      <MessageCircle className="mr-1.5 size-4 text-emerald-600" /> WhatsApp
                    </Button>
                  </div>
                </div>

                {/* 4-Column Quick Snapshot Strip */}
                <div className="grid grid-cols-1 gap-px border-t border-border/80 bg-border/70 sm:grid-cols-2 xl:grid-cols-4">
                  <div className="bg-muted/20 px-5 py-3.5">
                    <div className="text-[11px] font-semibold tracking-wider text-muted-foreground uppercase">
                      Primary Reach
                    </div>
                    <div className="mt-1 text-sm font-bold text-foreground">
                      {detail.application.primaryPlatform || "Link provided"} ·{" "}
                      {detail.application.maxFollowers > 0
                        ? `${detail.application.maxFollowers.toLocaleString("en-IN")} followers`
                        : "Emerging creator"}
                    </div>
                  </div>
                  <div className="bg-muted/20 px-5 py-3.5">
                    <div className="text-[11px] font-semibold tracking-wider text-muted-foreground uppercase">
                      Target Batch &amp; Month
                    </div>
                    <div className="mt-1 text-sm font-bold text-foreground">
                      {detail.application.preferredDestination} · {detail.application.preferredMonth}
                    </div>
                  </div>
                  <div className="bg-muted/20 px-5 py-3.5">
                    <div className="text-[11px] font-semibold tracking-wider text-muted-foreground uppercase">
                      Trip Readiness
                    </div>
                    <div className="mt-1 text-sm font-bold text-foreground">
                      2W: {detail.application.hasTwoWheelerLicence} · Group:{" "}
                      {detail.application.comfortableGroup ? "Yes" : "No"} · Clean-up:{" "}
                      {detail.application.interestedCommunityActivity ? "Yes" : "No"}
                    </div>
                  </div>
                  <div className="bg-muted/20 px-5 py-3.5">
                    <div className="text-[11px] font-semibold tracking-wider text-muted-foreground uppercase">
                      Consents &amp; Safety
                    </div>
                    <div className="mt-1 flex items-center gap-1.5 text-sm font-bold text-emerald-700 dark:text-emerald-400">
                      <ShieldCheck className="size-4 shrink-0" />
                      <span>
                        Verified · Media {detail.application.mediaConsentOptIn ? "Opted In" : "Not Opted In"}
                      </span>
                    </div>
                  </div>
                </div>
              </div>

              {/* Clean Single-Row Workspace Tab Bar */}
              <div className="no-scrollbar flex items-center gap-1.5 overflow-x-auto rounded-2xl border border-border/80 bg-card p-1.5">
                {(
                  [
                    { id: "overview", label: "Overview & Socials", icon: Users },
                    { id: "review", label: "Review & Status", icon: UserCheck },
                    { id: "registration", label: "Registration & Fee", icon: Wallet },
                    { id: "deliverables", label: "Deliverables & Certificate", icon: Award },
                    { id: "notifications", label: `Notifications (${detail.notifications.length})`, icon: Mail },
                  ] as const
                ).map((t) => {
                  const Icon = t.icon;
                  const active = activeTab === t.id;
                  return (
                    <button
                      key={t.id}
                      type="button"
                      onClick={() => setActiveTab(t.id)}
                      className={cn(
                        "inline-flex shrink-0 cursor-pointer items-center gap-2 rounded-xl px-4 py-2.5 text-xs font-bold transition sm:text-sm",
                        active
                          ? "bg-brand text-white shadow-xs"
                          : "text-muted-foreground hover:bg-muted/70 hover:text-foreground",
                      )}
                    >
                      <Icon className="size-4 shrink-0" />
                      <span>{t.label}</span>
                    </button>
                  );
                })}
              </div>

              {/* TAB 1: OVERVIEW & SOCIALS (Spacious 12-col Bento) */}
              {activeTab === "overview" && (
                <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
                  {/* Left 7 cols: Socials + Samples + Motivation */}
                  <div className="space-y-6 lg:col-span-7">
                    <div className="rounded-3xl border border-border/85 bg-card p-6">
                      <div className="flex items-center justify-between gap-2">
                        <h3 className="font-display text-lg font-bold text-foreground">Social Media Profiles</h3>
                        <span className="text-xs font-medium text-muted-foreground">
                          Experience: {detail.application.experienceLevel}
                        </span>
                      </div>

                      <div className="mt-4 grid gap-3 sm:grid-cols-2">
                        {detail.application.socials.instagram?.url &&
                          isSafeHttpUrl(detail.application.socials.instagram.url) && (
                            <a
                              href={detail.application.socials.instagram.url}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="group flex items-center justify-between gap-3 rounded-2xl border border-border/80 bg-muted/20 p-4 transition hover:border-pink-500/50 hover:bg-pink-500/[0.04]"
                            >
                              <div className="flex min-w-0 items-center gap-3">
                                <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-pink-500/12 text-pink-600 dark:text-pink-400">
                                  <Camera className="size-5" />
                                </span>
                                <div className="min-w-0">
                                  <div className="text-xs font-semibold text-muted-foreground">Instagram</div>
                                  <div className="truncate text-sm font-bold text-foreground">
                                    {detail.application.socials.instagram.username || "Profile"}
                                  </div>
                                  <div className="font-mono text-xs font-semibold text-brand">
                                    {(detail.application.socials.instagram.followers ?? 0).toLocaleString("en-IN")} followers
                                  </div>
                                </div>
                              </div>
                              <ArrowUpRight className="size-4 shrink-0 text-muted-foreground transition group-hover:text-brand" />
                            </a>
                          )}

                        {detail.application.socials.youtube?.url &&
                          isSafeHttpUrl(detail.application.socials.youtube.url) && (
                            <a
                              href={detail.application.socials.youtube.url}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="group flex items-center justify-between gap-3 rounded-2xl border border-border/80 bg-muted/20 p-4 transition hover:border-red-500/50 hover:bg-red-500/[0.04]"
                            >
                              <div className="flex min-w-0 items-center gap-3">
                                <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-red-500/12 text-red-600 dark:text-red-400">
                                  <Video className="size-5" />
                                </span>
                                <div className="min-w-0">
                                  <div className="text-xs font-semibold text-muted-foreground">YouTube</div>
                                  <div className="truncate text-sm font-bold text-foreground">
                                    {detail.application.socials.youtube.channelName || "Channel"}
                                  </div>
                                  <div className="font-mono text-xs font-semibold text-brand">
                                    {(detail.application.socials.youtube.subscribers ?? 0).toLocaleString("en-IN")} subscribers
                                  </div>
                                </div>
                              </div>
                              <ArrowUpRight className="size-4 shrink-0 text-muted-foreground transition group-hover:text-brand" />
                            </a>
                          )}

                        {detail.application.socials.facebook?.url &&
                          isSafeHttpUrl(detail.application.socials.facebook.url) && (
                            <a
                              href={detail.application.socials.facebook.url}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="group flex items-center justify-between gap-3 rounded-2xl border border-border/80 bg-muted/20 p-4 transition hover:border-blue-500/50 hover:bg-blue-500/[0.04]"
                            >
                              <div className="min-w-0">
                                <div className="text-xs font-semibold text-muted-foreground">Facebook</div>
                                <div className="font-mono text-sm font-bold text-brand">
                                  {(detail.application.socials.facebook.followers ?? 0).toLocaleString("en-IN")} followers
                                </div>
                              </div>
                              <ArrowUpRight className="size-4 shrink-0 text-muted-foreground transition group-hover:text-brand" />
                            </a>
                          )}

                        {detail.application.socials.other?.url &&
                          isSafeHttpUrl(detail.application.socials.other.url) && (
                            <a
                              href={detail.application.socials.other.url}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="group flex items-center justify-between gap-3 rounded-2xl border border-border/80 bg-muted/20 p-4 transition hover:border-brand"
                            >
                              <div className="min-w-0">
                                <div className="text-xs font-semibold text-muted-foreground">Portfolio / Other</div>
                                <div className="truncate text-sm font-bold text-foreground">
                                  {detail.application.socials.other.platformName || "External Link"}
                                </div>
                              </div>
                              <ArrowUpRight className="size-4 shrink-0 text-muted-foreground transition group-hover:text-brand" />
                            </a>
                          )}
                      </div>
                    </div>

                    {/* Content Samples & Motivation */}
                    <div className="rounded-3xl border border-border/85 bg-card p-6">
                      <h3 className="font-display text-lg font-bold text-foreground">Content Samples</h3>
                      <div className="mt-3 space-y-2">
                        {detail.application.sampleLinks.filter((l) => isSafeHttpUrl(l)).length === 0 ? (
                          <p className="text-sm text-muted-foreground">No content sample links provided.</p>
                        ) : (
                          detail.application.sampleLinks
                            .filter((l) => isSafeHttpUrl(l))
                            .map((link, idx) => (
                              <a
                                key={idx}
                                href={link}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="flex items-center justify-between gap-3 rounded-xl border border-border/75 bg-muted/25 px-4 py-3 text-sm font-medium text-brand transition hover:border-brand hover:bg-brand/[0.04]"
                              >
                                <span className="truncate">{link}</span>
                                <ExternalLink className="size-4 shrink-0" />
                              </a>
                            ))
                        )}
                      </div>

                      <div className="mt-6 border-t border-border/80 pt-5">
                        <h4 className="font-display text-base font-bold text-foreground">Why they want to join</h4>
                        <p className="mt-2 whitespace-pre-line text-sm leading-relaxed text-foreground/80">
                          {detail.application.motivation || "No statement provided."}
                        </p>
                      </div>
                    </div>
                  </div>

                  {/* Right 5 cols: Contact + Emergency + Consents + Previous */}
                  <div className="space-y-6 lg:col-span-5">
                    <div className="rounded-3xl border border-border/85 bg-card p-6">
                      <h3 className="font-display text-lg font-bold text-foreground">Contact Details</h3>
                      <div className="mt-4 space-y-3 text-sm">
                        <a
                          href={`mailto:${detail.application.emailRaw}`}
                          className="flex items-center justify-between gap-3 rounded-xl border border-border/75 bg-muted/20 px-4 py-3 transition hover:border-brand"
                        >
                          <div className="flex min-w-0 items-center gap-3">
                            <Mail className="size-4 shrink-0 text-brand" />
                            <div className="min-w-0">
                              <div className="text-[11px] text-muted-foreground">Email</div>
                              <div className="truncate font-semibold text-foreground">{detail.application.emailRaw}</div>
                            </div>
                          </div>
                          <ArrowUpRight className="size-4 shrink-0 text-muted-foreground" />
                        </a>

                        <div className="grid gap-3 sm:grid-cols-2">
                          <a
                            href={`tel:${detail.application.mobileRaw}`}
                            className="flex items-center gap-3 rounded-xl border border-border/75 bg-muted/20 px-4 py-3 transition hover:border-brand"
                          >
                            <Phone className="size-4 shrink-0 text-brand" />
                            <div className="min-w-0">
                              <div className="text-[11px] text-muted-foreground">Mobile</div>
                              <div className="truncate font-semibold text-foreground">{detail.application.mobileRaw}</div>
                            </div>
                          </a>

                          <div className="flex items-center gap-3 rounded-xl border border-border/75 bg-muted/20 px-4 py-3">
                            <MessageCircle className="size-4 shrink-0 text-emerald-600" />
                            <div className="min-w-0">
                              <div className="text-[11px] text-muted-foreground">WhatsApp</div>
                              <div className="truncate font-semibold text-foreground">{detail.application.whatsappRaw}</div>
                            </div>
                          </div>
                        </div>
                      </div>
                    </div>

                    <div className="rounded-3xl border border-border/85 bg-card p-6">
                      <h3 className="font-display text-lg font-bold text-foreground">Emergency &amp; Consents</h3>
                      <div className="mt-4 space-y-4 text-sm">
                        <div className="rounded-2xl border border-border/75 bg-muted/20 p-4">
                          <div className="text-xs font-semibold text-muted-foreground uppercase">Emergency Contact</div>
                          <div className="mt-1 font-bold text-foreground">
                            {detail.application.emergencyName}{" "}
                            <span className="font-normal text-muted-foreground">
                              ({detail.application.emergencyRelation})
                            </span>
                          </div>
                          <div className="mt-0.5 font-mono text-xs text-foreground/80">
                            {detail.application.emergencyPhone}
                          </div>
                        </div>

                        <div className="space-y-2 rounded-2xl border border-border/75 bg-muted/20 p-4">
                          <div className="flex items-center gap-2 font-semibold text-emerald-700 dark:text-emerald-400">
                            <ShieldCheck className="size-4 shrink-0" />
                            <span>Declarations accepted on {fmtDate(detail.application.declarationsAcceptedAt)}</span>
                          </div>
                          <div className="text-xs text-muted-foreground">
                            Optional Media Consent:{" "}
                            <strong className="text-foreground">
                              {detail.application.mediaConsentOptIn ? "Opted In" : "Not Opted In"}
                            </strong>
                          </div>
                        </div>
                      </div>
                    </div>

                    {detail.previousApplications.length > 0 && (
                      <div className="rounded-3xl border border-brand/25 bg-brand/[0.04] p-6">
                        <div className="flex items-center gap-2 font-display text-base font-bold text-brand">
                          <History className="size-4" /> Previous Applications ({detail.previousApplications.length})
                        </div>
                        <div className="mt-3 space-y-2">
                          {detail.previousApplications.map((prev) => (
                            <div
                              key={prev.id}
                              className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-brand/15 bg-card px-3.5 py-2.5 text-xs"
                            >
                              <span className="font-mono font-bold text-brand">{prev.token}</span>
                              <span className="font-medium">{prev.preferredDestination}</span>
                              <Badge variant="outline">{prev.statusLabel}</Badge>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              )}

              {/* TAB 2: REVIEW & STATUS (Spacious 12-col Split) */}
              {activeTab === "review" && (
                <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
                  <div className="space-y-5 rounded-3xl border border-border/85 bg-card p-6 lg:col-span-7">
                    <div>
                      <h3 className="font-display text-lg font-bold text-foreground">Application Decision &amp; Notes</h3>
                      <p className="mt-0.5 text-xs text-muted-foreground">
                        Update status, share a public tracker message, or keep private rubric notes.
                      </p>
                    </div>

                    <div className="flex flex-wrap gap-2">
                      <Button
                        size="sm"
                        variant="outline"
                        disabled={saving}
                        onClick={() => void saveReviewChanges("shortlisted")}
                        className="rounded-xl"
                      >
                        Shortlist
                      </Button>
                      <Button
                        size="sm"
                        disabled={saving}
                        onClick={() => void saveReviewChanges("selected")}
                        className="rounded-xl bg-emerald-600 text-white hover:bg-emerald-700"
                      >
                        <UserCheck className="mr-1.5 size-4" /> Select Creator
                      </Button>
                      <Button
                        size="sm"
                        variant="outline"
                        disabled={saving}
                        onClick={() => void saveReviewChanges("registration_confirmed")}
                        className="rounded-xl"
                      >
                        Confirm Registration
                      </Button>
                      <Button
                        size="sm"
                        variant="outline"
                        disabled={saving}
                        onClick={() => void saveReviewChanges("not_selected")}
                        className="rounded-xl text-red-600 hover:bg-red-500/10 hover:text-red-700"
                      >
                        Not Selected
                      </Button>
                    </div>

                    <div className="space-y-4">
                      <div>
                        <label className="text-xs font-bold text-foreground">Application Status</label>
                        <select
                          value={editStatus}
                          onChange={(e) => setEditStatus(e.target.value as CreatorApplicationStatus)}
                          className={fieldClass}
                        >
                          {CREATOR_STATUSES.map((st) => (
                            <option key={st} value={st}>
                              {CREATOR_STATUS_LABELS[st]}
                            </option>
                          ))}
                        </select>
                      </div>

                      <div>
                        <label className="text-xs font-bold text-foreground">
                          Message to Applicant (visible on Track Your Application page)
                        </label>
                        <textarea
                          rows={3}
                          value={editPublicMessage}
                          onChange={(e) => setEditPublicMessage(e.target.value)}
                          placeholder="e.g., Selected for Pondicherry Batch 1 (18–19 Jan). Please confirm by Friday."
                          className={fieldClass}
                        />
                      </div>

                      <div>
                        <label className="text-xs font-bold text-foreground">Internal Admin Notes (private)</label>
                        <textarea
                          rows={3}
                          value={editInternalNotes}
                          onChange={(e) => setEditInternalNotes(e.target.value)}
                          placeholder="Rubric score, reel quality notes, room pairing..."
                          className={fieldClass}
                        />
                      </div>

                      <label className="flex cursor-pointer items-center gap-2.5 rounded-xl border border-border/75 bg-muted/25 px-3.5 py-2.5 text-xs font-medium">
                        <input
                          type="checkbox"
                          checked={notifyApplicantOnSave}
                          onChange={(e) => setNotifyApplicantOnSave(e.target.checked)}
                          className="size-4 accent-brand"
                        />
                        Automatically send Email notification to applicant on status save
                      </label>

                      <div className="flex flex-wrap gap-2.5 pt-1">
                        <Button disabled={saving} onClick={() => void saveReviewChanges()} className="rounded-xl">
                          {saving && <Loader2 className="mr-1.5 size-4 animate-spin" />}
                          Save Status &amp; Notes
                        </Button>
                        <Button
                          type="button"
                          variant="outline"
                          onClick={() =>
                            void dispatchNotification(
                              detail.application.id,
                              "whatsapp",
                              editStatus === "selected" ? "selected" : "status_update",
                            )
                          }
                          className="rounded-xl"
                        >
                          <MessageCircle className="mr-1.5 size-4 text-emerald-600" /> Send WhatsApp
                        </Button>
                      </div>
                    </div>
                  </div>

                  {/* Right 5 cols: Status Audit Trail */}
                  <div className="rounded-3xl border border-border/85 bg-card p-6 lg:col-span-5">
                    <h3 className="font-display text-lg font-bold text-foreground">Status Audit Trail</h3>
                    <div className="mt-4 space-y-4">
                      {detail.auditTrail.length === 0 ? (
                        <p className="text-sm text-muted-foreground">No status transitions recorded yet.</p>
                      ) : (
                        detail.auditTrail.map((a) => (
                          <div key={a.id} className="relative border-l-2 border-brand/35 pl-4">
                            <span className="absolute top-1.5 -left-[5px] size-2 rounded-full bg-brand" />
                            <div className="text-sm font-bold text-foreground">
                              {a.fromStatus ? `${a.fromStatus} → ` : ""}
                              {a.toStatus}
                            </div>
                            <div className="mt-0.5 text-xs text-muted-foreground">
                              {a.changedByEmail} · {fmtDate(a.createdAt)}
                            </div>
                            {a.publicMessage && (
                              <div className="mt-1.5 rounded-lg bg-muted/40 px-3 py-2 text-xs italic text-foreground/80">
                                &ldquo;{a.publicMessage}&rdquo;
                              </div>
                            )}
                          </div>
                        ))
                      )}
                    </div>
                  </div>
                </div>
              )}

              {/* TAB 3: REGISTRATION & FEE (Spacious 12-col Split) */}
              {activeTab === "registration" && (
                <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
                  <div className="space-y-4 rounded-3xl border border-border/85 bg-card p-6 lg:col-span-8">
                    <div>
                      <h3 className="font-display text-lg font-bold text-foreground">Registration &amp; Payment Details</h3>
                      <p className="mt-0.5 text-xs text-muted-foreground">
                        Assign batch dates, record participation fee receipts, and issue confirmation vouchers.
                      </p>
                    </div>

                    <div className="grid gap-4 sm:grid-cols-2">
                      <div>
                        <label className="text-xs font-bold text-foreground">Programme / Batch</label>
                        <input
                          type="text"
                          value={regBatchLabel}
                          onChange={(e) => setRegBatchLabel(e.target.value)}
                          className={fieldClass}
                        />
                      </div>
                      <div>
                        <label className="text-xs font-bold text-foreground">Confirmed Travel Dates</label>
                        <input
                          type="text"
                          value={regDates}
                          onChange={(e) => setRegDates(e.target.value)}
                          placeholder="e.g., 18–19 Jan 2027"
                          className={fieldClass}
                        />
                      </div>
                      <div>
                        <label className="text-xs font-bold text-foreground">Participation Fee (INR)</label>
                        <input
                          type="number"
                          min={0}
                          value={regFee}
                          onChange={(e) => setRegFee(Number(e.target.value) || 0)}
                          className={fieldClass}
                        />
                      </div>
                      <div>
                        <label className="text-xs font-bold text-foreground">Amount Received (INR)</label>
                        <input
                          type="number"
                          min={0}
                          value={regReceived}
                          onChange={(e) => setRegReceived(Number(e.target.value) || 0)}
                          className={fieldClass}
                        />
                      </div>
                      <div>
                        <label className="text-xs font-bold text-foreground">Payment Status</label>
                        <select
                          value={regPaymentStatus}
                          onChange={(e) => setRegPaymentStatus(e.target.value as CreatorPaymentStatus)}
                          className={fieldClass}
                        >
                          {PAYMENT_STATUSES.map((ps) => (
                            <option key={ps} value={ps}>
                              {ps.replace("_", " ")}
                            </option>
                          ))}
                        </select>
                      </div>
                      <div>
                        <label className="text-xs font-bold text-foreground">Payment Reference / UTR</label>
                        <input
                          type="text"
                          value={regPaymentRef}
                          onChange={(e) => setRegPaymentRef(e.target.value)}
                          placeholder="UPI / Bank ref"
                          className={fieldClass}
                        />
                      </div>
                    </div>
                  </div>

                  {/* Right 4 cols: Summary & Voucher Card */}
                  <div className="flex flex-col justify-between gap-5 rounded-3xl border border-border/85 bg-card p-6 lg:col-span-4">
                    <div className="space-y-4">
                      <h3 className="font-display text-lg font-bold text-foreground">Fee Summary</h3>
                      <div className="space-y-2.5 rounded-2xl border border-border/75 bg-muted/25 p-4 text-sm">
                        <div className="flex items-center justify-between">
                          <span className="text-muted-foreground">Total Fee</span>
                          <span className="font-mono font-bold">{formatINR(regFee)}</span>
                        </div>
                        <div className="flex items-center justify-between">
                          <span className="text-muted-foreground">Received</span>
                          <span className="font-mono font-bold text-emerald-600 dark:text-emerald-400">
                            {formatINR(regReceived)}
                          </span>
                        </div>
                        <div className="flex items-center justify-between border-t border-border pt-2.5">
                          <span className="font-semibold">Balance Due</span>
                          <span
                            className={cn(
                              "font-mono text-base font-extrabold",
                              balanceDue === 0 ? "text-emerald-600 dark:text-emerald-400" : "text-amber-600 dark:text-amber-400",
                            )}
                          >
                            {formatINR(balanceDue)}
                          </span>
                        </div>
                      </div>
                    </div>

                    <div className="space-y-2.5">
                      <Button disabled={saving} onClick={() => void saveRegistration(false)} className="w-full rounded-xl">
                        {saving && <Loader2 className="mr-1.5 size-4 animate-spin" />}
                        Save Payment Details
                      </Button>
                      <Button
                        variant="outline"
                        disabled={saving}
                        onClick={() => void saveRegistration(true)}
                        className="w-full rounded-xl"
                      >
                        <FileText className="mr-1.5 size-4" /> Issue Confirmation Voucher
                      </Button>
                      {detail.registration?.voucherCode && (
                        <Link
                          href={`/admin/creators/document/${detail.application.id}?type=voucher`}
                          target="_blank"
                          className="flex w-full items-center justify-center gap-1.5 rounded-xl border border-brand/35 bg-brand/10 px-4 py-2.5 text-xs font-bold text-brand transition hover:bg-brand/15"
                        >
                          Print Voucher ({detail.registration.voucherCode}) <ExternalLink className="size-3.5" />
                        </Link>
                      )}
                    </div>
                  </div>
                </div>
              )}

              {/* TAB 4: DELIVERABLES & CERTIFICATE (Spacious 12-col Split) */}
              {activeTab === "deliverables" && (
                <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
                  <div className="space-y-4 rounded-3xl border border-border/85 bg-card p-6 lg:col-span-8">
                    <div>
                      <h3 className="font-display text-lg font-bold text-foreground">Content Deliverables Tracking</h3>
                      <p className="mt-0.5 text-xs text-muted-foreground">
                        Track reels, stories, submission deadlines, and content approval before issuing the certificate.
                      </p>
                    </div>

                    <div>
                      <label className="text-xs font-bold text-foreground">Agreed Deliverables</label>
                      <textarea
                        rows={2}
                        value={delivAgreed}
                        onChange={(e) => setDelivAgreed(e.target.value)}
                        className={fieldClass}
                      />
                    </div>

                    <div>
                      <label className="text-xs font-bold text-foreground">
                        Submitted Reel / Video Links (one URL per line)
                      </label>
                      <textarea
                        rows={3}
                        value={delivLinksText}
                        onChange={(e) => setDelivLinksText(e.target.value)}
                        placeholder="https://www.instagram.com/reel/..."
                        className={cn(fieldClass, "font-mono text-xs")}
                      />
                    </div>

                    <div className="grid gap-4 sm:grid-cols-3">
                      <div>
                        <label className="text-xs font-bold text-foreground">Submission Deadline</label>
                        <input
                          type="date"
                          value={delivDeadline}
                          onChange={(e) => setDelivDeadline(e.target.value)}
                          className={fieldClass}
                        />
                      </div>
                      <div>
                        <label className="text-xs font-bold text-foreground">Content Received</label>
                        <select
                          value={delivReceivedStatus}
                          onChange={(e) => setDelivReceivedStatus(e.target.value as ContentReceivedStatus)}
                          className={fieldClass}
                        >
                          {CONTENT_RECEIVED_STATUSES.map((s) => (
                            <option key={s} value={s}>
                              {s}
                            </option>
                          ))}
                        </select>
                      </div>
                      <div>
                        <label className="text-xs font-bold text-foreground">Approval Status</label>
                        <select
                          value={delivApprovalStatus}
                          onChange={(e) => setDelivApprovalStatus(e.target.value as ContentApprovalStatus)}
                          className={fieldClass}
                        >
                          {CONTENT_APPROVAL_STATUSES.map((s) => (
                            <option key={s} value={s}>
                              {s.replace("_", " ")}
                            </option>
                          ))}
                        </select>
                      </div>
                    </div>

                    <div className="grid gap-2.5 pt-1 sm:grid-cols-3">
                      <label className="flex cursor-pointer items-center gap-2.5 rounded-xl border border-border/75 bg-muted/20 px-3.5 py-3 text-xs font-semibold">
                        <input
                          type="checkbox"
                          checked={delivStoriesDone}
                          onChange={(e) => setDelivStoriesDone(e.target.checked)}
                          className="size-4 accent-brand"
                        />
                        3+ Stories Completed
                      </label>
                      <label className="flex cursor-pointer items-center gap-2.5 rounded-xl border border-border/75 bg-muted/20 px-3.5 py-3 text-xs font-semibold">
                        <input
                          type="checkbox"
                          checked={delivMediaConsent}
                          onChange={(e) => setDelivMediaConsent(e.target.checked)}
                          className="size-4 accent-brand"
                        />
                        Media Consent Granted
                      </label>
                      <label className="flex cursor-pointer items-center gap-2.5 rounded-xl border border-border/75 bg-muted/20 px-3.5 py-3 text-xs font-semibold">
                        <input
                          type="checkbox"
                          checked={delivCompleted}
                          onChange={(e) => setDelivCompleted(e.target.checked)}
                          className="size-4 accent-brand"
                        />
                        Participation Completed
                      </label>
                    </div>
                  </div>

                  {/* Right 4 cols: Certificate Card */}
                  <div className="flex flex-col justify-between gap-5 rounded-3xl border border-border/85 bg-card p-6 lg:col-span-4">
                    <div className="space-y-3">
                      <h3 className="font-display text-lg font-bold text-foreground">Completion &amp; Certificate</h3>
                      <p className="text-xs leading-relaxed text-muted-foreground">
                        Once deliverables are received and approved, issue the official Participation Certificate for{" "}
                        <strong className="text-foreground">{detail.application.fullName}</strong>.
                      </p>
                      {detail.deliverables?.certificateCode && (
                        <div className="rounded-2xl border border-emerald-500/30 bg-emerald-500/10 p-3.5 text-xs">
                          <div className="font-bold text-emerald-700 dark:text-emerald-300">Certificate Issued</div>
                          <div className="mt-0.5 font-mono font-semibold text-foreground">
                            {detail.deliverables.certificateCode}
                          </div>
                        </div>
                      )}
                    </div>

                    <div className="space-y-2.5">
                      <Button disabled={saving} onClick={() => void saveDeliverables(false)} className="w-full rounded-xl">
                        {saving && <Loader2 className="mr-1.5 size-4 animate-spin" />}
                        Save Deliverables
                      </Button>
                      <Button
                        variant="outline"
                        disabled={saving}
                        onClick={() => void saveDeliverables(true)}
                        className="w-full rounded-xl"
                      >
                        <Award className="mr-1.5 size-4" /> Issue Participation Certificate
                      </Button>
                      {detail.deliverables?.certificateCode && (
                        <Link
                          href={`/admin/creators/document/${detail.application.id}?type=certificate`}
                          target="_blank"
                          className="flex w-full items-center justify-center gap-1.5 rounded-xl border border-brand/35 bg-brand/10 px-4 py-2.5 text-xs font-bold text-brand transition hover:bg-brand/15"
                        >
                          Print Certificate ({detail.deliverables.certificateCode}) <ExternalLink className="size-3.5" />
                        </Link>
                      )}
                    </div>
                  </div>
                </div>
              )}

              {/* TAB 5: NOTIFICATIONS LOG */}
              {activeTab === "notifications" && (
                <div className="space-y-5 rounded-3xl border border-border/85 bg-card p-6">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <h3 className="font-display text-lg font-bold text-foreground">Notifications &amp; Dispatch</h3>
                      <p className="mt-0.5 text-xs text-muted-foreground">
                        Trigger instant Email or WhatsApp messages and inspect delivery status.
                      </p>
                    </div>
                    <div className="flex flex-wrap gap-2">
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => void dispatchNotification(detail.application.id, "email", "selected")}
                        className="rounded-xl"
                      >
                        <Mail className="mr-1.5 size-4" /> Send Selected Email
                      </Button>
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => void dispatchNotification(detail.application.id, "email", "registration_reminder")}
                        className="rounded-xl"
                      >
                        <Send className="mr-1.5 size-4" /> Send Reg. Reminder
                      </Button>
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => void dispatchNotification(detail.application.id, "whatsapp", "selected")}
                        className="rounded-xl"
                      >
                        <MessageCircle className="mr-1.5 size-4 text-emerald-600" /> WhatsApp Selected
                      </Button>
                    </div>
                  </div>

                  <div className="space-y-2.5">
                    {detail.notifications.length === 0 ? (
                      <div className="rounded-2xl border border-dashed border-border p-8 text-center text-sm text-muted-foreground">
                        No notifications logged for this applicant yet.
                      </div>
                    ) : (
                      detail.notifications.map((n) => (
                        <div
                          key={n.id}
                          className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-border/80 bg-muted/15 px-4 py-3.5 text-xs"
                        >
                          <div>
                            <div className="text-sm font-bold text-foreground">
                              <span className="uppercase">{n.channel}</span> · {n.templateKey}
                            </div>
                            <div className="mt-0.5 text-xs text-muted-foreground">
                              To: {n.recipient} · Attempts: {n.attempts} · {fmtDate(n.lastAttemptAt)}
                            </div>
                            {n.errorMessage && (
                              <div className="mt-1 text-xs font-medium text-red-600 dark:text-red-400">
                                {n.errorMessage}
                              </div>
                            )}
                          </div>
                          <div className="flex items-center gap-2">
                            <Badge variant={n.status === "failed" ? "destructive" : "outline"} className="px-2.5 py-1">
                              {n.status === "sent" && <CheckCircle2 className="mr-1 size-3.5 text-emerald-500" />}
                              {n.status}
                            </Badge>
                            {n.status === "failed" && (
                              <Button
                                size="sm"
                                variant="outline"
                                disabled={retryingLogId === n.id}
                                onClick={() =>
                                  void dispatchNotification(detail.application.id, n.channel, n.templateKey, n.id)
                                }
                                className="h-8 rounded-lg text-xs"
                              >
                                {retryingLogId === n.id ? <Loader2 className="mr-1 size-3 animate-spin" /> : null}
                                Retry
                              </Button>
                            )}
                          </div>
                        </div>
                      ))
                    )}
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      ) : (
        /* ===================================================================
           MAIN APPLICATIONS DIRECTORY VIEW
           =================================================================== */
        <>
          {/* Header */}
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <div className="inline-flex items-center gap-1.5 rounded-full border border-brand/20 bg-brand/8 px-3 py-1 text-[11px] font-bold tracking-[0.12em] text-brand uppercase">
                Creator Programme CRM
              </div>
              <h2 className="mt-2 font-display text-2xl font-extrabold tracking-tight sm:text-3xl">
                Creator Applications &amp; Batches
              </h2>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <Link
                href="/creator-opportunities"
                target="_blank"
                className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-border bg-card px-3.5 text-xs font-semibold transition hover:bg-muted"
              >
                Public Page <ExternalLink className="size-3.5" />
              </Link>
              <Button variant="outline" size="sm" onClick={() => openBatchEditor(batches[0])} className="h-9 rounded-xl">
                <Settings2 className="mr-1.5 size-3.5" /> Manage Batches ({batches.length})
              </Button>
              <Button
                variant="outline"
                size="sm"
                onClick={handleExportCsv}
                disabled={!applications.length}
                className="h-9 rounded-xl"
              >
                <Download className="mr-1.5 size-3.5" /> Export CSV
              </Button>
              <Button variant="outline" size="sm" onClick={() => void loadList()} className="h-9 rounded-xl">
                <RefreshCw className={cn("mr-1.5 size-3.5", loading && "animate-spin")} /> Refresh
              </Button>
            </div>
          </div>

          {/* Pipeline KPI Strip */}
          <div className="grid grid-cols-3 gap-2.5 sm:grid-cols-5 lg:grid-cols-9">
            {kpiCards.map((kpi) => {
              const active = statusFilter === kpi.key;
              return (
                <button
                  key={kpi.key}
                  type="button"
                  onClick={() => setStatusFilter(kpi.key)}
                  className={cn(
                    "cursor-pointer rounded-2xl border p-3.5 text-left transition",
                    active
                      ? "border-brand bg-brand/[0.08] shadow-xs ring-1 ring-brand/30"
                      : "border-border/80 bg-card hover:border-brand/40 hover:bg-muted/20",
                  )}
                >
                  <div className="flex items-center gap-1.5">
                    {kpi.dot && <span className={cn("size-1.5 shrink-0 rounded-full", kpi.dot)} />}
                    <span className="truncate text-[11px] font-semibold text-muted-foreground">{kpi.label}</span>
                  </div>
                  <div className={cn("mt-1.5 font-mono text-2xl font-black tabular-nums", kpi.accent)}>
                    {kpi.count}
                  </div>
                </button>
              );
            })}
          </div>

          {/* Notification Failure Alert Banner */}
          {failedNotifications.length > 0 && (
            <div className="rounded-2xl border border-red-500/35 bg-red-500/[0.08] p-4">
              <div className="flex items-center gap-2 text-sm font-bold text-red-700 dark:text-red-300">
                <AlertTriangle className="size-4" />
                {failedNotifications.length} Failed Notification{failedNotifications.length > 1 ? "s" : ""} — Retry Available
              </div>
              <div className="mt-3 space-y-2">
                {failedNotifications.slice(0, 5).map((fn) => (
                  <div
                    key={fn.id}
                    className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-red-500/20 bg-card/90 px-3.5 py-2.5 text-xs"
                  >
                    <div>
                      <span className="font-mono font-bold">{fn.token}</span> · {fn.applicantName} ·{" "}
                      <span className="uppercase">{fn.channel}</span> ({fn.templateKey}) →{" "}
                      <span className="text-red-600 dark:text-red-400">{fn.errorMessage || "Delivery failed"}</span>
                    </div>
                    <Button
                      size="sm"
                      variant="outline"
                      disabled={retryingLogId === fn.id}
                      onClick={() => void dispatchNotification(fn.applicationId, fn.channel, fn.templateKey, fn.id)}
                      className="h-7 rounded-lg text-xs"
                    >
                      {retryingLogId === fn.id ? (
                        <Loader2 className="mr-1 size-3 animate-spin" />
                      ) : (
                        <RefreshCw className="mr-1 size-3" />
                      )}
                      Retry
                    </Button>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Search & Multi-Facet Filter Bar */}
          <div className="flex flex-wrap items-center gap-2.5 rounded-2xl border border-border/85 bg-card p-3">
            <div className="relative min-w-[220px] flex-1">
              <Search className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-muted-foreground" />
              <input
                type="text"
                value={q}
                onChange={(e) => setQ(e.target.value)}
                placeholder="Search name, TV-CR token, email, or mobile..."
                className="h-10 w-full rounded-xl border border-border/80 bg-background pr-3 pl-10 text-xs font-medium outline-none transition focus:border-brand focus:ring-2 focus:ring-brand/20"
              />
            </div>

            <select
              value={destinationFilter}
              onChange={(e) => setDestinationFilter(e.target.value)}
              className="h-10 rounded-xl border border-border/80 bg-background px-3 text-xs font-medium outline-none focus:border-brand"
            >
              <option value="all">All Destinations</option>
              {uniqueDestinations.map((d) => (
                <option key={d} value={d}>
                  {d}
                </option>
              ))}
            </select>

            <select
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value)}
              className="h-10 rounded-xl border border-border/80 bg-background px-3 text-xs font-medium outline-none focus:border-brand"
            >
              <option value="all">All Categories</option>
              {CREATOR_CATEGORIES.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>

            <select
              value={mediaConsentFilter}
              onChange={(e) => setMediaConsentFilter(e.target.value)}
              className="h-10 rounded-xl border border-border/80 bg-background px-3 text-xs font-medium outline-none focus:border-brand"
            >
              <option value="all">Media Consent: Any</option>
              <option value="yes">Media Consent: Opted In</option>
              <option value="no">Media Consent: Not Opted In</option>
            </select>

            {activeFilterCount > 0 && (
              <Button variant="ghost" size="sm" onClick={resetFilters} className="h-10 rounded-xl text-xs">
                <X className="mr-1 size-3.5" /> Clear ({activeFilterCount})
              </Button>
            )}
          </div>

          {/* Applications Table */}
          <div className="overflow-hidden rounded-3xl border border-border/85 bg-card shadow-xs">
            <Table>
              <TableHeader>
                <TableRow className="bg-muted/30 hover:bg-muted/30">
                  <TableHead className="pl-5">Token</TableHead>
                  <TableHead>Creator</TableHead>
                  <TableHead>Social &amp; Reach</TableHead>
                  <TableHead>Categories</TableHead>
                  <TableHead>Destination</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Applied</TableHead>
                  <TableHead className="pr-5 text-right">Action</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {loading ? (
                  <TableRow>
                    <TableCell colSpan={8} className="py-12 text-center text-xs text-muted-foreground">
                      <Loader2 className="mx-auto mb-2 size-5 animate-spin text-brand" />
                      Loading creator applications...
                    </TableCell>
                  </TableRow>
                ) : applications.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={8} className="py-14 text-center text-sm text-muted-foreground">
                      No creator applications match your current filters.
                    </TableCell>
                  </TableRow>
                ) : (
                  applications.map((app) => (
                    <TableRow
                      key={app.id}
                      onClick={() => void openDossier(app.id)}
                      className="cursor-pointer transition hover:bg-muted/35"
                    >
                      <TableCell className="pl-5 font-mono text-xs font-bold text-brand">{app.token}</TableCell>
                      <TableCell>
                        <div className="flex items-center gap-3">
                          <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-brand/10 font-display text-xs font-extrabold text-brand">
                            {initials(app.fullName)}
                          </span>
                          <div>
                            <div className="text-sm font-bold text-foreground">{app.fullName}</div>
                            <div className="text-xs text-muted-foreground">
                              {app.city}, {app.state} · {app.ageAtApply} yrs
                            </div>
                          </div>
                        </div>
                      </TableCell>
                      <TableCell>
                        <div className="text-xs font-semibold text-foreground">{app.primaryPlatform || "Link provided"}</div>
                        <div className="text-xs text-muted-foreground">
                          {app.maxFollowers > 0 ? `${app.maxFollowers.toLocaleString("en-IN")} followers` : "Emerging"}
                        </div>
                      </TableCell>
                      <TableCell>
                        <div className="flex max-w-[190px] flex-wrap gap-1">
                          {app.categories.slice(0, 2).map((c) => (
                            <Badge key={c} variant="outline" className="rounded-full text-[10px]">
                              {c}
                            </Badge>
                          ))}
                          {app.categories.length > 2 && (
                            <Badge variant="outline" className="rounded-full text-[10px]">
                              +{app.categories.length - 2}
                            </Badge>
                          )}
                        </div>
                      </TableCell>
                      <TableCell>
                        <div className="text-xs font-semibold text-foreground">{app.preferredDestination}</div>
                        <div className="text-[11px] text-muted-foreground">{app.preferredMonth}</div>
                      </TableCell>
                      <TableCell>
                        <span
                          className={cn(
                            "inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[11px] font-bold",
                            statusBadgeClass(app.status),
                          )}
                        >
                          <span className={cn("size-1.5 rounded-full", statusDotClass(app.status))} />
                          {CREATOR_STATUS_LABELS[app.status]}
                        </span>
                      </TableCell>
                      <TableCell className="text-xs text-muted-foreground">{fmtDate(app.createdAt)}</TableCell>
                      <TableCell className="pr-5 text-right">
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={(e) => {
                            e.stopPropagation();
                            void openDossier(app.id);
                          }}
                          className="rounded-xl"
                        >
                          Open Dossier <ArrowUpRight className="ml-1 size-3.5" />
                        </Button>
                      </TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          </div>
        </>
      )}

      {/* BATCH MANAGER DIALOG */}
      <Dialog open={batchDialogOpen} onOpenChange={setBatchDialogOpen}>
        <DialogContent className="max-h-[90dvh] overflow-y-auto rounded-3xl sm:max-w-2xl">
          <DialogHeader>
            <DialogTitle className="font-display text-xl font-extrabold">Manage Creator Batches</DialogTitle>
          </DialogHeader>
          <div className="mb-3 flex flex-wrap gap-1.5">
            {batches.map((b) => (
              <button
                key={b.id}
                type="button"
                onClick={() => openBatchEditor(b)}
                className={cn(
                  "cursor-pointer rounded-full border px-3 py-1 text-xs font-semibold transition",
                  editingBatch?.id === b.id ? "border-brand bg-brand/10 text-brand" : "border-border hover:bg-muted",
                )}
              >
                {b.destination} ({b.status})
              </button>
            ))}
            <button
              type="button"
              onClick={() => openBatchEditor(undefined)}
              className="inline-flex cursor-pointer items-center gap-1 rounded-full border border-dashed border-brand px-3 py-1 text-xs font-semibold text-brand hover:bg-brand/5"
            >
              <Plus className="size-3" /> New Batch
            </button>
          </div>

          <form onSubmit={handleSaveBatch} className="space-y-3 text-xs">
            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <label className="font-bold">Destination *</label>
                <input
                  required
                  value={batchDest}
                  onChange={(e) => setBatchDest(e.target.value)}
                  className={fieldClass}
                />
              </div>
              <div>
                <label className="font-bold">Slug *</label>
                <input
                  required
                  value={batchSlug}
                  onChange={(e) => setBatchSlug(e.target.value)}
                  placeholder="goa-2n3d"
                  className={cn(fieldClass, "font-mono")}
                />
              </div>
            </div>
            <div>
              <label className="font-bold">Batch Title *</label>
              <input
                required
                value={batchTitle}
                onChange={(e) => setBatchTitle(e.target.value)}
                className={fieldClass}
              />
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <label className="font-bold">Duration</label>
                <input
                  value={batchDuration}
                  onChange={(e) => setBatchDuration(e.target.value)}
                  className={fieldClass}
                />
              </div>
              <div>
                <label className="font-bold">Status</label>
                <select
                  value={batchStatus}
                  onChange={(e) => setBatchStatus(e.target.value as CreatorBatchStatus)}
                  className={fieldClass}
                >
                  {BATCH_STATUSES.map((s) => (
                    <option key={s} value={s}>
                      {s}
                    </option>
                  ))}
                </select>
              </div>
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <label className="font-bold">Travel Dates Label</label>
                <input
                  value={batchDates}
                  onChange={(e) => setBatchDates(e.target.value)}
                  className={fieldClass}
                />
              </div>
              <div>
                <label className="font-bold">Fee Display Text</label>
                <input
                  value={batchFeeDisplay}
                  onChange={(e) => setBatchFeeDisplay(e.target.value)}
                  className={fieldClass}
                />
              </div>
            </div>
            <div>
              <label className="font-bold">Summary</label>
              <textarea
                rows={2}
                value={batchSummary}
                onChange={(e) => setBatchSummary(e.target.value)}
                className={fieldClass}
              />
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              <F label="Seats" hint="blank = not set"><Input inputMode="numeric" value={batchExtra.maxSeats ?? ""} onChange={(e) => setBatchExtra((x) => ({ ...x, maxSeats: toNumber(e.target.value) }))} /></F>
              <F label="Fee in rupees" hint="blank = not set"><Input inputMode="numeric" value={batchExtra.participationFeeInr ?? ""} onChange={(e) => setBatchExtra((x) => ({ ...x, participationFeeInr: toNumber(e.target.value) }))} /></F>
            </div>
            <Lines rows={3} label="Highlights" value={batchExtra.highlights} onChange={(highlights) => setBatchExtra((x) => ({ ...x, highlights }))} />
            <Lines rows={3} label="Experiences" value={batchExtra.experiences} onChange={(experiences) => setBatchExtra((x) => ({ ...x, experiences }))} />
            <Lines rows={2} label="Welcome kit" value={batchExtra.welcomeKit} onChange={(welcomeKit) => setBatchExtra((x) => ({ ...x, welcomeKit }))} />
            <Lines rows={2} label="Not included and important notes" value={batchExtra.exclusions} onChange={(exclusions) => setBatchExtra((x) => ({ ...x, exclusions }))} />
            <label className="flex items-center justify-between gap-3 rounded-xl bg-muted px-3 py-2.5 text-sm font-medium">
              Lead batch on the Creators page <Switch checked={batchExtra.featured} onCheckedChange={(featured) => setBatchExtra((x) => ({ ...x, featured }))} />
            </label>
            <div className="flex justify-end gap-2 pt-2">
              <Button type="button" variant="outline" onClick={() => setBatchDialogOpen(false)} className="rounded-xl">
                Cancel
              </Button>
              <Button type="submit" disabled={batchSaving} className="rounded-xl">
                {batchSaving && <Loader2 className="mr-1.5 size-3.5 animate-spin" />}
                Save Batch
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
