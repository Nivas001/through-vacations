"use client";

import { useMemo, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import {
  CalendarClock,
  CheckCircle2,
  Copy,
  CopyPlus,
  Download,
  Edit3,
  FolderInput,
  Mail,
  Plus,
  Search,
  Send,
  Trash2,
  Upload,
  UserPlus,
  X,
  XCircle,
} from "lucide-react";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { BULK_EMAIL_CATEGORIES } from "@/lib/travel/bulk-email-parser";
import { cn } from "@/lib/utils";
import {
  downloadCsv,
  formatIstDateTime,
  type BroadcastCampaign,
  type BroadcastRecipient,
  type DepartureOption,
  type WorkspaceFolder,
} from "./types";

type MiddleListPaneProps = {
  folder: WorkspaceFolder;
  campaigns: BroadcastCampaign[];
  activeCampaignId: string;
  busyCampaignId: string | null;
  subscribers: BroadcastRecipient[];
  users: BroadcastRecipient[];
  departures: DepartureOption[];
  dirDepartureId: string;
  onDirDepartureIdChange: (id: string) => void;
  dirIncludeHeld: boolean;
  onDirIncludeHeldChange: (v: boolean) => void;
  dirDepartureRoster: BroadcastRecipient[];
  loadingDirRoster: boolean;
  existingGroups: string[];
  onLoadCampaign: (campaign: BroadcastCampaign, asDuplicate: boolean) => void;
  onCampaignAction: (action: "send_now" | "cancel" | "delete", campaign: BroadcastCampaign) => void;
  onEmailRecipients: (recipients: BroadcastRecipient[]) => void;
  onEmailFolder: (folder: WorkspaceFolder) => void;
  onOpenBulkImport: (categoryName?: string) => void;
  onAddSingleSubscriber: (email: string, name: string, groupName: string) => Promise<boolean>;
  onRemoveSubscriber: (email: string) => void;
  onBulkRemoveSubscribers: (emails: string[]) => Promise<void>;
  onBulkAssignGroup: (emails: string[], groupName: string) => Promise<void>;
};

function statusBadgeStyle(status: BroadcastCampaign["status"]) {
  switch (status) {
    case "scheduled":
      return "border-amber-500/40 bg-amber-500/10 text-amber-700 dark:text-amber-300";
    case "draft":
      return "border-primary/35 bg-primary/10 text-primary";
    case "sent":
      return "border-emerald-500/40 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300";
    case "partial":
      return "border-amber-500/40 bg-amber-500/10 text-amber-700 dark:text-amber-300";
    case "failed":
    case "cancelled":
      return "border-rose-500/40 bg-rose-500/10 text-rose-700 dark:text-rose-300";
    default:
      return "bg-muted text-muted-foreground";
  }
}

export function MiddleListPane({
  folder,
  campaigns,
  activeCampaignId,
  busyCampaignId,
  subscribers,
  users,
  departures,
  dirDepartureId,
  onDirDepartureIdChange,
  dirIncludeHeld,
  onDirIncludeHeldChange,
  dirDepartureRoster,
  loadingDirRoster,
  existingGroups,
  onLoadCampaign,
  onCampaignAction,
  onEmailRecipients,
  onEmailFolder,
  onOpenBulkImport,
  onAddSingleSubscriber,
  onRemoveSubscriber,
  onBulkRemoveSubscribers,
  onBulkAssignGroup,
}: MiddleListPaneProps) {
  const [search, setSearch] = useState("");
  const [selectedEmails, setSelectedEmails] = useState<string[]>([]);
  const [showQuickAdd, setShowQuickAdd] = useState(false);
  const [newName, setNewName] = useState("");
  const [newEmail, setNewEmail] = useState("");
  const [newCategory, setNewCategory] = useState("");
  const [addingSingle, setAddingSingle] = useState(false);
  const [bulkGroupTarget, setBulkGroupTarget] = useState("");
  const [bulkBusy, setBulkBusy] = useState(false);

  const isSubscriberFolder =
    folder.kind === "all_contacts" || folder.kind === "category" || folder.kind === "uncategorized";

  const folderTitle = useMemo(() => {
    if (folder.kind === "campaigns") {
      if (folder.filter === "scheduled") return "Scheduled Queue";
      if (folder.filter === "draft") return "Drafts";
      if (folder.filter === "sent") return "Sent History";
      return "All Campaigns";
    }
    if (folder.kind === "all_contacts") return "All Contacts";
    if (folder.kind === "category") return folder.name;
    if (folder.kind === "uncategorized") return "Uncategorized";
    if (folder.kind === "users") return "Registered Users";
    return "Stranger Trips";
  }, [folder]);

  // Filtered campaigns
  const visibleCampaigns = useMemo(() => {
    if (folder.kind !== "campaigns") return [];
    const q = search.trim().toLowerCase();
    return campaigns.filter((c) => {
      if (folder.filter === "scheduled" && c.status !== "scheduled") return false;
      if (folder.filter === "draft" && c.status !== "draft") return false;
      if (folder.filter === "sent" && !["sent", "partial", "failed", "cancelled"].includes(c.status)) return false;
      if (!q) return true;
      return (
        c.subject.toLowerCase().includes(q) ||
        c.headline.toLowerCase().includes(q) ||
        c.audienceLabel.toLowerCase().includes(q)
      );
    });
  }, [campaigns, folder, search]);

  // Filtered contacts
  const visibleContacts = useMemo(() => {
    if (folder.kind === "campaigns") return [];
    let base: BroadcastRecipient[] = [];
    if (folder.kind === "users") {
      base = users;
    } else if (folder.kind === "departure") {
      base = dirDepartureRoster;
    } else if (folder.kind === "all_contacts") {
      base = subscribers;
    } else if (folder.kind === "uncategorized") {
      base = subscribers.filter((s) => !(s.groupName || "").trim());
    } else if (folder.kind === "category") {
      const target = folder.name.toLowerCase();
      base = subscribers.filter((s) => (s.groupName || "").trim().toLowerCase() === target);
    }

    const q = search.trim().toLowerCase();
    if (!q) return base;
    return base.filter(
      (r) =>
        r.email.toLowerCase().includes(q) ||
        (r.name || "").toLowerCase().includes(q) ||
        (r.groupName || "").toLowerCase().includes(q) ||
        (r.meta || "").toLowerCase().includes(q),
    );
  }, [folder, subscribers, users, dirDepartureRoster, search]);

  const selectedSet = useMemo(() => new Set(selectedEmails), [selectedEmails]);
  const selectedContactObjs = useMemo(
    () => visibleContacts.filter((c) => selectedSet.has(c.email.toLowerCase())),
    [visibleContacts, selectedSet],
  );

  const customGroupsOnly = useMemo(() => {
    const presetLower = new Set(BULK_EMAIL_CATEGORIES.map((c) => c.toLowerCase()));
    return existingGroups.filter((g) => !presetLower.has(g.toLowerCase()));
  }, [existingGroups]);

  function toggleSelect(email: string) {
    const key = email.toLowerCase();
    setSelectedEmails((prev) => (prev.includes(key) ? prev.filter((e) => e !== key) : [...prev, key]));
  }

  async function handleQuickAddSubmit(e: React.FormEvent) {
    e.preventDefault();
    const resolvedCat =
      newCategory.trim() || (folder.kind === "category" ? folder.name : "");
    setAddingSingle(true);
    const ok = await onAddSingleSubscriber(newEmail, newName, resolvedCat);
    setAddingSingle(false);
    if (ok) {
      setNewEmail("");
      setNewName("");
    }
  }

  async function runBulkAssign() {
    if (selectedContactObjs.length === 0) return;
    setBulkBusy(true);
    try {
      await onBulkAssignGroup(
        selectedContactObjs.map((c) => c.email),
        bulkGroupTarget,
      );
      setSelectedEmails([]);
      setBulkGroupTarget("");
    } finally {
      setBulkBusy(false);
    }
  }

  async function runBulkDelete() {
    if (selectedContactObjs.length === 0) return;
    setBulkBusy(true);
    try {
      await onBulkRemoveSubscribers(selectedContactObjs.map((c) => c.email));
      setSelectedEmails([]);
    } finally {
      setBulkBusy(false);
    }
  }

  return (
    <section className="flex h-full flex-col overflow-hidden rounded-2xl border bg-card">
      {/* Pane Header */}
      <div className="space-y-2.5 border-b p-3">
        <div className="flex items-center justify-between gap-2">
          <div className="min-w-0">
            <h2 className="truncate text-sm font-bold">{folderTitle}</h2>
            <p className="text-[0.68rem] text-muted-foreground">
              {folder.kind === "campaigns"
                ? `${visibleCampaigns.length} campaign${visibleCampaigns.length === 1 ? "" : "s"}`
                : `${visibleContacts.length} contact${visibleContacts.length === 1 ? "" : "s"}`}
            </p>
          </div>
          {folder.kind !== "campaigns" && (
            <Button
              type="button"
              size="sm"
              className="h-7 gap-1 px-2.5 text-[0.7rem]"
              disabled={visibleContacts.length === 0}
              onClick={() => onEmailFolder(folder)}
            >
              <Mail className="size-3" /> Email List
            </Button>
          )}
        </div>

        {/* Search Input */}
        <div className="relative">
          <Search className="pointer-events-none absolute left-2.5 top-2 size-3.5 text-muted-foreground" />
          <Input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder={folder.kind === "campaigns" ? "Filter campaigns…" : "Search name or email…"}
            className="h-8 pl-8 text-xs"
          />
          {search && (
            <button
              type="button"
              onClick={() => setSearch("")}
              className="absolute right-2 top-2 text-muted-foreground hover:text-foreground"
              aria-label="Clear search"
            >
              <X className="size-3.5" />
            </button>
          )}
        </div>

        {/* Departure Picker when Stranger Trips folder is selected */}
        {folder.kind === "departure" && (
          <div className="space-y-1.5">
            <select
              value={dirDepartureId}
              onChange={(e) => {
                onDirDepartureIdChange(e.target.value);
                setSelectedEmails([]);
              }}
              className="flex h-8 w-full rounded-lg border bg-background px-2.5 text-xs font-medium"
            >
              {departures.length === 0 ? (
                <option value="">No departures found</option>
              ) : (
                departures.map((dep) => (
                  <option key={dep.id} value={dep.id}>
                    {dep.packageTitle} · {dep.startDate} ({dep.confirmedEmails} conf
                    {dep.heldEmails > 0 ? `, ${dep.heldEmails} held` : ""})
                  </option>
                ))
              )}
            </select>
            <label className="flex cursor-pointer items-center gap-1.5 text-[0.7rem] font-medium text-muted-foreground">
              <input
                type="checkbox"
                checked={dirIncludeHeld}
                onChange={(e) => onDirIncludeHeldChange(e.target.checked)}
                className="size-3.5 rounded accent-primary"
              />
              Include Seat Held travellers
            </label>
          </div>
        )}

        {/* Contact Toolbar Actions */}
        {folder.kind !== "campaigns" && (
          <div className="flex flex-wrap items-center gap-1.5">
            {isSubscriberFolder && (
              <>
                <Button
                  type="button"
                  size="sm"
                  variant={showQuickAdd ? "default" : "outline"}
                  className="h-7 gap-1 px-2 text-[0.68rem]"
                  onClick={() => setShowQuickAdd((v) => !v)}
                >
                  <UserPlus className="size-3" /> Add Person
                </Button>
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  className="h-7 gap-1 px-2 text-[0.68rem]"
                  onClick={() => onOpenBulkImport(folder.kind === "category" ? folder.name : "")}
                >
                  <Upload className="size-3" /> Bulk CSV
                </Button>
              </>
            )}
            <Button
              type="button"
              size="sm"
              variant="ghost"
              className="h-7 gap-1 px-2 text-[0.68rem]"
              disabled={visibleContacts.length === 0}
              onClick={() => {
                void navigator.clipboard.writeText(visibleContacts.map((r) => r.email).join(", "));
                toast.success(`Copied ${visibleContacts.length} emails`);
              }}
            >
              <Copy className="size-3" /> Copy
            </Button>
            <Button
              type="button"
              size="sm"
              variant="ghost"
              className="h-7 gap-1 px-2 text-[0.68rem]"
              disabled={visibleContacts.length === 0}
              onClick={() =>
                downloadCsv(
                  `through-vacations-${folderTitle.toLowerCase().replace(/[^a-z0-9]+/g, "-")}.csv`,
                  ["Email", "Name", "Category", "Meta", "Date"],
                  visibleContacts.map((r) => [
                    r.email,
                    r.name || "",
                    r.groupName || "",
                    r.meta || "",
                    r.createdAt || "",
                  ]),
                )
              }
            >
              <Download className="size-3" /> CSV
            </Button>
          </div>
        )}

        {/* Collapsible Single-Contact Quick Add */}
        <AnimatePresence initial={false}>
          {isSubscriberFolder && showQuickAdd && (
            <motion.form
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: "auto" }}
              exit={{ opacity: 0, height: 0 }}
              transition={{ duration: 0.18 }}
              onSubmit={(e) => void handleQuickAddSubmit(e)}
              className="overflow-hidden"
            >
              <div className="space-y-1.5 rounded-xl border bg-muted/30 p-2.5">
                <Input
                  type="email"
                  required
                  value={newEmail}
                  onChange={(e) => setNewEmail(e.target.value)}
                  placeholder="person@company.com"
                  className="h-8 bg-background text-xs"
                />
                <div className="grid grid-cols-2 gap-1.5">
                  <Input
                    value={newName}
                    onChange={(e) => setNewName(e.target.value)}
                    placeholder="Name (optional)"
                    className="h-8 bg-background text-xs"
                  />
                  <select
                    value={newCategory}
                    onChange={(e) => setNewCategory(e.target.value)}
                    aria-label="Category"
                    className="h-8 rounded-lg border bg-background px-2 text-xs"
                  >
                    <option value="">
                      {folder.kind === "category" ? folder.name : "Category (opt)"}
                    </option>
                    {BULK_EMAIL_CATEGORIES.map((cat) => (
                      <option key={cat} value={cat}>
                        {cat}
                      </option>
                    ))}
                  </select>
                </div>
                <Button type="submit" size="sm" className="h-7 w-full text-xs" disabled={addingSingle}>
                  <Plus className="mr-1 size-3" /> {addingSingle ? "Adding…" : "Add Contact"}
                </Button>
              </div>
            </motion.form>
          )}
        </AnimatePresence>

        {/* Bulk Selection Bar */}
        <AnimatePresence initial={false}>
          {folder.kind !== "campaigns" && selectedContactObjs.length > 0 && (
            <motion.div
              initial={{ opacity: 0, y: -6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              className="space-y-1.5 rounded-xl border border-primary/30 bg-primary/5 p-2 text-xs"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="font-bold text-primary">{selectedContactObjs.length} selected</span>
                <div className="flex items-center gap-1">
                  <Button
                    type="button"
                    size="sm"
                    className="h-6 px-2 text-[0.66rem]"
                    onClick={() => {
                      onEmailRecipients(selectedContactObjs);
                      setSelectedEmails([]);
                    }}
                  >
                    <Mail className="mr-1 size-3" /> Email ({selectedContactObjs.length})
                  </Button>
                  <button
                    type="button"
                    onClick={() => setSelectedEmails([])}
                    className="rounded p-1 text-muted-foreground hover:text-foreground"
                    title="Clear selection"
                  >
                    <X className="size-3" />
                  </button>
                </div>
              </div>
              {isSubscriberFolder && (
                <div className="flex items-center gap-1">
                  <select
                    value={bulkGroupTarget}
                    onChange={(e) => setBulkGroupTarget(e.target.value)}
                    aria-label="Move selected to category"
                    className="h-7 min-w-0 flex-1 rounded-md border bg-background px-2 text-[0.68rem]"
                  >
                    <option value="">Clear category tag</option>
                    {BULK_EMAIL_CATEGORIES.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                    {customGroupsOnly.map((g) => (
                      <option key={g} value={g}>
                        {g}
                      </option>
                    ))}
                  </select>
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    className="h-7 px-2 text-[0.66rem]"
                    disabled={bulkBusy}
                    onClick={() => void runBulkAssign()}
                  >
                    <FolderInput className="mr-1 size-3" /> Tag
                  </Button>
                  <Button
                    type="button"
                    size="sm"
                    variant="ghost"
                    className="h-7 px-1.5 text-destructive hover:text-destructive"
                    disabled={bulkBusy}
                    onClick={() => void runBulkDelete()}
                    title="Remove selected contacts"
                  >
                    <Trash2 className="size-3.5" />
                  </Button>
                </div>
              )}
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* Scrollable List Body */}
      <div className="min-h-0 flex-1 divide-y overflow-y-auto">
        {folder.kind === "campaigns" ? (
          visibleCampaigns.length === 0 ? (
            <div className="flex flex-col items-center justify-center px-4 py-12 text-center">
              <CalendarClock className="size-8 text-muted-foreground/40" />
              <p className="mt-2 text-xs font-semibold text-muted-foreground">No campaigns in this folder</p>
            </div>
          ) : (
            visibleCampaigns.map((c) => {
              const isSelected = activeCampaignId === c.id;
              const isBusy = busyCampaignId === c.id;
              return (
                <div
                  key={c.id}
                  onClick={() => onLoadCampaign(c, !["draft", "scheduled"].includes(c.status))}
                  className={cn(
                    "group cursor-pointer p-3 transition hover:bg-muted/40",
                    isSelected && "bg-primary/5 ring-1 ring-inset ring-primary/30",
                  )}
                >
                  <div className="flex items-start justify-between gap-2">
                    <p className="line-clamp-1 text-xs font-bold text-foreground">{c.subject || "(Untitled)"}</p>
                    <Badge variant="outline" className={cn("shrink-0 text-[0.6rem] capitalize", statusBadgeStyle(c.status))}>
                      {c.status}
                    </Badge>
                  </div>
                  <p className="mt-1 line-clamp-1 text-[0.7rem] text-muted-foreground">
                    To: {c.audienceLabel} ({c.recipientCount})
                  </p>
                  <div className="mt-1.5 flex items-center justify-between gap-2 text-[0.66rem] text-muted-foreground">
                    <span>
                      {c.status === "scheduled" && c.scheduledFor
                        ? `⏱ ${formatIstDateTime(c.scheduledFor)}`
                        : c.sentAt
                          ? `Sent ${c.sentCount}/${c.recipientCount} · ${formatIstDateTime(c.sentAt)}`
                          : `Updated ${formatIstDateTime(c.updatedAt)}`}
                    </span>
                  </div>
                  <div
                    className="mt-2 flex flex-wrap items-center gap-1"
                    onClick={(e) => e.stopPropagation()}
                  >
                    {["draft", "scheduled"].includes(c.status) && (
                      <>
                        <Button
                          type="button"
                          size="sm"
                          variant="outline"
                          className="h-6 px-2 text-[0.65rem]"
                          disabled={isBusy}
                          onClick={() => onLoadCampaign(c, false)}
                        >
                          <Edit3 className="mr-1 size-2.5" /> Edit
                        </Button>
                        <Button
                          type="button"
                          size="sm"
                          variant="secondary"
                          className="h-6 px-2 text-[0.65rem]"
                          disabled={isBusy}
                          onClick={() => onCampaignAction("send_now", c)}
                        >
                          <Send className="mr-1 size-2.5" /> Send Now
                        </Button>
                      </>
                    )}
                    {c.status === "scheduled" && (
                      <Button
                        type="button"
                        size="sm"
                        variant="ghost"
                        className="h-6 px-1.5 text-[0.65rem] text-amber-700 dark:text-amber-300"
                        disabled={isBusy}
                        onClick={() => onCampaignAction("cancel", c)}
                      >
                        <XCircle className="mr-1 size-2.5" /> Cancel
                      </Button>
                    )}
                    <Button
                      type="button"
                      size="sm"
                      variant="ghost"
                      className="h-6 px-1.5 text-[0.65rem]"
                      disabled={isBusy}
                      onClick={() => onLoadCampaign(c, true)}
                      title="Duplicate into composer"
                    >
                      <CopyPlus className="size-3" />
                    </Button>
                    {["draft", "cancelled", "failed"].includes(c.status) && (
                      <Button
                        type="button"
                        size="sm"
                        variant="ghost"
                        className="h-6 px-1.5 text-[0.65rem] text-destructive hover:text-destructive"
                        disabled={isBusy}
                        onClick={() => onCampaignAction("delete", c)}
                        title="Delete campaign"
                      >
                        <Trash2 className="size-3" />
                      </Button>
                    )}
                  </div>
                </div>
              );
            })
          )
        ) : loadingDirRoster && folder.kind === "departure" ? (
          <div className="py-12 text-center text-xs text-muted-foreground">Loading trip roster…</div>
        ) : visibleContacts.length === 0 ? (
          <div className="flex flex-col items-center justify-center px-4 py-12 text-center">
            <CheckCircle2 className="size-8 text-muted-foreground/30" />
            <p className="mt-2 text-xs font-semibold text-muted-foreground">No contacts found</p>
            {isSubscriberFolder && (
              <Button
                type="button"
                size="sm"
                variant="outline"
                className="mt-3 h-7 text-xs"
                onClick={() => onOpenBulkImport(folder.kind === "category" ? folder.name : "")}
              >
                <Upload className="mr-1.5 size-3" /> Import CSV here
              </Button>
            )}
          </div>
        ) : (
          <>
            {/* Select All Strip */}
            <div className="flex items-center justify-between bg-muted/20 px-3 py-1.5 text-[0.68rem] text-muted-foreground">
              <label className="flex cursor-pointer items-center gap-2 font-medium">
                <input
                  type="checkbox"
                  checked={
                    visibleContacts.length > 0 &&
                    visibleContacts.every((c) => selectedSet.has(c.email.toLowerCase()))
                  }
                  onChange={(e) => {
                    if (e.target.checked) {
                      setSelectedEmails(visibleContacts.map((c) => c.email.toLowerCase()));
                    } else {
                      setSelectedEmails([]);
                    }
                  }}
                  className="size-3.5 rounded accent-primary"
                />
                Select all ({visibleContacts.length})
              </label>
              <span>Click Mail icon to 1-to-1 email</span>
            </div>

            {visibleContacts.slice(0, 300).map((person) => {
              const checked = selectedSet.has(person.email.toLowerCase());
              return (
                <div
                  key={person.email}
                  className={cn(
                    "group flex items-center justify-between gap-2 px-3 py-2 text-xs transition hover:bg-muted/35",
                    checked && "bg-primary/5",
                  )}
                >
                  <label className="flex min-w-0 flex-1 cursor-pointer items-center gap-2.5">
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={() => toggleSelect(person.email)}
                      className="size-3.5 shrink-0 rounded accent-primary"
                    />
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-1.5">
                        <span className="truncate font-semibold text-foreground">
                          {person.name || person.email}
                        </span>
                        {person.groupName && folder.kind !== "category" && (
                          <Badge variant="outline" className="shrink-0 px-1.5 py-0 text-[0.58rem]">
                            {person.groupName}
                          </Badge>
                        )}
                      </div>
                      {person.name && (
                        <p className="truncate font-mono text-[0.66rem] text-muted-foreground">{person.email}</p>
                      )}
                    </div>
                  </label>
                  <div className="flex shrink-0 items-center gap-0.5 opacity-75 transition group-hover:opacity-100">
                    <button
                      type="button"
                      onClick={() => onEmailRecipients([person])}
                      className="rounded-md p-1.5 text-primary hover:bg-primary/10"
                      title={`Email ${person.name || person.email}`}
                    >
                      <Mail className="size-3.5" />
                    </button>
                    {isSubscriberFolder && (
                      <button
                        type="button"
                        onClick={() => onRemoveSubscriber(person.email)}
                        className="rounded-md p-1.5 text-muted-foreground hover:bg-destructive/10 hover:text-destructive"
                        title={`Remove ${person.email}`}
                      >
                        <Trash2 className="size-3" />
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
            {visibleContacts.length > 300 && (
              <div className="px-3 py-2 text-center text-[0.68rem] text-muted-foreground">
                Showing first 300 of {visibleContacts.length} — use search to filter
              </div>
            )}
          </>
        )}
      </div>
    </section>
  );
}
