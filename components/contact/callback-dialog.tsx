"use client";
import { useEffect, useState } from "react";
import { CheckCircle2, PhoneCall } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { IndiaPhoneInput } from "@/components/ui/india-phone-input";
import { Input } from "@/components/ui/input";
import { INDIA_PHONE_ERROR, isValidIndianMobile, toCanonicalIndianPhone } from "@/lib/phone";
import { branchForCity } from "@/lib/site";
import type { BranchId } from "@/lib/types";
import { cn } from "@/lib/utils";

const EVENT = "tv:callback";
/** Opens the call-back form from anywhere; pass what they were looking at. */
export const openCallback = (about?: string) => window.dispatchEvent(new CustomEvent(EVENT, { detail: about }));

const slots = ["Morning", "Afternoon", "Evening"] as const;

export function CallbackButton({ about, className, children }: { about?: string; className?: string; children: React.ReactNode }) {
  return <button type="button" onClick={() => openCallback(about)} className={className}>{children}</button>;
}

export function CallbackDialog() {
  const [open, setOpen] = useState(false);
  const [about, setAbout] = useState<string | undefined>();
  const [done, setDone] = useState(false);
  const [v, setV] = useState({ name: "", phone: "", city: "", slot: "Morning" as (typeof slots)[number], branch: "auto" as BranchId | "auto" });
  const [tried, setTried] = useState(false);
  const [busy, setBusy] = useState(false);
  const [submitError, setSubmitError] = useState("");

  useEffect(() => {
    const on = (e: Event) => { setAbout((e as CustomEvent<string | undefined>).detail); setDone(false); setTried(false); setSubmitError(""); setOpen(true); };
    window.addEventListener(EVENT, on);
    return () => window.removeEventListener(EVENT, on);
  }, []);

  const bad = { name: v.name.trim().length < 2, phone: !isValidIndianMobile(v.phone) };

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setTried(true);
    setSubmitError("");
    if (bad.name || bad.phone || busy) return;
    setBusy(true);
    try {
      const res = await fetch("/api/services", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          kind: "callback",
          name: v.name.trim(),
          phone: toCanonicalIndianPhone(v.phone),
          when: v.slot,
          topic: `${about ? about : "General trip enquiry"}${v.city ? ` (${v.city})` : ""}`,
          branch: v.branch === "auto" ? branchForCity(v.city) : v.branch,
        }),
      });
      if (!res.ok) {
        const data = (await res.json().catch(() => ({}))) as { error?: string };
        setSubmitError(data.error || "Could not schedule callback right now.");
        return;
      }
      setDone(true);
      setV((x) => ({ ...x, name: "", phone: "", city: "" }));
    } catch {
      setSubmitError("Network error. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  const err = (k: keyof typeof bad) => (tried && bad[k] ? "border-destructive ring-3 ring-destructive/20" : "");

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogContent className="sm:max-w-md">
        {done ? (
          <div className="py-4 text-center">
            <CheckCircle2 className="mx-auto size-12 text-brand" />
            <DialogTitle className="mt-4 font-display text-3xl font-extrabold">We will call you</DialogTitle>
            <DialogDescription className="mt-2">A planner will ring you in the {v.slot.toLowerCase()}, usually within one working day.</DialogDescription>
            <Button className="mt-6 rounded-full px-6" onClick={() => setOpen(false)}>Done</Button>
          </div>
        ) : (
          <>
            <DialogHeader>
              <span className="grid size-11 place-items-center rounded-2xl bg-secondary text-brand"><PhoneCall className="size-5" /></span>
              <DialogTitle className="mt-2 font-display text-3xl font-extrabold">Request a call back</DialogTitle>
              <DialogDescription>{about ? `About ${about}. ` : ""}Leave your number and a planner will call you, no obligation.</DialogDescription>
            </DialogHeader>
            <form onSubmit={submit} noValidate className="grid gap-4">
              <label className="block space-y-1.5">
                <span className="text-sm font-medium">Your name *</span>
                <Input autoComplete="name" className={"h-11 " + err("name")} value={v.name} onChange={(e) => setV({ ...v, name: e.target.value })} />
                {tried && bad.name && <span role="alert" className="block text-xs font-medium text-destructive">Enter your name (at least 2 characters)</span>}
              </label>
              <div className="space-y-1.5">
                <span className="block text-sm font-medium">Phone / WhatsApp *</span>
                <IndiaPhoneInput
                  value={v.phone}
                  onChange={(phone) => setV({ ...v, phone })}
                  error={tried && bad.phone ? INDIA_PHONE_ERROR : undefined}
                />
              </div>
              <label className="block space-y-1.5"><span className="text-sm font-medium">City (optional)</span><Input autoComplete="address-level2" className="h-11" value={v.city} onChange={(e) => setV({ ...v, city: e.target.value })} /></label>
              <div role="radiogroup" aria-label="Best time to call">
                <p className="mb-1.5 text-sm font-medium">Best time to call</p>
                <div className="grid grid-cols-3 gap-2">
                  {slots.map((s) => <button key={s} type="button" role="radio" aria-checked={v.slot === s} onClick={() => setV({ ...v, slot: s })} className={cn("h-10 rounded-xl border text-sm font-semibold transition", v.slot === s ? "border-primary bg-primary text-primary-foreground" : "hover:border-primary/50")}>{s}</button>)}
                </div>
              </div>
              {submitError && <p role="alert" className="text-xs font-medium text-destructive">{submitError}</p>}
              <Button type="submit" size="lg" disabled={busy} className="h-11 rounded-full">{busy ? "Scheduling…" : "Call me back"}</Button>
            </form>
          </>
        )}
      </DialogContent>
    </Dialog>
  );
}
