"use client";

import { useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import {
  AlertTriangle,
  CalendarClock,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Clock,
  Columns2,
  Compass,
  Edit3,
  Eye,
  FileSpreadsheet,
  FileText,
  Monitor,
  Palette,
  Plus,
  RefreshCw,
  Search,
  Send,
  Smartphone,
  Sparkles,
  TestTube2,
  UserCheck,
  Users,
  X,
} from "lucide-react";
import { BroadcastDesignBuilder } from "@/components/travel/broadcast-design-builder";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import type { BroadcastDesign } from "@/lib/travel/email-templates";
import { cn } from "@/lib/utils";
import {
  hoursFromNow,
  STARTER_PRESETS,
  tomorrowAtHour,
  type AudienceKind,
  type BroadcastRecipient,
  type DepartureOption,
  type ResendQuotaSummary,
  type StarterPreset,
} from "./types";

type ViewMode = "write" | "split" | "preview";

type ComposerPaneProps = {
  editingCampaignId: string;
  onResetComposer: () => void;
  onApplyPreset: (preset: StarterPreset) => void;
  // Audience state
  audienceKind: AudienceKind;
  onAudienceKindChange: (kind: AudienceKind) => void;
  audienceCounts: { subscribers: number; users: number; departure: number; custom: number };
  categoryStats: { name: string; count: number }[];
  selectedCategories: string[];
  onToggleCategory: (name: string) => void;
  onClearCategories: () => void;
  departures: DepartureOption[];
  departureId: string;
  onDepartureIdChange: (id: string) => void;
  includeHeld: boolean;
  onIncludeHeldChange: (v: boolean) => void;
  loadingRoster: boolean;
  // Custom recipients
  customRecipients: BroadcastRecipient[];
  customInput: string;
  onCustomInputChange: (v: string) => void;
  onAddCustomInput: () => void;
  onRemoveCustomRecipient: (email: string) => void;
  onClearCustomRecipients: () => void;
  directoryPickerPool: BroadcastRecipient[];
  pickerSearch: string;
  onPickerSearchChange: (v: string) => void;
  onToggleCustomRecipient: (person: BroadcastRecipient) => void;
  onOpenComposerBulkImport: () => void;
  // Inspector
  activeRoster: BroadcastRecipient[];
  selectedRecipients: BroadcastRecipient[];
  excludedEmails: string[];
  onToggleExcluded: (email: string) => void;
  onSelectAllRoster: () => void;
  onUncheckAllRoster: () => void;
  // Message fields
  subject: string;
  onSubjectChange: (v: string) => void;
  badgeText: string;
  onBadgeTextChange: (v: string) => void;
  headline: string;
  onHeadlineChange: (v: string) => void;
  message: string;
  onMessageChange: (v: string) => void;
  showHighlight: boolean;
  onShowHighlightChange: (v: boolean) => void;
  highlightLabel: string;
  onHighlightLabelChange: (v: string) => void;
  highlightValue: string;
  onHighlightValueChange: (v: string) => void;
  highlightNote: string;
  onHighlightNoteChange: (v: string) => void;
  ctaLabel: string;
  onCtaLabelChange: (v: string) => void;
  ctaUrl: string;
  onCtaUrlChange: (v: string) => void;
  design: BroadcastDesign;
  onDesignChange: (next: BroadcastDesign) => void;
  // Delivery
  deliveryMode: "now" | "schedule";
  onDeliveryModeChange: (m: "now" | "schedule") => void;
  scheduledLocal: string;
  onScheduledLocalChange: (v: string) => void;
  quota?: ResendQuotaSummary;
  resendConfigured: boolean;
  // Preview
  previewHtml: string;
  previewSubject: string;
  previewing: boolean;
  onRefreshPreview: () => void;
  // Actions
  sendingTest: boolean;
  savingDraft: boolean;
  submittingLive: boolean;
  onSendTest: () => void;
  onSaveDraft: () => void;
  onSubmitBroadcast: () => void;
};

export function ComposerPane(props: ComposerPaneProps) {
  const [viewMode, setViewMode] = useState<ViewMode>("write");
  const [previewViewport, setPreviewViewport] = useState<"desktop" | "mobile">("desktop");
  const [showTemplates, setShowTemplates] = useState(false);
  const [showDesignBuilder, setShowDesignBuilder] = useState(false);
  const [showDirectoryPicker, setShowDirectoryPicker] = useState(false);
  const [inspectorOpen, setInspectorOpen] = useState(false);
  const [inspectorSearch, setInspectorSearch] = useState("");
  const [showCategoryDrawer, setShowCategoryDrawer] = useState(false);

  const excludedSet = new Set(props.excludedEmails.map((e) => e.toLowerCase()));
  const customEmailSet = new Set(props.customRecipients.map((r) => r.email.toLowerCase()));

  const filteredInspector = props.activeRoster.filter((r) => {
    const q = inspectorSearch.trim().toLowerCase();
    if (!q) return true;
    return (
      r.email.toLowerCase().includes(q) ||
      (r.name || "").toLowerCase().includes(q) ||
      (r.meta || "").toLowerCase().includes(q)
    );
  });

  const exceedsDailyQuota = Boolean(
    props.quota && props.deliveryMode === "now" && props.selectedRecipients.length > props.quota.dailyRemaining,
  );

  const audienceOptions: { id: AudienceKind; label: string; count: number; icon: React.ComponentType<{ className?: string }> }[] = [
    { id: "subscribers", label: "Categories", count: props.audienceCounts.subscribers, icon: Users },
    { id: "custom", label: "Custom & CSV", count: props.audienceCounts.custom, icon: FileSpreadsheet },
    { id: "departure", label: "Stranger Trip", count: props.audienceCounts.departure, icon: Compass },
    { id: "users", label: "All Users", count: props.audienceCounts.users, icon: UserCheck },
  ];

  return (
    <section className="flex h-full flex-col overflow-hidden rounded-2xl border bg-card">
      {/* Top Composer Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b bg-muted/20 px-4 py-2.5">
        <div className="flex min-w-0 items-center gap-2">
          <h2 className="truncate text-sm font-bold">
            {props.editingCampaignId ? "Editing Campaign" : "Compose Broadcast"}
          </h2>
          {props.editingCampaignId && (
            <Badge variant="outline" className="gap-1 border-primary/35 bg-primary/10 font-mono text-[0.65rem] text-primary">
              <Edit3 className="size-2.5" /> {props.editingCampaignId.slice(0, 12)}
              <button type="button" onClick={props.onResetComposer} className="ml-0.5 hover:text-destructive" title="Start fresh">
                <X className="size-3" />
              </button>
            </Badge>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          <Button
            type="button"
            size="sm"
            variant={showTemplates ? "default" : "outline"}
            className="h-7 gap-1 px-2.5 text-[0.7rem]"
            onClick={() => setShowTemplates((v) => !v)}
          >
            <Sparkles className="size-3" /> Templates
          </Button>
          <Button
            type="button"
            size="sm"
            variant={showDesignBuilder ? "default" : "outline"}
            className="h-7 gap-1 px-2.5 text-[0.7rem]"
            onClick={() => setShowDesignBuilder((v) => !v)}
          >
            <Palette className="size-3" /> Visual Design
          </Button>

          {/* Write / Split / Preview Segmented Control */}
          <div className="flex items-center rounded-lg border bg-background p-0.5">
            {(
              [
                { id: "write", label: "Write", icon: Edit3 },
                { id: "split", label: "Split", icon: Columns2 },
                { id: "preview", label: "Preview", icon: Eye },
              ] as const
            ).map((m) => {
              const Icon = m.icon;
              const active = viewMode === m.id;
              return (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => setViewMode(m.id)}
                  className={cn(
                    "relative flex items-center gap-1 rounded-md px-2 py-1 text-[0.68rem] font-semibold transition",
                    active ? "text-primary-foreground" : "text-muted-foreground hover:text-foreground",
                  )}
                >
                  {active && (
                    <motion.span
                      layoutId="composer-view-mode"
                      transition={{ type: "spring", stiffness: 450, damping: 34 }}
                      className="absolute inset-0 rounded-md bg-primary"
                    />
                  )}
                  <Icon className="relative z-10 size-3" />
                  <span className="relative z-10">{m.label}</span>
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Collapsible Starter Templates Strip */}
      <AnimatePresence initial={false}>
        {showTemplates && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: "auto" }}
            exit={{ opacity: 0, height: 0 }}
            transition={{ duration: 0.2 }}
            className="overflow-hidden border-b bg-muted/15"
          >
            <div className="grid gap-2 p-3 sm:grid-cols-2 xl:grid-cols-5">
              {STARTER_PRESETS.map((preset) => (
                <button
                  key={preset.id}
                  type="button"
                  onClick={() => {
                    props.onApplyPreset(preset);
                    setShowTemplates(false);
                  }}
                  className="group overflow-hidden rounded-xl border bg-card text-left transition hover:border-primary/50 hover:shadow-xs"
                >
                  {preset.design?.heroImageUrl && (
                    <div className="h-12 w-full overflow-hidden bg-muted">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={preset.design.heroImageUrl}
                        alt=""
                        className="size-full object-cover transition duration-300 group-hover:scale-105"
                      />
                    </div>
                  )}
                  <div className="p-2">
                    <p className="truncate text-[0.72rem] font-bold group-hover:text-primary">{preset.title}</p>
                    <p className="mt-0.5 line-clamp-1 text-[0.64rem] text-muted-foreground">{preset.subtitle}</p>
                  </div>
                </button>
              ))}
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Main Scrollable Workspace (Write / Split / Preview) */}
      <div
        className={cn(
          "min-h-0 flex-1 overflow-y-auto",
          viewMode === "split" && "grid divide-y xl:grid-cols-2 xl:divide-x xl:divide-y-0",
        )}
      >
        {/* EDITOR COLUMN */}
        {viewMode !== "preview" && (
          <div className="space-y-4 p-4">
            {/* Smart To: Audience Bar */}
            <div className="space-y-2.5 rounded-xl border bg-muted/20 p-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-1">
                  <span className="mr-1 text-xs font-bold text-muted-foreground">To:</span>
                  {audienceOptions.map((opt) => {
                    const Icon = opt.icon;
                    const active = props.audienceKind === opt.id;
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => props.onAudienceKindChange(opt.id)}
                        className={cn(
                          "relative inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1 text-xs font-semibold transition",
                          active
                            ? "bg-primary text-primary-foreground shadow-xs"
                            : "bg-background text-muted-foreground hover:text-foreground border",
                        )}
                      >
                        <Icon className="size-3" />
                        {opt.label}
                        <span className={cn("font-mono text-[0.65rem]", active ? "opacity-90" : "opacity-70")}>
                          ({opt.count})
                        </span>
                      </button>
                    );
                  })}
                </div>

                <button
                  type="button"
                  onClick={() => setInspectorOpen((v) => !v)}
                  className="inline-flex items-center gap-1 text-[0.7rem] font-semibold text-primary hover:underline"
                >
                  <CheckCircle2 className="size-3 text-emerald-600" />
                  {props.selectedRecipients.length} ready
                  {props.excludedEmails.length > 0 && ` (${props.excludedEmails.length} excl.)`}
                  {inspectorOpen ? <ChevronUp className="size-3" /> : <ChevronDown className="size-3" />}
                </button>
              </div>

              {/* Audience-specific controls */}
              {props.audienceKind === "subscribers" && (
                <div className="space-y-2">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <button
                      type="button"
                      onClick={props.onClearCategories}
                      className={cn(
                        "rounded-full border px-2.5 py-0.5 text-[0.7rem] font-semibold transition",
                        props.selectedCategories.length === 0
                          ? "border-primary bg-primary text-primary-foreground"
                          : "bg-background text-muted-foreground hover:text-foreground",
                      )}
                    >
                      All Contacts ({props.audienceCounts.subscribers})
                    </button>
                    {props.selectedCategories.map((cat) => (
                      <Badge key={cat} variant="default" className="gap-1 pr-1 text-[0.7rem]">
                        {cat}
                        <button
                          type="button"
                          onClick={() => props.onToggleCategory(cat)}
                          className="rounded-full p-0.5 hover:bg-primary-foreground/20"
                        >
                          <X className="size-2.5" />
                        </button>
                      </Badge>
                    ))}
                    <button
                      type="button"
                      onClick={() => setShowCategoryDrawer((v) => !v)}
                      className="rounded-full border border-dashed bg-background px-2.5 py-0.5 text-[0.7rem] font-semibold text-primary hover:bg-primary/5"
                    >
                      {showCategoryDrawer ? "Hide 14 Categories" : "+ Pick Categories"}
                    </button>
                  </div>

                  <AnimatePresence initial={false}>
                    {showCategoryDrawer && (
                      <motion.div
                        initial={{ opacity: 0, height: 0 }}
                        animate={{ opacity: 1, height: "auto" }}
                        exit={{ opacity: 0, height: 0 }}
                        className="overflow-hidden"
                      >
                        <div className="flex flex-wrap gap-1.5 rounded-lg border bg-background p-2.5">
                          {props.categoryStats.map((cat) => {
                            const active = props.selectedCategories.some(
                              (c) => c.toLowerCase() === cat.name.toLowerCase(),
                            );
                            return (
                              <button
                                key={cat.name}
                                type="button"
                                onClick={() => props.onToggleCategory(cat.name)}
                                className={cn(
                                  "rounded-md border px-2 py-0.5 text-[0.7rem] font-medium transition",
                                  active
                                    ? "border-primary bg-primary text-primary-foreground"
                                    : cat.count > 0
                                      ? "bg-muted/30 text-foreground hover:border-primary/40"
                                      : "bg-muted/10 text-muted-foreground/70 hover:text-foreground",
                                )}
                              >
                                {cat.name} <span className="font-mono text-[0.64rem]">({cat.count})</span>
                              </button>
                            );
                          })}
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>
              )}

              {props.audienceKind === "custom" && (
                <div className="space-y-2">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <Input
                      value={props.customInput}
                      onChange={(e) => props.onCustomInputChange(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === "Enter") {
                          e.preventDefault();
                          props.onAddCustomInput();
                        }
                      }}
                      placeholder="Paste emails, Name <email>, or 'Aarav, aarav@example.com'…"
                      className="h-8 min-w-[200px] flex-1 bg-background text-xs"
                    />
                    <Button type="button" size="sm" variant="secondary" className="h-8 px-2.5 text-xs" onClick={props.onAddCustomInput}>
                      <Plus className="mr-1 size-3" /> Add
                    </Button>
                    <Button
                      type="button"
                      size="sm"
                      variant={showDirectoryPicker ? "default" : "outline"}
                      className="h-8 px-2.5 text-xs"
                      onClick={() => setShowDirectoryPicker((v) => !v)}
                    >
                      <UserCheck className="mr-1 size-3" /> Pick People
                    </Button>
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      className="h-8 px-2.5 text-xs"
                      onClick={props.onOpenComposerBulkImport}
                    >
                      <FileSpreadsheet className="mr-1 size-3 text-primary" /> Bulk CSV
                    </Button>
                    {props.customRecipients.length > 0 && (
                      <Button
                        type="button"
                        size="sm"
                        variant="ghost"
                        className="h-8 px-2 text-xs text-destructive hover:text-destructive"
                        onClick={props.onClearCustomRecipients}
                      >
                        Clear
                      </Button>
                    )}
                  </div>

                  {/* Directory Person Picker */}
                  <AnimatePresence initial={false}>
                    {showDirectoryPicker && (
                      <motion.div
                        initial={{ opacity: 0, height: 0 }}
                        animate={{ opacity: 1, height: "auto" }}
                        exit={{ opacity: 0, height: 0 }}
                        className="overflow-hidden"
                      >
                        <div className="space-y-2 rounded-lg border bg-background p-2.5">
                          <div className="flex items-center gap-2">
                            <div className="relative flex-1">
                              <Search className="pointer-events-none absolute left-2.5 top-2 size-3.5 text-muted-foreground" />
                              <Input
                                value={props.pickerSearch}
                                onChange={(e) => props.onPickerSearchChange(e.target.value)}
                                placeholder="Search contacts, users, or categories…"
                                className="h-7 pl-8 text-xs"
                              />
                            </div>
                            <Button type="button" size="sm" variant="ghost" className="h-7 text-xs" onClick={() => setShowDirectoryPicker(false)}>
                              Done
                            </Button>
                          </div>
                          <div className="max-h-40 divide-y overflow-y-auto rounded-md border">
                            {props.directoryPickerPool.slice(0, 80).map((p) => {
                              const picked = customEmailSet.has(p.email.toLowerCase());
                              return (
                                <label
                                  key={p.email}
                                  className="flex cursor-pointer items-center justify-between gap-2 px-2.5 py-1.5 text-xs hover:bg-muted/35"
                                >
                                  <span className="flex min-w-0 items-center gap-2">
                                    <input
                                      type="checkbox"
                                      checked={picked}
                                      onChange={() => props.onToggleCustomRecipient(p)}
                                      className="size-3.5 rounded accent-primary"
                                    />
                                    <span className="truncate font-medium">{p.name || p.email}</span>
                                    {p.name && <span className="truncate font-mono text-[0.66rem] text-muted-foreground">{p.email}</span>}
                                  </span>
                                  {p.meta && <Badge variant="outline" className="shrink-0 text-[0.6rem]">{p.meta}</Badge>}
                                </label>
                              );
                            })}
                          </div>
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>

                  {/* Recipient Token Chips */}
                  {props.customRecipients.length > 0 && (
                    <div className="flex flex-wrap items-center gap-1.5">
                      {props.customRecipients.slice(0, 14).map((r) => (
                        <Badge key={r.email} variant="secondary" className="gap-1 pr-1 text-[0.68rem]">
                          {r.name ? `${r.name} <${r.email}>` : r.email}
                          <button
                            type="button"
                            onClick={() => props.onRemoveCustomRecipient(r.email)}
                            className="rounded-full p-0.5 hover:bg-muted-foreground/20"
                          >
                            <X className="size-2.5" />
                          </button>
                        </Badge>
                      ))}
                      {props.customRecipients.length > 14 && (
                        <button
                          type="button"
                          onClick={() => setInspectorOpen(true)}
                          className="rounded-full border bg-background px-2 py-0.5 font-mono text-[0.66rem] font-semibold text-primary"
                        >
                          +{props.customRecipients.length - 14} more
                        </button>
                      )}
                    </div>
                  )}
                </div>
              )}

              {props.audienceKind === "departure" && (
                <div className="flex flex-wrap items-center gap-2">
                  <select
                    value={props.departureId}
                    onChange={(e) => props.onDepartureIdChange(e.target.value)}
                    className="h-8 min-w-[220px] flex-1 rounded-lg border bg-background px-2.5 text-xs font-medium"
                  >
                    {props.departures.length === 0 ? (
                      <option value="">No departures found</option>
                    ) : (
                      props.departures.map((dep) => (
                        <option key={dep.id} value={dep.id}>
                          {dep.packageTitle} · {dep.startDate} ({dep.confirmedEmails} conf
                          {dep.heldEmails > 0 ? `, ${dep.heldEmails} held` : ""})
                        </option>
                      ))
                    )}
                  </select>
                  <label className="flex cursor-pointer items-center gap-1.5 text-xs font-medium">
                    <input
                      type="checkbox"
                      checked={props.includeHeld}
                      onChange={(e) => props.onIncludeHeldChange(e.target.checked)}
                      className="size-3.5 rounded accent-primary"
                    />
                    Include Held
                  </label>
                  {props.loadingRoster && <span className="text-[0.68rem] text-muted-foreground">Loading…</span>}
                </div>
              )}

              {/* Collapsible Recipient Inspector */}
              <AnimatePresence initial={false}>
                {inspectorOpen && (
                  <motion.div
                    initial={{ opacity: 0, height: 0 }}
                    animate={{ opacity: 1, height: "auto" }}
                    exit={{ opacity: 0, height: 0 }}
                    className="overflow-hidden"
                  >
                    <div className="space-y-2 rounded-lg border bg-background p-2.5">
                      <div className="flex items-center gap-2">
                        <div className="relative flex-1">
                          <Search className="pointer-events-none absolute left-2.5 top-2 size-3.5 text-muted-foreground" />
                          <Input
                            value={inspectorSearch}
                            onChange={(e) => setInspectorSearch(e.target.value)}
                            placeholder="Search recipients to include/exclude…"
                            className="h-7 pl-8 text-xs"
                          />
                        </div>
                        <Button type="button" size="sm" variant="ghost" className="h-7 text-[0.68rem]" onClick={props.onSelectAllRoster}>
                          All
                        </Button>
                        <Button type="button" size="sm" variant="ghost" className="h-7 text-[0.68rem]" onClick={props.onUncheckAllRoster}>
                          None
                        </Button>
                      </div>
                      <div className="max-h-40 divide-y overflow-y-auto rounded-md border">
                        {filteredInspector.length === 0 ? (
                          <p className="py-4 text-center text-xs text-muted-foreground">No recipients in list.</p>
                        ) : (
                          filteredInspector.slice(0, 120).map((r) => (
                            <label
                              key={r.email}
                              className="flex cursor-pointer items-center justify-between gap-2 px-2.5 py-1.5 text-xs hover:bg-muted/30"
                            >
                              <span className="flex min-w-0 items-center gap-2">
                                <input
                                  type="checkbox"
                                  checked={!excludedSet.has(r.email.toLowerCase())}
                                  onChange={() => props.onToggleExcluded(r.email)}
                                  className="size-3.5 rounded accent-primary"
                                />
                                <span className="truncate font-medium">{r.name || r.email}</span>
                                {r.name && <span className="truncate font-mono text-[0.66rem] text-muted-foreground">{r.email}</span>}
                              </span>
                              {r.meta && <Badge variant="outline" className="shrink-0 text-[0.6rem]">{r.meta}</Badge>}
                            </label>
                          ))
                        )}
                      </div>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>

            {/* Subject, Headline & Badge */}
            <div className="space-y-3">
              <div className="grid gap-2.5 sm:grid-cols-3">
                <div className="space-y-1 sm:col-span-2">
                  <div className="flex items-center justify-between">
                    <label className="text-[0.7rem] font-bold uppercase tracking-wider text-muted-foreground">
                      Email Subject
                    </label>
                    <button
                      type="button"
                      onClick={() => props.onSubjectChange(`${props.subject}${props.subject ? " " : ""}{{name}}`)}
                      className="rounded bg-primary/10 px-1.5 py-0.5 font-mono text-[0.64rem] font-semibold text-primary hover:bg-primary/20"
                    >
                      + {"{{name}}"}
                    </button>
                  </div>
                  <Input
                    value={props.subject}
                    onChange={(e) => props.onSubjectChange(e.target.value)}
                    placeholder="Early Access for {{name}} — Curated Group Departures"
                    className="font-semibold"
                    maxLength={160}
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-[0.7rem] font-bold uppercase tracking-wider text-muted-foreground">
                    Header Badge
                  </label>
                  <Input
                    value={props.badgeText}
                    onChange={(e) => props.onBadgeTextChange(e.target.value)}
                    placeholder="NEW UPDATE"
                    maxLength={32}
                  />
                </div>
              </div>

              <div className="space-y-1">
                <label className="text-[0.7rem] font-bold uppercase tracking-wider text-muted-foreground">
                  Email Headline
                </label>
                <Input
                  value={props.headline}
                  onChange={(e) => props.onHeadlineChange(e.target.value)}
                  placeholder="Your next adventure awaits, {{name}}"
                  maxLength={180}
                />
              </div>

              <div className="space-y-1">
                <div className="flex items-center justify-between">
                  <label className="text-[0.7rem] font-bold uppercase tracking-wider text-muted-foreground">
                    Message Body
                  </label>
                  <div className="flex items-center gap-2 text-[0.66rem] text-muted-foreground">
                    <span>Supports **bold** &amp; blank lines</span>
                    <button
                      type="button"
                      onClick={() => props.onMessageChange(`${props.message}${props.message ? " " : ""}{{name}}`)}
                      className="rounded bg-primary/10 px-1.5 py-0.5 font-mono font-semibold text-primary hover:bg-primary/20"
                    >
                      + {"{{name}}"}
                    </button>
                  </div>
                </div>
                <Textarea
                  rows={6}
                  value={props.message}
                  onChange={(e) => props.onMessageChange(e.target.value)}
                  placeholder="Hi {{name}},&#10;&#10;Write your broadcast message here…"
                  maxLength={8000}
                  className="text-sm leading-relaxed"
                />
              </div>

              {/* Primary CTA + Optional Highlight Toggle */}
              <div className="grid gap-2.5 sm:grid-cols-2">
                <div className="space-y-1">
                  <label className="text-[0.68rem] font-bold uppercase tracking-wider text-muted-foreground">
                    Primary Button Label
                  </label>
                  <Input
                    value={props.ctaLabel}
                    onChange={(e) => props.onCtaLabelChange(e.target.value)}
                    placeholder="Explore Trips"
                    className="h-8 text-xs"
                    maxLength={60}
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-[0.68rem] font-bold uppercase tracking-wider text-muted-foreground">
                    Primary Button URL
                  </label>
                  <Input
                    value={props.ctaUrl}
                    onChange={(e) => props.onCtaUrlChange(e.target.value)}
                    placeholder="https://throughvacations.com/upcoming"
                    className="h-8 font-mono text-xs"
                    maxLength={500}
                  />
                </div>
              </div>

              {/* Optional Highlight Callout */}
              <div className="rounded-xl border bg-muted/15 p-3">
                <label className="flex cursor-pointer items-center justify-between text-xs font-semibold">
                  <span>Include Highlight / Promo Code Box</span>
                  <input
                    type="checkbox"
                    checked={props.showHighlight}
                    onChange={(e) => props.onShowHighlightChange(e.target.checked)}
                    className="size-4 rounded accent-primary"
                  />
                </label>
                <AnimatePresence initial={false}>
                  {props.showHighlight && (
                    <motion.div
                      initial={{ opacity: 0, height: 0 }}
                      animate={{ opacity: 1, height: "auto" }}
                      exit={{ opacity: 0, height: 0 }}
                      className="overflow-hidden"
                    >
                      <div className="mt-2.5 grid gap-2 sm:grid-cols-2">
                        <Input
                          value={props.highlightLabel}
                          onChange={(e) => props.onHighlightLabelChange(e.target.value)}
                          placeholder="Label (e.g. PROMO CODE)"
                          className="h-8 bg-background text-xs"
                          maxLength={60}
                        />
                        <Input
                          value={props.highlightValue}
                          onChange={(e) => props.onHighlightValueChange(e.target.value)}
                          placeholder="Value (e.g. INSIDER1500)"
                          className="h-8 bg-background text-xs font-bold"
                          maxLength={140}
                        />
                        <Input
                          value={props.highlightNote}
                          onChange={(e) => props.onHighlightNoteChange(e.target.value)}
                          placeholder="Short note underneath (optional)"
                          className="h-8 bg-background text-xs sm:col-span-2"
                          maxLength={260}
                        />
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>

              {/* Collapsible Visual Design Builder */}
              <AnimatePresence initial={false}>
                {showDesignBuilder && (
                  <motion.div
                    initial={{ opacity: 0, height: 0 }}
                    animate={{ opacity: 1, height: "auto" }}
                    exit={{ opacity: 0, height: 0 }}
                    className="overflow-hidden"
                  >
                    <BroadcastDesignBuilder design={props.design} onChange={props.onDesignChange} />
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          </div>
        )}

        {/* LIVE PREVIEW COLUMN */}
        {viewMode !== "write" && (
          <div className="flex flex-col bg-muted/20 p-4">
            <div className="mb-3 flex items-center justify-between gap-2">
              <div className="min-w-0">
                <p className="text-xs font-bold">Live Branded Email Preview</p>
                <p className="truncate text-[0.68rem] text-muted-foreground">
                  {props.previewSubject || props.subject || "Fill subject, headline & message to preview"}
                </p>
              </div>
              <div className="flex items-center gap-1">
                <div className="flex rounded-lg border bg-background p-0.5">
                  <button
                    type="button"
                    onClick={() => setPreviewViewport("desktop")}
                    className={cn(
                      "rounded-md p-1.5 transition",
                      previewViewport === "desktop" ? "bg-primary text-primary-foreground" : "text-muted-foreground",
                    )}
                    title="Desktop view"
                  >
                    <Monitor className="size-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setPreviewViewport("mobile")}
                    className={cn(
                      "rounded-md p-1.5 transition",
                      previewViewport === "mobile" ? "bg-primary text-primary-foreground" : "text-muted-foreground",
                    )}
                    title="Mobile view"
                  >
                    <Smartphone className="size-3.5" />
                  </button>
                </div>
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  className="h-8 w-8 p-0"
                  onClick={props.onRefreshPreview}
                  disabled={props.previewing}
                  title="Refresh preview"
                >
                  <RefreshCw className={cn("size-3.5", props.previewing && "animate-spin")} />
                </Button>
              </div>
            </div>

            <motion.div
              layout
              transition={{ type: "spring", stiffness: 280, damping: 28 }}
              className={cn(
                "mx-auto w-full flex-1 overflow-hidden rounded-xl border bg-white shadow-sm",
                previewViewport === "mobile" && "max-w-[375px] rounded-[24px] border-4 border-slate-900",
              )}
            >
              {props.previewHtml ? (
                <iframe
                  title="Broadcast Email Live Preview"
                  srcDoc={props.previewHtml}
                  sandbox="allow-same-origin"
                  className="h-full min-h-[520px] w-full border-0 bg-white"
                />
              ) : (
                <div className="flex min-h-[420px] flex-col items-center justify-center p-6 text-center text-xs text-muted-foreground">
                  <Eye className="size-8 opacity-30" />
                  <p className="mt-2 font-semibold">Write a subject, headline &amp; message</p>
                  <p className="mt-1">Your live Through Vacations branded email renders here automatically.</p>
                </div>
              )}
            </motion.div>
          </div>
        )}
      </div>

      {/* Footer Launch Bar + Smart Quota Guardrail */}
      <div className="border-t bg-muted/20 p-3">
        {/* Smart Quota Guardrail Banner (only springs in when targeting > remaining daily quota) */}
        <AnimatePresence initial={false}>
          {exceedsDailyQuota && props.quota && (
            <motion.div
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 6 }}
              className="mb-2.5 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-amber-400/60 bg-amber-50/90 px-3 py-2 text-xs text-amber-950 dark:border-amber-500/40 dark:bg-amber-950/40 dark:text-amber-100"
            >
              <span className="flex items-center gap-2 font-medium">
                <AlertTriangle className="size-4 shrink-0 text-amber-600 dark:text-amber-400" />
                <span>
                  Targeting <strong>{props.selectedRecipients.length}</strong> recipients, but only{" "}
                  <strong>{props.quota.dailyRemaining}</strong> of {props.quota.dailyLimit} daily Resend emails remain today.
                </span>
              </span>
              <Button
                type="button"
                size="sm"
                variant="outline"
                className="h-7 border-amber-500/50 bg-background text-[0.7rem] font-semibold"
                onClick={() => {
                  props.onDeliveryModeChange("schedule");
                  props.onScheduledLocalChange(tomorrowAtHour(9));
                }}
              >
                <CalendarClock className="mr-1 size-3" /> Schedule Tomorrow 9 AM IST
              </Button>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Schedule Date Picker Row */}
        <AnimatePresence initial={false}>
          {props.deliveryMode === "schedule" && (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: "auto" }}
              exit={{ opacity: 0, height: 0 }}
              className="mb-2.5 overflow-hidden"
            >
              <div className="flex flex-wrap items-center gap-2 rounded-xl border bg-background p-2 text-xs">
                <Clock className="size-3.5 text-primary" />
                <span className="font-semibold">Schedule (IST):</span>
                <input
                  type="datetime-local"
                  value={props.scheduledLocal}
                  onChange={(e) => props.onScheduledLocalChange(e.target.value)}
                  className="h-7 rounded-md border bg-background px-2 font-mono text-xs"
                />
                <button
                  type="button"
                  onClick={() => props.onScheduledLocalChange(hoursFromNow(2))}
                  className="rounded-md bg-muted px-2 py-1 text-[0.68rem] font-medium hover:bg-primary/10 hover:text-primary"
                >
                  In 2 hrs
                </button>
                <button
                  type="button"
                  onClick={() => props.onScheduledLocalChange(tomorrowAtHour(9))}
                  className="rounded-md bg-muted px-2 py-1 text-[0.68rem] font-medium hover:bg-primary/10 hover:text-primary"
                >
                  Tomorrow 9 AM
                </button>
                <button
                  type="button"
                  onClick={() => props.onScheduledLocalChange(tomorrowAtHour(18))}
                  className="rounded-md bg-muted px-2 py-1 text-[0.68rem] font-medium hover:bg-primary/10 hover:text-primary"
                >
                  Tomorrow 6 PM
                </button>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Bottom Action Buttons */}
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-1.5">
            <Button
              type="button"
              size="sm"
              variant="outline"
              className="h-8 gap-1.5 text-xs"
              disabled={props.savingDraft}
              onClick={props.onSaveDraft}
            >
              <FileText className="size-3.5" /> {props.savingDraft ? "Saving…" : "Save Draft"}
            </Button>
            <Button
              type="button"
              size="sm"
              variant="outline"
              className="h-8 gap-1.5 text-xs"
              disabled={props.sendingTest || !props.resendConfigured}
              onClick={props.onSendTest}
            >
              <TestTube2 className="size-3.5" /> {props.sendingTest ? "Sending…" : "Send Test"}
            </Button>
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            <div className="flex rounded-lg border bg-background p-0.5 text-xs">
              <button
                type="button"
                onClick={() => props.onDeliveryModeChange("now")}
                className={cn(
                  "rounded-md px-2.5 py-1 text-[0.7rem] font-semibold transition",
                  props.deliveryMode === "now" ? "bg-primary text-primary-foreground" : "text-muted-foreground",
                )}
              >
                Now
              </button>
              <button
                type="button"
                onClick={() => props.onDeliveryModeChange("schedule")}
                className={cn(
                  "rounded-md px-2.5 py-1 text-[0.7rem] font-semibold transition",
                  props.deliveryMode === "schedule" ? "bg-primary text-primary-foreground" : "text-muted-foreground",
                )}
              >
                Schedule
              </button>
            </div>

            <Button
              type="button"
              size="sm"
              className="h-8 gap-1.5 px-4 text-xs font-bold shadow-sm"
              disabled={props.submittingLive || props.selectedRecipients.length === 0 || (props.deliveryMode === "now" && !props.resendConfigured)}
              onClick={props.onSubmitBroadcast}
            >
              {props.deliveryMode === "schedule" ? (
                <>
                  <CalendarClock className="size-3.5" />
                  {props.submittingLive ? "Scheduling…" : `Schedule (${props.selectedRecipients.length})`}
                </>
              ) : (
                <>
                  <Send className="size-3.5" />
                  {props.submittingLive ? "Sending…" : `Send to ${props.selectedRecipients.length}`}
                </>
              )}
            </Button>
          </div>
        </div>
      </div>
    </section>
  );
}
