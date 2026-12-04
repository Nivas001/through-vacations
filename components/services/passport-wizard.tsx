"use client";

import { useEffect, useRef, useState, type CSSProperties, type FormEvent } from "react";
import { ArrowLeft, ArrowRight, ArrowUpRight, Check, CheckCircle2, FileCheck2, Loader2, Mail, MessageCircle, ShieldCheck } from "lucide-react";
import { Button, buttonVariants } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { COMPANY, whatsappLink } from "@/lib/site";
import { cn } from "@/lib/utils";
import "./service-wizard.css";

type ServiceKey = "Fresh Passport" | "Renewal" | "Reissue / Damaged / Lost" | "Minor Passport" | "Appointment Guidance";
type Urgency = "Normal" | "Tatkaal";
type Result = { reference: string; summary: string };

const serviceOptions: Array<{ key: ServiceKey; hint: string }> = [
  { key: "Fresh Passport", hint: "Applying for an Indian passport for the first time" },
  { key: "Renewal", hint: "Expiring soon or pages full — renew before travel" },
  { key: "Reissue / Damaged / Lost", hint: "Address/name change, damaged booklet, or lost report" },
  { key: "Minor Passport", hint: "Passport for children under 18 with parent annexures" },
  { key: "Appointment Guidance", hint: "Help with PSK / POPSK slots and form review" },
];

const checklists: Record<ServiceKey, string[]> = {
  "Fresh Passport": [
    "Proof of Present Address (Aadhaar, utility bill, bank passbook, or voter ID)",
    "Proof of Date of Birth (Birth certificate, 10th mark sheet, PAN, or Aadhaar)",
    "ECNR eligibility proof if applicable (10th pass certificate or higher)",
    "Active mobile number & email for Passport Seva OTP and slot confirmation",
  ],
  Renewal: [
    "Original existing passport (with copies of first two & last two pages)",
    "Current address proof if your address changed from the old passport",
    "ECNR or spouse name update supporting documents, if required",
  ],
  "Reissue / Damaged / Lost": [
    "Original damaged passport OR Police FIR / Lost Report copy (if lost)",
    "Annexure F declaration form (our desk guides you on preparing it)",
    "Valid address and date of birth proofs (Aadhaar / PAN / Voter ID)",
  ],
  "Minor Passport": [
    "Minor's Birth Certificate and Aadhaar card",
    "Parents' original passports & copies plus current address proof",
    "Annexure D signed by both parents (or Annexure C where applicable)",
  ],
  "Appointment Guidance": [
    "Existing Passport Seva Application Reference Number (ARN), if started",
    "Preferred PSK / POPSK centre (Puducherry, Chennai, Trichy, Villupuram)",
    "Preferred dates for biometric verification visit",
  ],
};

const stepMeta = [
  { title: "Service & speed", description: "Choose the passport service and timeline you need.", action: "Review document checklist" },
  { title: "Document checklist", description: "Tick the documents you already have ready — we help with the rest.", action: "Continue to applicant details" },
  { title: "Applicant details", description: "Share where our Puducherry desk can reach you.", action: "Request passport support" },
];

const headingCls = "scroll-mt-36 font-display text-[clamp(2rem,3.8vw,3.15rem)] leading-none font-extrabold tracking-tight";

export function PassportWizard() {
  const [step, setStep] = useState(0);
  const [serviceType, setServiceType] = useState<ServiceKey>("Fresh Passport");
  const [urgency, setUrgency] = useState<Urgency>("Normal");
  const [checked, setChecked] = useState<Record<string, boolean>>({});
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [city, setCity] = useState("Puducherry");
  const [email, setEmail] = useState("");
  const [notes, setNotes] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [done, setDone] = useState<Result | null>(null);
  const headingRef = useRef<HTMLHeadingElement>(null);

  useEffect(() => {
    if (step > 0 || done) headingRef.current?.focus();
  }, [step, done]);

  const docs = checklists[serviceType];
  const readyCount = docs.filter((d) => checked[`${serviceType}:${d}`]).length;

  function toggleDoc(item: string) {
    const key = `${serviceType}:${item}`;
    setChecked((prev) => ({ ...prev, [key]: !prev[key] }));
  }

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    if (busy) return;
    setError("");
    if (step < stepMeta.length - 1) {
      setStep((s) => s + 1);
      return;
    }

    if (!name.trim()) return setError("Enter the applicant's full name.");
    if (!phone.trim() || phone.replace(/\D/g, "").length < 7) return setError("Enter a valid phone or WhatsApp number.");
    if (!city.trim()) return setError("Enter your city or preferred PSK district.");

    setBusy(true);
    try {
      const readinessNote = `[Checklist: ${readyCount}/${docs.length} ready]${notes.trim() ? ` ${notes.trim()}` : ""}`;
      const res = await fetch("/api/services", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          kind: "passport",
          serviceType,
          urgency,
          city: city.trim(),
          name: name.trim(),
          phone: phone.trim(),
          email: email.trim(),
          notes: readinessNote,
        }),
      });
      const data = (await res.json().catch(() => null)) as { reference?: string; summary?: string; error?: string } | null;
      if (!res.ok || !data?.reference || !data.summary) {
        setError(data?.error || "Could not submit your passport request. Please try again.");
        return;
      }
      setDone({ reference: data.reference, summary: data.summary });
    } catch {
      setError("Could not reach our desk right now. Please try again or message us on WhatsApp.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <section
      id="passport-desk"
      aria-labelledby="passport-desk-heading"
      className="srv-anchor srv-wizard-layout rounded-3xl border bg-card shadow-sm"
      style={{ "--srv-hero-img": 'url("/media/singapore.webp")' } as CSSProperties}
    >
      <header className="srv-hero">
        <p className="flex items-center gap-2 text-[11px] font-extrabold tracking-[.15em] text-blue-100 uppercase">
          <span aria-hidden="true" className="size-1.5 rounded-full bg-sun" /> Passport Assistance
        </p>
        <h1 id="passport-desk-heading" className="mt-3 max-w-[14ch] font-display text-[clamp(2.3rem,4.3vw,3.75rem)] leading-none font-extrabold tracking-[-.045em]">
          Passport help, step by step
        </h1>
        <p className="mt-3 max-w-[34ch] text-sm leading-relaxed text-blue-50">
          Document checklists, accurate form review, and Passport Seva appointment guidance from our Puducherry desk.
        </p>

        <ol className="srv-progress" aria-label="Passport support progress">
          {stepMeta.map(({ title }, index) => {
            const completed = Boolean(done) || index < step;
            return (
              <li key={title} aria-current={!done && step === index ? "step" : undefined}>
                <span className="srv-progress-num" aria-hidden="true">
                  {completed ? <Check className="size-4" /> : index + 1}
                </span>
                {title}
                {completed && <span className="sr-only">completed</span>}
              </li>
            );
          })}
        </ol>

        <a
          href={`mailto:${COMPANY.emails.general}`}
          className="mt-auto inline-flex min-h-10 items-center gap-2 rounded-sm text-sm font-bold text-white underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-sun"
        >
          <Mail aria-hidden="true" className="size-4" /> Email the passport desk <ArrowUpRight aria-hidden="true" className="size-3.5" />
        </a>
      </header>

      <div className="srv-form-panel">
        {done ? (
          <div>
            <CheckCircle2 aria-hidden="true" className="size-10 text-emerald-700 dark:text-emerald-400" />
            <p className="mt-4 mb-2 font-mono text-xs font-bold tracking-wider text-brand uppercase">Passport Ref · {done.reference}</p>
            <h2 ref={headingRef} tabIndex={-1} className={headingCls}>Assistance request received</h2>
            <p className="mt-3 text-sm leading-relaxed text-muted-foreground">
              Our team will review your requirement for <strong>{done.summary}</strong> and contact you with document verification and appointment steps.
            </p>
            <div className="mt-7 flex flex-wrap gap-3">
              <a
                href={whatsappLink(`Hi Through Vacations! My passport assistance ref is ${done.reference} (${done.summary}).`)}
                target="_blank"
                rel="noopener noreferrer"
                className={cn(buttonVariants({ variant: "default", size: "lg" }), "min-h-12 rounded-lg")}
              >
                <MessageCircle aria-hidden="true" className="size-4" /> Chat on WhatsApp
              </a>
              <Button type="button" variant="outline" size="lg" className="min-h-12 rounded-lg" onClick={() => { setDone(null); setStep(0); }}>
                Start another request
              </Button>
            </div>
          </div>
        ) : (
          <form onSubmit={onSubmit} noValidate>
            <p aria-live="polite" className="inline-flex rounded-md bg-secondary px-2.5 py-1.5 text-xs font-extrabold text-secondary-foreground">
              Step {step + 1} of {stepMeta.length}
            </p>

            <h2 ref={headingRef} tabIndex={-1} className={cn(headingCls, "mt-4")}>{stepMeta[step].title}</h2>
            <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{stepMeta[step].description}</p>

            {step === 0 && (
              <div className="mt-7 space-y-6">
                <div className="grid gap-2.5" role="radiogroup" aria-label="Passport service type">
                  {serviceOptions.map((opt) => {
                    const active = serviceType === opt.key;
                    return (
                      <button
                        key={opt.key}
                        type="button"
                        role="radio"
                        aria-checked={active}
                        onClick={() => setServiceType(opt.key)}
                        className={cn(
                          "flex items-center justify-between gap-4 rounded-xl border px-4 py-3.5 text-left transition",
                          active ? "border-primary bg-primary/5 ring-2 ring-primary/20" : "bg-background hover:border-primary/40 hover:bg-muted/40",
                        )}
                      >
                        <div>
                          <p className="text-sm font-extrabold">{opt.key}</p>
                          <p className="mt-0.5 text-xs text-muted-foreground">{opt.hint}</p>
                        </div>
                        <span className={cn("grid size-5 shrink-0 place-items-center rounded-full border", active ? "border-primary bg-primary text-primary-foreground" : "border-muted-foreground/40")}>
                          {active && <Check className="size-3" />}
                        </span>
                      </button>
                    );
                  })}
                </div>

                <div>
                  <Label className="mb-2.5 block font-bold">Application speed</Label>
                  <div className="grid grid-cols-2 gap-3" role="radiogroup" aria-label="Application speed">
                    {(["Normal", "Tatkaal"] as Urgency[]).map((u) => (
                      <button
                        key={u}
                        type="button"
                        role="radio"
                        aria-checked={urgency === u}
                        onClick={() => setUrgency(u)}
                        className={cn(
                          "min-h-12 rounded-xl border px-4 text-sm font-extrabold transition",
                          urgency === u ? "border-primary bg-primary text-primary-foreground shadow-sm" : "bg-background hover:border-primary/50",
                        )}
                      >
                        {u} {u === "Tatkaal" ? "(Urgent)" : "(Standard)"}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            )}

            {step === 1 && (
              <div className="mt-7 space-y-4">
                <div className="flex items-center justify-between rounded-xl bg-secondary/70 px-4 py-3 text-xs font-bold">
                  <span className="flex items-center gap-2 text-brand"><FileCheck2 className="size-4" /> {serviceType} · {urgency}</span>
                  <span>{readyCount} of {docs.length} ready</span>
                </div>
                <ul className="space-y-3">
                  {docs.map((item) => {
                    const isChecked = Boolean(checked[`${serviceType}:${item}`]);
                    return (
                      <li key={item}>
                        <label className={cn("flex cursor-pointer items-start gap-3.5 rounded-xl border p-4 text-sm transition", isChecked ? "border-emerald-500/50 bg-emerald-500/5" : "bg-background hover:border-primary/40")}>
                          <input
                            type="checkbox"
                            checked={isChecked}
                            onChange={() => toggleDoc(item)}
                            className="mt-0.5 size-4 shrink-0 rounded accent-primary"
                          />
                          <span className={cn("leading-relaxed", isChecked && "text-muted-foreground line-through")}>{item}</span>
                        </label>
                      </li>
                    );
                  })}
                </ul>
                <p className="text-xs leading-relaxed text-muted-foreground">
                  Missing something? No problem—continue to Step 3 and our team will guide you on accepted alternate proofs.
                </p>
              </div>
            )}

            {step === 2 && (
              <div className="mt-7 grid gap-x-5 gap-y-5 sm:grid-cols-2">
                <div className="grid gap-2">
                  <Label htmlFor="pp-name" className="font-bold">Applicant full name</Label>
                  <Input id="pp-name" autoComplete="name" className="srv-control h-12 px-3.5" value={name} onChange={(e) => setName(e.target.value)} placeholder="As printed on Aadhaar / ID" required />
                </div>
                <div className="grid gap-2">
                  <Label htmlFor="pp-phone" className="font-bold">Phone or WhatsApp</Label>
                  <Input id="pp-phone" type="tel" autoComplete="tel" className="srv-control h-12 px-3.5" value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="+91" required />
                </div>
                <div className="grid gap-2">
                  <Label htmlFor="pp-city" className="font-bold">City / District</Label>
                  <Input id="pp-city" className="srv-control h-12 px-3.5" value={city} onChange={(e) => setCity(e.target.value)} placeholder="Puducherry, Cuddalore, Chennai..." required />
                </div>
                <div className="grid gap-2">
                  <Label htmlFor="pp-email" className="flex items-center gap-2 font-bold">
                    Email <span className="text-xs font-medium text-muted-foreground">Optional</span>
                  </Label>
                  <Input id="pp-email" type="email" autoComplete="email" className="srv-control h-12 px-3.5" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@example.com" />
                </div>
                <div className="grid gap-2 sm:col-span-2">
                  <Label htmlFor="pp-notes" className="flex items-center gap-2 font-bold">
                    Additional notes <span className="text-xs font-medium text-muted-foreground">Optional</span>
                  </Label>
                  <Textarea id="pp-notes" rows={3} className="srv-control min-h-24 px-3.5 py-2.5" value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="Upcoming travel date, preferred PSK office, or document questions..." />
                </div>
              </div>
            )}

            {error && (
              <p role="alert" className="mt-5 rounded-lg border border-destructive/30 bg-destructive/10 px-3.5 py-2.5 text-sm font-medium text-foreground">
                {error}
              </p>
            )}

            <div className="mt-8 flex flex-wrap items-center gap-3">
              {step > 0 && (
                <Button type="button" variant="outline" size="lg" className="min-h-12 rounded-lg px-5" disabled={busy} onClick={() => { setError(""); setStep((s) => s - 1); }}>
                  <ArrowLeft aria-hidden="true" className="size-4" /> Back
                </Button>
              )}
              <Button type="submit" size="lg" className="min-h-12 rounded-lg px-6" disabled={busy}>
                {busy ? "Submitting request…" : stepMeta[step].action}
                {busy ? <Loader2 aria-hidden="true" className="size-4 animate-spin" /> : <ArrowRight aria-hidden="true" className="size-4" />}
              </Button>
            </div>

            <p className="mt-5 flex items-start gap-2 text-xs leading-relaxed text-muted-foreground">
              <ShieldCheck aria-hidden="true" className="mt-0.5 size-4 shrink-0 text-brand" />
              <span>
                <strong>Important notice:</strong> Passport applications and appointments are subject to official Passport Seva procedures and availability. Passport issuance and approval remain solely the responsibility of the Government of India.
              </span>
            </p>
          </form>
        )}
      </div>
    </section>
  );
}
