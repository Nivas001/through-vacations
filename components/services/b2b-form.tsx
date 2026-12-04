"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import { ArrowLeft, ArrowRight, ArrowUpRight, Check, CheckCircle2, ChevronDown, Loader2, Mail, MessageCircle } from "lucide-react";
import { Button, buttonVariants } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { COMPANY, whatsappLink } from "@/lib/site";
import { cn } from "@/lib/utils";

type Field = {
  name: string;
  label: string;
  placeholder: string;
  type?: "text" | "email" | "tel" | "number";
  autoComplete?: string;
  maxLength?: number;
  options?: string[];
  multiline?: boolean;
  optional?: boolean;
};

type Step = { title: string; description: string; action: string; fields: Field[] };
type QuoteControl = HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement;
type QuoteResult = { reference: string; summary: string };

const steps: Step[] = [
  {
    title: "Agency details",
    description: "Who should receive the quote?",
    action: "Continue to trip details",
    fields: [
      { name: "agencyName", label: "Agency or company name", placeholder: "e.g. Horizon Travel", autoComplete: "organization", maxLength: 160 },
      { name: "contactPerson", label: "Contact person", placeholder: "Full name", autoComplete: "name", maxLength: 120 },
      { name: "phone", label: "Phone or WhatsApp", placeholder: "+91", type: "tel", autoComplete: "tel", maxLength: 30 },
      { name: "email", label: "Agency email", placeholder: "name@agency.com", type: "email", autoComplete: "email", maxLength: 160 },
    ],
  },
  {
    title: "Trip details",
    description: "Where and when is your group travelling?",
    action: "Continue to services",
    fields: [
      { name: "destination", label: "Destinations", placeholder: "e.g. Puducherry and Tamil Nadu", maxLength: 200 },
      { name: "travelDates", label: "Travel dates or duration", placeholder: "e.g. 15–18 Jan or 4 days", maxLength: 120 },
      { name: "passengers", label: "Number of guests", placeholder: "e.g. 10", type: "number" },
      { name: "pickupDrop", label: "Pickup and drop-off", placeholder: "e.g. Chennai Airport → Puducherry", maxLength: 160 },
    ],
  },
  {
    title: "Service preferences",
    description: "Tell us what to include in your net quote.",
    action: "Submit quote brief",
    fields: [
      {
        name: "hotelCategory", label: "Hotel category", placeholder: "Select a hotel category",
        options: ["Budget Hotel", "Standard Hotel", "3-Star Standard", "4-Star Deluxe", "5-Star / Premium Resort", "Beach Resort", "Homestay / Villa", "Group Accommodation"],
      },
      { name: "roomConfig", label: "Room configuration", placeholder: "e.g. 5 twin rooms", maxLength: 120 },
      {
        name: "vehicle", label: "Vehicle", placeholder: "Select a vehicle",
        options: ["Sedan", "SUV", "Innova / Crysta", "Tempo Traveller (12–17 seater)", "Mini Bus (21–25 seater)", "35-Seater AC Bus", "35-Seater Non-AC Bus", "Tourist Coach (45+ seater)", "2-Wheeler Bikes (Puducherry)"],
      },
      {
        name: "mealPlan", label: "Meal plan", placeholder: "Select a meal plan",
        options: ["EP (Room only)", "CP (Breakfast)", "MAP (Breakfast + Dinner)", "AP (All meals)"],
      },
      { name: "sightseeing", label: "Sightseeing and special requests", placeholder: "e.g. Local guide, entry tickets or an early check-in", multiline: true, optional: true, maxLength: 1000 },
      { name: "budget", label: "Target net budget", placeholder: "e.g. ₹5,500 per guest", optional: true, maxLength: 120 },
    ],
  },
];

const lastStep = steps.length - 1;
const quoteError = "Could not submit the quote brief. Please try again.";
const b2bEmail = COMPANY.emails.b2b;
const panelHeading = "scroll-mt-36 font-display text-[clamp(2.15rem,4vw,3.5rem)] leading-none font-extrabold tracking-tight";

function QuoteField({ field }: { field: Field }) {
  const { name, label, placeholder, type, autoComplete, maxLength, options, multiline, optional } = field;
  const control = { id: `b2b-${name}`, name, required: !optional };
  const numberLimits = type === "number" ? { min: 1, max: 500, step: 1 } : undefined;

  return (
    <div className={cn("b2b-field", "grid content-start gap-2", multiline && "sm:col-span-2")}>
      <Label htmlFor={control.id} className="flex-wrap gap-x-2 gap-y-1 leading-snug font-bold">
        {label}
        {optional && <span className="text-xs font-medium text-muted-foreground">Optional</span>}
      </Label>
      {options ? (
        <div className="relative min-w-0">
          <select
            {...control}
            defaultValue=""
            className={cn("b2b-control", "w-full appearance-none rounded-lg border bg-background py-2 pr-8 pl-3 text-base outline-none invalid:text-muted-foreground focus-visible:ring-3 focus-visible:ring-ring/50 md:text-sm")}
          >
            <option value="" disabled>{placeholder}</option>
            {options.map((option) => <option value={option} key={option}>{option}</option>)}
          </select>
          <ChevronDown aria-hidden="true" className="pointer-events-none absolute top-1/2 right-3 size-4 -translate-y-1/2 text-muted-foreground" />
        </div>
      ) : multiline ? (
        <Textarea {...control} className={cn("b2b-control", "min-h-24 px-3 py-2.5")} maxLength={maxLength} rows={3} placeholder={placeholder} />
      ) : (
        <Input {...control} {...numberLimits} className={cn("b2b-control", "h-12 px-3")} type={type ?? "text"} autoComplete={autoComplete} maxLength={maxLength} placeholder={placeholder} />
      )}
    </div>
  );
}

export function B2bForm() {
  const [step, setStep] = useState(0);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState("");
  const [result, setResult] = useState<QuoteResult | null>(null);
  const inFlight = useRef(false);
  const heading = useRef<HTMLHeadingElement>(null);
  const nextFocus = useRef<"heading" | QuoteControl | null>(null);

  useEffect(() => {
    const target = nextFocus.current;
    nextFocus.current = null;
    if (target === "heading") heading.current?.focus();
    else target?.reportValidity();
  }, [step, result]);

  function moveTo(index: number, focus: "heading" | QuoteControl = "heading") {
    nextFocus.current = focus;
    setError("");
    setStep(index);
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (inFlight.current) return;

    const form = event.currentTarget;
    const controls = form.querySelectorAll<QuoteControl>(
      step === lastStep ? "input, select, textarea" : `[data-quote-step="${step}"] :is(input, select, textarea)`,
    );

    for (const control of controls) {
      const whitespaceOnly = control.required && control.value.length > 0 && !control.value.trim();
      control.setCustomValidity(whitespaceOnly ? "Enter a value for this field." : "");
      if (control.validity.valid) continue;

      const fieldStep = Number(control.closest<HTMLElement>("[data-quote-step]")?.dataset.quoteStep);
      if (fieldStep !== step) moveTo(fieldStep, control);
      else control.reportValidity();
      return;
    }

    if (step < lastStep) {
      moveTo(step + 1);
      return;
    }

    const fields = new FormData(form);
    inFlight.current = true;
    setSending(true);
    setError("");

    try {
      const response = await fetch("/api/services", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...Object.fromEntries(fields), kind: "b2b", passengers: Number(fields.get("passengers")) }),
      });
      const data = await response.json().catch(() => null);
      if (!response.ok || typeof data?.reference !== "string" || typeof data.summary !== "string") {
        setError(typeof data?.error === "string" ? data.error : quoteError);
        return;
      }
      nextFocus.current = "heading";
      setResult({ reference: data.reference, summary: data.summary });
    } catch {
      setError(quoteError);
    } finally {
      inFlight.current = false;
      setSending(false);
    }
  }

  return (
    <section id="quote" aria-labelledby="b2b-quote-heading" className={"b2b-anchor b2b-quote-layout rounded-3xl border bg-card shadow-sm"}>
      <header className="b2b-hero">
        <p className="flex items-center gap-2 text-[11px] font-extrabold tracking-[.15em] text-blue-100 uppercase">
          <span aria-hidden="true" className="size-1.5 rounded-full bg-sun" /> B2B Quote Desk
        </p>
        <h1 id="b2b-quote-heading" className="mt-3 max-w-[14ch] font-display text-[clamp(2.4rem,4.4vw,3.9rem)] leading-none font-extrabold tracking-[-.045em]">
          Get South India partner rates
        </h1>
        <p className="mt-3 max-w-[32ch] text-sm leading-relaxed text-blue-50">Tell us about your group and the services you need.</p>

        <ol className="b2b-progress" aria-label="Quote progress">
          {steps.map(({ title }, index) => {
            const completed = Boolean(result) || index < step;

            return (
              <li key={title} aria-current={!result && step === index ? "step" : undefined}>
                <span className="b2b-progress-number" aria-hidden="true">
                  {completed ? <Check className="size-4" /> : index + 1}
                </span>
                {title}
                {completed && <span className="sr-only">completed</span>}
              </li>
            );
          })}
        </ol>

        <a href={`mailto:${b2bEmail}`} className="mt-auto inline-flex min-h-10 items-center gap-2 rounded-sm text-sm font-bold text-white underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-sun">
          <Mail aria-hidden="true" className="size-4" /> Email the B2B desk <ArrowUpRight aria-hidden="true" className="size-3.5" />
        </a>
      </header>

      <div className="b2b-form-panel">
        {result ? (
          <div>
            <CheckCircle2 aria-hidden="true" className="size-10 text-emerald-700 dark:text-emerald-400" />
            <p className="mt-4 mb-2 font-mono text-xs font-bold tracking-wider text-brand uppercase">B2B Ref · {result.reference}</p>
            <h2 ref={heading} tabIndex={-1} className={panelHeading}>Quote brief received</h2>
            <p className="mt-3 text-sm leading-relaxed text-muted-foreground">
              The B2B desk has received your brief for <strong>{result.summary}</strong> and will reply with net partner rates.
            </p>
            <div className="mt-6 flex flex-wrap gap-3">
              <a href={whatsappLink(`Hi Through Vacations B2B Desk! Our agency submitted B2B ref ${result.reference} (${result.summary}).`)}
                target="_blank" rel="noopener noreferrer" className={cn(buttonVariants({ variant: "outline", size: "lg" }), "h-auto min-h-11 rounded-lg whitespace-normal")}>
                <MessageCircle aria-hidden="true" className="size-4" /> Connect on B2B WhatsApp
              </a>
              <Button type="button" variant="outline" size="lg" className="h-auto min-h-11 rounded-lg whitespace-normal" onClick={() => {
                moveTo(0);
                setResult(null);
              }}>
                Start another brief
              </Button>
            </div>
          </div>
        ) : (
          <form method="post" noValidate onSubmit={handleSubmit}>
            <p aria-live="polite" className="inline-flex rounded-md bg-secondary px-2.5 py-1.5 text-xs font-extrabold text-secondary-foreground">
              Step {step + 1} of {steps.length}
            </p>

            {steps.map(({ title, description, fields }, index) => (
              <section key={title} data-quote-step={index} hidden={step !== index} aria-labelledby={`b2b-step-${index}`} className="mt-4">
                <h2 id={`b2b-step-${index}`} ref={step === index ? heading : undefined} tabIndex={-1} className={panelHeading}>{title}</h2>
                <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{description}</p>
                <fieldset disabled={sending} className="mt-6 grid min-w-0 grid-cols-1 gap-x-4 gap-y-5 sm:grid-cols-2">
                  {fields.map((field) => <QuoteField key={field.name} field={field} />)}
                </fieldset>
              </section>
            ))}

            {error && (
              <p role="alert" className="mt-5 rounded-lg border border-destructive/30 bg-destructive/10 px-3 py-2.5 text-sm font-medium text-foreground">
                {error} <a href={`mailto:${b2bEmail}`} className="font-bold underline underline-offset-2">Email the B2B desk</a>
              </p>
            )}

            <div className="mt-7 flex flex-wrap gap-2.5">
              {step > 0 && (
                <Button type="button" variant="outline" size="lg" className="min-h-12 rounded-lg" disabled={sending} onClick={() => moveTo(step - 1)}>
                  <ArrowLeft aria-hidden="true" className="size-4" /> Back
                </Button>
              )}
              <Button type="submit" size="lg" className="min-h-12 rounded-lg whitespace-normal" disabled={sending}>
                {sending ? "Sending quote brief…" : steps[step].action}
                {sending ? <Loader2 aria-hidden="true" className="size-4 motion-safe:animate-spin" /> : <ArrowRight aria-hidden="true" className="size-4" />}
              </Button>
            </div>
          </form>
        )}
      </div>
    </section>
  );
}
