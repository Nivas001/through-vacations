"use client";

import Link from "next/link";
import { useState } from "react";
import { useForm, Controller, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { ArrowRight, CheckCircle2, Loader2, Send } from "lucide-react";
import { Button } from "@/components/ui/button";
import { IndiaPhoneInput } from "@/components/ui/india-phone-input";
import { Label } from "@/components/ui/label";
import { contactSchema, type ContactInput } from "@/lib/validation";
import { cn } from "@/lib/utils";

const TOPICS = [
  "Planning a holiday",
  "Flight bookings",
  "Group or corporate trip",
  "B2B partnership",
  "A booking I made",
  "Something else",
] as const;

export function ContactForm() {
  const [sent, setSent] = useState<string | null>(null);
  const [submitError, setSubmitError] = useState("");
  const form = useForm<ContactInput>({
    resolver: zodResolver(contactSchema) as never,
    defaultValues: {
      name: "",
      email: "",
      phone: "",
      subject: TOPICS[0],
      message: "",
      branch: "pondicherry",
    },
    mode: "onTouched",
  });

  const {
    register,
    control,
    setValue,
    formState: { errors, isSubmitting },
  } = form;

  const activeTopic = useWatch({ control, name: "subject" });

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

  if (sent) {
    return (
      <div className="flex flex-col items-center justify-center rounded-[1.75rem] border border-border bg-card p-8 text-center shadow-xs sm:p-12">
        <span className="grid size-14 place-items-center rounded-2xl bg-brand/10 text-brand">
          <CheckCircle2 className="size-8" />
        </span>
        <h2 className="mt-5 font-display text-3xl font-extrabold tracking-tight">
          Thanks, {sent}!
        </h2>
        <p className="mt-2.5 max-w-sm text-sm leading-relaxed text-muted-foreground">
          Your note is with our Puducherry desk. A real planner replies within one working day—often sooner on WhatsApp.
        </p>
        <Button
          variant="outline"
          className="mt-7 h-11 cursor-pointer rounded-full border-2 px-6 font-bold"
          onClick={() => setSent(null)}
        >
          Send another message
        </Button>
      </div>
    );
  }

  return (
    <form
      onSubmit={onSubmit}
      noValidate
      className="rounded-[1.75rem] border border-border bg-card p-6 shadow-xs sm:p-8"
    >
      <div className="border-b border-border pb-5">
        <h2 className="font-display text-2xl font-extrabold tracking-tight sm:text-3xl">
          Send a note to our desk
        </h2>
        <p className="mt-1.5 text-sm text-muted-foreground">
          Ask anything about itineraries, dates, or bookings. Need a full quotation?{" "}
          <Link
            href="/plan"
            className="inline-flex cursor-pointer items-center gap-0.5 font-semibold text-brand underline-offset-4 hover:underline"
          >
            Use the trip planner <ArrowRight className="size-3.5" />
          </Link>
        </p>
      </div>

      {/* Topic Selection Pills — replaces raw <select> */}
      <div className="mt-6">
        <Label className="text-xs font-semibold tracking-wide text-foreground">
          What is this regarding?
        </Label>
        <div role="radiogroup" aria-label="Enquiry topic" className="mt-2.5 flex flex-wrap gap-2">
          {TOPICS.map((topic) => {
            const selected = activeTopic === topic;
            return (
              <button
                key={topic}
                type="button"
                role="radio"
                aria-checked={selected}
                onClick={() => setValue("subject", topic, { shouldDirty: true })}
                className={cn(
                  "min-h-9 cursor-pointer rounded-full border px-3.5 py-1.5 text-xs font-semibold transition",
                  selected
                    ? "border-brand bg-brand text-white shadow-xs"
                    : "border-border bg-background text-foreground/85 hover:border-foreground/35 hover:text-foreground",
                )}
              >
                {topic}
              </button>
            );
          })}
        </div>
      </div>

      <div className="mt-6 grid gap-5 sm:grid-cols-2">
        <Field label="Your name" htmlFor="contact-name" error={errors.name?.message}>
          <input
            id="contact-name"
            autoComplete="name"
            placeholder="Full name"
            className="h-11 w-full cursor-text rounded-xl border border-border bg-background px-3.5 text-sm text-foreground placeholder:text-muted-foreground/70 transition-colors hover:border-foreground/30 focus:border-brand focus:ring-2 focus:ring-brand/20 focus:outline-none"
            {...register("name")}
          />
        </Field>

        <Field label="Email address" htmlFor="contact-email" error={errors.email?.message}>
          <input
            id="contact-email"
            type="email"
            autoComplete="email"
            placeholder="you@example.com"
            className="h-11 w-full cursor-text rounded-xl border border-border bg-background px-3.5 text-sm text-foreground placeholder:text-muted-foreground/70 transition-colors hover:border-foreground/30 focus:border-brand focus:ring-2 focus:ring-brand/20 focus:outline-none"
            {...register("email")}
          />
        </Field>

        <div className="min-w-0 space-y-1.5 sm:col-span-2">
          <Label className="text-xs font-semibold tracking-wide text-foreground">
            Phone / WhatsApp <span className="font-normal text-muted-foreground">(optional)</span>
          </Label>
          <Controller
            control={control}
            name="phone"
            render={({ field }) => (
              <IndiaPhoneInput
                value={field.value ?? ""}
                onChange={field.onChange}
                onBlur={field.onBlur}
                error={errors.phone?.message}
                hint="10-digit Indian mobile for faster WhatsApp replies"
              />
            )}
          />
        </div>

        <div className="sm:col-span-2">
          <Field label="Message" htmlFor="contact-message" error={errors.message?.message}>
            <textarea
              id="contact-message"
              rows={5}
              placeholder="Tell us where you're thinking of travelling, your rough dates, or how we can help..."
              className="w-full cursor-text rounded-xl border border-border bg-background px-3.5 py-3 text-sm leading-relaxed text-foreground placeholder:text-muted-foreground/70 transition-colors hover:border-foreground/30 focus:border-brand focus:ring-2 focus:ring-brand/20 focus:outline-none"
              {...register("message")}
            />
          </Field>
        </div>
      </div>

      {submitError && (
        <p
          role="alert"
          className="mt-4 rounded-xl border border-destructive/30 bg-destructive/10 px-3.5 py-2.5 text-sm font-medium text-destructive"
        >
          {submitError}
        </p>
      )}

      <div className="mt-6 flex flex-wrap items-center justify-between gap-4 border-t border-border pt-5">
        <p className="text-xs text-muted-foreground">
          No automated spam—your details are only used to reply.
        </p>
        <Button
          type="submit"
          size="lg"
          disabled={isSubmitting}
          className="h-12 cursor-pointer rounded-full px-7 font-bold disabled:cursor-not-allowed"
        >
          {isSubmitting ? <Loader2 className="size-4 animate-spin" /> : <Send className="size-4" />}
          {isSubmitting ? "Sending…" : "Send message"}
        </Button>
      </div>
    </form>
  );
}

function Field({
  label,
  htmlFor,
  error,
  children,
}: {
  label: string;
  htmlFor?: string;
  error?: string;
  children: React.ReactNode;
}) {
  return (
    <div className="min-w-0 space-y-1.5">
      <Label htmlFor={htmlFor} className="text-xs font-semibold tracking-wide text-foreground">
        {label}
      </Label>
      {children}
      {error && (
        <p role="alert" className="text-xs font-medium text-destructive">
          {error}
        </p>
      )}
    </div>
  );
}
