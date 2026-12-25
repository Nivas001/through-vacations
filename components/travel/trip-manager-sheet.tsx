"use client";

import { useEffect, useEffectEvent, useImperativeHandle, useMemo, useRef, useState, type KeyboardEvent, type Ref } from "react";
import { ArrowLeft, Copy, FileText, Mail, MessageCircle, Phone, Send } from "lucide-react";
import { toast } from "sonner";
import { Sheet, SheetContent, SheetDescription, SheetTitle } from "@/components/ui/sheet";
import { formatIndianPhoneDisplay, toWhatsAppDigits } from "@/lib/phone";
import { formatINR } from "@/lib/site";
import { bookedDayPlan, holdEnded, parseRupees, paymentSummary, sharedTripDetails } from "@/lib/travel/booking";
import { postTravel, travelApi, TravelApiError } from "@/lib/travel/client";
import { formatDay } from "@/lib/travel/dates";
import { requestStatusLabels, type PublishedDeparture, type RequestPayment, type TravelRequest } from "@/lib/travel/types";
import type { TravelPackage } from "@/lib/types";
import { cn } from "@/lib/utils";
import { blankPayment, isFilled, keepUnsaved, readUnsaved, sameTrip, suggestedNote, tripDraft, tripPayload, tripProblems, type TripDraft, type Unsaved } from "./booking/draft";
import { DocumentsCard, MakeQuotationButton } from "./booking/documents-card";
import { NoteCard } from "./booking/note-card";
import { AskDialog, FOCUS, Notice, type Question } from "./booking/parts";
import { PaymentsCard, PAYMENT_METHODS } from "./booking/payments-card";
import { peopleIn, RequestCard } from "./booking/request-card";
import { StatusCard } from "./booking/status-card";
import { sectionOf, TripForm, type SectionId } from "./booking/trip-form";

type Part = "price" | "note" | "trip";
type Status = TravelRequest["row"]["status"];
type SavedTrip = TravelRequest & { email?: { sent: boolean; reason?: string } };
type Handle = { leave: () => void };
const PART_NAMES: Record<Part, string> = { price: "the price", note: "the team note", trip: "the trip details" };
const reasonOf = (cause: unknown, fallback: string) => (cause instanceof TravelApiError ? cause.message : fallback);
const OFFLINE = "Nothing was saved. Check your internet connection and try again.";

/** Booking details, full screen. Closing it any way, Escape included, first asks about unsaved changes. */
export function TripManagerSheet({ request, packages, onUpdated, onClose }: {
  request: TravelRequest | null;
  packages: TravelPackage[];
  onUpdated: (next: TravelRequest) => void;
  onClose: () => void;
}) {
  const details = useRef<Handle>(null);
  return (
    <Sheet open={Boolean(request)} onOpenChange={(open) => { if (!open) details.current?.leave(); }}>
      <SheetContent side="top" showCloseButton={false} className="h-dvh w-full gap-0 overflow-hidden bg-[var(--cb-bg)] p-0 text-[var(--cb-text)] data-[side=top]:h-dvh">
        {request && <BookingDetails key={request.row.reference} ref={details} request={request} packages={packages} onUpdated={onUpdated} onClose={onClose} />}
      </SheetContent>
    </Sheet>
  );
}

function BookingDetails({ ref, request, packages, onUpdated, onClose }: {
  ref: Ref<Handle>;
  request: TravelRequest;
  packages: TravelPackage[];
  onUpdated: (next: TravelRequest) => void;
  onClose: () => void;
}) {
  const reference = request.row.reference;
  const contact = request.kind === "booking" ? request.row.lead : request.row;
  const title = request.kind === "booking" ? request.row.packageTitle : request.row.destinations;
  const city = request.kind === "booking" ? request.row.lead.city : request.row.departureCity;
  const pkg = request.kind === "booking" ? packages.find((p) => p.slug === request.row.packageSlug) : undefined;
  const money = paymentSummary(request);

  const [edits, setEdits] = useState<Unsaved>(() => readUnsaved(reference));
  const [restored, setRestored] = useState(() => Object.keys(edits).length > 0);
  const [tab, setTab] = useState<"booking" | "trip">(() => (edits.trip ? "trip" : "booking"));
  const [open, setOpen] = useState<SectionId[]>(["message"]);
  const [confirmToo, setConfirmToo] = useState(true);
  const [tried, setTried] = useState(false);
  /** What is being saved right now: one part, a new status, or another action. */
  const [saving, setSaving] = useState("");
  const [filling, setFilling] = useState(false);
  const [notChecked, setNotChecked] = useState(false);
  const [question, setQuestion] = useState<Question | null>(null);
  const body = useRef<HTMLDivElement>(null);
  const amountInput = useRef<HTMLInputElement>(null);
  const priceInput = useRef<HTMLInputElement>(null);
  const invoiceBox = useRef<HTMLInputElement>(null);
  const refresh = useRef<AbortController | null>(null);
  const busy = saving !== "";
  const edit = (patch: Unsaved) => setEdits((now) => ({ ...now, ...patch }));

  // What differs from the saved booking
  const savedTrip = useMemo(() => tripDraft(request.tripDetails), [request.tripDetails]);
  const draft = edits.trip ?? savedTrip;
  const savedVersion = request.tripDetails?.updatedAt ?? "";
  const typedPrice = edits.price?.trim() ? parseRupees(edits.price) : null;
  const priceIsWrong = Boolean(edits.price?.trim()) && typedPrice === null;
  const changed: Record<Part, boolean> = {
    price: edits.price !== undefined && (priceIsWrong || typedPrice !== money.agreed),
    note: (edits.note !== undefined && edits.note.trim() !== (request.internalNotes ?? "").trim()) || (edits.followUp !== undefined && edits.followUp !== (request.followUp ?? "")),
    trip: edits.trip !== undefined && !sameTrip(edits.trip, savedTrip),
  };
  const parts = (Object.keys(changed) as Part[]).filter((part) => changed[part]);
  const paymentTyped = Boolean(edits.payment?.amount.trim());
  const anyChange = parts.length > 0 || paymentTyped;
  const problems = useMemo(() => (tried ? tripProblems(draft) : {}), [tried, draft]);
  const changedElsewhere = changed.trip && edits.basedOn !== undefined && edits.basedOn !== savedVersion;

  const changeTrip = (patch: Partial<TripDraft>) =>
    setEdits((now) => ({ ...now, trip: { ...(now.trip ?? savedTrip), ...patch }, basedOn: now.basedOn ?? savedVersion }));

  // The list behind this screen can be hours old, so the newest version is read before anything is overwritten.
  const showNewest = useEffectEvent((next: TravelRequest) => onUpdated(next));
  useEffect(() => {
    const controller = new AbortController();
    refresh.current = controller;
    travelApi<TravelRequest>(`request?reference=${encodeURIComponent(reference)}`, { signal: controller.signal })
      .then((next) => { if (!controller.signal.aborted) showNewest(next); })
      .catch(() => { if (!controller.signal.aborted) setNotChecked(true); });
    return () => controller.abort();
  }, [reference]);

  // Going back in the browser or closing the tab must not lose what was typed.
  useEffect(() => {
    keepUnsaved(reference, anyChange ? edits : null);
    if (!anyChange) return;
    const warn = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [reference, anyChange, edits]);

  /** Runs one save at a time and reports what went wrong; `true` means it worked. */
  async function run(name: string, work: () => Promise<void>, offline = OFFLINE): Promise<boolean> {
    if (busy) return false;
    refresh.current?.abort();
    setSaving(name);
    try {
      await work();
      return true;
    } catch (cause) {
      toast.error(reasonOf(cause, offline));
      return false;
    } finally {
      setSaving("");
    }
  }

  const statusNote = (next: TravelRequest) => (next.row.status === request.row.status ? "" : ` The status is now ${requestStatusLabels[next.row.status]}.`);

  function showProblems(found: Record<string, string>) {
    setTried(true);
    setTab("trip");
    setOpen((now) => [...new Set([...now, ...Object.keys(found).map(sectionOf)])]);
    toast.error(Object.values(found)[0]);
    window.setTimeout(() => body.current?.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus(), 50);
  }

  async function save(which: Part[], email?: { invoice: boolean }): Promise<boolean> {
    if (which.includes("price") && priceIsWrong) {
      setTab("booking");
      toast.error("Use whole rupees for the price, such as 45,000.");
      return false;
    }
    if (which.includes("trip")) {
      const found = tripProblems(draft);
      if (Object.keys(found).length) {
        showProblems(found);
        return false;
      }
    }
    return run(email ? "email" : which[0], async () => {
      const { email: outcome, ...next } = await postTravel<SavedTrip>("trip-details", {
        reference,
        ...(which.includes("price") ? { confirmedTotal: typedPrice } : {}),
        ...(which.includes("note") ? { internalNotes: (edits.note ?? request.internalNotes ?? "").trim(), followUp: (edits.followUp ?? request.followUp) || null } : {}),
        ...(which.includes("trip") ? { tripDetails: tripPayload(draft) } : {}),
        ...(email ? { notifyCustomer: true, includeInvoice: email.invoice } : {}),
      });
      onUpdated(next as TravelRequest);
      setEdits((now) => {
        const left = { ...now };
        if (which.includes("price")) delete left.price;
        if (which.includes("note")) { delete left.note; delete left.followUp; }
        if (which.includes("trip")) { delete left.trip; delete left.basedOn; }
        return left;
      });
      setRestored(false);
      if (which.includes("trip")) setTried(false);
      if (outcome && !outcome.sent) toast.warning(`${which.length ? "Saved, but the" : "The"} email was not sent. ${outcome.reason ?? "Try again later."}`);
      else if (outcome) toast.success(`${which.length ? "Saved and emailed" : "Email sent"} to ${contact.email}`);
      else toast.success(`${which.length === 1 ? { price: "Price", note: "Team note", trip: "Trip details" }[which[0]] : "Changes"} saved.${statusNote(next as TravelRequest)}`);
    });
  }

  const changeStatus = (next: Status) => run(next, async () => {
    onUpdated(await postTravel<TravelRequest>("trip-details", { reference, status: next }));
    toast.success(`Status changed to ${requestStatusLabels[next]}`);
  });

  /** Puts the cursor where the missing money is entered, once the question has closed. */
  function goToMoney() {
    if (!money.total) edit({ price: edits.price ?? "" });
    else edit({ payment: { ...(edits.payment ?? blankPayment()), amount: String(money.balance ?? "") } });
    window.setTimeout(() => (money.total ? amountInput : priceInput).current?.focus(), 300);
  }

  async function recordPayment() {
    const payment = edits.payment ?? blankPayment();
    const amount = parseRupees(payment.amount);
    if (!amount) {
      amountInput.current?.focus();
      return toast.error("Type the amount in whole rupees, such as 5,000.");
    }
    if (priceIsWrong) return toast.error("Use whole rupees for the price, such as 45,000.");
    const estimate = request.kind === "booking" ? request.row.estimate : null;
    const total = changed.price ? typedPrice ?? estimate : money.total;
    const left = total ? Math.max(0, total - money.paid) : null;
    if (left !== null && amount > left) return toast.error(`Only ${formatINR(left)} is left to pay. If the price went up, change the price first.`);
    const canConfirm = request.kind === "booking" && ["held", "new", "contacted"].includes(request.row.status) && !holdEnded(request);
    await run("payment", async () => {
      try {
        const { request: next } = await postTravel<{ request: TravelRequest }>("payments", {
          reference, amount, method: payment.method,
          note: (payment.note ?? suggestedNote(amount, money.paid, left)).trim(),
          confirmBooking: canConfirm && confirmToo,
          ...(changed.price ? { confirmedTotal: typedPrice } : {}),
        });
        onUpdated(next);
        setEdits((now) => ({ ...now, payment: undefined, ...(changed.price ? { price: undefined } : {}) }));
        toast.success(`${formatINR(amount)} recorded.${statusNote(next)}`);
      } catch (cause) {
        // The server may have saved it before the connection dropped, so show the real list before anyone retries.
        if (!(cause instanceof TravelApiError)) await travelApi<TravelRequest>(`request?reference=${encodeURIComponent(reference)}`).then(onUpdated).catch(() => {});
        throw cause;
      }
    }, "The connection dropped while saving. Check the payments below before trying again, so it is not recorded twice.");
  }

  function askDeletePayment(payment: RequestPayment) {
    setQuestion({
      title: `Delete the payment of ${formatINR(payment.amount)}?`,
      text: `${PAYMENT_METHODS[payment.method] ?? payment.method}, ${formatDay(payment.createdAt)}. It is taken off the customer's invoice too${request.row.status === "paid" ? ", and the status goes back to Confirmed if money is still owed" : ""}. This cannot be undone.`,
      confirm: "Delete payment",
      run: () => run("delete", async () => {
        const { request: next } = await travelApi<{ request: TravelRequest }>(`payments?id=${encodeURIComponent(payment.id)}`, { method: "DELETE" });
        onUpdated(next);
        toast.success(`Payment deleted.${statusNote(next)}`);
      }),
    });
  }

  function askEmailInvoice() {
    setQuestion({
      title: "Email the paid invoice?",
      text: `It goes to ${contact.email} now.`,
      confirm: "Send it",
      run: () => run("invoice", async () => {
        await postTravel("send-invoice", { reference });
        toast.success(`Paid invoice sent to ${contact.email}`);
      }, "The invoice was not sent. Check your internet connection and try again."),
    });
  }

  function askEmailTrip() {
    const found = changed.trip ? tripProblems(draft) : {};
    if (Object.keys(found).length) return showProblems(found);
    const shared = sharedTripDetails({ ...request, tripDetails: { ...tripPayload(draft), updatedAt: "" } });
    setQuestion({
      title: changed.trip ? "Save and email the customer?" : "Email the customer?",
      text: (
        <>
          <p>An email goes to {contact.email} now, with the status{shared?.welcomeNote ? ", your message" : ""}{shared && request.hasAccount !== false ? " and a link to their trip details" : ""}.</p>
          {!shared && <p className="mt-2 font-medium text-[var(--cb-warn)]">{draft.publishedToProfile ? "There are no trip details to share yet." : "The trip details are hidden, so the email leaves them out."}</p>}
          {money.paidInFull && (
            <label className="mt-3 flex cursor-pointer items-center gap-2.5 font-medium">
              <input ref={invoiceBox} type="checkbox" defaultChecked className="size-4 accent-[var(--cb-text)]" /> Include the paid invoice
            </label>
          )}
        </>
      ),
      confirm: changed.trip ? "Save and send" : "Send email",
      run: () => save(changed.trip ? ["trip"] : [], { invoice: Boolean(invoiceBox.current?.checked) }),
    });
  }

  async function fillDays() {
    if (request.kind !== "booking") return;
    setFilling(true);
    try {
      const departure = request.departureId ? (await travelApi<PublishedDeparture[]>("schedule")).find((d) => d.id === request.departureId) : null;
      const finalItinerary = bookedDayPlan(request.row, pkg, departure);
      if (!finalItinerary.length) return void toast.error("This package has no day plan to copy. Add the days here instead.");
      const fill = () => { changeTrip({ finalItinerary }); toast.success("Day plan copied. Save to keep it."); };
      if (!draft.finalItinerary.some(isFilled)) return fill();
      setQuestion({ title: "Replace the day plan?", text: "The days you have now will be replaced by the plan they booked.", confirm: "Replace", run: fill });
    } catch (cause) {
      toast.error(reasonOf(cause, "The day plan could not be read. Check your internet connection and try again."));
    } finally {
      setFilling(false);
    }
  }

  function close() {
    keepUnsaved(reference, null);
    onClose();
  }

  function leave() {
    if (busy) return;
    if (!anyChange) return close();
    const lost = `You typed a payment of ${edits.payment?.amount} but did not record it.`;
    if (!parts.length) return setQuestion({ title: "Leave without recording the payment?", text: lost, confirm: "Leave", run: close });
    setQuestion({
      title: "Save your changes?",
      text: <><p>You changed {parts.map((p) => PART_NAMES[p]).join(" and ")}.</p>{paymentTyped && <p className="mt-2 font-medium text-[var(--cb-warn)]">{lost} Go back to record it.</p>}</>,
      back: "Keep editing",
      other: { label: "Leave without saving", run: close },
      confirm: "Save and close",
      run: async () => { if (await save(parts)) close(); },
    });
  }
  useImperativeHandle(ref, () => ({ leave }));

  function onTabKey(e: KeyboardEvent) {
    if (e.key !== "ArrowLeft" && e.key !== "ArrowRight") return;
    const next = tab === "booking" ? "trip" : "booking";
    setTab(next);
    document.getElementById(`booking-tab-${next}`)?.focus();
  }

  const whatsapp = contact.phone ? toWhatsAppDigits(contact.phone) : "";
  const whatsappText = [
    `Hi ${contact.name || "there"}, greetings from Through Vacations!`,
    `Trip: ${title}`,
    `Reference: ${reference}`,
    `Status: ${requestStatusLabels[request.row.status]}`,
    ...(money.total ? [`${money.agreed === null ? "Estimated total" : "Total"}: ${formatINR(money.total)}. Paid: ${formatINR(money.paid)}. Balance: ${formatINR(money.balance ?? 0)}`] : []),
  ].join("\n");
  const when = request.kind === "booking" ? formatDay(request.row.startDate) || "Date not decided" : request.row.dates ? formatDay(request.row.dates) : "Dates not decided";
  const kind = request.departureId ? "Group trip" : request.kind === "booking" ? "Package booking" : "Quote request";

  return (
    <>
      <div className="flex shrink-0 items-center gap-2 border-b border-[var(--cb-line)] bg-[var(--cb-float)] px-3 py-2.5 sm:px-6">
        <button type="button" onClick={leave} disabled={busy} className="cb-btn"><ArrowLeft className="size-4" /> Close</button>
        <button
          type="button"
          aria-label={`Copy reference ${reference}`}
          onClick={() => navigator.clipboard.writeText(reference).then(() => toast.success(`Copied ${reference}`), () => toast.error("The reference could not be copied."))}
          className={cn("ml-auto inline-flex h-10 min-w-0 items-center gap-1.5 rounded-full px-3 text-[13px] text-[var(--cb-muted)] hover:bg-[var(--cb-well)] hover:text-[var(--cb-text)]", FOCUS)}
        >
          <span className="truncate">{reference}</span> <Copy className="size-3.5 shrink-0" />
        </button>
        <a href={`/admin/invoice/${encodeURIComponent(reference)}`} target="_blank" rel="noreferrer" className="cb-btn"><FileText className="size-4" /> Invoice</a>
      </div>

      <div ref={body} className="min-h-0 flex-1 overflow-y-auto overscroll-contain">
        <div className="mx-auto w-full max-w-[1180px] px-4 py-5 sm:px-6 sm:py-7">
          <header className="flex flex-wrap items-start justify-between gap-x-8 gap-y-4">
            <div className="min-w-0 flex-1 basis-72">
              <SheetTitle render={<h1 />} className="font-display text-2xl font-bold break-words sm:text-3xl">{contact.name || "No name given"}</SheetTitle>
              <SheetDescription className="mt-1 text-base text-[var(--cb-text)]">{title}</SheetDescription>
              <p className="mt-1 text-sm text-[var(--cb-muted)]">{[kind, when, peopleIn(request)].filter(Boolean).join(" · ")}</p>
              {(contact.email || city) && <p className="mt-1 text-sm break-words text-[var(--cb-muted)]">{[contact.email, city].filter(Boolean).join(" · ")}</p>}
            </div>
            <div className="flex flex-wrap gap-2">
              {contact.phone && <a href={`tel:${contact.phone}`} className="cb-btn cb-btn-ink"><Phone className="size-4" /> {formatIndianPhoneDisplay(contact.phone)}</a>}
              {whatsapp && <a href={`https://wa.me/${whatsapp}?text=${encodeURIComponent(whatsappText)}`} target="_blank" rel="noreferrer" className="cb-btn"><MessageCircle className="size-4" /> WhatsApp</a>}
              {contact.email && <a href={`mailto:${contact.email}?subject=${encodeURIComponent(`Through Vacations: ${title} (${reference})`)}`} className="cb-btn"><Mail className="size-4" /> Email</a>}
              {request.kind === "quote" && <MakeQuotationButton asked={{ guest: contact.name, phone: contact.phone, email: contact.email, destination: request.row.destinations, startDate: request.row.dates, adults: request.row.travellers }} />}
            </div>
          </header>
          {request.row.notes?.trim() && <Notice tone="plain" className="mt-4 whitespace-pre-wrap"><span className="font-semibold">They wrote: </span>{request.row.notes.trim()}</Notice>}
          {notChecked && <Notice tone="warn" className="mt-4">The newest version of this booking could not be loaded, so this may be out of date. Close it and refresh the page before changing anything.</Notice>}
          {restored && anyChange && (
            <Notice tone="warn" className="mt-4 flex flex-wrap items-center justify-between gap-3">
              <span>You left this booking with changes that were not saved. They are back below.</span>
              <button type="button" onClick={() => { setEdits({}); setRestored(false); setTried(false); }} className="cb-btn cb-btn-sm">Throw them away</button>
            </Notice>
          )}

          <div role="tablist" aria-label="Booking details" onKeyDown={onTabKey} className="mt-6 grid max-w-xl grid-cols-2 gap-1 rounded-full bg-[var(--cb-well)] p-1">
            {(["booking", "trip"] as const).map((id) => (
              <button key={id} type="button" role="tab" id={`booking-tab-${id}`} aria-selected={tab === id} aria-controls={`booking-panel-${id}`} tabIndex={tab === id ? 0 : -1} onClick={() => setTab(id)} className={cn("min-h-11 rounded-full px-3 text-sm font-semibold transition", FOCUS, tab === id ? "bg-[var(--cb-pill)] text-[var(--cb-on-pill)]" : "text-[var(--cb-muted)] hover:text-[var(--cb-text)]")}>
                {id === "booking" ? "Status and payments" : "Trip details"}
                {tab !== id && (id === "trip" ? changed.trip : changed.price || changed.note || paymentTyped) && <span className="block text-xs font-medium text-[var(--cb-warn)]">Not saved</span>}
              </button>
            ))}
          </div>

          <div role="tabpanel" id={`booking-panel-${tab}`} aria-labelledby={`booking-tab-${tab}`} className="mt-4">
            {tab === "booking" ? (
              <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_360px] lg:items-start">
                <div className="space-y-4">
                  <StatusCard trip={request} busy={busy} saving={saving} onChange={changeStatus} ask={setQuestion} onRecordPayment={goToMoney} />
                  <PaymentsCard
                    trip={request}
                    price={edits.price ?? null}
                    payment={edits.payment ?? blankPayment()}
                    confirmToo={confirmToo}
                    busy={busy}
                    saving={saving === "price" || saving === "payment" ? saving : ""}
                    amountRef={amountInput}
                    priceRef={priceInput}
                    onPrice={(price) => edit({ price: price ?? undefined })}
                    onSavePrice={() => { if (changed.price) void save(["price"]); else edit({ price: undefined }); }}
                    onPayment={(patch) => edit({ payment: { ...(edits.payment ?? blankPayment()), ...patch } })}
                    onConfirmToo={setConfirmToo}
                    onRecord={() => void recordPayment()}
                    onDelete={askDeletePayment}
                    onEmailInvoice={askEmailInvoice}
                  />
                </div>
                <div className="space-y-4">
                  <NoteCard
                    saved={request.followUp ?? ""}
                    hasNote={Boolean(request.internalNotes)}
                    active={!["cancelled", "closed", "completed"].includes(request.row.status)}
                    note={edits.note ?? request.internalNotes ?? ""}
                    followUp={edits.followUp ?? request.followUp ?? ""}
                    changed={changed.note}
                    busy={busy}
                    saving={saving === "note"}
                    onNote={(note) => edit({ note })}
                    onFollowUp={(followUp) => edit({ followUp })}
                    onSave={() => void save(["note"])}
                  />
                  <DocumentsCard reference={reference} />
                  <RequestCard trip={request} />
                </div>
              </div>
            ) : (
              <>
                {changedElsewhere && <Notice tone="bad" className="mb-4">Someone else saved these trip details after you started. Saving yours replaces theirs.</Notice>}
                <TripForm trip={request} draft={draft} change={changeTrip} problems={problems} open={open} setOpen={setOpen} ask={setQuestion} canFillDays={request.kind === "booking" && Boolean(pkg || request.departureId)} onFillDays={() => void fillDays()} filling={filling} />
              </>
            )}
          </div>
        </div>
      </div>

      {tab === "trip" && (
        <div className="shrink-0 border-t border-[var(--cb-line)] bg-[var(--cb-float)] px-4 py-3 sm:px-6">
          <div className="mx-auto flex w-full max-w-[1132px] flex-wrap items-center justify-between gap-x-4 gap-y-2">
            <p role="status" className={cn("text-sm font-medium", changed.trip ? "text-[var(--cb-warn)]" : "text-[var(--cb-muted)]")}>{changed.trip ? "Not saved yet" : request.tripDetails ? "All trip details are saved" : "Nothing added yet"}</p>
            <div className="ml-auto flex flex-wrap gap-2">
              {contact.email && <button type="button" onClick={askEmailTrip} disabled={busy} className="cb-btn disabled:opacity-60"><Send className="size-4" /> {saving === "email" ? "Sending…" : changed.trip ? "Save and email" : "Email customer"}</button>}
              <button type="button" onClick={() => void save(["trip"])} disabled={busy || !changed.trip} className="cb-btn cb-btn-ink disabled:opacity-50">{saving === "trip" ? "Saving…" : "Save"}</button>
            </div>
          </div>
        </div>
      )}

      <AskDialog question={question} onClose={() => setQuestion(null)} />
    </>
  );
}
