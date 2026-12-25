"use client";

import { useEffect, useEffectEvent, useImperativeHandle, useMemo, useRef, useState, type KeyboardEvent, type Ref } from "react";
import { ArrowLeft, Check, ChevronLeft, ChevronRight, Copy, Mail, MessageCircle, Phone } from "lucide-react";
import { toast } from "sonner";
import { ListSkeleton } from "@/components/ui/loading-skeletons";
import { Sheet, SheetContent, SheetDescription, SheetTitle } from "@/components/ui/sheet";
import { Textarea } from "@/components/ui/textarea";
import { mailProblem } from "@/lib/creators/admin";
import { CREATOR_STATUSES, type CreatorApplicationStatus, type CreatorBatch, type CreatorNotificationLogRecord } from "@/lib/creators/types";
import { formatIndianPhoneDisplay } from "@/lib/phone";
import { formatINR } from "@/lib/site";
import { formatDay } from "@/lib/travel/dates";
import { cn } from "@/lib/utils";
import { AskDialog, Field, FOCUS, Notice, Pane, type Question } from "../booking/parts";
import { keepUnsavedWork, readUnsavedWork } from "../unsaved";
import { creatorsApi, reasonFor } from "./api";
import { AnswersPane, EarlierPane, followers, WorkPane } from "./application-panes";
import {
  contentDraft, contentPayload, contentProblem, feeSummary, MESSAGE_NAMES, registrationDraft, registrationPayload, registrationProblem, same, STATUS_NAMES,
  type ContentDraft, type CreatorDetail, type CreatorEdits, type RegistrationDraft,
} from "./draft";
import { HistoryPane, LogPane, SendPane, type MessageKey } from "./messages-panes";
import { ContentPane, RegistrationPane } from "./trip-panes";

type Part = "message" | "note" | "registration" | "content";
type Saved = CreatorDetail & { notificationResult?: { ok: boolean; error?: string } | null };
/** Asks about unsaved changes, then does `then`. */
type Handle = { leave: (then: () => void) => void };
const PART_NAMES: Record<Part, string> = { message: "the message to the applicant", note: "the team note", registration: "the trip and fee", content: "the content details" };
const TABS = [["review", "Application"], ["trip", "Trip and content"], ["messages", "Messages"]] as const;
type TabId = (typeof TABS)[number][0];
const CHECK = "mt-3 flex cursor-pointer items-start gap-2.5 font-medium";
const BOX = "mt-0.5 size-4 shrink-0 accent-[var(--cb-text)]";

export function CreatorSheet({ id, previous, next, batches, onOpen, onChanged, onClose }: {
  id: string | null;
  /** The applicants before and after this one in the list. */
  previous?: string;
  next?: string;
  batches: CreatorBatch[];
  onOpen: (id: string) => void;
  onChanged: () => void;
  onClose: () => void;
}) {
  const details = useRef<Handle>(null);
  const leave = (then: () => void) => (details.current ? details.current.leave(then) : then());
  const go = (to?: string) => to && leave(() => onOpen(to));
  return (
    <Sheet open={Boolean(id)} onOpenChange={(open) => { if (!open) leave(onClose); }}>
      <SheetContent side="top" showCloseButton={false} className="h-dvh w-full gap-0 overflow-hidden bg-[var(--cb-bg)] p-0 text-[var(--cb-text)] data-[side=top]:h-dvh">
        <div className="flex shrink-0 items-center gap-2 border-b border-[var(--cb-line)] bg-[var(--cb-float)] px-3 py-2.5 sm:px-6">
          <button type="button" onClick={() => leave(onClose)} className="cb-btn"><ArrowLeft className="size-4" /> Close</button>
          <span className="ml-auto flex gap-2">
            <button type="button" onClick={() => go(previous)} disabled={!previous} className="cb-btn disabled:opacity-40"><ChevronLeft className="size-4" /> <span className="max-sm:sr-only">Previous</span></button>
            <button type="button" onClick={() => go(next)} disabled={!next} className="cb-btn disabled:opacity-40"><span className="max-sm:sr-only">Next</span> <ChevronRight className="size-4" /></button>
          </span>
        </div>
        {id && <CreatorLoader key={id} ref={details} id={id} batches={batches} onOpen={(to) => go(to)} onChanged={onChanged} />}
      </SheetContent>
    </Sheet>
  );
}

function CreatorLoader({ ref, id, batches, onOpen, onChanged }: { ref: Ref<Handle>; id: string; batches: CreatorBatch[]; onOpen: (id: string) => void; onChanged: () => void }) {
  const [detail, setDetail] = useState<CreatorDetail | null>(null);
  const [error, setError] = useState("");
  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    const controller = new AbortController();
    creatorsApi<CreatorDetail>(`/${id}`, undefined, controller.signal)
      .then((data) => { setDetail(data); setError(""); })
      .catch(() => { if (!controller.signal.aborted) setError("This application could not be loaded. Check your internet connection and try again."); });
    return () => controller.abort();
  }, [id, attempt]);
  if (detail) return <CreatorDetails ref={ref} detail={detail} batches={batches} onOpen={onOpen} onDetail={(next) => { setDetail(next); onChanged(); }} />;
  return (
    <div className="mx-auto w-full max-w-[1180px] p-4 sm:p-6">
      <SheetTitle className="sr-only">Creator application</SheetTitle>
      {error ? <div role="alert"><Notice tone="bad">{error} <button type="button" onClick={() => { setError(""); setAttempt((n) => n + 1); }} className="font-semibold underline">Try again</button></Notice></div> : <ListSkeleton label="Loading the application…" />}
    </div>
  );
}

function CreatorDetails({ ref, detail, batches, onOpen, onDetail }: { ref: Ref<Handle>; detail: CreatorDetail; batches: CreatorBatch[]; onOpen: (id: string) => void; onDetail: (next: CreatorDetail) => void }) {
  const { application: app } = detail;
  const storage = `tv-creator-unsaved:${app.id}`;
  const [edits, setEdits] = useState<CreatorEdits>(() => readUnsavedWork<CreatorEdits>(storage));
  const [restored, setRestored] = useState(() => Object.keys(edits).length > 0);
  const [tab, setTab] = useState<TabId>(() => (edits.registration || edits.content ? "trip" : "review"));
  const [saving, setSaving] = useState("");
  const [question, setQuestion] = useState<Question | null>(null);
  const messageBox = useRef<HTMLTextAreaElement>(null);
  const tickBox = useRef<HTMLInputElement>(null);
  const busy = saving !== "";

  const savedRegistration = useMemo(() => registrationDraft(detail), [detail]);
  const savedContent = useMemo(() => contentDraft(detail), [detail]);
  const registration = edits.registration ?? savedRegistration;
  const content = edits.content ?? savedContent;
  const changed: Record<Part, boolean> = {
    message: edits.message !== undefined && edits.message.trim() !== app.publicMessage.trim(),
    note: edits.note !== undefined && edits.note.trim() !== app.internalNotes.trim(),
    registration: !same(registration, savedRegistration),
    content: !same(content, savedContent),
  };
  const parts = (Object.keys(changed) as Part[]).filter((part) => changed[part]);
  const anyChange = parts.length > 0;
  const edit = (patch: CreatorEdits) => setEdits((now) => ({ ...now, ...patch }));
  const editRegistration = (patch: Partial<RegistrationDraft>) => setEdits((now) => ({ ...now, registration: { ...(now.registration ?? savedRegistration), ...patch } }));
  const editContent = (patch: Partial<ContentDraft>) => setEdits((now) => ({ ...now, content: { ...(now.content ?? savedContent), ...patch } }));

  const keep = useEffectEvent(() => keepUnsavedWork(storage, anyChange ? edits : null));
  useEffect(() => { keep(); }, [edits, detail]);
  useEffect(() => {
    if (!anyChange) return;
    const warn = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [anyChange]);

  /** Runs one action at a time and says what went wrong; `true` means it worked. */
  async function run(name: string, work: () => Promise<void>): Promise<boolean> {
    if (busy) return false;
    setSaving(name);
    try {
      await work();
      return true;
    } catch (cause) {
      toast.error(reasonFor(cause));
      return false;
    } finally {
      setSaving("");
    }
  }

  const patch = (body: object) => creatorsApi<Saved>(`/${app.id}`, { method: "PATCH", body });
  const done = (which: Part[]) => {
    setEdits((now) => {
      const left = { ...now };
      for (const part of which) delete left[part];
      return left;
    });
    setRestored(false);
  };

  async function save(which: Part[], extra: { voucher?: boolean; certificate?: boolean; status?: CreatorApplicationStatus } = {}, said = "Saved"): Promise<boolean> {
    const problem = (which.includes("registration") && registrationProblem(registration)) || (which.includes("content") && contentProblem(content));
    if (problem) {
      setTab("trip");
      toast.error(problem);
      return false;
    }
    return run(which[0], async () => {
      onDetail(await patch({
        ...(extra.status ? { status: extra.status } : {}),
        ...(which.includes("message") ? { publicMessage: (edits.message ?? app.publicMessage).trim() } : {}),
        ...(which.includes("note") ? { internalNotes: (edits.note ?? app.internalNotes).trim() } : {}),
        ...(which.includes("registration") ? { registration: { ...registrationPayload(registration), generateVoucher: extra.voucher } } : {}),
        ...(which.includes("content") ? { deliverables: { ...contentPayload(content), issueCertificate: extra.certificate } } : {}),
      }));
      done(which);
      toast.success(said);
    });
  }

  function askStatus(next: CreatorApplicationStatus) {
    if (next === app.status) return;
    setQuestion({
      title: `Change to ${STATUS_NAMES[next]}?`,
      text: (
        <>
          <p>{app.fullName} sees the new status on their tracking page.</p>
          <Field label="Message to them" optional className="mt-3 text-[var(--cb-text)]">
            <Textarea ref={messageBox} rows={3} maxLength={1000} defaultValue={edits.message ?? app.publicMessage} className="mt-1 text-sm font-normal" />
          </Field>
          <p className="mt-1 text-[13px]">Shown on the tracking page and in the email. Change it if it is about an earlier step.</p>
          <label className={CHECK}><input ref={tickBox} type="checkbox" defaultChecked className={BOX} /> Email them now at {app.emailRaw}</label>
        </>
      ),
      confirm: "Change status",
      run: () => {
        const publicMessage = messageBox.current?.value.trim() ?? app.publicMessage;
        const notifyApplicant = tickBox.current?.checked ?? false;
        return run(next, async () => {
          const { notificationResult: sent, ...detailNow } = await patch({ status: next, publicMessage, notifyApplicant });
          onDetail(detailNow);
          done(["message"]);
          if (sent && !sent.ok) toast.warning(`Status changed to ${STATUS_NAMES[next]}, but they were not emailed. ${mailProblem(sent.error)}`);
          else toast.success(`Status changed to ${STATUS_NAMES[next]}${sent ? " and emailed" : ""}`);
        });
      },
    });
  }

  /** Issues a voucher or certificate, which cannot be taken back, and offers the status that goes with it. */
  function askIssue(kind: "voucher" | "certificate") {
    const voucher = kind === "voucher";
    const status: CreatorApplicationStatus = voucher ? "registration_confirmed" : "completed";
    const problem = voucher ? registrationProblem(registration) : contentProblem(content);
    if (problem) return void toast.error(problem);
    const { left } = feeSummary(registration);
    const warning = voucher
      ? [!registration.dates.trim() && "No travel dates are filled in, so it shows their preferred month.", left > 0 && `${formatINR(left)} is still to pay, and the voucher says so.`]
      : [content.approval !== "approved" && "Their content is not marked as approved yet."];
    setQuestion({
      title: voucher ? "Issue the voucher?" : "Issue the certificate?",
      text: (
        <>
          <p>It gets a number and stays issued. What you filled in here is saved too. No email is sent.</p>
          {warning.filter(Boolean).map((w) => <p key={String(w)} className="mt-2 font-medium text-[var(--cb-warn)]">{w}</p>)}
          {app.status !== status && <label className={CHECK}><input ref={tickBox} type="checkbox" defaultChecked className={BOX} /> Also change their status to {STATUS_NAMES[status]}</label>}
        </>
      ),
      confirm: voucher ? "Issue voucher" : "Issue certificate",
      run: () => save([voucher ? "registration" : "content"], { [kind]: true, status: app.status !== status && tickBox.current?.checked ? status : undefined }, voucher ? "Voucher issued" : "Certificate issued"),
    });
  }

  const refresh = async () => onDetail(await creatorsApi<CreatorDetail>(`/${app.id}`));

  function askEmail(templateKey: string, retry?: CreatorNotificationLogRecord) {
    const premature = templateKey === "selected" && !["selected", "registration_pending", "registration_confirmed", "completed"].includes(app.status);
    setQuestion({
      title: `Email “${MESSAGE_NAMES[templateKey] ?? "this message"}”?`,
      text: <><p>It goes to {retry?.recipient ?? app.emailRaw} now.</p>{premature && <p className="mt-2 font-medium text-[var(--cb-warn)]">Their status is still {STATUS_NAMES[app.status]}. Change the status instead, and they are emailed with it.</p>}</>,
      confirm: "Send it",
      run: () => run("send", async () => {
        try {
          await creatorsApi(`/${app.id}/notify`, { method: "POST", body: { channel: "email", templateKey, retryLogId: retry?.id } });
          toast.success("Email sent");
        } catch (cause) {
          toast.error(`The email was not sent. ${mailProblem(cause instanceof Error ? cause.message : "")}`);
        }
        await refresh();
      }),
    });
  }

  function logWhatsApp(templateKey: MessageKey) {
    creatorsApi(`/${app.id}/notify`, { method: "POST", keepalive: true, body: { channel: "whatsapp", templateKey } }).then(refresh).catch(() => toast.error("WhatsApp opened, but this could not be added to the messages list."));
  }

  function leave(then: () => void) {
    if (busy) return;
    const go = () => { keepUnsavedWork(storage, null); then(); };
    if (!anyChange) return go();
    setQuestion({
      title: "Save your changes?",
      text: `You changed ${parts.map((p) => PART_NAMES[p]).join(" and ")}.`,
      back: "Keep editing",
      other: { label: "Leave without saving", run: go },
      confirm: "Save and go on",
      run: async () => { if (await save(parts)) go(); },
    });
  }
  useImperativeHandle(ref, () => ({ leave }));

  function onTabKey(e: KeyboardEvent) {
    const step = e.key === "ArrowRight" ? 1 : e.key === "ArrowLeft" ? -1 : 0;
    if (!step) return;
    const next = TABS[(TABS.findIndex(([id]) => id === tab) + step + TABS.length) % TABS.length][0];
    setTab(next);
    document.getElementById(`creator-tab-${next}`)?.focus();
  }

  const unsavedIn: Record<TabId, boolean> = { review: changed.message || changed.note, trip: changed.registration || changed.content, messages: false };
  const failed = detail.notifications.filter((n) => n.status === "failed" && n.channel === "email" && !detail.notifications.some((later) => later.status === "sent" && later.templateKey === n.templateKey && later.channel === n.channel && later.lastAttemptAt >= n.lastAttemptAt)).length;
  const greeting: MessageKey = app.status === "selected" ? "selected" : "status_update";

  return (
    <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain">
      <div className="mx-auto w-full max-w-[1180px] px-4 py-5 sm:px-6 sm:py-7">
        <header className="flex flex-wrap items-start justify-between gap-x-8 gap-y-4">
          <div className="min-w-0 flex-1 basis-72">
            <SheetTitle render={<h1 />} className="font-display text-2xl font-bold break-words sm:text-3xl">{app.fullName}</SheetTitle>
            <SheetDescription className="mt-1 text-base text-[var(--cb-text)]">{app.primaryPlatform || "Creator"}, {followers(app.maxFollowers).toLowerCase()}</SheetDescription>
            <p className="mt-1 text-sm text-[var(--cb-muted)]">{[`${app.city}, ${app.state}${app.country && app.country !== "India" ? `, ${app.country}` : ""}`, `Age ${app.ageAtApply}`, `Wants ${app.preferredDestination}`, `Applied ${formatDay(app.createdAt)}`].join(" · ")}</p>
            <button type="button" aria-label={`Copy application number ${app.token}`} onClick={() => navigator.clipboard.writeText(app.token).then(() => toast.success(`Copied ${app.token}`), () => toast.error("The number could not be copied."))} className={cn("-ml-1 mt-1 inline-flex min-h-7 items-center gap-1.5 rounded px-1 text-sm text-[var(--cb-muted)] hover:text-[var(--cb-text)]", FOCUS)}>{app.token} <Copy className="size-3.5" /></button>
          </div>
          <div className="flex flex-wrap gap-2">
            <a href={`tel:${app.mobileRaw}`} className="cb-btn cb-btn-ink"><Phone className="size-4" /> {formatIndianPhoneDisplay(app.mobileRaw)}</a>
            <a href={detail.waLinks[greeting]} target="_blank" rel="noreferrer" onClick={() => logWhatsApp(greeting)} className="cb-btn"><MessageCircle className="size-4" /> WhatsApp</a>
            <a href={`mailto:${app.emailRaw}`} className="cb-btn"><Mail className="size-4" /> Email</a>
          </div>
        </header>
        {restored && anyChange && (
          <Notice tone="warn" className="mt-4 flex flex-wrap items-center justify-between gap-3">
            <span>You left this application with changes that were not saved. They are back below.</span>
            <button type="button" onClick={() => { setEdits({}); setRestored(false); }} className="cb-btn cb-btn-sm">Throw them away</button>
          </Notice>
        )}

        <div role="tablist" aria-label="Creator application" onKeyDown={onTabKey} className="mt-6 grid max-w-2xl grid-cols-3 gap-1 rounded-3xl bg-[var(--cb-well)] p-1">
          {TABS.map(([id, label]) => (
            <button key={id} type="button" role="tab" id={`creator-tab-${id}`} aria-selected={tab === id} aria-controls={`creator-panel-${id}`} tabIndex={tab === id ? 0 : -1} onClick={() => setTab(id)} className={cn("min-h-11 rounded-[20px] px-2 text-sm font-semibold transition sm:px-3", FOCUS, tab === id ? "bg-[var(--cb-pill)] text-[var(--cb-on-pill)]" : "text-[var(--cb-muted)] hover:text-[var(--cb-text)]")}>
              {label}
              {tab !== id && unsavedIn[id] && <span className="block text-xs font-medium text-[var(--cb-warn)]">Not saved</span>}
              {id === "messages" && tab !== id && failed > 0 && <span className="block text-xs font-bold text-[var(--cb-text)]">{failed} not sent</span>}
            </button>
          ))}
        </div>

        <div role="tabpanel" id={`creator-panel-${tab}`} aria-labelledby={`creator-tab-${tab}`} className="mt-4 grid gap-4 lg:grid-cols-[minmax(0,1fr)_400px] lg:items-start">
          {tab === "review" && (
            <>
              <div className="space-y-4">
                <Pane title="Status">
                  <p className="mt-1 text-sm text-[var(--cb-muted)]">Choose a status. You are asked about a message and an email before anything changes.</p>
                  <div role="group" aria-label="Status" className="mt-3 flex flex-wrap gap-2">
                    {CREATOR_STATUSES.map((s) => (
                      <button key={s} type="button" aria-pressed={s === app.status} disabled={busy} onClick={() => askStatus(s)} className={cn("inline-flex h-10 items-center gap-1.5 rounded-full px-4 text-sm font-semibold transition disabled:cursor-default", FOCUS, s === app.status ? "bg-[var(--cb-pill)] text-[var(--cb-on-pill)]" : "bg-[var(--cb-well)] hover:bg-[var(--cb-line-2)] disabled:opacity-60")}>
                        {s === app.status && <Check className="size-4" aria-hidden="true" />}{saving === s ? "Saving…" : STATUS_NAMES[s]}
                      </button>
                    ))}
                  </div>
                </Pane>
                <WorkPane app={app} />
              </div>
              <div className="space-y-4">
                <Pane title="Message to the applicant">
                  <form onSubmit={(e) => { e.preventDefault(); void save(["message"], {}, "Message saved"); }}>
                    <Field label="Shown on their tracking page" className="mt-3">
                      <Textarea rows={3} maxLength={1000} value={edits.message ?? app.publicMessage} onChange={(e) => edit({ message: e.target.value })} placeholder="e.g. You are in for 18 to 19 January. Please confirm by Friday." className="mt-1 text-sm font-normal" />
                    </Field>
                    <p className="mt-1.5 text-[13px] text-[var(--cb-muted)]">Saving does not email them.</p>
                    <button type="submit" disabled={busy || !changed.message} className="cb-btn cb-btn-ink mt-3 disabled:opacity-50">{saving === "message" ? "Saving…" : "Save message"}</button>
                  </form>
                </Pane>
                <Pane title="Team note">
                  <form onSubmit={(e) => { e.preventDefault(); void save(["note"], {}, "Team note saved"); }}>
                    <Field label="Only the team sees this" className="mt-3">
                      <Textarea rows={3} maxLength={4000} value={edits.note ?? app.internalNotes} onChange={(e) => edit({ note: e.target.value })} placeholder="What you think of their work, and the next step" className="mt-1 text-sm font-normal" />
                    </Field>
                    <button type="submit" disabled={busy || !changed.note} className="cb-btn cb-btn-ink mt-3 disabled:opacity-50">{saving === "note" ? "Saving…" : "Save note"}</button>
                  </form>
                </Pane>
                <AnswersPane app={app} />
                <EarlierPane list={detail.previousApplications} onOpen={onOpen} />
              </div>
            </>
          )}
          {tab === "trip" && (
            <div className="grid gap-4 lg:col-span-2 lg:grid-cols-2 lg:items-start">
              <RegistrationPane appId={app.id} draft={registration} saved={detail.registration} batches={batches} changed={changed.registration} busy={busy} saving={saving === "registration"} onChange={editRegistration} onSave={() => void save(["registration"], {}, "Trip and fee saved")} onVoucher={() => askIssue("voucher")} />
              <ContentPane appId={app.id} draft={content} saved={detail.deliverables} changed={changed.content} busy={busy} saving={saving === "content"} onChange={editContent} onSave={() => void save(["content"], {}, "Content saved")} onCertificate={() => askIssue("certificate")} />
            </div>
          )}
          {tab === "messages" && (
            <>
              <div className="space-y-4">
                <SendPane detail={detail} busy={busy} onEmail={askEmail} onWhatsApp={logWhatsApp} />
                <LogPane list={detail.notifications} busy={busy} onRetry={(log) => askEmail(log.templateKey, log)} />
              </div>
              <HistoryPane list={detail.auditTrail} />
            </>
          )}
        </div>
      </div>
      <AskDialog question={question} onClose={() => setQuestion(null)} />
    </div>
  );
}
