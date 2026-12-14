"use client";
import { useRef, useState } from "react";
import { useForm, Controller } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { ArrowLeft, ArrowRight, CheckCircle2, Copy, MessageCircle } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { IndiaPhoneInput } from "@/components/ui/india-phone-input";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Counter } from "@/components/packages/booking-widget";
import { ExternalButton, LinkButton } from "@/components/brand/link-button";
import { OfficePicker, type OfficeChoice } from "@/components/contact/office-picker";
import { whatsappLink } from "@/lib/site";
import { postTravel } from "@/lib/travel/client";
import { quoteSchema, type QuoteInput } from "@/lib/validation";
import type { Enquiry, TravelStyle } from "@/lib/types";
import { cn } from "@/lib/utils";

const styles: TravelStyle[] = ["Solo", "Couples", "Honeymoon", "Family", "Friends", "Group", "Corporate", "Student"];
const currencies = ["INR", "USD", "SGD", "AED", "GBP"];
const stepFields: (keyof QuoteInput)[][] = [["destinations", "dates"], ["travellers", "budget"], ["name", "email", "phone", "departureCity", "departureCountry"]];
const titles = ["Where to?", "Who and how much?", "How do we reach you?"];

export function QuoteForm({ prefill, dates, travellers, notes, presetStyles }: { prefill?: string; dates?: string; travellers?: number; notes?: string; presetStyles?: string[] }) {
  const [step, setStep] = useState(0);
  const [done, setDone] = useState<Enquiry | null>(null);
  const [busy, setBusy] = useState(false);
  const [submitError, setSubmitError] = useState("");
  const requestKey = useRef<string | null>(null);
  const [office, setOffice] = useState<OfficeChoice>("auto");
  const form = useForm<QuoteInput>({
    resolver: zodResolver(quoteSchema) as never,
    defaultValues: {
      destinations: prefill ?? "", dates: dates ?? "", flexibleDates: false, travellers: travellers ?? 2, budget: "", currency: "INR",
      styles: (presetStyles ?? []) as never, name: "", email: "", phone: "", departureCity: "", departureCountry: "India", notes: notes ?? "",
    },
    mode: "onTouched",
  });
  const { register, control, formState: { errors } } = form;

  async function next() {
    if (!(await form.trigger(stepFields[step]))) return;
    setStep((s) => s + 1);
  }
  async function submit() {
    if (!(await form.trigger())) return;
    setBusy(true);
    setSubmitError("");
    requestKey.current ??= crypto.randomUUID();
    try {
      setDone(await postTravel<Enquiry>("quote", { ...form.getValues(), requestKey: requestKey.current, ...(office !== "auto" && { branch: office }) }));
    } catch (cause) {
      setSubmitError(cause instanceof Error ? cause.message : "We couldn’t send your request. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  if (done)
    return (
      <div className="rounded-3xl border bg-card p-8 text-center sm:p-12">
        <CheckCircle2 className="mx-auto size-14 text-brand" />
        <h2 className="mt-5 text-5xl font-extrabold">Quote request sent</h2>
        <p className="mx-auto mt-3 max-w-md text-muted-foreground">A planner will review it and get in touch with a personal itinerary and price. Nothing has been charged.</p>
        <button className="mx-auto mt-7 inline-flex max-w-full items-center gap-2 break-all rounded-2xl bg-secondary px-4 py-3 font-mono text-base font-extrabold text-secondary-foreground sm:text-xl" onClick={() => { navigator.clipboard?.writeText(done.reference); toast.success("Reference copied"); }}>
          {done.reference} <Copy className="size-4 shrink-0" />
        </button>
        <div className="mt-8 flex flex-wrap justify-center gap-3">
          <ExternalButton href={whatsappLink(`Hi Through Vacations! My custom quote reference is ${done.reference} for ${done.destinations} (${done.travellers} travellers).`)} className="h-11 rounded-full bg-[#25D366] px-6 text-white hover:bg-[#1fb85a]">
            <MessageCircle className="size-4" /> Continue on WhatsApp
          </ExternalButton>
          <LinkButton href="/profile" variant="outline" className="h-11 rounded-full border-2 px-6">Track in Profile</LinkButton>
        </div>
        <p className="mt-4 text-xs text-muted-foreground">Signed-in users can track this request anytime inside Profile.</p>
      </div>
    );

  return (
    <div className="rounded-3xl border bg-card p-4 sm:p-6 lg:p-10">
      {submitError && <p role="alert" className="mb-4 text-sm text-destructive">{submitError}</p>}
      <div className="mb-5 lg:mb-8 flex items-center gap-3" aria-label={`Step ${step + 1} of 3`}>
        {[0, 1, 2].map((i) => <span key={i} className={cn("h-1.5 flex-1 rounded-full", i <= step ? "bg-primary" : "bg-muted")} />)}
      </div>
      <h2 className="mb-4 text-2xl font-extrabold sm:text-3xl lg:mb-7 lg:text-5xl">{titles[step]}</h2>

      <form onSubmit={(e) => e.preventDefault()} noValidate className="grid gap-4 lg:gap-5 sm:grid-cols-2 max-lg:[&_input]:text-base max-lg:[&_textarea]:text-base">
        {step === 0 && (
          <>
            <div className="sm:col-span-2"><Field label="Destination(s) or idea" error={errors.destinations?.message}><Input placeholder="e.g. Bali, or 'somewhere with mountains'" {...register("destinations")} /></Field></div>
            <Field label="Travel dates" error={errors.dates?.message}><Input placeholder="e.g. 10–17 December" {...register("dates")} /></Field>
            <label className="flex items-center gap-2.5 self-end pb-2.5 text-sm"><input type="checkbox" className="size-4 accent-[var(--primary)]" {...register("flexibleDates")} /> My dates are flexible</label>
            <div className="sm:col-span-2">
              <Label className="mb-2 block">Kind of trip</Label>
              <Controller control={control} name="styles" render={({ field }) => (
                <div className="flex flex-wrap gap-2">
                  {styles.map((s) => {
                    const on = field.value.includes(s);
                    return <button key={s} type="button" aria-pressed={on} onClick={() => field.onChange(on ? field.value.filter((x) => x !== s) : [...field.value, s])} className={cn("rounded-full border px-4 py-1.5 text-sm transition", on ? "border-primary bg-primary text-primary-foreground" : "hover:border-primary/50")}>{s}</button>;
                  })}
                </div>
              )} />
            </div>
          </>
        )}
        {step === 1 && (
          <>
            <div className="sm:col-span-2 sm:max-w-sm">
              <Controller control={control} name="travellers" render={({ field }) => <Counter label="Travellers" sub="Including children" value={field.value} min={1} max={60} onChange={field.onChange} />} />
            </div>
            <Field label="Budget per person (optional)" error={errors.budget?.message}><Input inputMode="numeric" placeholder="e.g. 40000" {...register("budget")} /></Field>
            <Field label="Currency">
              <select className="h-10 w-full rounded-xl border bg-background px-3 text-sm" {...register("currency")}>{currencies.map((c) => <option key={c}>{c}</option>)}</select>
            </Field>
            <div className="sm:col-span-2"><Field label="Anything else? (optional)" error={errors.notes?.message}><Textarea rows={4} maxLength={2000} placeholder="Occasion, must-dos, dietary needs…" {...register("notes")} /></Field></div>
          </>
        )}
        {step === 2 && (
          <>
            <Field label="Full name" error={errors.name?.message}><Input className="h-11" autoComplete="name" {...register("name")} /></Field>
            <Field label="Email" error={errors.email?.message}><Input className="h-11" type="email" autoComplete="email" {...register("email")} /></Field>
            <div className="space-y-1.5">
              <span className="block text-sm font-medium">Phone / WhatsApp</span>
              <Controller
                control={control}
                name="phone"
                render={({ field }) => (
                  <IndiaPhoneInput
                    value={field.value ?? ""}
                    onChange={field.onChange}
                    onBlur={field.onBlur}
                    error={errors.phone?.message}
                  />
                )}
              />
            </div>
            <Field label="Departure city" error={errors.departureCity?.message}><Input className="h-11" {...register("departureCity")} /></Field>
            <Field label="Country of residence" error={errors.departureCountry?.message}><Input className="h-11" {...register("departureCountry")} /></Field>
            <div className="sm:col-span-2"><OfficePicker value={office} onChange={setOffice} /></div>
          </>
        )}
      </form>

      <div className="mt-10 flex items-center justify-between">
        <Button variant="ghost" disabled={step === 0} onClick={() => setStep((s) => s - 1)}><ArrowLeft /> Back</Button>
        {step < 2 ? <Button size="lg" className="h-11 rounded-full px-6" onClick={next}>Continue <ArrowRight /></Button> : <Button size="lg" className="h-11 rounded-full px-6" disabled={busy} onClick={submit}>{busy ? "Sending…" : "Request my quote"}</Button>}
      </div>
    </div>
  );
}

function Field({ label, error, children }: { label: string; error?: string; children: React.ReactNode }) {
  return (<label className="block space-y-1.5"><span className="block text-sm font-medium">{label}</span>{children}{error && <span role="alert" className="block text-xs text-destructive">{error}</span>}</label>);
}
