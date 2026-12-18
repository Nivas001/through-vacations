"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import {
  AlertTriangle,
  CheckCircle2,
  ClipboardPaste,
  Download,
  FileSpreadsheet,
  FolderPlus,
  Mail,
  Upload,
  X,
} from "lucide-react";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import {
  BULK_EMAIL_CATEGORIES,
  matchBulkCategoryFromText,
  parseBulkEmails,
  SAMPLE_BULK_CSV,
  type ParsedBulkContact,
} from "@/lib/travel/bulk-email-parser";
import { cn } from "@/lib/utils";

type BulkEmailImporterProps = {
  /** "directory" saves contacts into D1; "composer" adds them to Custom Pick (and optionally saves to D1). */
  mode: "directory" | "composer";
  existingGroups: string[];
  initialGroupName?: string;
  initialFile?: File | null;
  onSavedToDirectory?: (summary: {
    added: number;
    updated: number;
    groupName: string;
    contacts: ParsedBulkContact[];
    composeNow?: boolean;
  }) => void;
  onAddToComposer?: (contacts: ParsedBulkContact[], savedToDirectory: boolean) => void;
  onClose?: () => void;
};

function filenameToGroupSuggestion(filename: string): string {
  return filename
    .replace(/\.(csv|tsv|txt)$/i, "")
    .replace(/[_-]+/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, 80);
}

export function BulkEmailImporter({
  mode,
  existingGroups,
  initialGroupName = "",
  initialFile = null,
  onSavedToDirectory,
  onAddToComposer,
  onClose,
}: BulkEmailImporterProps) {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [rawText, setRawText] = useState("");
  const [sourceType, setSourceType] = useState<"csv" | "bulk_paste">("bulk_paste");
  const [uploadedFilename, setUploadedFilename] = useState("");
  const [groupName, setGroupName] = useState(initialGroupName);
  const [customCategoryMode, setCustomCategoryMode] = useState(false);
  const [alsoSaveToDirectory, setAlsoSaveToDirectory] = useState(true);
  const [dragging, setDragging] = useState(false);
  const [excludedInPreview, setExcludedInPreview] = useState<string[]>([]);
  const [showInvalid, setShowInvalid] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const customExistingGroups = useMemo(() => {
    const presetLower = new Set(BULK_EMAIL_CATEGORIES.map((c) => c.toLowerCase()));
    return existingGroups.filter((g) => !presetLower.has(g.toLowerCase()));
  }, [existingGroups]);

  const isPresetOrExisting = useMemo(() => {
    if (!groupName) return true;
    const lower = groupName.toLowerCase();
    return (
      BULK_EMAIL_CATEGORIES.some((c) => c.toLowerCase() === lower) ||
      customExistingGroups.some((g) => g.toLowerCase() === lower)
    );
  }, [groupName, customExistingGroups]);

  const parsed = useMemo(() => parseBulkEmails(rawText, groupName), [rawText, groupName]);

  const excludedSet = useMemo(() => new Set(excludedInPreview), [excludedInPreview]);
  const selectedContacts = useMemo(
    () => parsed.valid.filter((c) => !excludedSet.has(c.email)),
    [parsed.valid, excludedSet],
  );

  const initialFileProcessedRef = useRef<File | null>(null);

  useEffect(() => {
    if (initialFile && initialFileProcessedRef.current !== initialFile) {
      initialFileProcessedRef.current = initialFile;
      handleFile(initialFile);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [initialFile]);

  function handleFile(file: File) {
    if (file.size > 4 * 1024 * 1024) {
      toast.error("File is too large (max 4 MB). Split large lists into smaller CSVs.");
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      const content = typeof reader.result === "string" ? reader.result : "";
      if (!content.trim()) {
        toast.error("The selected file is empty.");
        return;
      }
      setRawText(content);
      setSourceType("csv");
      setUploadedFilename(file.name);
      setExcludedInPreview([]);
      if (!groupName.trim()) {
        const matched = matchBulkCategoryFromText(file.name);
        if (matched) {
          setGroupName(matched);
          setCustomCategoryMode(false);
        } else {
          const suggestion = filenameToGroupSuggestion(file.name);
          if (suggestion) {
            setGroupName(suggestion);
            setCustomCategoryMode(true);
          }
        }
      }
      toast.success(`Loaded "${file.name}"`);
    };
    reader.onerror = () => {
      toast.error("Could not read the selected file.");
    };
    reader.readAsText(file);
  }

  function handleDownloadSample() {
    const blob = new Blob([SAMPLE_BULK_CSV], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "through-vacations-sample-email-list.csv";
    a.click();
    URL.revokeObjectURL(url);
  }

  function togglePreviewEmail(email: string) {
    setExcludedInPreview((prev) => (prev.includes(email) ? prev.filter((e) => e !== email) : [...prev, email]));
  }

  async function saveContactsToServer(contacts: ParsedBulkContact[]) {
    const res = await fetch("/api/broadcasts", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        action: "bulk_add_subscribers",
        contacts: contacts.map((c) => ({
          email: c.email,
          name: c.name,
          groupName: c.groupName || groupName.trim(),
        })),
        defaultGroupName: groupName.trim(),
        source: sourceType,
      }),
    });
    const json = (await res.json()) as {
      ok?: boolean;
      added?: number;
      updated?: number;
      total?: number;
      error?: string;
    };
    if (!res.ok) throw new Error(json.error || "Bulk import failed");
    return {
      added: json.added ?? 0,
      updated: json.updated ?? 0,
      total: json.total ?? contacts.length,
    };
  }

  async function handleSubmit(composeNow = false) {
    if (selectedContacts.length === 0) {
      toast.error("Paste emails or upload a CSV with at least 1 valid email address.");
      return;
    }
    if (selectedContacts.length > 2000) {
      toast.error("Maximum 2,000 contacts per import batch. Split your CSV into smaller batches.");
      return;
    }

    setSubmitting(true);
    try {
      if (mode === "directory") {
        const result = await saveContactsToServer(selectedContacts);
        toast.success(
          `Imported ${result.added} new contact${result.added === 1 ? "" : "s"}${result.updated > 0 ? ` (${result.updated} existing updated)` : ""}`,
        );
        onSavedToDirectory?.({
          added: result.added,
          updated: result.updated,
          groupName: groupName.trim(),
          contacts: selectedContacts,
          composeNow,
        });
        setRawText("");
        setUploadedFilename("");
        setExcludedInPreview([]);
      } else {
        let saved = false;
        if (alsoSaveToDirectory) {
          const result = await saveContactsToServer(selectedContacts);
          saved = true;
          toast.success(
            `Added ${selectedContacts.length} to recipients & saved to Directory (${result.added} new, ${result.updated} updated)`,
          );
        } else {
          toast.success(`Added ${selectedContacts.length} recipient${selectedContacts.length === 1 ? "" : "s"} to Custom Pick`);
        }
        onAddToComposer?.(selectedContacts, saved);
        setRawText("");
        setUploadedFilename("");
        setExcludedInPreview([]);
      }
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not import contacts.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="space-y-4 rounded-xl border border-primary/25 bg-card p-4 shadow-xs">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div className="space-y-0.5">
          <div className="flex items-center gap-2">
            <FileSpreadsheet className="size-4 text-primary" />
            <h3 className="text-sm font-bold">
              {mode === "directory" ? "Bulk Import Emails / Upload CSV" : "Bulk Add or Upload CSV Recipients"}
            </h3>
          </div>
          <p className="text-xs text-muted-foreground">
            Upload a <strong>.csv / .tsv / .txt</strong> exported from Google Drive, Google Sheets, or Excel — or paste
            emails directly below.
          </p>
        </div>
        <div className="flex items-center gap-1.5">
          <Button type="button" variant="outline" size="sm" className="h-7 text-[0.7rem]" onClick={handleDownloadSample}>
            <Download className="mr-1 size-3" /> Sample CSV
          </Button>
          {onClose && (
            <Button type="button" variant="ghost" size="sm" className="h-7 w-7 p-0" onClick={onClose} aria-label="Close importer">
              <X className="size-3.5" />
            </Button>
          )}
        </div>
      </div>

      {/* Drag-and-Drop CSV / TXT Upload Zone */}
      <div
        onDragOver={(e) => {
          e.preventDefault();
          setDragging(true);
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={(e) => {
          e.preventDefault();
          setDragging(false);
          const file = e.dataTransfer.files?.[0];
          if (file) handleFile(file);
        }}
        onClick={() => fileInputRef.current?.click()}
        role="button"
        tabIndex={0}
        onKeyDown={(e) => {
          if (e.key === "Enter" || e.key === " ") {
            e.preventDefault();
            fileInputRef.current?.click();
          }
        }}
        className={cn(
          "flex cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed px-4 py-5 text-center transition",
          dragging
            ? "border-primary bg-primary/10"
            : "border-muted-foreground/25 bg-muted/20 hover:border-primary/50 hover:bg-primary/[0.03]",
        )}
      >
        <input
          ref={fileInputRef}
          type="file"
          accept=".csv,.tsv,.txt,text/csv,text/plain,text/tab-separated-values"
          className="hidden"
          onChange={(e) => {
            const file = e.target.files?.[0];
            if (file) handleFile(file);
            e.target.value = "";
          }}
        />
        <Upload className="size-5 text-primary" />
        <p className="mt-1.5 text-xs font-semibold">
          {uploadedFilename ? (
            <>
              Loaded <span className="font-mono text-primary">{uploadedFilename}</span> — click to replace
            </>
          ) : (
            <>Drop a CSV / TXT file here, or click to browse</>
          )}
        </p>
        <p className="mt-0.5 text-[0.68rem] text-muted-foreground">
          In Google Drive / Google Sheets: File → Download → Comma Separated Values (.csv) · Auto-detects Email, Name &amp; Group columns
        </p>
      </div>

      {/* Bulk Paste Textarea */}
      <div className="space-y-1.5">
        <div className="flex items-center justify-between">
          <label className="flex items-center gap-1.5 text-xs font-bold">
            <ClipboardPaste className="size-3.5 text-muted-foreground" />
            Or Paste Emails / Google Sheets Rows Directly
          </label>
          {rawText && (
            <button
              type="button"
              onClick={() => {
                setRawText("");
                setUploadedFilename("");
                setExcludedInPreview([]);
              }}
              className="text-[0.68rem] font-medium text-muted-foreground hover:text-destructive"
            >
              Clear
            </button>
          )}
        </div>
        <Textarea
          rows={4}
          value={rawText}
          onChange={(e) => {
            setRawText(e.target.value);
            if (uploadedFilename) setUploadedFilename("");
            setSourceType("bulk_paste");
            setExcludedInPreview([]);
          }}
          placeholder={
            "Paste one per line, comma-separated, or directly copied from Google Sheets:\nAarav Sharma, aarav@example.com\nPriya Nair <priya@example.com>\nkarthik@example.com"
          }
          className="font-mono text-xs"
        />
      </div>

      {/* Category / List Tag Picker (14 Presets + Custom) */}
      <div className="space-y-2.5">
        <div className="grid gap-3 sm:grid-cols-2">
          <div className="space-y-1.5">
            <label className="flex items-center gap-1.5 text-xs font-bold">
              <FolderPlus className="size-3.5 text-muted-foreground" />
              Category / List
            </label>
            <select
              value={customCategoryMode || !isPresetOrExisting ? "__custom__" : groupName}
              onChange={(e) => {
                const val = e.target.value;
                if (val === "__custom__") {
                  setCustomCategoryMode(true);
                  if (isPresetOrExisting) setGroupName("");
                } else {
                  setCustomCategoryMode(false);
                  setGroupName(val);
                }
              }}
              className="flex h-9 w-full rounded-lg border bg-background px-3 text-xs font-medium"
            >
              <option value="">General Newsletter (No category)</option>
              <optgroup label="Business &amp; Institutional Categories">
                {BULK_EMAIL_CATEGORIES.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </optgroup>
              {customExistingGroups.length > 0 && (
                <optgroup label="Custom Lists">
                  {customExistingGroups.map((g) => (
                    <option key={g} value={g}>
                      {g}
                    </option>
                  ))}
                </optgroup>
              )}
              <option value="__custom__">+ Custom category name…</option>
            </select>
            {(customCategoryMode || !isPresetOrExisting) && (
              <Input
                value={groupName}
                onChange={(e) => setGroupName(e.target.value)}
                placeholder="Enter custom list name…"
                className="h-9 text-xs"
                maxLength={80}
              />
            )}
          </div>

          {mode === "composer" && (
            <div className="flex items-end pb-1">
              <label className="flex cursor-pointer items-center gap-2 rounded-lg border bg-muted/20 px-3 py-2 text-xs font-medium">
                <input
                  type="checkbox"
                  checked={alsoSaveToDirectory}
                  onChange={(e) => setAlsoSaveToDirectory(e.target.checked)}
                  className="size-3.5 rounded border-input accent-primary"
                />
                Also save these contacts to Audience Directory
              </label>
            </div>
          )}
        </div>

        {/* 1-Click Preset Category Pills */}
        <div className="flex flex-wrap gap-1">
          {BULK_EMAIL_CATEGORIES.map((cat) => {
            const active = groupName.toLowerCase() === cat.toLowerCase();
            return (
              <button
                key={cat}
                type="button"
                onClick={() => {
                  setCustomCategoryMode(false);
                  setGroupName(active ? "" : cat);
                }}
                className={cn(
                  "rounded-md border px-2 py-0.5 text-[0.66rem] font-medium transition",
                  active
                    ? "border-primary bg-primary text-primary-foreground"
                    : "bg-muted/40 text-muted-foreground hover:border-primary/40 hover:text-foreground",
                )}
              >
                {cat}
              </button>
            );
          })}
        </div>
      </div>

      {/* Live Parse Summary & Selectable Preview */}
      {rawText.trim().length > 0 && (
        <div className="space-y-2.5 rounded-xl border bg-muted/20 p-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-1.5">
              <Badge
                variant="outline"
                className="gap-1 border-emerald-500/40 bg-emerald-500/10 font-mono text-[0.68rem] text-emerald-700 dark:text-emerald-300"
              >
                <CheckCircle2 className="size-3" /> {selectedContacts.length} selected / {parsed.valid.length} valid
              </Badge>
              {parsed.duplicates.length > 0 && (
                <Badge variant="secondary" className="font-mono text-[0.68rem]">
                  {parsed.duplicates.length} duplicate{parsed.duplicates.length === 1 ? "" : "s"} merged
                </Badge>
              )}
              {parsed.invalid.length > 0 && (
                <button type="button" onClick={() => setShowInvalid((v) => !v)}>
                  <Badge
                    variant="outline"
                    className="gap-1 border-amber-500/40 bg-amber-500/10 font-mono text-[0.68rem] text-amber-700 dark:text-amber-300"
                  >
                    <AlertTriangle className="size-3" /> {parsed.invalid.length} invalid skipped
                  </Badge>
                </button>
              )}
              <Badge variant="outline" className="font-mono text-[0.64rem] uppercase">
                {parsed.format}
              </Badge>
            </div>
            {parsed.valid.length > 0 && (
              <div className="flex items-center gap-1.5 text-[0.68rem]">
                <button
                  type="button"
                  onClick={() => setExcludedInPreview([])}
                  className="font-semibold text-primary hover:underline"
                >
                  Select all
                </button>
                <span className="text-muted-foreground">·</span>
                <button
                  type="button"
                  onClick={() => setExcludedInPreview(parsed.valid.map((c) => c.email))}
                  className="font-semibold text-muted-foreground hover:text-foreground hover:underline"
                >
                  Uncheck all
                </button>
              </div>
            )}
          </div>

          {showInvalid && parsed.invalid.length > 0 && (
            <div className="rounded-lg border border-amber-400/40 bg-amber-50/70 p-2.5 text-[0.7rem] text-amber-950 dark:bg-amber-950/30 dark:text-amber-100">
              <p className="font-semibold">Skipped invalid rows (first 15):</p>
              <p className="mt-1 font-mono break-all opacity-90">{parsed.invalid.slice(0, 15).join(" · ")}</p>
            </div>
          )}

          {parsed.valid.length > 0 && (
            <div className="max-h-44 divide-y overflow-y-auto rounded-lg border bg-background">
              {parsed.valid.slice(0, 60).map((c) => {
                const checked = !excludedSet.has(c.email);
                return (
                  <label
                    key={c.email}
                    className="flex cursor-pointer items-center justify-between gap-2 px-3 py-1.5 text-xs hover:bg-muted/30"
                  >
                    <div className="flex min-w-0 items-center gap-2">
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={() => togglePreviewEmail(c.email)}
                        className="size-3.5 rounded border-input accent-primary"
                      />
                      <span className="truncate font-mono">{c.email}</span>
                      {c.name && <span className="truncate text-muted-foreground">({c.name})</span>}
                    </div>
                    {(c.groupName || groupName.trim()) && (
                      <Badge variant="outline" className="shrink-0 text-[0.62rem]">
                        {c.groupName || groupName.trim()}
                      </Badge>
                    )}
                  </label>
                );
              })}
              {parsed.valid.length > 60 && (
                <div className="px-3 py-1.5 text-center text-[0.68rem] text-muted-foreground">
                  …and {parsed.valid.length - 60} more valid contacts
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {/* Action Buttons */}
      <div className="flex flex-wrap items-center justify-end gap-2">
        {onClose && (
          <Button type="button" variant="ghost" size="sm" onClick={onClose}>
            Cancel
          </Button>
        )}
        {mode === "directory" ? (
          <>
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={submitting || selectedContacts.length === 0}
              onClick={() => void handleSubmit(false)}
            >
              <Upload className="mr-1.5 size-3.5" />
              {submitting ? "Importing…" : `Import ${selectedContacts.length} to Directory`}
            </Button>
            <Button
              type="button"
              size="sm"
              disabled={submitting || selectedContacts.length === 0}
              onClick={() => void handleSubmit(true)}
            >
              <Mail className="mr-1.5 size-3.5" />
              {submitting ? "Importing…" : `Import & Email (${selectedContacts.length})`}
            </Button>
          </>
        ) : (
          <Button
            type="button"
            size="sm"
            disabled={submitting || selectedContacts.length === 0}
            onClick={() => void handleSubmit(false)}
          >
            <CheckCircle2 className="mr-1.5 size-3.5" />
            {submitting
              ? "Adding…"
              : `Add ${selectedContacts.length} Recipient${selectedContacts.length === 1 ? "" : "s"}`}
          </Button>
        )}
      </div>
    </div>
  );
}
