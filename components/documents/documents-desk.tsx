"use client";

import { useEffect, useState } from "react";
import { Copy, Loader2, Plus, Search, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { Input } from "@/components/ui/input";
import { KIND_INFO, type DocumentKind } from "@/lib/documents/kinds";
import type { DocumentSummary, SavedDocument } from "@/lib/documents/store";
import type { Forms } from "@/lib/documents/rules";
import { STATUSES, type DocumentSettings } from "@/lib/documents/tour";
import { formatDay, formatDayTime } from "@/lib/travel/dates";
import { AskDialog, FOCUS, Notice, SELECT, type Question } from "../travel/booking/parts";
import { PageTabs } from "../travel/desk-nav";
import { Land, RiseTitle } from "../travel/corbel/primitives";
import { useCan } from "../travel/team/access";
import { documentsApi, reasonOf } from "./api";
import { DocumentEditor, draftOf, hasUnsavedDraft, keptDraft, newDraft, type DocumentForm, type Draft } from "./editor";

type Page = { documents: DocumentSummary[]; hasMore: boolean };

type DeskProps<K extends DocumentKind> = { form: DocumentForm<K>; title: string; about: string; placeholder: string; monthLabel: string; onOpenSettings: () => void };

/** A list of one kind of document, and its form when one is open. */
export function DocumentsDesk<K extends DocumentKind>(props: DeskProps<K>) {
  const { form } = props;
  const [draft, setDraft] = useState<Draft<K> | null>(() => keptDraft(form.kind));
  const [settings, setSettings] = useState<DocumentSettings | null>(null);
  const [problem, setProblem] = useState("");
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    documentsApi<{ settings: DocumentSettings }>("settings", { signal: controller.signal })
      .then((r) => { setSettings(r.settings); setProblem(""); })
      .catch((cause: unknown) => { if (!controller.signal.aborted) setProblem(reasonOf(cause)); });
    return () => controller.abort();
  }, [attempt]);

  // A booking links straight to its quotation or voucher. Unsaved work that is already open here stays open.
  const { kind } = form;
  useEffect(() => {
    const id = new URLSearchParams(window.location.search).get("open");
    if (!id) return;
    window.history.replaceState(null, "", window.location.pathname);
    if (hasUnsavedDraft(kind)) {
      toast.info("This one is not saved yet. Save or close it, then open the other from the list.");
      return;
    }
    documentsApi<SavedDocument<K>>(`${KIND_INFO[kind].resource}?id=${encodeURIComponent(id)}`).then(
      (doc) => setDraft((now) => now ?? draftOf(doc)),
      (cause: unknown) => { toast.error(reasonOf(cause)); },
    );
  }, [kind]);

  if (problem) {
    return (
      <Notice tone="bad" className="flex flex-wrap items-center justify-between gap-2">
        <span role="alert">{problem}</span>
        <button type="button" className="cb-btn cb-btn-sm" onClick={() => setAttempt((n) => n + 1)}>Try again</button>
      </Notice>
    );
  }
  if (!settings) return <p role="status" className="flex items-center gap-2 text-sm text-[var(--cb-muted)]"><Loader2 className="size-4 animate-spin" /> Loading…</p>;
  if (draft) return <DocumentEditor key={draft.id} form={form} start={draft} settings={settings} onClose={() => setDraft(null)} />;
  return <DocumentsList {...props} settings={settings} onOpen={setDraft} />;
}

function DocumentsList<K extends DocumentKind>({ form, title, about, placeholder, monthLabel, settings, onOpen, onOpenSettings }: DeskProps<K> & { settings: DocumentSettings; onOpen: (draft: Draft<K>) => void }) {
  const { noun, resource } = KIND_INFO[form.kind];
  const can = useCan();
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("");
  const [month, setMonth] = useState("");
  const [page, setPage] = useState<Page | null>(null);
  const [problem, setProblem] = useState("");
  const [version, setVersion] = useState(0);
  const [busy, setBusy] = useState("");
  const [question, setQuestion] = useState<Question | null>(null);
  const query = (offset: number) => `${resource}?${new URLSearchParams({ q: search, status, month, offset: String(offset) })}`;
  const first = query(0);

  useEffect(() => {
    const controller = new AbortController();
    const timer = setTimeout(() => {
      documentsApi<Page>(first, { signal: controller.signal })
        .then((next) => { setPage(next); setProblem(""); })
        .catch((cause: unknown) => { if (!controller.signal.aborted) setProblem(reasonOf(cause)); });
    }, search ? 250 : 0);
    return () => { clearTimeout(timer); controller.abort(); };
  }, [first, search, version]);

  async function run(label: string, action: () => Promise<void>) {
    setBusy(label);
    try {
      await action();
    } catch (cause) {
      toast.error(reasonOf(cause));
    } finally {
      setBusy("");
    }
  }
  const read = (item: DocumentSummary) => documentsApi<SavedDocument<K>>(`${resource}?id=${encodeURIComponent(item.id)}`);

  const remove = (item: DocumentSummary) => setQuestion({
    title: `Delete this ${noun}?`,
    text: `${[item.thvId, item.guest || item.title || item.destination].filter(Boolean).join(", ")} and the record of what was sent will be removed. This can't be undone.`,
    confirm: "Delete",
    run: () => run(item.id, async () => {
      await documentsApi(`${resource}?id=${encodeURIComponent(item.id)}`, { method: "DELETE" });
      setVersion((n) => n + 1);
      toast.success(`${noun[0].toUpperCase()}${noun.slice(1)} deleted.`);
    }),
  });

  const showMore = () => run("more", async () => {
    const next = await documentsApi<Page>(query(page!.documents.length));
    const known = new Set(page!.documents.map((d) => d.id));
    setPage({ hasMore: next.hasMore, documents: [...page!.documents, ...next.documents.filter((d) => !known.has(d.id))] });
  });

  const filtered = Boolean(search || status || month);
  return (
    <div className="space-y-6">
      <PageTabs />
      <RiseTitle
        title={title} subtitle={about}
        actions={<button type="button" onClick={() => onOpen(newDraft(form, settings))} className="cb-btn cb-btn-ink"><Plus className="size-4" /> New {noun}</button>}
      />
      <AskDialog question={question} onClose={() => setQuestion(null)} />
      {noun === "quotation" && can("settings") && !settings.terms.some((t) => /cancel/i.test(t.heading + t.lines.join(" "))) && (
        <Notice tone="warn" className="flex flex-wrap items-center justify-between gap-2">
          <span>Add your cancellation policy, bank details and usual notes once, and every new quotation will include them.</span>
          <button type="button" onClick={onOpenSettings} className="cb-btn cb-btn-sm">Open document settings</button>
        </Notice>
      )}
      <Land delay={0.04}>
        <section aria-label={`Saved ${noun}s`} className="cb-pane space-y-4 p-4 sm:p-6">
          <div className="grid gap-3 sm:grid-cols-[minmax(0,1fr)_11rem_11rem]">
            <div className="relative">
              <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-[var(--cb-muted)]" />
              <Input value={search} onChange={(e) => setSearch(e.target.value)} aria-label={`Search ${noun}s`} placeholder={placeholder} className="h-10 pl-9 text-sm" />
            </div>
            <select aria-label="Status" value={status} onChange={(e) => setStatus(e.target.value)} className={`${SELECT} ${FOCUS} !mt-0`}>
              <option value="">Any status</option>
              {Object.entries(STATUSES).map(([id, label]) => <option key={id} value={id}>{label}</option>)}
            </select>
            <Input type="month" aria-label={monthLabel} title={monthLabel} value={month} onChange={(e) => setMonth(e.target.value)} className="h-10 text-sm" />
          </div>
          {problem && (
            <Notice tone="bad" className="flex flex-wrap items-center justify-between gap-2">
              <span role="alert">{problem}</span>
              <button type="button" className="cb-btn cb-btn-sm" onClick={() => setVersion((n) => n + 1)}>Try again</button>
            </Notice>
          )}
          {!page && !problem && <p role="status" className="flex items-center gap-2 text-sm text-[var(--cb-muted)]"><Loader2 className="size-4 animate-spin" /> Loading {noun}s…</p>}
          {page?.documents.length === 0 && <p className="text-sm text-[var(--cb-muted)]">{filtered ? "Nothing matches. Try a different search, status or month." : `No ${noun}s yet. Press New ${noun} to make the first one.`}</p>}
          {page && page.documents.length > 0 && (
            <ul className="divide-y divide-[var(--cb-line)]">
              {page.documents.map((item) => {
                const name = item.guest || item.title || item.destination;
                return (
                  <li key={item.id} className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 py-3.5">
                    <div className="min-w-0 flex-1 basis-64">
                      <p className="text-sm font-bold break-words">{name} <span className="ml-1 rounded-full bg-[var(--cb-well)] px-2 py-0.5 text-xs font-medium whitespace-nowrap">{STATUSES[item.status]}</span></p>
                      <p className="text-[13px] break-words text-[var(--cb-muted)]">{[item.thvId || "No THV ID yet", noun !== "quotation" && item.number, item.title !== name && item.title, item.destination !== name && item.destination, item.startDate && formatDay(item.startDate)].filter(Boolean).join(" · ")}</p>
                      <p className="text-[13px] text-[var(--cb-muted)]">{item.price && <span className="font-bold text-[var(--cb-text)]">{item.price} · </span>}Saved {formatDayTime(item.savedAt)}</p>
                    </div>
                    <div className="flex flex-wrap gap-2">
                      <button type="button" disabled={Boolean(busy)} aria-label={`Open ${name}`} onClick={() => void run(item.id, async () => onOpen(draftOf(await read(item))))} className="cb-btn cb-btn-ink cb-btn-sm">Open</button>
                      <button type="button" disabled={Boolean(busy)} aria-label={`Use ${name} for another customer`} onClick={() => void run(item.id, async () => { { const { details, costs, costsHidden } = await read(item); onOpen({ ...newDraft(form, settings, form.reuse({ details, costs } as Forms[K], settings)), copyOf: costsHidden ? item.id : undefined }); } toast.success("Copied. Add the new customer and dates."); })} className="cb-btn cb-btn-sm"><Copy className="size-3.5" /> Use for another customer</button>
                      {can("delete") && <button type="button" disabled={Boolean(busy)} aria-label={`Delete ${name}`} onClick={() => remove(item)} className="cb-btn cb-btn-sm"><Trash2 className="size-3.5" /></button>}
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
          {page?.hasMore && <button type="button" disabled={Boolean(busy)} onClick={() => void showMore()} className="cb-btn cb-btn-sm">{busy === "more" ? "Loading…" : "Show more"}</button>}
        </section>
      </Land>
    </div>
  );
}
