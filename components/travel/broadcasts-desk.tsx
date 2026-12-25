"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { PenLine } from "lucide-react";
import { toast } from "sonner";
import { PageSkeleton } from "@/components/ui/loading-skeletons";
import { BULK_EMAIL_CATEGORIES } from "@/lib/travel/bulk-email-parser";
import { postEmail } from "./broadcasts/api";
import { ContactsView } from "./broadcasts/contacts-view";
import { blankDraft, draftFromCampaign, mergePeople, type EmailDraft } from "./broadcasts/draft";
import { EmailEditor } from "./broadcasts/email-editor";
import { EmailList, type EmailFilter } from "./broadcasts/email-list";
import type { ListCount } from "./broadcasts/people-step";
import type { BroadcastCampaign, BroadcastMeta } from "./broadcasts/types";
import { clearUnsaved, readUnsaved } from "./broadcasts/unsaved";
import { RiseTitle, Segmented } from "./corbel/primitives";

type Editing = { key: number; draft: EmailDraft; step: number; restored: boolean };

/** Email campaigns: every email and every contact, and one email at a time written in three steps. */
export function BroadcastsDesk() {
  const [meta, setMeta] = useState<BroadcastMeta | null>(null);
  const [error, setError] = useState("");
  const [version, setVersion] = useState(0);
  const [view, setView] = useState<"emails" | "contacts">("emails");
  const [filter, setFilter] = useState<EmailFilter>("all");
  const [editing, setEditing] = useState<Editing | null>(null);
  const reload = useCallback(() => setVersion((v) => v + 1), []);

  useEffect(() => {
    const controller = new AbortController();
    fetch("/api/broadcasts", { cache: "no-store", signal: controller.signal })
      .then(async (res) => {
        const json = (await res.json()) as BroadcastMeta & { error?: string };
        if (!res.ok) throw new Error(json.error || "Your emails could not be loaded.");
        setMeta(json);
        setError("");
      })
      .catch((cause) => { if (!controller.signal.aborted) setError(cause instanceof Error ? cause.message : "Your emails could not be loaded."); });
    return () => controller.abort();
  }, [version]);

  /** The ready-made lists plus any the team made, each with how many people are in it. */
  const lists = useMemo<ListCount[]>(() => {
    const found = new Map(BULK_EMAIL_CATEGORIES.map((name) => [name.toLowerCase(), { name: name as string, count: 0 }]));
    for (const { groupName } of meta?.audiences.subscribers.recipients ?? []) {
      const name = (groupName || "").trim();
      if (!name) continue;
      const list = found.get(name.toLowerCase()) ?? { name, count: 0 };
      list.count += 1;
      found.set(name.toLowerCase(), list);
    }
    return [...found.values()];
  }, [meta]);

  if (!meta) {
    if (!error) return <PageSkeleton variant="dashboard" contained />;
    return <div role="alert" className="cb-pane p-6 text-sm"><p>{error}</p><button type="button" onClick={reload} className="cb-btn cb-btn-sm mt-3">Try again</button></div>;
  }

  const write = (draft: EmailDraft, step = 0, restored = false) => {
    setEditing({ key: Date.now(), draft, step, restored });
    window.scrollTo({ top: 0 });
  };
  const open = (campaign: BroadcastCampaign, copy: boolean) => write(draftFromCampaign(campaign, copy), 1);

  async function act(action: "cancel" | "delete", campaign: BroadcastCampaign) {
    try {
      await postEmail(JSON.stringify({ action, id: campaign.id }));
      toast.success(action === "cancel" ? "This email will not be sent" : "Email deleted");
      reload();
    } catch (cause) {
      toast.error(cause instanceof Error ? cause.message : "That did not work. Please try again.");
    }
  }

  if (editing) {
    return (
      <EmailEditor
        key={editing.key}
        initial={editing.draft}
        startStep={editing.step}
        restored={editing.restored}
        meta={meta}
        lists={lists}
        onClose={() => setEditing(null)}
        onSaved={(show) => {
          reload();
          if (!show) return;
          setView("emails");
          setFilter(show);
          setEditing(null);
        }}
      />
    );
  }

  const unsaved = readUnsaved();
  return (
    <section className="space-y-6">
      <RiseTitle
        title="Email campaigns"
        subtitle={meta.resendConfigured ? `You can send ${meta.quota.dailyRemaining} more emails today and ${meta.quota.monthlyRemaining.toLocaleString("en-IN")} this month.` : "Email sending is not set up here. You can still write drafts."}
        actions={<button type="button" onClick={() => write(blankDraft())} className="cb-btn cb-btn-ink"><PenLine className="size-4" /> Write an email</button>}
      />
      {unsaved && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-[var(--cb-warn-soft)] p-4">
          <p className="text-sm"><span className="font-semibold">You have an email that isn’t saved</span><span className="block text-[13px]">{unsaved.draft.subject || "No subject yet"}</span></p>
          <span className="flex gap-2">
            <button type="button" onClick={() => { clearUnsaved(); reload(); }} className="cb-btn cb-btn-sm">Discard</button>
            <button type="button" onClick={() => write(unsaved.draft, unsaved.step, true)} className="cb-btn cb-btn-ink cb-btn-sm">Continue writing</button>
          </span>
        </div>
      )}
      <Segmented layoutId="cb-email-view" size="md" value={view} onChange={setView} items={[{ id: "emails", label: "Emails" }, { id: "contacts", label: `Contacts (${meta.audiences.subscribers.count})` }]} />
      {view === "emails" ? (
        <EmailList campaigns={meta.campaigns} filter={filter} onFilter={setFilter} onOpen={open} onAction={act} onNew={() => write(blankDraft())} />
      ) : (
        <ContactsView
          contacts={meta.audiences.subscribers.recipients}
          lists={lists}
          reload={reload}
          onEmailList={(names) => write({ ...blankDraft(), lists: names })}
          onEmailPeople={(chosen) => write({ ...blankDraft(), audienceKind: "custom", chosen: mergePeople([], chosen) })}
        />
      )}
    </section>
  );
}
