"use client";

import { useState } from "react";
import { motion } from "motion/react";
import {
  CalendarClock,
  Compass,
  Edit3,
  FileText,
  Folder,
  Inbox,
  MailCheck,
  Search,
  Tag,
  Upload,
  UserCheck,
  Users,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { QuotaWidget } from "./quota-widget";
import type { ResendQuotaSummary, WorkspaceFolder } from "./types";

type CategoryStat = { name: string; count: number };

type WorkspaceSidebarProps = {
  activeFolder: WorkspaceFolder;
  onSelectFolder: (folder: WorkspaceFolder) => void;
  onNewCompose: () => void;
  onOpenBulkImport: (categoryName?: string, file?: File | null) => void;
  onOpenCommandPalette: () => void;
  counts: {
    allCampaigns: number;
    scheduled: number;
    drafts: number;
    sent: number;
    allContacts: number;
    uncategorized: number;
    users: number;
    departures: number;
  };
  categories: CategoryStat[];
  quota?: ResendQuotaSummary;
  resendConfigured: boolean;
  onRefresh: () => void;
  refreshing?: boolean;
};

function folderKey(f: WorkspaceFolder): string {
  if (f.kind === "campaigns") return `campaigns:${f.filter}`;
  if (f.kind === "category") return `category:${f.name.toLowerCase()}`;
  return f.kind;
}

type NavRowProps = {
  folder: WorkspaceFolder;
  currentKey: string;
  label: string;
  count?: number;
  icon: React.ComponentType<{ className?: string }>;
  accent?: string;
  dropCategory?: string;
  dragOverCategory: string | null;
  onDragOverCategory: (cat: string | null) => void;
  onSelectFolder: (folder: WorkspaceFolder) => void;
  onDropCsv: (categoryName: string, file: File) => void;
};

function SidebarNavRow({
  folder,
  currentKey,
  label,
  count,
  icon: Icon,
  accent,
  dropCategory,
  dragOverCategory,
  onDragOverCategory,
  onSelectFolder,
  onDropCsv,
}: NavRowProps) {
  const key = folderKey(folder);
  const active = currentKey === key;
  const isDropTarget = Boolean(dropCategory && dragOverCategory === dropCategory);

  return (
    <button
      type="button"
      onClick={() => onSelectFolder(folder)}
      onDragOver={
        dropCategory
          ? (e) => {
              e.preventDefault();
              if (dragOverCategory !== dropCategory) onDragOverCategory(dropCategory);
            }
          : undefined
      }
      onDragLeave={
        dropCategory
          ? () => {
              if (dragOverCategory === dropCategory) onDragOverCategory(null);
            }
          : undefined
      }
      onDrop={
        dropCategory
          ? (e) => {
              e.preventDefault();
              onDragOverCategory(null);
              const file = e.dataTransfer.files?.[0];
              if (file) onDropCsv(dropCategory, file);
            }
          : undefined
      }
      className={cn(
        "group relative flex w-full items-center justify-between gap-2 rounded-lg px-2.5 py-1.5 text-left text-xs font-medium transition",
        active ? "font-semibold text-primary" : "text-muted-foreground hover:bg-muted/70 hover:text-foreground",
        isDropTarget && "bg-emerald-500/15 text-emerald-700 ring-2 ring-emerald-500/60 dark:text-emerald-300",
      )}
    >
      {active && !isDropTarget && (
        <motion.span
          layoutId="broadcast-sidebar-active"
          transition={{ type: "spring", stiffness: 420, damping: 34 }}
          className="absolute inset-0 rounded-lg bg-primary/10 ring-1 ring-primary/20"
        />
      )}
      <span className="relative z-10 flex min-w-0 items-center gap-2">
        <Icon className={cn("size-3.5 shrink-0", active ? "text-primary" : accent || "text-muted-foreground")} />
        <span className="truncate">{isDropTarget ? `Drop CSV → ${label}` : label}</span>
      </span>
      {typeof count === "number" && (
        <span
          className={cn(
            "relative z-10 shrink-0 rounded-full px-1.5 py-0.5 font-mono text-[0.65rem]",
            active
              ? "bg-primary font-bold text-primary-foreground"
              : count > 0
                ? "bg-muted text-foreground/80"
                : "text-muted-foreground/60",
          )}
        >
          {count}
        </span>
      )}
    </button>
  );
}

export function WorkspaceSidebar({
  activeFolder,
  onSelectFolder,
  onNewCompose,
  onOpenBulkImport,
  onOpenCommandPalette,
  counts,
  categories,
  quota,
  resendConfigured,
  onRefresh,
  refreshing,
}: WorkspaceSidebarProps) {
  const [dragOverCategory, setDragOverCategory] = useState<string | null>(null);
  const currentKey = folderKey(activeFolder);

  const sharedRowProps = {
    currentKey,
    dragOverCategory,
    onDragOverCategory: setDragOverCategory,
    onSelectFolder,
    onDropCsv: (cat: string, file: File) => onOpenBulkImport(cat, file),
  };

  return (
    <aside className="flex h-full flex-col gap-3 rounded-2xl border bg-muted/25 p-3">
      {/* Primary Actions */}
      <div className="space-y-2">
        <Button type="button" onClick={onNewCompose} className="w-full justify-center gap-2 font-semibold shadow-sm">
          <Edit3 className="size-3.5" />
          Compose Broadcast
        </Button>
        <div className="grid grid-cols-2 gap-1.5">
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => onOpenBulkImport("")}
            className="h-8 gap-1.5 bg-background text-[0.72rem] font-semibold"
          >
            <Upload className="size-3 text-primary" /> Bulk CSV
          </Button>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={onOpenCommandPalette}
            className="h-8 justify-between bg-background px-2.5 text-[0.72rem] text-muted-foreground"
            title="Quick Jump (Ctrl+K / ⌘K)"
          >
            <span className="flex items-center gap-1">
              <Search className="size-3" /> Jump
            </span>
            <kbd className="rounded border bg-muted px-1 font-mono text-[0.6rem]">⌘K</kbd>
          </Button>
        </div>
      </div>

      {/* Scrollable Folder Rail */}
      <div className="min-h-0 flex-1 space-y-4 overflow-y-auto pr-0.5">
        <div className="space-y-0.5">
          <p className="px-2 pb-1 text-[0.65rem] font-bold uppercase tracking-wider text-muted-foreground">
            Campaigns
          </p>
          <SidebarNavRow
            {...sharedRowProps}
            folder={{ kind: "campaigns", filter: "all" }}
            label="All Campaigns"
            count={counts.allCampaigns}
            icon={Inbox}
          />
          <SidebarNavRow
            {...sharedRowProps}
            folder={{ kind: "campaigns", filter: "scheduled" }}
            label="Scheduled"
            count={counts.scheduled}
            icon={CalendarClock}
            accent="text-amber-600 dark:text-amber-400"
          />
          <SidebarNavRow
            {...sharedRowProps}
            folder={{ kind: "campaigns", filter: "draft" }}
            label="Drafts"
            count={counts.drafts}
            icon={FileText}
          />
          <SidebarNavRow
            {...sharedRowProps}
            folder={{ kind: "campaigns", filter: "sent" }}
            label="Sent History"
            count={counts.sent}
            icon={MailCheck}
            accent="text-emerald-600 dark:text-emerald-400"
          />
        </div>

        <div className="space-y-0.5">
          <p className="px-2 pb-1 text-[0.65rem] font-bold uppercase tracking-wider text-muted-foreground">
            Audiences
          </p>
          <SidebarNavRow
            {...sharedRowProps}
            folder={{ kind: "all_contacts" }}
            label="All Contacts"
            count={counts.allContacts}
            icon={Users}
          />
          <SidebarNavRow
            {...sharedRowProps}
            folder={{ kind: "users" }}
            label="Registered Users"
            count={counts.users}
            icon={UserCheck}
          />
          <SidebarNavRow
            {...sharedRowProps}
            folder={{ kind: "departure" }}
            label="Stranger Trips"
            count={counts.departures}
            icon={Compass}
            accent="text-sky-600 dark:text-sky-400"
          />
          <SidebarNavRow
            {...sharedRowProps}
            folder={{ kind: "uncategorized" }}
            label="Uncategorized"
            count={counts.uncategorized}
            icon={Tag}
          />
        </div>

        <div className="space-y-0.5">
          <div className="flex items-center justify-between px-2 pb-1">
            <p className="text-[0.65rem] font-bold uppercase tracking-wider text-muted-foreground">
              Categories
            </p>
            <span className="text-[0.6rem] font-medium text-primary/80">Drop CSV</span>
          </div>
          {categories.map((cat) => (
            <SidebarNavRow
              key={cat.name}
              {...sharedRowProps}
              folder={{ kind: "category", name: cat.name }}
              label={cat.name}
              count={cat.count}
              icon={Folder}
              dropCategory={cat.name}
            />
          ))}
        </div>
      </div>

      {/* Pinned Resend Email Quota Widget */}
      <QuotaWidget
        quota={quota}
        resendConfigured={resendConfigured}
        onRefresh={onRefresh}
        refreshing={refreshing}
      />
    </aside>
  );
}
