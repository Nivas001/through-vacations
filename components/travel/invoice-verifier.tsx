"use client";
import { useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import Link from "next/link";
import { CheckCircle2, Lock, Phone, Search, ShieldAlert, ShieldCheck } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { COMPANY, formatINR, siteDefaults } from "@/lib/site";

type VerifyResult =
  | { verified: false }
  | {
      verified: true;
      invoiceNumber: string;
      reference: string;
      travellerMasked: string;
      tripTitle: string;
      startDate: string;
      status: string;
      statusLabel: string;
      paidInFull: boolean;
      total: number | null;
      paid: number;
      balance: number | null;
      receiptCount: number;
      issuedAt: string;
    };

export function InvoiceVerifier() {
  const searchParams = useSearchParams();
  const initialCode = searchParams.get("code") ?? "";
  const initialSig = searchParams.get("sig") ?? "";

  const [code, setCode] = useState(initialCode);
  const [phoneLast4, setPhoneLast4] = useState("");
  const [loading, setLoading] = useState(Boolean(initialCode.trim() && initialSig.trim()));
  const [result, setResult] = useState<VerifyResult | null>(null);
  const [checkedCode, setCheckedCode] = useState(initialCode.trim().toUpperCase());

  async function runManualVerify(e: React.FormEvent) {
    e.preventDefault();
    const trimmed = code.trim().toUpperCase();
    const digits = phoneLast4.replace(/\D/g, "");
    if (!trimmed || digits.length !== 4) return;
    setLoading(true);
    setCheckedCode(trimmed);
    try {
      const res = await fetch(
        `/api/travel/verify-invoice?code=${encodeURIComponent(trimmed)}&phoneLast4=${encodeURIComponent(digits)}`,
        { cache: "no-store" }
      );
      const json = (await res.json()) as VerifyResult;
      setResult(json);
    } catch {
      setResult({ verified: false });
    } finally {
      setLoading(false);
    }
  }

  // Auto-verify only when opened from a cryptographically signed QR code (?code=...&sig=...)
  useEffect(() => {
    const trimmed = initialCode.trim().toUpperCase();
    const sig = initialSig.trim();
    if (!trimmed || !sig) return;
    let active = true;
    fetch(`/api/travel/verify-invoice?code=${encodeURIComponent(trimmed)}&sig=${encodeURIComponent(sig)}`, { cache: "no-store" })
      .then((res) => res.json() as Promise<VerifyResult>)
      .then((json) => {
        if (active) setResult(json);
      })
      .catch(() => {
        if (active) setResult({ verified: false });
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [initialCode, initialSig]);

  const cleanDigits = phoneLast4.replace(/\D/g, "");

  return (
    <div className="mx-auto max-w-2xl px-4 py-12 sm:py-16">
      <div className="text-center">
        <span className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-slate-50 px-3 py-1 text-xs font-bold tracking-wide text-brand uppercase dark:border-slate-800 dark:bg-slate-900">
          <ShieldCheck className="size-3.5" /> Invoice Verification
        </span>
        <h1 className="mt-3 font-display text-3xl font-extrabold tracking-tight sm:text-4xl">
          Verify a Through Vacations Invoice
        </h1>
        <p className="mx-auto mt-2 max-w-lg text-sm text-muted-foreground">
          Scan the QR code on an official invoice for instant verification, or enter the Invoice Number and the{" "}
          <strong>last 4 digits of the traveller&apos;s phone number</strong> below.
        </p>
      </div>

      <form onSubmit={runManualVerify} className="mt-8 rounded-2xl border bg-card p-5 shadow-xs">
        <div className="grid gap-3 sm:grid-cols-[1fr_180px]">
          <label className="block space-y-1.5">
            <span className="text-xs font-semibold text-muted-foreground">Invoice No. or Booking Ref</span>
            <div className="relative">
              <Search className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                value={code}
                onChange={(e) => setCode(e.target.value)}
                placeholder="INV-EA2D2F94526D"
                className="h-11 rounded-xl pl-10 font-mono text-sm uppercase"
              />
            </div>
          </label>

          <label className="block space-y-1.5">
            <span className="text-xs font-semibold text-muted-foreground">Phone last 4 digits</span>
            <div className="relative">
              <Phone className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                inputMode="numeric"
                maxLength={4}
                value={phoneLast4}
                onChange={(e) => setPhoneLast4(e.target.value.replace(/\D/g, "").slice(0, 4))}
                placeholder="4920"
                className="h-11 rounded-xl pl-10 font-mono text-sm tracking-widest"
              />
            </div>
          </label>
        </div>

        <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
          <p className="inline-flex items-center gap-1.5 text-[11px] text-muted-foreground">
            <Lock className="size-3.5 text-brand" /> Protected against unauthorized lookup — both fields must match.
          </p>
          <Button
            type="submit"
            disabled={loading || !code.trim() || cleanDigits.length !== 4}
            className="h-10 rounded-xl bg-slate-900 px-6 text-xs font-bold text-white hover:bg-slate-800 hover:text-white dark:bg-blue-600 dark:hover:bg-blue-700"
          >
            {loading ? "Verifying…" : "Verify invoice"}
          </Button>
        </div>
      </form>

      {result && result.verified && (
        <div className="mt-8 overflow-hidden rounded-3xl border border-emerald-200 bg-white shadow-sm dark:border-emerald-900/60 dark:bg-slate-900">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-emerald-100 bg-emerald-50/70 px-6 py-4 dark:border-emerald-900/50 dark:bg-emerald-950/30">
            <div className="flex items-center gap-2.5">
              <CheckCircle2 className="size-6 text-emerald-600" />
              <div>
                <p className="font-display text-base font-extrabold text-emerald-950 dark:text-emerald-200">
                  Authentic Through Vacations Invoice
                </p>
                <p className="text-xs text-emerald-800/80 dark:text-emerald-300/80">
                  Verified live against {COMPANY.legalName} records
                </p>
              </div>
            </div>
            <span className="rounded-full bg-emerald-600 px-3 py-1 text-xs font-extrabold text-white uppercase">
              {result.paidInFull ? "Paid in Full" : result.statusLabel}
            </span>
          </div>

          <dl className="grid gap-4 p-6 text-sm sm:grid-cols-2">
            <div>
              <dt className="text-xs font-semibold text-muted-foreground uppercase">Invoice Number</dt>
              <dd className="mt-0.5 font-mono text-base font-bold">{result.invoiceNumber}</dd>
            </div>
            <div>
              <dt className="text-xs font-semibold text-muted-foreground uppercase">Booking Reference</dt>
              <dd className="mt-0.5 font-mono text-base font-bold">{result.reference}</dd>
            </div>
            <div>
              <dt className="text-xs font-semibold text-muted-foreground uppercase">Traveller (Masked)</dt>
              <dd className="mt-0.5 font-semibold">{result.travellerMasked}</dd>
            </div>
            <div>
              <dt className="text-xs font-semibold text-muted-foreground uppercase">Trip</dt>
              <dd className="mt-0.5 font-semibold">{result.tripTitle}</dd>
            </div>
            <div>
              <dt className="text-xs font-semibold text-muted-foreground uppercase">Total / Paid</dt>
              <dd className="mt-0.5 font-bold tabular-nums">
                {result.total !== null ? formatINR(result.total) : "TBA"} ·{" "}
                <span className="text-emerald-700 dark:text-emerald-400">Paid {formatINR(result.paid)}</span>
              </dd>
            </div>
            <div>
              <dt className="text-xs font-semibold text-muted-foreground uppercase">Balance &amp; Receipts</dt>
              <dd className="mt-0.5 font-semibold tabular-nums">
                {result.balance === 0 ? "₹0 (Settled)" : result.balance !== null ? formatINR(result.balance) : "TBA"} ·{" "}
                {result.receiptCount} receipt{result.receiptCount === 1 ? "" : "s"}
              </dd>
            </div>
          </dl>

          <div className="border-t border-slate-100 bg-slate-50/70 px-6 py-3.5 text-xs text-muted-foreground dark:border-slate-800 dark:bg-slate-950/40">
            Personal contact details are masked for privacy. Travellers can sign in to their{" "}
            <Link href="/profile" className="font-bold text-brand underline">
              Profile
            </Link>{" "}
            to download the full invoice.
          </div>
        </div>
      )}

      {result && !result.verified && (
        <div className="mt-8 rounded-3xl border border-rose-200 bg-rose-50/70 p-6 text-center dark:border-rose-900/60 dark:bg-rose-950/30">
          <ShieldAlert className="mx-auto size-8 text-rose-600" />
          <h2 className="mt-3 font-display text-lg font-extrabold text-rose-950 dark:text-rose-200">
            Could not verify {checkedCode ? `"${checkedCode}"` : "this invoice"}
          </h2>
          <p className="mx-auto mt-1.5 max-w-md text-xs leading-relaxed text-rose-900/80 dark:text-rose-300/80">
            Check that both the Invoice Number and the last 4 digits of the traveller&apos;s phone match (or re-scan the official QR code). For help, contact{" "}
            <strong>{siteDefaults.phone}</strong> or <strong>{COMPANY.emails.general}</strong>.
          </p>
        </div>
      )}
    </div>
  );
}
