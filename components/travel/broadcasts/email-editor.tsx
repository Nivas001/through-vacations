"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { ArrowLeft, ArrowRight, CalendarClock, Check, Send } from "lucide-react";
import { toast } from "sonner";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { formatDay } from "@/lib/travel/dates";
import { cn } from "@/lib/utils";
import { postEmail } from "./api";
import { audienceOf, emailKey, emailPayload, excludedFrom, fromIstInput, isStillToCome, mergePeople, people, writeProblems, type EmailDraft } from "./draft";
import { ImportDialog } from "./import-dialog";
import { PeopleStep, type ListCount } from "./people-step";
import { SendStep } from "./send-step";
import { formatIstDateTime, type BroadcastMeta, type BroadcastRecipient } from "./types";
import { clearUnsaved, keepUnsaved } from "./unsaved";
import { EmailPreview, WriteStep } from "./write-step";

const STEPS = ["People", "Write", "Check and send"] as const;

export function EmailEditor({ initial, startStep = 0, restored = false, meta, lists, onClose, onSaved }: {
  initial: EmailDraft;
  startStep?: number;
  /** Continues an email that was never saved, so leaving must still ask. */
  restored?: boolean;
  meta: BroadcastMeta;
  lists: ListCount[];
  onClose: () => void;
  /** Reloads the list; `show` is the group of emails to open afterwards, or null to keep writing. */
  onSaved: (show: "scheduled" | "sent" | null) => void;
}) {
  const [draft, setDraft] = useState(initial);
  const [step, setStep] = useState(startStep);
  const [dirty, setDirty] = useState(restored);
  const [tried, setTried] = useState(false);
  const [roster, setRoster] = useState<{ key: string; list: BroadcastRecipient[] }>({ key: "", list: [] });
  const [preview, setPreview] = useState({ html: "", subject: "" });
  const [previewing, setPreviewing] = useState(false);
  const [busy, setBusy] = useState<"" | "draft" | "test" | "send">("");
  const [ask, setAsk] = useState<"" | "send" | "leave">("");
  const [importing, setImporting] = useState(false);
  const heading = useRef<HTMLHeadingElement>(null);

  const change = (patch: Partial<EmailDraft>) => { setDraft((d) => ({ ...d, ...patch })); setDirty(true); };

  // People booked on the chosen trip
  const { audienceKind, departureId, includeHeld } = draft;
  const rosterKey = audienceKind === "departure" && departureId ? `${departureId}:${includeHeld}` : "";
  useEffect(() => {
    if (!rosterKey) return;
    const controller = new AbortController();
    fetch(`/api/broadcasts?departureId=${encodeURIComponent(departureId)}&includeHeld=${includeHeld ? "1" : "0"}`, { cache: "no-store", signal: controller.signal })
      .then(async (res) => {
        if (!res.ok) throw new Error();
        const json = (await res.json()) as { recipients?: BroadcastRecipient[] };
        setRoster({ key: rosterKey, list: json.recipients ?? [] });
      })
      .catch(() => { if (!controller.signal.aborted) toast.error("Could not load the people on this trip. Choose the trip again to retry."); });
    return () => controller.abort();
  }, [rosterKey, departureId, includeHeld]);
  const loadingRoster = Boolean(rosterKey) && roster.key !== rosterKey;

  const audience = useMemo(
    () => audienceOf(draft, { subscribers: meta.audiences.subscribers.recipients, users: meta.audiences.users.recipients, roster: roster.key === rosterKey ? roster.list : [] }),
    [draft, meta, roster, rosterKey],
  );
  const excluded = useMemo(() => excludedFrom(draft, audience), [draft, audience]);
  const count = useMemo(() => { const left = new Set(excluded); return audience.filter((r) => !left.has(emailKey(r.email))).length; }, [audience, excluded]);
  const problems = writeProblems(draft);
  const complete = Object.keys(problems).length === 0;

  const trip = meta.departures.find((d) => d.id === departureId);
  const who = audienceKind === "users" ? "Customers with an account"
    : audienceKind === "custom" ? "People you chose"
      : audienceKind === "departure" ? (trip ? `${trip.packageTitle}, ${formatDay(trip.startDate)}${includeHeld ? ", including blocked seats" : ""}` : "A group trip")
        : draft.lists.length ? draft.lists.join(", ") : "All contacts";

  // The preview is built by the server, so it is exactly what people receive.
  const previewBody = JSON.stringify(emailPayload(draft, "preview", []));
  useEffect(() => {
    if (!complete || step === 0) return;
    const controller = new AbortController();
    const timer = window.setTimeout(() => {
      setPreviewing(true);
      postEmail<{ html?: string; subject?: string }>(previewBody, controller.signal)
        .then((json) => setPreview({ html: json.html ?? "", subject: json.subject ?? "" }))
        .catch(() => {})
        .finally(() => { if (!controller.signal.aborted) setPreviewing(false); });
    }, 600);
    return () => { controller.abort(); window.clearTimeout(timer); };
  }, [previewBody, complete, step]);

  // Moving to another admin page or closing the tab must not lose a half-written email.
  useEffect(() => {
    if (!dirty) return;
    keepUnsaved({ draft, step });
    const warn = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [draft, step, dirty]);

  function goTo(next: number) {
    if (next > 0 && (loadingRoster || !count)) return toast.error(loadingRoster ? "One moment, still finding the people on this trip." : "Choose at least one person first.");
    if (next === 2 && !complete) {
      setTried(true);
      setStep(1);
      return toast.error(Object.values(problems)[0]);
    }
    setStep(next);
    requestAnimationFrame(() => { heading.current?.focus({ preventScroll: true }); window.scrollTo({ top: 0 }); });
  }

  async function saveDraft(thenClose = false) {
    if (!draft.subject.trim() && !draft.headline.trim() && !draft.message.trim()) return toast.error("Write a subject or some of the message before saving.");
    if (loadingRoster) return toast.error("One moment, still finding the people on this trip.");
    setBusy("draft");
    try {
      const { id } = await postEmail<{ id: string }>(JSON.stringify(emailPayload(draft, "draft", excluded)));
      setDraft((d) => ({ ...d, id, scheduled: false, excluded, savedFor: null }));
      setDirty(false);
      clearUnsaved();
      toast.success(draft.scheduled ? "Saved as a draft. It is no longer scheduled." : "Draft saved");
      onSaved(null);
      if (thenClose) onClose();
    } catch (cause) {
      toast.error(cause instanceof Error ? cause.message : "The draft could not be saved.");
    } finally {
      setBusy("");
      setAsk("");
    }
  }

  async function sendTest() {
    setBusy("test");
    try {
      const { sentTo } = await postEmail<{ sentTo: string }>(JSON.stringify(emailPayload(draft, "test", excluded)));
      toast.success(`Test sent to ${sentTo}`);
    } catch (cause) {
      toast.error(cause instanceof Error ? cause.message : "The test could not be sent.");
    } finally {
      setBusy("");
    }
  }

  function askToSend() {
    if (!count || !complete) return goTo(2);
    if (draft.when === "schedule" && !isStillToCome(draft.at)) return toast.error("Choose a time that is still to come.");
    setAsk("send");
  }

  async function send() {
    const later = draft.when === "schedule";
    setBusy("send");
    try {
      const res = await postEmail<{ scheduledFor?: string; sentCount?: number; failedCount?: number }>(JSON.stringify(emailPayload(draft, later ? "schedule" : "send", excluded)));
      setDirty(false);
      clearUnsaved();
      if (later) toast.success(`Scheduled for ${formatIstDateTime(res.scheduledFor)}`);
      else if (res.failedCount) toast.warning(`Sent to ${people(res.sentCount ?? 0)}. ${people(res.failedCount)} could not be reached.`);
      else toast.success(`Sent to ${people(res.sentCount ?? 0)}`);
      onSaved(later ? "scheduled" : "sent");
    } catch (cause) {
      toast.error(cause instanceof Error ? cause.message : "The email could not be sent.");
    } finally {
      setBusy("");
      setAsk("");
    }
  }

  const leave = () => (dirty ? setAsk("leave") : onClose());
  const shown = <EmailPreview html={complete ? preview.html : ""} subject={complete ? preview.subject : ""} loading={previewing} className="xl:sticky xl:top-[88px]" />;

  return (
    <section>
      <button type="button" onClick={leave} className="cb-btn cb-btn-sm"><ArrowLeft className="size-4" /> All emails</button>
      <ol className="mt-5 grid grid-cols-3 gap-2 sm:gap-3">
        {STEPS.map((name, i) => {
          const done = i < step;
          return (
            <li key={name}>
              <button type="button" onClick={() => (i <= step ? setStep(i) : goTo(i))} aria-current={i === step ? "step" : undefined} className={cn("flex min-h-12 w-full items-center gap-2.5 rounded-2xl border px-3 text-left text-sm font-semibold transition sm:px-4", i === step ? "border-transparent bg-[var(--cb-pill)] text-[var(--cb-on-pill)]" : "bg-[var(--cb-float)] text-muted-foreground hover:text-foreground")}>
                <span className={cn("grid size-6 shrink-0 place-items-center rounded-full text-[13px]", i === step ? "bg-[var(--cb-on-pill)] text-[var(--cb-pill)]" : "bg-[var(--cb-well)]")}>{done ? <Check className="size-3.5" aria-label="Done" /> : i + 1}</span>
                <span className="leading-tight">{i === 2 ? <>Check<span className="max-sm:sr-only"> and send</span></> : name}</span>
              </button>
            </li>
          );
        })}
      </ol>

      <div className="cb-pane mt-4 p-4 sm:p-6">
        <h1 ref={heading} tabIndex={-1} className="mb-5 font-display text-2xl font-bold outline-none">{step === 0 ? "Who should get this email?" : step === 1 ? "What do you want to say?" : "Check it, then send"}</h1>
        {step === 0 && <PeopleStep draft={draft} change={change} meta={meta} lists={lists} audience={audience} excluded={excluded} setExcluded={(next) => change({ excluded: next, savedFor: null })} loadingRoster={loadingRoster} onImport={() => setImporting(true)} />}
        {step === 1 && <WriteStep draft={draft} change={change} problems={tried ? problems : {}} preview={shown} />}
        {step === 2 && <SendStep draft={draft} change={change} meta={meta} count={count} who={who} goTo={setStep} sendTest={() => void sendTest()} testing={busy === "test"} preview={shown} />}
      </div>

      <div className="sticky bottom-[58px] z-20 mt-4 flex flex-wrap items-center justify-between gap-2 rounded-2xl border bg-[var(--cb-float)] p-3 shadow-[var(--cb-shadow-pop)] lg:bottom-3">
        {/* Saving a scheduled email as a draft stops it going out, so that is only offered once something changed. */}
        {(!draft.scheduled || dirty) && <button type="button" onClick={() => void saveDraft()} disabled={Boolean(busy) || !dirty} className="cb-btn disabled:opacity-50">{busy === "draft" ? "Saving…" : draft.scheduled ? "Stop and save as draft" : dirty || !draft.id ? "Save draft" : "Saved"}</button>}
        <span className="ml-auto flex gap-2">
          {step > 0 && <button type="button" onClick={() => setStep(step - 1)} className="cb-btn max-sm:!hidden">Back</button>}
          {step < 2 ? (
            <button type="button" onClick={() => goTo(step + 1)} className="cb-btn cb-btn-ink">{step === 0 ? "Next: write" : "Next: check"} <ArrowRight className="size-4" /></button>
          ) : (
            <button type="button" onClick={askToSend} disabled={Boolean(busy) || !count || !meta.resendConfigured} className="cb-btn cb-btn-ink disabled:opacity-50">
              {draft.when === "schedule" ? <CalendarClock className="size-4" /> : <Send className="size-4" />}
              {draft.when === "schedule" ? `Schedule for ${people(count)}` : `Send to ${people(count)}`}
            </button>
          )}
        </span>
      </div>

      <Dialog open={ask === "send"} onOpenChange={(open) => !open && busy !== "send" && setAsk("")}>
        <DialogContent showCloseButton={false} className="sm:max-w-md">
          <DialogTitle className="font-display text-xl font-bold">{draft.when === "schedule" ? "Schedule this email?" : `Send to ${people(count)} now?`}</DialogTitle>
          <DialogDescription className="text-sm">
            “{draft.subject}” goes to {who}{draft.when === "schedule" ? ` at ${formatIstDateTime(fromIstInput(draft.at)?.toISOString())}. You can change or cancel it until then.` : ". You cannot take it back once it is sent."}
          </DialogDescription>
          <div className="mt-2 flex flex-wrap justify-end gap-2">
            <button type="button" onClick={() => setAsk("")} disabled={busy === "send"} className="cb-btn">Go back</button>
            <button type="button" onClick={() => void send()} disabled={busy === "send"} className="cb-btn cb-btn-ink disabled:opacity-60">{busy === "send" ? "Working…" : draft.when === "schedule" ? "Schedule it" : "Send it"}</button>
          </div>
        </DialogContent>
      </Dialog>

      <Dialog open={ask === "leave"} onOpenChange={(open) => !open && setAsk("")}>
        <DialogContent showCloseButton={false} className="sm:max-w-md">
          <DialogTitle className="font-display text-xl font-bold">Save this email?</DialogTitle>
          <DialogDescription className="text-sm">{draft.scheduled ? "You have changes that are not saved. The email stays scheduled as it was if you leave them out." : "You have changes that are not saved yet."}</DialogDescription>
          <div className="mt-2 flex flex-wrap justify-end gap-2">
            <button type="button" onClick={() => setAsk("")} className="cb-btn">Keep writing</button>
            <button type="button" onClick={() => { clearUnsaved(); onClose(); }} className="cb-btn">Leave without saving</button>
            {!draft.scheduled && <button type="button" onClick={() => void saveDraft(true)} disabled={Boolean(busy)} className="cb-btn cb-btn-ink">Save draft</button>}
          </div>
        </DialogContent>
      </Dialog>

      <ImportDialog
        open={importing}
        mode="composer"
        lists={lists}
        onClose={() => setImporting(false)}
        onAdded={(contacts, saved) => {
          change({ audienceKind: "custom", chosen: mergePeople(draft.chosen, contacts), excluded: [], savedFor: null });
          setImporting(false);
          if (saved) onSaved(null);
        }}
      />
    </section>
  );
}
