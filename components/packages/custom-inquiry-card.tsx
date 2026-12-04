"use client";

import { useState } from "react";
import { CheckCircle2, Mail, MessageCircle, Send, Sparkles } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { COMPANY, formatINR, whatsappLink } from "@/lib/site";
import { cn } from "@/lib/utils";

const CUSTOM_CHIPS = [
  "4+ Nights / Custom Days",
  "4★ / Resort Upgrade",
  "Different Pickup City",
  "Add Boating / Toy Train",
  "Group (4+ Pax) / Tempo Traveller",
  "Honeymoon Decor & Dinner",
] as const;

export function CustomInquiryCard({
  destinationTitle,
  modeLabel,
  durationLabel,
  optionLabel,
  startingPrice,
}: {
  destinationTitle: string;
  modeLabel?: string;
  durationLabel: string;
  optionLabel?: string;
  startingPrice?: number | null;
}) {
  const [selectedChips, setSelectedChips] = useState<string[]>([]);
  const [note, setNote] = useState("");
  const [showEmailForm, setShowEmailForm] = useState(false);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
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
    setSending(true);
    try {
      const res = await fetch("/api/services", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          kind: "contact",
          name: name.trim(),
          email: email.trim(),
          phone: phone.trim(),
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
    <div className="rounded-3xl border border-brand/25 bg-card p-6 shadow-sm">
      <p className="inline-flex items-center gap-1.5 font-mono text-[0.65rem] font-extrabold tracking-[0.18em] text-brand uppercase">
        <Sparkles className="size-3.5" /> Want Something Custom?
      </p>
      <h3 className="mt-1 font-display text-2xl leading-tight font-extrabold">
        Customize this {destinationTitle} plan
      </h3>
      <p className="mt-1.5 text-xs leading-relaxed text-muted-foreground">
        Want different dates, a resort upgrade, extra nights, or another pickup city? Pick your tweaks and message our Puducherry desk directly — no login required.
      </p>

      {/* Quick Customization Chips */}
      <div className="mt-4 flex flex-wrap gap-1.5">
        {CUSTOM_CHIPS.map((chip) => {
          const on = selectedChips.includes(chip);
          return (
            <button
              key={chip}
              type="button"
              aria-pressed={on}
              onClick={() => toggleChip(chip)}
              className={cn(
                "rounded-full border px-3 py-1 text-[0.72rem] font-semibold transition",
                on
                  ? "border-primary bg-primary text-primary-foreground"
                  : "bg-background text-muted-foreground hover:border-primary/50 hover:text-foreground",
              )}
            >
              {on ? "✓ " : "+ "}
              {chip}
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
        className="mt-3 rounded-xl bg-background text-xs"
      />

      <div className="mt-4 grid gap-2">
        <a
          href={whatsappLink(whatsappText)}
          target="_blank"
          rel="noreferrer"
          className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-full bg-[#25D366] px-5 text-sm font-bold text-white transition hover:bg-[#1fb85a]"
        >
          <MessageCircle className="size-4" /> Customize on WhatsApp
        </a>

        <div className="grid grid-cols-2 gap-2">
          <button
            type="button"
            onClick={() => setShowEmailForm((v) => !v)}
            className="inline-flex h-10 items-center justify-center gap-1.5 rounded-full border-2 border-foreground px-3 text-xs font-bold transition hover:bg-foreground hover:text-background"
          >
            <Send className="size-3.5" /> {showEmailForm ? "Hide mail form" : "Send via site"}
          </button>
          <a
            href={mailtoHref}
            className="inline-flex h-10 items-center justify-center gap-1.5 rounded-full border bg-background px-3 text-xs font-bold transition hover:border-brand hover:text-brand"
          >
            <Mail className="size-3.5" /> Open Mail app
          </a>
        </div>
      </div>

      {/* Direct In-Page Email Submission (No Login Needed) */}
      {showEmailForm && (
        <div className="mt-4 border-t pt-4">
          {sentRef ? (
            <div className="rounded-2xl border border-emerald-500/30 bg-emerald-500/10 p-4 text-xs">
              <p className="flex items-center gap-1.5 font-bold text-emerald-800 dark:text-emerald-300">
                <CheckCircle2 className="size-4" /> Request sent (Ref: {sentRef})
              </p>
              <p className="mt-1 text-emerald-900/80 dark:text-emerald-200/80">
                Our desk received your custom {destinationTitle} preferences and will reply via email &amp; WhatsApp shortly.
              </p>
            </div>
          ) : (
            <form onSubmit={sendDirectEmail} className="space-y-2.5">
              <p className="text-[0.72rem] font-semibold text-muted-foreground">
                Email our desk directly right here ({COMPANY.emails.booking}):
              </p>
              <Input required value={name} onChange={(e) => setName(e.target.value)} placeholder="Your name" className="h-9 text-xs" />
              <Input required type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="Your email" className="h-9 text-xs" />
              <Input value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="WhatsApp / phone (optional)" className="h-9 text-xs" />
              <Button type="submit" size="sm" disabled={sending} className="h-9 w-full rounded-full text-xs font-bold">
                {sending ? "Sending custom request…" : "Send custom request by email"}
              </Button>
            </form>
          )}
        </div>
      )}
    </div>
  );
}
