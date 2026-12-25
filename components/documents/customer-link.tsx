"use client";

import { useState } from "react";
import { CalendarCheck2, Check, Copy, ExternalLink, Link2, Loader2, MessageCircleQuestion } from "lucide-react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import type { DocumentKind } from "@/lib/documents/kinds";
import type { SavedDocument } from "@/lib/documents/store";
import { adminSectionHref } from "@/lib/travel/admin-sections";
import { formatDayTime } from "@/lib/travel/dates";
import { formatINR } from "@/lib/site";
import { AskDialog, Notice, Pane, type Question } from "../travel/booking/parts";
import { postDocuments, reasonOf } from "./api";
import { SelectField } from "./fields";

type Props<K extends DocumentKind> = {
  /** The saved quotation, or null while it has never been saved. */
  doc: SavedDocument<K> | null;
  save: () => Promise<SavedDocument<K> | null>;
  onDoc: (doc: SavedDocument<K>) => void;
};

export const linkUrl = (doc: Pick<SavedDocument, "link">) => (doc.link ? window.location.origin + doc.link.path : "");

function useWork() {
  const [busy, setBusy] = useState("");
  async function run(label: string, work: () => Promise<void>) {
    if (busy) return;
    setBusy(label);
    try {
      await work();
    } catch (cause) {
      toast.error(reasonOf(cause));
    } finally {
      setBusy("");
    }
  }
  return { busy, run };
}

/** The customer's private page: its address, whether they opened it, and what they answered. */
export function CustomerLinkPane<K extends DocumentKind>({ doc, save, onDoc }: Props<K>) {
  const { busy, run } = useWork();
  const [question, setQuestion] = useState<Question | null>(null);
  const change = async (on: boolean) => {
    const saved = on ? await save() : doc;
    if (!saved) return null;
    const next = await postDocuments<SavedDocument<K>>("link", { id: saved.id, savedAt: saved.savedAt, on });
    onDoc(next);
    return next;
  };
  const copy = async (url: string) => {
    try {
      await navigator.clipboard.writeText(url);
      toast.success("Link copied.");
    } catch {
      toast.error("The link could not be copied. Select it in the box and copy it.");
    }
  };

  const questions = doc?.answers.filter((a) => a.kind === "question") ?? [];
  const yes = doc?.answers.find((a) => a.kind === "accept");
  const url = doc ? linkUrl(doc) : "";
  const behind = Boolean(doc?.link && !doc.versions.some((v) => v.version === doc.version));
  return (
    <Pane title="Customer link">
      <AskDialog question={question} onClose={() => setQuestion(null)} />
      <p className="mt-1 text-sm text-[var(--cb-muted)]">A private page where the customer can read the quotation, ask a question and accept it. It is added to your WhatsApp message and email by itself.</p>
      {url ? (
        <>
          <input readOnly aria-label="Customer link" value={url} onFocus={(e) => e.target.select()} className="mt-3 h-10 w-full rounded-xl border border-[var(--cb-line-2)] bg-[var(--cb-well)] px-3 text-[13px] focus-visible:outline-2 focus-visible:outline-[var(--cb-text)]" />
          <div className="mt-2 flex flex-wrap gap-2">
            <button type="button" onClick={() => void copy(url)} className="cb-btn cb-btn-ink cb-btn-sm"><Copy className="size-3.5" /> Copy link</button>
            <a href={url} target="_blank" rel="noopener" className="cb-btn cb-btn-sm"><ExternalLink className="size-3.5" /> See their page</a>
            <button type="button" disabled={Boolean(busy)} className="cb-btn cb-btn-sm" onClick={() => setQuestion({ title: "Switch off this link?", text: "The customer can't open their page any more, and this address never works again. Sending the quotation again makes a new link.", confirm: "Switch it off", run: () => run("off", async () => { await change(false); toast.success("Link switched off."); }) })}>Switch off</button>
          </div>
          <p className="mt-3 text-sm">{doc!.link!.openedAt ? <>The customer last opened it on <span className="font-medium">{formatDayTime(doc!.link!.openedAt)}</span>.</> : "The customer has not opened it yet."}</p>
          {behind && <Notice tone="warn" className="mt-3">You changed this quotation after sending it. The customer still sees the old one and can&apos;t accept it. Send it again to show them the new one.</Notice>}
        </>
      ) : (
        <button type="button" disabled={Boolean(busy)} onClick={() => void run("on", async () => { const next = await change(true); if (next) toast.success("Link ready. Copy it and send it to the customer."); })} className="cb-btn cb-btn-sm mt-3">{busy === "on" ? <Loader2 className="size-3.5 animate-spin" /> : <Link2 className="size-3.5" />} Make the link</button>
      )}

      {yes && (
        <Notice tone="good" className="mt-3">
          <p className="flex items-center gap-2 font-bold"><Check className="size-4 shrink-0" /> Accepted {yes.optionName}{yes.price !== null && `, ${formatINR(yes.price)}`}</p>
          <p className="mt-0.5">By {yes.name}, {formatDayTime(yes.at)}{yes.version !== doc!.version && `. This was version ${yes.version}; you have changed the quotation since`}.</p>
        </Notice>
      )}
      {questions.length > 0 && (
        <div className="mt-4">
          <h3 className="flex items-center gap-2 text-sm font-bold"><MessageCircleQuestion className="size-4" /> What they asked</h3>
          <ul className="mt-2 max-h-64 space-y-2 overflow-y-auto">{questions.map((a) => <li key={a.id} className="rounded-xl bg-[var(--cb-well)] px-3 py-2 text-sm"><p className="break-words whitespace-pre-line">{a.message}</p><p className="mt-1 text-[13px] text-[var(--cb-muted)]">{a.name}, {formatDayTime(a.at)}</p></li>)}</ul>
        </div>
      )}
    </Pane>
  );
}

/** Turns the quotation into one booking in the Bookings page. */
export function BookingPane<K extends DocumentKind>({ doc, save, onDoc, offers }: Props<K> & { offers: { name: string; price?: number }[] }) {
  const router = useRouter();
  const { busy, run } = useWork();
  const yes = doc?.answers.find((a) => a.kind === "accept" && a.version === doc.version);
  const [picked, setPicked] = useState<number | null>(null);
  const option = picked ?? yes?.option ?? 0;
  const booking = doc?.bookingRef;

  if (booking) {
    return (
      <Pane title="Booking">
        <p className="mt-1 text-sm">This quotation is booked as <span className="font-bold">{booking}</span>. Record payments and share trip details there.</p>
        <button type="button" onClick={() => router.push(`${adminSectionHref("bookings")}?booking=${encodeURIComponent(booking)}`)} className="cb-btn cb-btn-ink cb-btn-sm mt-3"><CalendarCheck2 className="size-3.5" /> Open the booking</button>
      </Pane>
    );
  }
  if (!offers.some((o) => o.price)) return null;
  return (
    <Pane title={yes ? "Ready to book" : "Did they say yes?"}>
      <p className="mt-1 text-sm text-[var(--cb-muted)]">Makes a booking with the customer, dates, price, hotels and day plan filled in. No message is sent and no payment is recorded. Their page then says the trip is being booked.</p>
      {offers.length > 1 && (
        <SelectField
          label="What they chose" className="mt-3" value={String(option)} onChange={(value) => setPicked(Number(value))}
          choices={offers.map((o, i) => [String(i), `${o.name}${o.price ? `, ${formatINR(o.price)}` : ", no price"}${yes?.option === i ? " (accepted by the customer)" : ""}`] as const)}
        />
      )}
      <button
        type="button" disabled={Boolean(busy)} className="cb-btn cb-btn-ink mt-3"
        onClick={() => void run("book", async () => {
          const saved = await save();
          if (!saved) return;
          onDoc(await postDocuments<SavedDocument<K>>("book", { id: saved.id, savedAt: saved.savedAt, option }));
          toast.success("Booking made. It is in the Bookings page.");
        })}
      >
        {busy ? <Loader2 className="size-4 animate-spin" /> : <CalendarCheck2 className="size-4" />} Make booking
      </button>
    </Pane>
  );
}
