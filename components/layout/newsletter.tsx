"use client";
import { useState } from "react";
import { ArrowRight, Check } from "lucide-react";
import { toast } from "sonner";
import { emailSchema } from "@/lib/validation";

export function Newsletter({ compact }: { compact?: boolean }) {
  const [email, setEmail] = useState("");
  const [state, setState] = useState<"idle" | "busy" | "done">("idle");
  const [error, setError] = useState("");

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    const parsed = emailSchema.safeParse(email);
    if (!parsed.success) return setError(parsed.error.issues[0].message);
    setError("");
    setState("busy");
    try {
      const res = await fetch("/api/services", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ kind: "subscribe", email: parsed.data }),
      });
      const data = (await res.json().catch(() => ({}))) as { added?: boolean; error?: string };
      if (!res.ok) throw new Error(data.error || "Could not subscribe right now.");
      setState("done");
      setEmail("");
      toast.success(data.added ? "You're on the list" : "You're already subscribed");
    } catch (cause) {
      setState("idle");
      setError(cause instanceof Error ? cause.message : "Could not subscribe right now.");
    }
  }

  return (
    <form onSubmit={submit} noValidate className="w-full">
      <label htmlFor="nl-email" className={compact ? "block text-sm font-semibold" : "block text-lg leading-snug font-semibold"}>Trip ideas and offers, once a month</label>
      {!compact && <p className="mt-1 text-sm text-white/65">Seasonal picks and the odd travel tip. Nothing else.</p>}
      <div className={`${compact ? "mt-2.5" : "mt-4"} flex gap-2 rounded-full bg-white/10 p-1.5 ring-1 ring-white/20 transition focus-within:bg-white/15 focus-within:ring-2 focus-within:ring-white/70`}>
        <input id="nl-email" type="email" autoComplete="email" placeholder="you@email.com" value={email} onChange={(e) => { setEmail(e.target.value); if (state === "done") setState("idle"); }}
          aria-invalid={!!error} aria-describedby={error ? "nl-error" : compact ? undefined : "nl-hint"}
          className="min-w-0 flex-1 bg-transparent px-4 text-sm text-white outline-none placeholder:text-white/45" />
        <button type="submit" disabled={state === "busy"} className="hero-pill inline-flex h-9 shrink-0 items-center gap-1.5 rounded-full bg-white px-4 text-sm font-semibold text-[#030a2c] sm:px-5">
          {state === "done" ? <><Check className="size-4" /> Subscribed</> : <>Subscribe <ArrowRight className="size-4" /></>}
        </button>
      </div>
      {error ? <p id="nl-error" role="alert" className="mt-2 text-xs text-[#ffb4b4]">{error}</p> : !compact && <p id="nl-hint" className="mt-2 text-xs text-white/55">No spam. Unsubscribe any time.</p>}
    </form>
  );
}
