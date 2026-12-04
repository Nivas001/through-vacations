"use client";
import { useState } from "react";
import { useForm, Controller } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { CheckCircle2, Send } from "lucide-react";
import { Button } from "@/components/ui/button";
import { IndiaPhoneInput } from "@/components/ui/india-phone-input";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { contactSchema, type ContactInput } from "@/lib/validation";

const topics = ["Planning a holiday", "Flight bookings", "B2B partnership", "A booking I made", "Group or corporate trip", "Something else"];

export function ContactForm() {
  const [sent, setSent] = useState<string | null>(null);
  const [submitError, setSubmitError] = useState("");
  const form = useForm<ContactInput>({
    resolver: zodResolver(contactSchema) as never,
    defaultValues: { name: "", email: "", phone: "", subject: topics[0], message: "", branch: "pondicherry" },
    mode: "onTouched",
  });
  const { register, control, formState: { errors, isSubmitting } } = form;

  const onSubmit = form.handleSubmit(async (v) => {
    setSubmitError("");
    const res = await fetch("/api/services", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ kind: "contact", ...v, phone: v.phone ?? "" }),
    });
    if (!res.ok) {
      const data = await res.json().catch(() => ({}));
      setSubmitError((data as { error?: string }).error || "Could not send message right now.");
      return;
    }
    setSent(v.name.split(" ")[0]);
    form.reset();
  });

  if (sent)
    return (
      <div className="grid place-items-center rounded-3xl border bg-card p-8 text-center sm:p-12">
        <CheckCircle2 className="size-14 text-brand" />
        <h2 className="mt-5 text-4xl font-extrabold">Thanks, {sent}!</h2>
        <p className="mt-3 max-w-sm text-muted-foreground">Your message is with the team. We usually reply within a working day, often sooner on WhatsApp.</p>
        <Button variant="outline" className="mt-7 h-11 rounded-full px-6" onClick={() => setSent(null)}>Send another message</Button>
      </div>
    );

  return (
    <form onSubmit={onSubmit} noValidate className="grid gap-5 rounded-3xl border bg-card p-6 sm:grid-cols-2 sm:p-8">
      <div className="sm:col-span-2">
        <h2 className="text-3xl font-extrabold sm:text-4xl">Send us a message</h2>
        <p className="mt-2 text-sm text-muted-foreground">Questions, ideas or anything about a trip. For a full itinerary and price, the <a href="/plan" className="font-semibold text-brand underline-offset-4 hover:underline">quote form</a> is quicker.</p>
      </div>
      <Field label="Your name" error={errors.name?.message}><Input autoComplete="name" className="h-11" {...register("name")} /></Field>
      <Field label="Email" error={errors.email?.message}><Input type="email" autoComplete="email" className="h-11" {...register("email")} /></Field>
      <div className="min-w-0 space-y-1.5">
        <Label>Phone / WhatsApp (optional)</Label>
        <Controller
          control={control}
          name="phone"
          render={({ field }) => (
            <IndiaPhoneInput
              value={field.value ?? ""}
              onChange={field.onChange}
              onBlur={field.onBlur}
              error={errors.phone?.message}
              hint="Optional — 10-digit Indian mobile"
            />
          )}
        />
      </div>
      <Field label="About">
        <select className="h-11 w-full rounded-lg border bg-background px-3 text-sm" {...register("subject")}>{topics.map((t) => <option key={t}>{t}</option>)}</select>
      </Field>
      <div className="sm:col-span-2"><Field label="Message" error={errors.message?.message}><Textarea rows={5} {...register("message")} placeholder="How can we help?" /></Field></div>
      {submitError && <p role="alert" className="text-sm font-medium text-destructive sm:col-span-2">{submitError}</p>}
      <div className="flex flex-wrap items-center gap-4 sm:col-span-2">
        <Button type="submit" size="lg" className="h-12 rounded-full px-7" disabled={isSubmitting}><Send /> {isSubmitting ? "Sending…" : "Send message"}</Button>
        <p className="text-xs text-muted-foreground">We only use your details to reply.</p>
      </div>
    </form>
  );
}

function Field({ label, error, children }: { label: string; error?: string; children: React.ReactNode }) {
  return <div className="min-w-0 space-y-1.5"><Label>{label}</Label>{children}{error && <p role="alert" className="text-xs text-destructive">{error}</p>}</div>;
}
