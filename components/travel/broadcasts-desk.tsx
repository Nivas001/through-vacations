"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { Edit3, Folder, Inbox, Search, Upload, Users, X } from "lucide-react";
import { toast } from "sonner";
import { BulkEmailImporter } from "@/components/travel/bulk-email-importer";
import { Input } from "@/components/ui/input";
import { PageSkeleton } from "@/components/ui/loading-skeletons";
import { BULK_EMAIL_CATEGORIES, parseBulkEmails } from "@/lib/travel/bulk-email-parser";
import type { BroadcastDesign } from "@/lib/travel/email-templates";
import { cn } from "@/lib/utils";
import { ComposerPane } from "./broadcasts/composer-pane";
import { MiddleListPane } from "./broadcasts/middle-list-pane";
import {
  DEFAULT_DESIGN,
  EMAIL_RE,
  formatIstDateTime,
  toLocalDateTimeInputValue,
  tomorrowAtHour,
  type AudienceKind,
  type BroadcastCampaign,
  type BroadcastMeta,
  type BroadcastRecipient,
  type StarterPreset,
  type WorkspaceFolder,
} from "./broadcasts/types";
import { WorkspaceSidebar } from "./broadcasts/workspace-sidebar";

type MobilePane = "sidebar" | "list" | "composer";

export function BroadcastsDesk() {
  const [meta, setMeta] = useState<BroadcastMeta | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [reloadNonce, setReloadNonce] = useState(0);

  // Superhuman 3-column navigation
  const [activeFolder, setActiveFolder] = useState<WorkspaceFolder>({ kind: "campaigns", filter: "all" });
  const [mobilePane, setMobilePane] = useState<MobilePane>("composer");

  // Command palette (⌘K)
  const [cmdOpen, setCmdOpen] = useState(false);
  const [cmdQuery, setCmdQuery] = useState("");

  // Bulk CSV Importer modal (supports directory mode, composer mode, and sidebar drag-drop file!)
  const [bulkModal, setBulkModal] = useState<{
    open: boolean;
    mode: "directory" | "composer";
    initialGroupName: string;
    initialFile: File | null;
  }>({ open: false, mode: "directory", initialGroupName: "", initialFile: null });

  // Directory Stranger Trip roster
  const [dirDepartureId, setDirDepartureId] = useState("");
  const [dirIncludeHeld, setDirIncludeHeld] = useState(false);
  const [dirDepartureRoster, setDirDepartureRoster] = useState<BroadcastRecipient[]>([]);
  const [loadingDirRoster, setLoadingDirRoster] = useState(false);

  // Composer state
  const [editingCampaignId, setEditingCampaignId] = useState("");
  const [audienceKind, setAudienceKind] = useState<AudienceKind>("subscribers");
  const [selectedCategories, setSelectedCategories] = useState<string[]>([]);
  const [departureId, setDepartureId] = useState("");
  const [includeHeld, setIncludeHeld] = useState(false);
  const [departureRoster, setDepartureRoster] = useState<BroadcastRecipient[]>([]);
  const [loadingRoster, setLoadingRoster] = useState(false);

  const [customRecipients, setCustomRecipients] = useState<BroadcastRecipient[]>([]);
  const [customInput, setCustomInput] = useState("");
  const [pickerSearch, setPickerSearch] = useState("");
  const [excludedEmails, setExcludedEmails] = useState<string[]>([]);

  const [subject, setSubject] = useState("");
  const [badgeText, setBadgeText] = useState("NEW UPDATE");
  const [headline, setHeadline] = useState("");
  const [message, setMessage] = useState("");
  const [showHighlight, setShowHighlight] = useState(false);
  const [highlightLabel, setHighlightLabel] = useState("");
  const [highlightValue, setHighlightValue] = useState("");
  const [highlightNote, setHighlightNote] = useState("");
  const [ctaLabel, setCtaLabel] = useState("Explore Trips");
  const [ctaUrl, setCtaUrl] = useState("https://throughvacations.com/upcoming");
  const [design, setDesign] = useState<BroadcastDesign>(DEFAULT_DESIGN);

  const [deliveryMode, setDeliveryMode] = useState<"now" | "schedule">("now");
  const [scheduledLocal, setScheduledLocal] = useState(() => tomorrowAtHour(9));

  const [previewHtml, setPreviewHtml] = useState("");
  const [previewSubject, setPreviewSubject] = useState("");
  const [previewing, setPreviewing] = useState(false);

  const [sendingTest, setSendingTest] = useState(false);
  const [savingDraft, setSavingDraft] = useState(false);
  const [submittingLive, setSubmittingLive] = useState(false);
  const [busyCampaignId, setBusyCampaignId] = useState<string | null>(null);

  const loadMeta = useCallback(() => {
    setRefreshing(true);
    setReloadNonce((n) => n + 1);
  }, []);

  // Keyboard shortcut ⌘K / Ctrl+K for Command Palette
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setCmdOpen((v) => !v);
        setCmdQuery("");
      } else if (e.key === "Escape") {
        setCmdOpen(false);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  // Initial + refresh meta fetch
  useEffect(() => {
    let active = true;
    fetch("/api/broadcasts", { cache: "no-store" })
      .then(async (res) => {
        const json = (await res.json()) as BroadcastMeta & { error?: string };
        if (!res.ok) throw new Error(json.error || "Could not load broadcasts.");
        if (!active) return;
        setMeta(json);
        if (json.departures.length > 0) {
          setDepartureId((prev) => prev || json.departures[0].id);
          setDirDepartureId((prev) => prev || json.departures[0].id);
        }
      })
      .catch((err) => {
        if (active) toast.error(err instanceof Error ? err.message : "Failed to load broadcasts.");
      })
      .finally(() => {
        if (active) {
          setLoading(false);
          setRefreshing(false);
        }
      });
    return () => {
      active = false;
    };
  }, [reloadNonce]);

  // Composer Stranger Trip roster fetch
  useEffect(() => {
    if (!departureId || audienceKind !== "departure") return;
    let active = true;
    void Promise.resolve().then(() => {
      if (active) setLoadingRoster(true);
    });
    fetch(
      `/api/broadcasts?departureId=${encodeURIComponent(departureId)}&includeHeld=${includeHeld ? "1" : "0"}`,
      { cache: "no-store" },
    )
      .then((r) => r.json())
      .then((json: { recipients?: BroadcastRecipient[] }) => {
        if (active) setDepartureRoster(json.recipients ?? []);
      })
      .catch(() => {
        if (active) setDepartureRoster([]);
      })
      .finally(() => {
        if (active) setLoadingRoster(false);
      });
    return () => {
      active = false;
    };
  }, [departureId, includeHeld, audienceKind, reloadNonce]);

  // Directory Stranger Trip roster fetch
  useEffect(() => {
    if (!dirDepartureId || activeFolder.kind !== "departure") return;
    let active = true;
    void Promise.resolve().then(() => {
      if (active) setLoadingDirRoster(true);
    });
    fetch(
      `/api/broadcasts?departureId=${encodeURIComponent(dirDepartureId)}&includeHeld=${dirIncludeHeld ? "1" : "0"}`,
      { cache: "no-store" },
    )
      .then((r) => r.json())
      .then((json: { recipients?: BroadcastRecipient[] }) => {
        if (active) setDirDepartureRoster(json.recipients ?? []);
      })
      .catch(() => {
        if (active) setDirDepartureRoster([]);
      })
      .finally(() => {
        if (active) setLoadingDirRoster(false);
      });
    return () => {
      active = false;
    };
  }, [dirDepartureId, dirIncludeHeld, activeFolder.kind, reloadNonce]);

  // 14 preset categories + custom lists with live counts
  const categoryStats = useMemo(() => {
    const subs = meta?.audiences.subscribers.recipients ?? [];
    const countsByLower = new Map<string, { name: string; count: number }>();
    for (const preset of BULK_EMAIL_CATEGORIES) {
      countsByLower.set(preset.toLowerCase(), { name: preset, count: 0 });
    }
    for (const s of subs) {
      const g = (s.groupName || "").trim();
      if (!g) continue;
      const key = g.toLowerCase();
      const existing = countsByLower.get(key);
      if (existing) {
        existing.count += 1;
      } else {
        countsByLower.set(key, { name: g, count: 1 });
      }
    }
    return Array.from(countsByLower.values());
  }, [meta]);

  const existingGroupNames = useMemo(() => categoryStats.map((c) => c.name), [categoryStats]);

  // Active composer roster
  const activeRoster = useMemo<BroadcastRecipient[]>(() => {
    if (!meta) return [];
    if (audienceKind === "users") return meta.audiences.users.recipients;
    if (audienceKind === "subscribers") {
      const all = meta.audiences.subscribers.recipients;
      if (selectedCategories.length === 0) return all;
      const set = new Set(selectedCategories.map((c) => c.toLowerCase()));
      return all.filter((r) => set.has((r.groupName || "").trim().toLowerCase()));
    }
    if (audienceKind === "departure") return departureRoster;
    return customRecipients;
  }, [meta, audienceKind, selectedCategories, departureRoster, customRecipients]);

  const excludedSet = useMemo(() => new Set(excludedEmails.map((e) => e.toLowerCase())), [excludedEmails]);
  const selectedRecipients = useMemo(
    () => activeRoster.filter((r) => !excludedSet.has(r.email.toLowerCase())),
    [activeRoster, excludedSet],
  );

  // Searchable pool for "Pick People"
  const directoryPickerPool = useMemo<BroadcastRecipient[]>(() => {
    if (!meta) return [];
    const byEmail = new Map<string, BroadcastRecipient>();
    for (const r of meta.audiences.users.recipients) {
      byEmail.set(r.email.toLowerCase(), { ...r, meta: r.meta || "Registered User" });
    }
    for (const r of meta.audiences.subscribers.recipients) {
      const key = r.email.toLowerCase();
      if (!byEmail.has(key)) {
        byEmail.set(key, { ...r, meta: r.groupName || "Subscriber" });
      }
    }
    for (const r of departureRoster) {
      const key = r.email.toLowerCase();
      if (!byEmail.has(key)) {
        byEmail.set(key, { ...r, meta: r.meta || "Trip Attendee" });
      }
    }
    const all = Array.from(byEmail.values());
    const q = pickerSearch.trim().toLowerCase();
    if (!q) return all;
    return all.filter(
      (r) =>
        r.email.toLowerCase().includes(q) ||
        (r.name || "").toLowerCase().includes(q) ||
        (r.meta || "").toLowerCase().includes(q) ||
        (r.groupName || "").toLowerCase().includes(q),
    );
  }, [meta, departureRoster, pickerSearch]);

  const buildComposerPayload = useCallback(
    (mode: "preview" | "test" | "draft" | "schedule" | "send") => ({
      mode,
      campaignId: editingCampaignId || "",
      audienceKind,
      subscriberGroups: audienceKind === "subscribers" ? selectedCategories : [],
      departureId: audienceKind === "departure" ? departureId : "",
      includeHeld: audienceKind === "departure" ? includeHeld : false,
      excludedEmails,
      customRecipients: audienceKind === "custom" ? customRecipients : [],
      subject,
      badgeText,
      headline,
      message,
      highlightLabel: showHighlight ? highlightLabel : "",
      highlightValue: showHighlight ? highlightValue : "",
      highlightNote: showHighlight ? highlightNote : "",
      ctaLabel,
      ctaUrl,
      scheduledFor: mode === "schedule" ? new Date(scheduledLocal).toISOString() : "",
      design,
    }),
    [
      editingCampaignId,
      audienceKind,
      selectedCategories,
      departureId,
      includeHeld,
      excludedEmails,
      customRecipients,
      subject,
      badgeText,
      headline,
      message,
      showHighlight,
      highlightLabel,
      highlightValue,
      highlightNote,
      ctaLabel,
      ctaUrl,
      scheduledLocal,
      design,
    ],
  );

  const requestPreview = useCallback(
    async (silent = false) => {
      if (subject.trim().length < 3 || headline.trim().length < 3 || message.trim().length < 10) {
        if (!silent) toast.error("Fill in subject, headline, and at least 10 characters of message to preview.");
        return;
      }
      setPreviewing(true);
      try {
        const res = await fetch("/api/broadcasts", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(buildComposerPayload("preview")),
        });
        const json = (await res.json()) as { html?: string; subject?: string; error?: string };
        if (!res.ok) throw new Error(json.error || "Preview failed");
        setPreviewHtml(json.html || "");
        setPreviewSubject(json.subject || subject);
      } catch (err) {
        if (!silent) toast.error(err instanceof Error ? err.message : "Could not generate preview.");
      } finally {
        setPreviewing(false);
      }
    },
    [subject, headline, message, buildComposerPayload],
  );

  // Auto-debounced live preview
  useEffect(() => {
    if (subject.trim().length < 3 || headline.trim().length < 3 || message.trim().length < 10) return;
    const timer = window.setTimeout(() => {
      void requestPreview(true);
    }, 550);
    return () => window.clearTimeout(timer);
  }, [requestPreview, subject, headline, message]);

  function resetComposer() {
    setEditingCampaignId("");
    setSubject("");
    setBadgeText("NEW UPDATE");
    setHeadline("");
    setMessage("");
    setShowHighlight(false);
    setHighlightLabel("");
    setHighlightValue("");
    setHighlightNote("");
    setCtaLabel("Explore Trips");
    setCtaUrl("https://throughvacations.com/upcoming");
    setDesign(DEFAULT_DESIGN);
    setExcludedEmails([]);
    setPreviewHtml("");
    setPreviewSubject("");
    setDeliveryMode("now");
    setMobilePane("composer");
  }

  function applyPreset(preset: StarterPreset) {
    setEditingCampaignId("");
    setAudienceKind(preset.audienceKind);
    setExcludedEmails([]);
    setBadgeText(preset.badgeText);
    setSubject(preset.subject);
    setHeadline(preset.headline);
    setMessage(preset.message);
    setShowHighlight(Boolean(preset.highlightValue));
    setHighlightLabel(preset.highlightLabel);
    setHighlightValue(preset.highlightValue);
    setHighlightNote(preset.highlightNote);
    setCtaLabel(preset.ctaLabel);
    setCtaUrl(preset.ctaUrl);
    setDesign({ ...DEFAULT_DESIGN, ...(preset.design ?? {}) });
    toast.success(`Loaded "${preset.title}" template`);
  }

  // Bug Fix #2: restore selectedCategories when loading/duplicating a subscribers campaign
  function loadCampaignIntoComposer(c: BroadcastCampaign, asDuplicate: boolean) {
    setEditingCampaignId(asDuplicate ? "" : c.id);
    setAudienceKind(c.audienceKind);
    if (c.departureId) setDepartureId(c.departureId);
    setIncludeHeld(c.includeHeld);

    if (c.audienceKind === "custom" && c.selectedRecipients) {
      setCustomRecipients(c.selectedRecipients);
      setSelectedCategories([]);
    } else if (c.audienceKind === "subscribers") {
      const labelTargetsCategory =
        c.audienceLabel.startsWith("Category:") || c.audienceLabel.startsWith("Categories (");
      if (labelTargetsCategory && c.selectedRecipients && c.selectedRecipients.length > 0) {
        const restored = Array.from(
          new Set(
            c.selectedRecipients
              .map((r) => (r.groupName || "").trim())
              .filter(Boolean),
          ),
        );
        setSelectedCategories(restored);
      } else if (c.audienceLabel.startsWith("Category:")) {
        const single = c.audienceLabel.replace(/^Category:\s*/i, "").trim();
        setSelectedCategories(single ? [single] : []);
      } else {
        setSelectedCategories([]);
      }
    } else {
      setSelectedCategories([]);
    }

    setExcludedEmails([]);
    setSubject(asDuplicate ? `${c.subject} (Copy)` : c.subject);
    setBadgeText(c.badgeText || "NEW UPDATE");
    setHeadline(c.headline);
    setMessage(c.message);
    setShowHighlight(Boolean(c.highlightValue));
    setHighlightLabel(c.highlightLabel || "");
    setHighlightValue(c.highlightValue || "");
    setHighlightNote(c.highlightNote || "");
    setCtaLabel(c.ctaLabel || "");
    setCtaUrl(c.ctaUrl || "");
    setDesign({ ...DEFAULT_DESIGN, ...(c.design ?? {}) });

    if (!asDuplicate && c.status === "scheduled" && c.scheduledFor) {
      setDeliveryMode("schedule");
      const d = new Date(c.scheduledFor);
      if (!Number.isNaN(d.getTime())) setScheduledLocal(toLocalDateTimeInputValue(d));
    } else {
      setDeliveryMode("now");
    }
    setMobilePane("composer");
    toast.success(asDuplicate ? "Campaign duplicated into composer" : "Loaded campaign for editing");
  }

  // Bug Fix #1: use parseBulkEmails so "Name, email@domain.com" and Sheets pastes work seamlessly
  function handleAddCustomEmails() {
    if (!customInput.trim()) return;
    const parsed = parseBulkEmails(customInput);
    if (parsed.valid.length === 0) {
      toast.warning("No valid email addresses found in input.");
      return;
    }
    mergeIntoCustomRecipients(parsed.valid);
    setCustomInput("");
    toast.success(
      `Added ${parsed.valid.length} recipient${parsed.valid.length === 1 ? "" : "s"}${
        parsed.invalid.length > 0 ? ` (${parsed.invalid.length} invalid skipped)` : ""
      }`,
    );
  }

  function mergeIntoCustomRecipients(contacts: { email: string; name: string; groupName?: string }[]) {
    setCustomRecipients((prev) => {
      const map = new Map<string, BroadcastRecipient>();
      for (const r of prev) map.set(r.email.toLowerCase(), r);
      for (const c of contacts) {
        const key = c.email.trim().toLowerCase();
        if (!EMAIL_RE.test(key)) continue;
        const existing = map.get(key);
        if (!existing) {
          map.set(key, { email: key, name: c.name || "", meta: c.groupName || "Custom pick" });
        } else if (!existing.name && c.name) {
          map.set(key, { ...existing, name: c.name });
        }
      }
      return Array.from(map.values());
    });
  }

  function toggleCustomRecipient(person: BroadcastRecipient) {
    const key = person.email.toLowerCase();
    setCustomRecipients((prev) =>
      prev.some((r) => r.email.toLowerCase() === key)
        ? prev.filter((r) => r.email.toLowerCase() !== key)
        : [...prev, { email: key, name: person.name || "", meta: person.meta || "Directory pick" }],
    );
  }

  function startEmailToRecipients(recipients: BroadcastRecipient[]) {
    if (recipients.length === 0) return;
    setAudienceKind("custom");
    setCustomRecipients(
      recipients.map((r) => ({
        email: r.email.toLowerCase(),
        name: r.name || "",
        meta: r.groupName || r.meta || "Selected person",
      })),
    );
    setExcludedEmails([]);
    setMobilePane("composer");
    toast.success(
      recipients.length === 1
        ? `Ready to email ${recipients[0].name || recipients[0].email}`
        : `Loaded ${recipients.length} selected recipients into Composer`,
    );
  }

  function handleEmailFolder(folder: WorkspaceFolder) {
    if (folder.kind === "users") {
      setAudienceKind("users");
      setExcludedEmails([]);
      setMobilePane("composer");
      toast.success("Targeting All Registered Users");
    } else if (folder.kind === "departure") {
      setAudienceKind("departure");
      setDepartureId(dirDepartureId);
      setIncludeHeld(dirIncludeHeld);
      setExcludedEmails([]);
      setMobilePane("composer");
      toast.success("Targeting selected Stranger Trip departure");
    } else if (folder.kind === "category") {
      setAudienceKind("subscribers");
      setSelectedCategories([folder.name]);
      setExcludedEmails([]);
      setMobilePane("composer");
      toast.success(`Targeting category: ${folder.name}`);
    } else if (folder.kind === "all_contacts") {
      setAudienceKind("subscribers");
      setSelectedCategories([]);
      setExcludedEmails([]);
      setMobilePane("composer");
      toast.success("Targeting All Contacts");
    } else if (folder.kind === "uncategorized") {
      const uncat = (meta?.audiences.subscribers.recipients ?? []).filter((s) => !(s.groupName || "").trim());
      startEmailToRecipients(uncat);
    }
  }

  // Server actions
  async function handleAddSingleSubscriber(emailRaw: string, name: string, groupName: string): Promise<boolean> {
    const email = emailRaw.trim().toLowerCase();
    if (!EMAIL_RE.test(email)) {
      toast.error("Enter a valid email address.");
      return false;
    }
    try {
      const res = await fetch("/api/broadcasts", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "add_subscriber",
          email,
          name: name.trim(),
          groupName: groupName.trim(),
        }),
      });
      const json = (await res.json()) as { error?: string };
      if (!res.ok) throw new Error(json.error || "Failed to add contact");
      toast.success(`Added ${email}${groupName ? ` (${groupName})` : ""}`);
      loadMeta();
      return true;
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not add contact.");
      return false;
    }
  }

  async function handleRemoveSubscriber(email: string) {
    if (!window.confirm(`Remove ${email} from Contacts?`)) return;
    try {
      const res = await fetch("/api/broadcasts", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "remove_subscriber", email }),
      });
      if (!res.ok) throw new Error("Failed to remove contact");
      toast.success(`Removed ${email}`);
      loadMeta();
    } catch {
      toast.error("Could not remove contact.");
    }
  }

  async function handleBulkRemoveSubscribers(emails: string[]) {
    if (!window.confirm(`Permanently remove ${emails.length} selected contact${emails.length === 1 ? "" : "s"}?`)) {
      return;
    }
    try {
      const res = await fetch("/api/broadcasts", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "bulk_remove_subscribers", emails }),
      });
      const json = (await res.json()) as { removed?: number; error?: string };
      if (!res.ok) throw new Error(json.error || "Bulk remove failed");
      toast.success(`Removed ${json.removed ?? emails.length} contact(s)`);
      loadMeta();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not remove selected contacts.");
    }
  }

  async function handleBulkAssignGroup(emails: string[], groupName: string) {
    try {
      const res = await fetch("/api/broadcasts", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "update_subscriber_group", emails, groupName: groupName.trim() }),
      });
      const json = (await res.json()) as { updated?: number; groupName?: string; error?: string };
      if (!res.ok) throw new Error(json.error || "Could not update category");
      toast.success(
        json.groupName
          ? `Moved ${json.updated ?? emails.length} contact(s) to "${json.groupName}"`
          : `Cleared category tag for ${json.updated ?? emails.length} contact(s)`,
      );
      loadMeta();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not update category.");
    }
  }

  async function handleSendTest() {
    if (subject.trim().length < 3 || headline.trim().length < 3 || message.trim().length < 10) {
      toast.error("Fill in subject, headline, and message before sending a test.");
      return;
    }
    setSendingTest(true);
    try {
      const res = await fetch("/api/broadcasts", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(buildComposerPayload("test")),
      });
      const json = (await res.json()) as { sentTo?: string; error?: string };
      if (!res.ok) throw new Error(json.error || "Test send failed");
      toast.success(`Test email sent to ${json.sentTo}`);
      loadMeta();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to send test email.");
    } finally {
      setSendingTest(false);
    }
  }

  async function handleSaveDraft() {
    if (!subject.trim() && !headline.trim() && !message.trim()) {
      toast.error("Write a subject, headline, or message before saving a draft.");
      return;
    }
    setSavingDraft(true);
    try {
      const res = await fetch("/api/broadcasts", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(buildComposerPayload("draft")),
      });
      const json = (await res.json()) as { id?: string; error?: string };
      if (!res.ok) throw new Error(json.error || "Could not save draft");
      if (json.id) setEditingCampaignId(json.id);
      toast.success("Draft saved");
      loadMeta();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to save draft.");
    } finally {
      setSavingDraft(false);
    }
  }

  async function handleSubmitBroadcast() {
    if (subject.trim().length < 3 || headline.trim().length < 3 || message.trim().length < 10) {
      toast.error("Fill in subject, headline, and at least 10 characters of message first.");
      return;
    }
    if (selectedRecipients.length === 0) {
      toast.error("Select at least 1 recipient before sending or scheduling.");
      return;
    }

    if (deliveryMode === "schedule") {
      const d = new Date(scheduledLocal);
      if (Number.isNaN(d.getTime()) || d.getTime() < Date.now() + 60_000) {
        toast.error("Pick a schedule time at least 1 minute in the future.");
        return;
      }
      setSubmittingLive(true);
      try {
        const res = await fetch("/api/broadcasts", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(buildComposerPayload("schedule")),
        });
        const json = (await res.json()) as { scheduledFor?: string; recipientCount?: number; error?: string };
        if (!res.ok) throw new Error(json.error || "Could not schedule broadcast");
        toast.success(
          `Scheduled for ${formatIstDateTime(json.scheduledFor)} (${json.recipientCount ?? selectedRecipients.length} recipients)`,
        );
        resetComposer();
        setActiveFolder({ kind: "campaigns", filter: "scheduled" });
        loadMeta();
      } catch (err) {
        toast.error(err instanceof Error ? err.message : "Failed to schedule broadcast.");
      } finally {
        setSubmittingLive(false);
      }
      return;
    }

    const dailyRem = meta?.quota.dailyRemaining ?? 100;
    const quotaNote =
      selectedRecipients.length > dailyRem
        ? `\n\nWARNING: Targeting ${selectedRecipients.length} recipients exceeds your remaining ${dailyRem} Resend daily quota.`
        : "";
    if (
      !window.confirm(
        `Send this broadcast right now to ${selectedRecipients.length} recipient${selectedRecipients.length > 1 ? "s" : ""}? This cannot be undone.${quotaNote}`,
      )
    ) {
      return;
    }

    setSubmittingLive(true);
    try {
      const res = await fetch("/api/broadcasts", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(buildComposerPayload("send")),
      });
      const json = (await res.json()) as { sentCount?: number; failedCount?: number; error?: string };
      if (!res.ok) throw new Error(json.error || "Broadcast send failed");
      if ((json.failedCount ?? 0) > 0) {
        toast.warning(`Sent ${json.sentCount ?? 0}, failed ${json.failedCount}. Check Resend quota or logs.`);
      } else {
        toast.success(`Broadcast delivered to ${json.sentCount ?? 0} recipient(s)!`);
      }
      resetComposer();
      setActiveFolder({ kind: "campaigns", filter: "sent" });
      loadMeta();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to send broadcast.");
    } finally {
      setSubmittingLive(false);
    }
  }

  async function handleCampaignAction(action: "send_now" | "cancel" | "delete", campaign: BroadcastCampaign) {
    if (action === "send_now" && !window.confirm(`Send "${campaign.subject}" now to ${campaign.recipientCount} recipient(s)?`)) {
      return;
    }
    if (action === "cancel" && !window.confirm(`Cancel scheduled broadcast "${campaign.subject}"?`)) return;
    if (action === "delete" && !window.confirm(`Permanently delete "${campaign.subject}"?`)) return;

    setBusyCampaignId(campaign.id);
    try {
      const res = await fetch("/api/broadcasts", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action, id: campaign.id }),
      });
      const json = (await res.json()) as { sentCount?: number; error?: string };
      if (!res.ok) throw new Error(json.error || "Action failed");
      if (action === "send_now") toast.success(`Sent to ${json.sentCount ?? 0} recipient(s)`);
      if (action === "cancel") toast.success("Scheduled broadcast cancelled");
      if (action === "delete") toast.success("Campaign deleted");
      loadMeta();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not complete action.");
    } finally {
      setBusyCampaignId(null);
    }
  }

  if (loading && !meta) {
    return <PageSkeleton variant="dashboard" />;
  }

  const campaigns = meta?.campaigns ?? [];
  const subscribers = meta?.audiences.subscribers.recipients ?? [];
  const users = meta?.audiences.users.recipients ?? [];
  const departures = meta?.departures ?? [];

  const counts = {
    allCampaigns: campaigns.length,
    scheduled: campaigns.filter((c) => c.status === "scheduled").length,
    drafts: campaigns.filter((c) => c.status === "draft").length,
    sent: campaigns.filter((c) => ["sent", "partial", "failed", "cancelled"].includes(c.status)).length,
    allContacts: subscribers.length,
    uncategorized: subscribers.filter((s) => !(s.groupName || "").trim()).length,
    users: users.length,
    departures: departures.length,
  };

  // Command palette matches
  const cmdItems = [
    { label: "New Broadcast Campaign", group: "Action", run: () => resetComposer() },
    {
      label: "Bulk Import CSV / Google Sheets",
      group: "Action",
      run: () => setBulkModal({ open: true, mode: "directory", initialGroupName: "", initialFile: null }),
    },
    { label: "Scheduled Campaigns", group: "Folder", run: () => { setActiveFolder({ kind: "campaigns", filter: "scheduled" }); setMobilePane("list"); } },
    { label: "Draft Campaigns", group: "Folder", run: () => { setActiveFolder({ kind: "campaigns", filter: "draft" }); setMobilePane("list"); } },
    { label: "All Contacts", group: "Audience", run: () => { setActiveFolder({ kind: "all_contacts" }); setMobilePane("list"); } },
    { label: "Registered Users", group: "Audience", run: () => { setActiveFolder({ kind: "users" }); setMobilePane("list"); } },
    { label: "Stranger Trips", group: "Audience", run: () => { setActiveFolder({ kind: "departure" }); setMobilePane("list"); } },
    ...categoryStats.map((cat) => ({
      label: `${cat.name} (${cat.count})`,
      group: "Category",
      run: () => {
        setActiveFolder({ kind: "category", name: cat.name });
        setMobilePane("list");
      },
    })),
  ].filter((item) => !cmdQuery.trim() || item.label.toLowerCase().includes(cmdQuery.trim().toLowerCase()));

  return (
    <div className="space-y-3">
      {/* Responsive Mobile/Tablet Pane Switcher (hidden on xl desktop) */}
      <div className="flex items-center gap-1.5 rounded-xl border bg-muted/30 p-1 xl:hidden">
        {(
          [
            { id: "sidebar", label: "Folders & Quota", icon: Folder },
            { id: "list", label: "Campaigns / List", icon: Inbox },
            { id: "composer", label: "Composer", icon: Edit3 },
          ] as const
        ).map((tab) => {
          const Icon = tab.icon;
          const active = mobilePane === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setMobilePane(tab.id)}
              className={cn(
                "flex flex-1 items-center justify-center gap-1.5 rounded-lg py-1.5 text-[13px] font-semibold transition",
                active ? "bg-primary text-primary-foreground shadow-xs" : "text-muted-foreground",
              )}
            >
              <Icon className="size-3.5" />
              {tab.label}
            </button>
          );
        })}
      </div>

      {/* Superhuman 3-Pane Workspace */}
      <div className="grid gap-3 xl:h-[calc(100vh-11.5rem)] xl:min-h-[680px] xl:grid-cols-[235px_320px_minmax(0,1fr)]">
        {/* Column 1: Folders, Drag-Drop CSV Categories & Pinned Quota Widget */}
        <div className={cn("min-h-0", mobilePane !== "sidebar" && "hidden xl:block")}>
          <WorkspaceSidebar
            activeFolder={activeFolder}
            onSelectFolder={(folder) => {
              setActiveFolder(folder);
              setMobilePane("list");
            }}
            onNewCompose={resetComposer}
            onOpenBulkImport={(categoryName = "", file = null) =>
              setBulkModal({ open: true, mode: "directory", initialGroupName: categoryName, initialFile: file })
            }
            onOpenCommandPalette={() => {
              setCmdQuery("");
              setCmdOpen(true);
            }}
            counts={counts}
            categories={categoryStats}
            quota={meta?.quota}
            resendConfigured={Boolean(meta?.resendConfigured)}
            onRefresh={loadMeta}
            refreshing={refreshing}
          />
        </div>

        {/* Column 2: Searchable Campaigns OR Contacts Folder List */}
        <div className={cn("min-h-0", mobilePane !== "list" && "hidden xl:block")}>
          <MiddleListPane
            folder={activeFolder}
            campaigns={campaigns}
            activeCampaignId={editingCampaignId}
            busyCampaignId={busyCampaignId}
            subscribers={subscribers}
            users={users}
            departures={departures}
            dirDepartureId={dirDepartureId}
            onDirDepartureIdChange={setDirDepartureId}
            dirIncludeHeld={dirIncludeHeld}
            onDirIncludeHeldChange={setDirIncludeHeld}
            dirDepartureRoster={dirDepartureRoster}
            loadingDirRoster={loadingDirRoster}
            existingGroups={existingGroupNames}
            onLoadCampaign={loadCampaignIntoComposer}
            onCampaignAction={(action, c) => void handleCampaignAction(action, c)}
            onEmailRecipients={startEmailToRecipients}
            onEmailFolder={handleEmailFolder}
            onOpenBulkImport={(categoryName = "") =>
              setBulkModal({ open: true, mode: "directory", initialGroupName: categoryName, initialFile: null })
            }
            onAddSingleSubscriber={handleAddSingleSubscriber}
            onRemoveSubscriber={(email) => void handleRemoveSubscriber(email)}
            onBulkRemoveSubscribers={handleBulkRemoveSubscribers}
            onBulkAssignGroup={handleBulkAssignGroup}
          />
        </div>

        {/* Column 3: Superhuman Composer + Live Preview Split + Smart Quota Guardrail */}
        <div className={cn("min-h-0", mobilePane !== "composer" && "hidden xl:block")}>
          <ComposerPane
            editingCampaignId={editingCampaignId}
            onResetComposer={resetComposer}
            onApplyPreset={applyPreset}
            audienceKind={audienceKind}
            onAudienceKindChange={(kind) => {
              setAudienceKind(kind);
              setExcludedEmails([]);
            }}
            audienceCounts={{
              subscribers: subscribers.length,
              users: users.length,
              departure: departureRoster.length,
              custom: customRecipients.length,
            }}
            categoryStats={categoryStats}
            selectedCategories={selectedCategories}
            onToggleCategory={(name) => {
              setSelectedCategories((prev) =>
                prev.some((c) => c.toLowerCase() === name.toLowerCase())
                  ? prev.filter((c) => c.toLowerCase() !== name.toLowerCase())
                  : [...prev, name],
              );
              setExcludedEmails([]);
            }}
            onClearCategories={() => {
              setSelectedCategories([]);
              setExcludedEmails([]);
            }}
            departures={departures}
            departureId={departureId}
            onDepartureIdChange={(id) => {
              setDepartureId(id);
              setExcludedEmails([]);
            }}
            includeHeld={includeHeld}
            onIncludeHeldChange={(v) => {
              setIncludeHeld(v);
              setExcludedEmails([]);
            }}
            loadingRoster={loadingRoster}
            customRecipients={customRecipients}
            customInput={customInput}
            onCustomInputChange={setCustomInput}
            onAddCustomInput={handleAddCustomEmails}
            onRemoveCustomRecipient={(email) =>
              setCustomRecipients((prev) => prev.filter((r) => r.email !== email))
            }
            onClearCustomRecipients={() => {
              setCustomRecipients([]);
              setExcludedEmails([]);
            }}
            directoryPickerPool={directoryPickerPool}
            pickerSearch={pickerSearch}
            onPickerSearchChange={setPickerSearch}
            onToggleCustomRecipient={toggleCustomRecipient}
            onOpenComposerBulkImport={() =>
              setBulkModal({ open: true, mode: "composer", initialGroupName: "", initialFile: null })
            }
            activeRoster={activeRoster}
            selectedRecipients={selectedRecipients}
            excludedEmails={excludedEmails}
            onToggleExcluded={(email) => {
              const key = email.toLowerCase();
              setExcludedEmails((prev) => (prev.includes(key) ? prev.filter((e) => e !== key) : [...prev, key]));
            }}
            onSelectAllRoster={() => setExcludedEmails([])}
            onUncheckAllRoster={() => setExcludedEmails(activeRoster.map((r) => r.email.toLowerCase()))}
            subject={subject}
            onSubjectChange={setSubject}
            badgeText={badgeText}
            onBadgeTextChange={setBadgeText}
            headline={headline}
            onHeadlineChange={setHeadline}
            message={message}
            onMessageChange={setMessage}
            showHighlight={showHighlight}
            onShowHighlightChange={setShowHighlight}
            highlightLabel={highlightLabel}
            onHighlightLabelChange={setHighlightLabel}
            highlightValue={highlightValue}
            onHighlightValueChange={setHighlightValue}
            highlightNote={highlightNote}
            onHighlightNoteChange={setHighlightNote}
            ctaLabel={ctaLabel}
            onCtaLabelChange={setCtaLabel}
            ctaUrl={ctaUrl}
            onCtaUrlChange={setCtaUrl}
            design={design}
            onDesignChange={setDesign}
            deliveryMode={deliveryMode}
            onDeliveryModeChange={setDeliveryMode}
            scheduledLocal={scheduledLocal}
            onScheduledLocalChange={setScheduledLocal}
            quota={meta?.quota}
            resendConfigured={Boolean(meta?.resendConfigured)}
            previewHtml={previewHtml}
            previewSubject={previewSubject}
            previewing={previewing}
            onRefreshPreview={() => void requestPreview(false)}
            sendingTest={sendingTest}
            savingDraft={savingDraft}
            submittingLive={submittingLive}
            onSendTest={() => void handleSendTest()}
            onSaveDraft={() => void handleSaveDraft()}
            onSubmitBroadcast={() => void handleSubmitBroadcast()}
          />
        </div>
      </div>

      {/* Glass Modal: Bulk Email / CSV Importer */}
      <AnimatePresence>
        {bulkModal.open && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-xs"
            onClick={() => setBulkModal((m) => ({ ...m, open: false, initialFile: null }))}
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.96, y: 10 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.96, y: 10 }}
              transition={{ type: "spring", stiffness: 360, damping: 28 }}
              className="max-h-[90vh] w-full max-w-2xl overflow-y-auto"
              onClick={(e) => e.stopPropagation()}
            >
              <BulkEmailImporter
                mode={bulkModal.mode}
                existingGroups={existingGroupNames}
                initialGroupName={bulkModal.initialGroupName}
                initialFile={bulkModal.initialFile}
                onSavedToDirectory={({ groupName, contacts, composeNow }) => {
                  setBulkModal({ open: false, mode: "directory", initialGroupName: "", initialFile: null });
                  if (groupName) {
                    setActiveFolder({ kind: "category", name: groupName });
                  }
                  loadMeta();
                  if (composeNow) {
                    if (groupName) {
                      setAudienceKind("subscribers");
                      setSelectedCategories([groupName]);
                      setExcludedEmails([]);
                      setMobilePane("composer");
                    } else {
                      startEmailToRecipients(
                        contacts.map((c) => ({
                          email: c.email,
                          name: c.name,
                          meta: c.groupName || "Bulk import",
                        })),
                      );
                    }
                  }
                }}
                onAddToComposer={(contacts, saved) => {
                  mergeIntoCustomRecipients(contacts);
                  setAudienceKind("custom");
                  setBulkModal({ open: false, mode: "directory", initialGroupName: "", initialFile: null });
                  if (saved) loadMeta();
                }}
                onClose={() => setBulkModal((m) => ({ ...m, open: false, initialFile: null }))}
              />
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* ⌘K Command Palette */}
      <AnimatePresence>
        {cmdOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-start justify-center bg-black/45 px-4 pt-24 backdrop-blur-xs"
            onClick={() => setCmdOpen(false)}
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.96, y: -8 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.96, y: -8 }}
              transition={{ type: "spring", stiffness: 420, damping: 30 }}
              className="w-full max-w-md overflow-hidden rounded-2xl border bg-card shadow-xl"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-center gap-2 border-b px-3 py-2.5">
                <Search className="size-4 text-muted-foreground" />
                <Input
                  autoFocus
                  value={cmdQuery}
                  onChange={(e) => setCmdQuery(e.target.value)}
                  placeholder="Jump to category, folder, or action…"
                  className="h-7 border-0 bg-transparent p-0 text-sm shadow-none focus-visible:ring-0"
                />
                <button
                  type="button"
                  onClick={() => setCmdOpen(false)}
                  className="rounded p-1 text-muted-foreground hover:text-foreground"
                >
                  <X className="size-3.5" />
                </button>
              </div>
              <div className="max-h-72 divide-y overflow-y-auto">
                {cmdItems.length === 0 ? (
                  <p className="py-6 text-center text-[13px] text-muted-foreground">No matching commands.</p>
                ) : (
                  cmdItems.map((item) => (
                    <button
                      key={`${item.group}-${item.label}`}
                      type="button"
                      onClick={() => {
                        item.run();
                        setCmdOpen(false);
                      }}
                      className="flex w-full items-center justify-between px-3.5 py-2.5 text-left text-[13px] transition hover:bg-muted/50"
                    >
                      <span className="flex items-center gap-2 font-medium">
                        {item.group === "Action" ? (
                          <Upload className="size-3.5 text-primary" />
                        ) : item.group === "Category" ? (
                          <Folder className="size-3.5 text-primary" />
                        ) : (
                          <Users className="size-3.5 text-muted-foreground" />
                        )}
                        {item.label}
                      </span>
                      <span className="rounded bg-muted px-1.5 py-0.5 text-xs font-semibold text-muted-foreground">
                        {item.group}
                      </span>
                    </button>
                  ))
                )}
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
