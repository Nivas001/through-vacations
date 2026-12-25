"use client";

import { useState, type FormEvent } from "react";
import { CheckCircle2, Loader2 } from "lucide-react";
import type { Acceptance, Offer } from "@/lib/documents/offers";
import { formatINR } from "@/lib/site";
import { cn } from "@/lib/utils";
import { BTN, CARD, FOCUS } from "./parts";

const INPUT = `mt-1 block w-full rounded-xl border border-[#8A93AB] bg-white px-3 text-base ${FOCUS}`;

async function answer<T>(token: string, body: object): Promise<T> {
  const res = await fetch(`/api/quotation/${token}`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) }).catch(() => null);
  if (!res) throw new Error("No connection. Check your internet, then try again.");
  const data = (await res.json().catch(() => null)) as (T & { error?: string }) | null;
  if (!res.ok || !data) throw new Error(data?.error ?? "That didn't go through. Please try again.");
  return data;
}

/** One sending at a time, with what went wrong kept beside the button. */
function useSending() {
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState("");
  async function send(work: () => Promise<void>) {
    if (busy) return;
    setBusy(true);
    setProblem("");
    try {
      await work();
    } catch (cause) {
      setProblem(cause instanceof Error ? cause.message : "That didn't go through. Please try again.");
    } finally {
      setBusy(false);
    }
  }
  return { busy, problem, setProblem, send };
}
const Problem = ({ text }: { text: string }) => text ? <p role="alert" className="mt-3 text-[15px] font-medium text-[#A02B2B]">{text}</p> : null;

export function AcceptForm({ token, version, offers, chosen, consultant, checks, hasTerms, onDone }: {
  token: string; version: number; offers: Offer[]; chosen: number | null; consultant: string; /** What is checked before they pay. */ checks: string; hasTerms: boolean; onDone: (accepted: Acceptance | null) => void;
}) {
  const [name, setName] = useState("");
  const [agreed, setAgreed] = useState(false);
  const { busy, problem, setProblem, send } = useSending();
  const offer = chosen === null ? null : offers[chosen];

  function submit(e: FormEvent) {
    e.preventDefault();
    if (!offer) return setProblem("Choose one of the hotel options above first.");
    if (!offer.price) return setProblem("This option has no price yet. Ask us, and we will add it.");
    if (name.trim().length < 2) return setProblem("Type your name.");
    if (!agreed) return setProblem("Tick the box to agree first.");
    void send(async () => { onDone((await answer<{ accepted: Acceptance | null }>(token, { action: "accept", version, option: chosen, name, agreed })).accepted); });
  }

  return (
    <form onSubmit={submit} noValidate className={cn(CARD, "border-[#C79A3B] bg-[#FFFCF4]")}>
      <h2 className="font-display text-2xl font-bold">Happy with this trip?</h2>
      <p className="mt-1 text-[15px] leading-relaxed text-[#5B6275]">Accepting tells us to go ahead. No money is taken here. {consultant || "Your consultant"} will check the {checks} first, then tell you how to pay the advance.</p>
      <div className="mt-4 flex flex-wrap items-baseline justify-between gap-x-4 rounded-xl border border-[#E3E6EF] bg-white px-4 py-3">
        {offer ? <><span className="font-semibold">{offer.name}</span><span className="font-display text-2xl font-bold tabular-nums">{offer.price ? formatINR(offer.price) : "No price yet"}</span></>
          : <a href="#options" className={cn("inline-flex min-h-11 items-center font-semibold text-[#1E4BE6] underline underline-offset-4", FOCUS)}>Choose a hotel option first</a>}
      </div>
      <label className="mt-4 block text-[15px] font-semibold">Your name<input value={name} onChange={(e) => setName(e.target.value)} autoComplete="name" maxLength={120} className={cn(INPUT, "h-12 font-normal")} /></label>
      <label className="mt-3 flex min-h-11 cursor-pointer items-start gap-3 py-2 text-[15px] leading-relaxed">
        <input type="checkbox" checked={agreed} onChange={(e) => setAgreed(e.target.checked)} className={cn("mt-0.5 size-5 shrink-0 accent-[#0B1739]", FOCUS)} />
        <span>I accept this plan and price{hasTerms ? ", and I have read the terms above" : ""}.</span>
      </label>
      <Problem text={problem} />
      <button type="submit" disabled={busy} className={cn(BTN, "mt-3 w-full bg-[#0B1739] text-white")}>{busy && <Loader2 className="size-4 animate-spin" />} {busy ? "Sending…" : "Accept quotation"}</button>
    </form>
  );
}

export function AskForm({ token }: { token: string }) {
  const [name, setName] = useState("");
  const [message, setMessage] = useState("");
  const [sent, setSent] = useState(false);
  const { busy, problem, setProblem, send } = useSending();

  if (sent) {
    return (
      <div role="status" className="mt-5 flex items-start gap-3 rounded-xl bg-[#E4F4EA] p-4 text-[15px] text-[#0F4A2C]">
        <CheckCircle2 aria-hidden className="mt-0.5 size-5 shrink-0" />
        <div><p className="font-bold">We got your message.</p><p>We will reply on your phone or email.</p><button type="button" onClick={() => { setSent(false); setMessage(""); }} className={cn("mt-1 min-h-11 font-semibold underline underline-offset-4", FOCUS)}>Ask something else</button></div>
      </div>
    );
  }
  return (
    <form
      noValidate className="mt-5 border-t border-[#E3E6EF] pt-4"
      onSubmit={(e) => {
        e.preventDefault();
        if (name.trim().length < 2) return setProblem("Type your name.");
        if (message.trim().length < 3) return setProblem("Type your question.");
        void send(async () => { await answer(token, { action: "ask", name, message }); setSent(true); });
      }}
    >
      <p className="font-bold">Or write to us here</p>
      <label className="mt-3 block text-[15px] font-semibold">Your name<input value={name} onChange={(e) => setName(e.target.value)} autoComplete="name" maxLength={120} className={cn(INPUT, "h-12 font-normal")} /></label>
      <label className="mt-3 block text-[15px] font-semibold">Your question<textarea value={message} onChange={(e) => setMessage(e.target.value)} rows={3} maxLength={1000} className={cn(INPUT, "py-2.5 font-normal")} /></label>
      <Problem text={problem} />
      <button type="submit" disabled={busy} className={cn(BTN, "mt-3 border border-[#0B1739] bg-white")}>{busy && <Loader2 className="size-4 animate-spin" />} {busy ? "Sending…" : "Send question"}</button>
    </form>
  );
}
