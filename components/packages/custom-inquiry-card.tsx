"use client";

import { useState } from "react";
import { Check, CheckCircle2, Mail, MessageCircle, Plus, Send, SlidersHorizontal } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { IndiaPhoneInput } from "@/components/ui/india-phone-input";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { INDIA_PHONE_ERROR, isValidIndianMobile, toCanonicalIndianPhone } from "@/lib/phone";
import { COMPANY, formatINR, whatsappLink } from "@/lib/site";
import { emailSchema } from "@/lib/validation";
import type { Region } from "@/lib/types";
import { cn } from "@/lib/utils";

const DOMESTIC_CHIPS = [
  { label: "Extra nights", request: "4+ Nights / Custom Days" },
  { label: "Resort upgrade", request: "4-star or resort upgrade" },
  { label: "Other pickup city", request: "Different Pickup City" },
  { label: "Jeep / boating / train", request: "Add 4×4 Jeep / Boating / Toy Train" },
  { label: "Group vehicle", request: "Group (4+ Pax) / Tempo Traveller" },
  { label: "Honeymoon extras", request: "Honeymoon Decor & Dinner" },
] as const;

const INTERNATIONAL_CHIPS = [
  { label: "Add return flights", request: "Include Return Flights" },
  { label: "Visa & insurance", request: "Visa Assistance & Travel Insurance" },
  { label: "4 or 5-star upgrade", request: "4 or 5-star hotel upgrade" },
  { label: "Extra nights", request: "Extend Trip Duration" },
  { label: "Theme parks & cruises", request: "Add Theme Park / Cruise / Water Sports" },
  { label: "Honeymoon extras", request: "Honeymoon Decor & Romantic Dinner" },
] as const;

export function CustomInquiryCard({
  destinationTitle,
  region,
  modeLabel,
  durationLabel,
  optionLabel,
  startingPrice,
}: {
  destinationTitle: string;
  region?: Region;
  modeLabel?: string;
  durationLabel: string;
  optionLabel?: string;
  startingPrice?: number | null;
}) {
  const chips = region === "International" ? INTERNATIONAL_CHIPS : DOMESTIC_CHIPS;
  const [selectedChips, setSelectedChips] = useState<string[]>([]);
  const [note, setNote] = useState("");
  const [showEmailForm, setShowEmailForm] = useState(false);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [fieldErrors, setFieldErrors] = useState<{ name?: string; email?: string; phone?: string }>({});
  const [sending, setSending] = useState(false);
  const [sentRef, setSentRef] = useState<string | null>(null);

  function toggleChip(chip: string) {
    setSelectedChips((prev) => (prev.includes(chip) ? prev.filter((c) => c !== chip) : [...prev, chip]));
  }

  const planSummary = [
    destinationTitle,
    modeLabel,
    durationLabel,
    optionLabel,
    startingPrice ? `Starting ${formatINR(startingPrice)}/person` : "",
  ]
    .filter(Boolean)
    .join(" · ");

  const customParts = [
    selectedChips.length ? `Customizations requested: ${selectedChips.join(", ")}` : "",
    note.trim() ? `Notes: ${note.trim()}` : "",
  ]
    .filter(Boolean)
    .join("\n");

  const whatsappText = [
    `Hi Through Vacations! I'd like to customize a ${destinationTitle} package.`,
    `Base plan: ${planSummary}`,
    customParts || "Please share custom options & pricing for my travel dates.",
  ].join("\n");

  const mailSubject = `Custom ${destinationTitle} Plan Request — ${durationLabel}`;
  const mailBody = `${whatsappText}\n\nLooking forward to hearing from your Puducherry desk!`;
  const mailtoHref = `mailto:${COMPANY.emails.booking}?subject=${encodeURIComponent(mailSubject)}&body=${encodeURIComponent(mailBody)}`;

  async function sendDirectEmail(e: React.FormEvent) {
    e.preventDefault();
    if (sending) return;
    const nextErrors: { name?: string; email?: string; phone?: string } = {};
    if (name.trim().length < 2) nextErrors.name = "Enter your name (at least 2 characters).";
    if (!emailSchema.safeParse(email.trim()).success) nextErrors.email = "Enter a valid email address.";
    if (phone.trim() && !isValidIndianMobile(phone)) nextErrors.phone = INDIA_PHONE_ERROR;
    if (Object.keys(nextErrors).length > 0) {
      setFieldErrors(nextErrors);
      return;
    }
    setFieldErrors({});
    setSending(true);
    try {
      const res = await fetch("/api/services", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          kind: "contact",
          name: name.trim(),
          email: email.trim(),
          phone: phone.trim() ? toCanonicalIndianPhone(phone) : "",
          subject: mailSubject,
          message: `${planSummary}\n\n${customParts || "Requesting a custom package quote."}`,
        }),
      });
      const data = (await res.json().catch(() => ({}))) as { reference?: string; error?: string };
      if (!res.ok) throw new Error(data.error || "Could not send your custom request.");
      setSentRef(data.reference || "SENT");
      toast.success("Custom request emailed to our Puducherry desk!");
    } catch (cause) {
      toast.error(cause instanceof Error ? cause.message : "Could not send email right now. Try WhatsApp!");
    } finally {
      setSending(false);
    }
  }

  return (
    <section aria-labelledby="package-customise" className="mt-5 border-t pt-5">
      <h2 id="package-customise" className="flex items-start gap-2 font-display text-2xl leading-tight font-extrabold">
        <SlidersHorizontal aria-hidden="true" className="mt-1 size-5 shrink-0 text-brand" /> Customise your trip
      </h2>
      <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
        Ask our Puducherry team for different dates, a hotel upgrade or another pickup city.
      </p>

      <div className="mt-3.5 grid grid-cols-2 gap-1.5 sm:mt-4 sm:gap-2" role="group" aria-label="Trip customisations">
        {chips.map(({ label, request }) => {
          const on = selectedChips.includes(request);
          const Icon = on ? Check : Plus;
          return (
            <button
              key={request}
              type="button"
              aria-pressed={on}
              onClick={() => toggleChip(request)}
              className={cn(
                "flex min-h-9 items-center gap-1.5 rounded-lg border px-2 py-1.5 text-left text-xs leading-snug font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring sm:min-h-10 sm:text-sm",
                on
                  ? "border-primary/60 bg-secondary text-secondary-foreground"
                  : "bg-background text-muted-foreground hover:border-primary/50 hover:text-foreground",
              )}
            >
              <Icon aria-hidden="true" className={cn("size-3.5 shrink-0", on && "text-brand")} />
              {label}
            </button>
          );
        })}
      </div>

      <Textarea
        rows={2}
        value={note}
        onChange={(e) => setNote(e.target.value)}
        placeholder="Optional: dates, group size, hotel preference, or places to add..."
        aria-label="Custom trip notes"
        className="mt-3 rounded-xl bg-background text-sm"
      />

      <div className="mt-4 grid gap-2">
        <a
          href={whatsappLink(whatsappText)}
          target="_blank"
          rel="noreferrer"
          className="inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-full bg-[#126c42] px-4 py-2 text-center text-sm font-semibold text-white transition-colors hover:bg-[#0c5634] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
        >
          <MessageCircle className="size-4" /> Customize on WhatsApp
        </a>

        <div className="grid grid-cols-2 gap-2">
          <button
            type="button"
            onClick={() => setShowEmailForm((v) => !v)}
            aria-expanded={showEmailForm}
            className="inline-flex min-h-10 items-center justify-center gap-1.5 rounded-xl border px-2 py-1 text-center text-sm font-semibold transition-colors hover:bg-secondary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
          >
            <Send className="size-3.5" /> {showEmailForm ? "Hide mail form" : "Send via site"}
          </button>
          <a
            href={mailtoHref}
            className="inline-flex min-h-10 items-center justify-center gap-1.5 rounded-xl border px-2 py-1 text-center text-sm font-semibold transition-colors hover:bg-secondary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
          >
            <Mail className="size-3.5" /> Open Mail app
          </a>
        </div>
      </div>

      {/* Direct In-Page Email Submission (No Login Needed) */}
      {showEmailForm && (
        <div className="mt-4 border-t pt-4">
          {sentRef ? (
            <div className="rounded-2xl border border-emerald-500/30 bg-emerald-500/10 p-4 text-sm">
              <p className="flex items-center gap-1.5 font-bold text-emerald-800 dark:text-emerald-300">
                <CheckCircle2 className="size-4" /> Request sent (Ref: {sentRef})
              </p>
              <p className="mt-1 text-emerald-900/80 dark:text-emerald-200/80">
                Our desk received your custom {destinationTitle} preferences and will reply via email &amp; WhatsApp shortly.
              </p>
            </div>
          ) : (
            <form onSubmit={sendDirectEmail} noValidate className="space-y-2.5">
              <p className="text-sm font-semibold break-all text-muted-foreground">
                Email our desk directly right here ({COMPANY.emails.booking}):
              </p>
              <div>
                <Input
                  required
                  autoComplete="name"
                  aria-label="Your name"
                  aria-invalid={Boolean(fieldErrors.name)}
                  value={name}
                  onChange={(e) => { setName(e.target.value); setFieldErrors((f) => ({ ...f, name: undefined })); }}
                  placeholder="Your name"
                  className={cn("h-10", fieldErrors.name && "border-destructive ring-2 ring-destructive/20")}
                />
                {fieldErrors.name && <p role="alert" className="mt-1 text-xs font-medium text-destructive">{fieldErrors.name}</p>}
              </div>
              <div>
                <Input
                  required
                  type="email"
                  autoComplete="email"
                  aria-label="Your email"
                  aria-invalid={Boolean(fieldErrors.email)}
                  value={email}
                  onChange={(e) => { setEmail(e.target.value); setFieldErrors((f) => ({ ...f, email: undefined })); }}
                  placeholder="Your email"
                  className={cn("h-10", fieldErrors.email && "border-destructive ring-2 ring-destructive/20")}
                />
                {fieldErrors.email && <p role="alert" className="mt-1 text-xs font-medium text-destructive">{fieldErrors.email}</p>}
              </div>
              <IndiaPhoneInput
                aria-label="WhatsApp or phone (optional)"
                value={phone}
                onChange={(val) => { setPhone(val); setFieldErrors((f) => ({ ...f, phone: undefined })); }}
                error={fieldErrors.phone}
                placeholder="98765 43210 (optional)"
                className="h-10"
              />
              <Button type="submit" size="sm" disabled={sending} className="min-h-10 w-full rounded-full font-semibold">
                {sending ? "Sending custom request…" : "Send custom request by email"}
              </Button>
            </form>
          )}
        </div>
      )}
    </section>
  );
}
