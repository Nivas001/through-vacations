"use client";
import { useMemo, useState } from "react";
import { CheckCircle2, Printer, ReceiptText, Search, Send, ShieldAlert, ShieldCheck } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { formatINR } from "@/lib/site";
import { postTravel, travelApi } from "@/lib/travel/client";
import { requestStatusLabels, type TravelRequest } from "@/lib/travel/types";
import { cn } from "@/lib/utils";
import { useTravelFeed } from "./use-travel-feed";

function getInvoiceStats(req: TravelRequest) {
  const isBooking = req.kind === "booking";
  const contact = isBooking ? req.row.lead : req.row;
  const title = isBooking ? req.row.packageTitle : req.row.destinations;
  const payments = req.payments ?? [];
  const paid = payments.reduce((sum, p) => sum + p.amount, 0);
  const total = req.confirmedTotal ?? (isBooking ? req.row.estimate : null);
  const balance = total !== null ? Math.max(0, total - paid) : null;
  const paidInFull = (total !== null && total > 0 && paid >= total) || ["paid", "completed"].includes(req.row.status);
  const invoiceNumber = `INV-${req.row.reference.replace(/^TV-/, "")}`;
  return { contact, title, payments, paid, total, balance, paidInFull, invoiceNumber };
}

export function InvoicesDesk() {
  const { data, error, refresh } = useTravelFeed<{ requests: TravelRequest[]; hasMore: boolean }>("requests?offset=0");
  const [verifyInput, setVerifyInput] = useState("");
  const [verifying, setVerifying] = useState(false);
  const [verifiedRecord, setVerifiedRecord] = useState<TravelRequest | null>(null);
  const [verifyMissing, setVerifyMissing] = useState("");
  const [filter, setFilter] = useState<"all" | "paid" | "pending">("all");
  const [search, setSearch] = useState("");
  const [sendingRef, setSendingRef] = useState<string | null>(null);

  async function handleVerify(e: React.FormEvent) {
    e.preventDefault();
    const raw = verifyInput.trim().toUpperCase();
    if (!raw) return;
    const normalizedRef = raw.startsWith("INV-") ? `TV-${raw.slice(4)}` : raw;
    setVerifying(true);
    setVerifiedRecord(null);
    setVerifyMissing("");
    try {
      const found = await travelApi<TravelRequest>(`request?reference=${encodeURIComponent(normalizedRef)}`);
      setVerifiedRecord(found);
      toast.success(`Verified ${raw}`);
    } catch {
      setVerifyMissing(raw);
      toast.error(`No invoice found for ${raw}`);
    } finally {
      setVerifying(false);
    }
  }

  async function handleSendInvoice(reference: string, email: string) {
    if (!email) return toast.error("Customer has no email address on file.");
    setSendingRef(reference);
    try {
      await postTravel<{ ok: boolean }>("send-invoice", { reference });
      toast.success(`Paid invoice sent to ${email}`);
    } catch (cause) {
      toast.error(cause instanceof Error ? cause.message : "Could not send paid invoice.");
    } finally {
      setSendingRef(null);
    }
  }

  const rows = useMemo(() => {
    const list = (data?.requests ?? []).map((req) => ({ req, ...getInvoiceStats(req) }));
    return list.filter((item) => {
      if (filter === "paid" && !item.paidInFull) return false;
      if (filter === "pending" && item.paidInFull) return false;
      if (!search.trim()) return true;
      const q = search.trim().toLowerCase();
      return (
        item.invoiceNumber.toLowerCase().includes(q) ||
        item.req.row.reference.toLowerCase().includes(q) ||
        item.contact.name.toLowerCase().includes(q) ||
        (item.contact.phone || "").toLowerCase().includes(q) ||
        item.title.toLowerCase().includes(q)
      );
    });
  }, [data, filter, search]);

  const paidCount = useMemo(() => (data?.requests ?? []).filter((r) => getInvoiceStats(r).paidInFull).length, [data]);
  const totalCollected = useMemo(
    () => (data?.requests ?? []).reduce((sum, r) => sum + getInvoiceStats(r).paid, 0),
    [data]
  );

  const verifiedStats = verifiedRecord ? getInvoiceStats(verifiedRecord) : null;

  return (
    <section className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="flex items-center gap-2 font-display text-2xl font-extrabold tracking-tight">
            <ReceiptText className="size-6 text-brand" /> Invoices &amp; Verification
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Verify any Invoice Number (<code className="font-mono">INV-…</code>) against live D1 records to prevent duplicate or altered invoices.
          </p>
        </div>
        <div className="flex items-center gap-3 text-xs">
          <div className="rounded-xl border bg-card px-3.5 py-2">
            <span className="text-muted-foreground">Paid invoices: </span>
            <strong className="font-bold tabular-nums">{paidCount}</strong>
          </div>
          <div className="rounded-xl border bg-card px-3.5 py-2">
            <span className="text-muted-foreground">Collected: </span>
            <strong className="font-bold text-emerald-700 tabular-nums dark:text-emerald-400">{formatINR(totalCollected)}</strong>
          </div>
        </div>
      </div>

      {/* Instant Anti-Forgery Verification Bar */}
      <div className="rounded-2xl border bg-card p-5 shadow-xs">
        <div className="flex items-center gap-2 text-xs font-bold tracking-wide text-brand uppercase">
          <ShieldCheck className="size-4" /> Instant Invoice Authenticity Check
        </div>
        <p className="mt-1 text-xs text-muted-foreground">
          Paste an Invoice Number (e.g. <code className="font-mono">INV-EA2D2F94526D</code>) or Booking Reference (<code className="font-mono">TV-EA2D2F94526D</code>) to verify it directly from the database.
        </p>

        <form onSubmit={handleVerify} className="mt-4 flex flex-col gap-2.5 sm:flex-row">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              value={verifyInput}
              onChange={(e) => setVerifyInput(e.target.value)}
              placeholder="Enter Invoice No. (INV-...) or Booking Ref (TV-...)"
              className="h-11 rounded-xl pl-10 font-mono text-sm uppercase"
            />
          </div>
          <Button
            type="submit"
            disabled={verifying || !verifyInput.trim()}
            className="h-11 rounded-xl bg-blue-600 px-6 text-xs font-bold text-white hover:bg-blue-700 hover:text-white"
          >
            <ShieldCheck className="size-4" /> {verifying ? "Verifying…" : "Verify invoice"}
          </Button>
        </form>

        {verifiedRecord && verifiedStats && (
          <div className="mt-4 rounded-2xl border border-emerald-200 bg-emerald-50/70 p-4 dark:border-emerald-900/60 dark:bg-emerald-950/30">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div className="flex items-start gap-2.5">
                <CheckCircle2 className="mt-0.5 size-5 shrink-0 text-emerald-600" />
                <div>
                  <p className="font-display text-base font-extrabold text-emerald-950 dark:text-emerald-200">
                    Genuine Invoice Verified · {verifiedStats.invoiceNumber}
                  </p>
                  <p className="mt-0.5 text-xs text-emerald-900/80 dark:text-emerald-300/80">
                    {verifiedStats.contact.name} ({verifiedStats.contact.phone}
                    {verifiedStats.contact.email ? ` · ${verifiedStats.contact.email}` : ""}) — <strong>{verifiedStats.title}</strong>
                  </p>
                  <p className="mt-1 text-xs font-semibold text-emerald-900 dark:text-emerald-200">
                    Total: {verifiedStats.total !== null ? formatINR(verifiedStats.total) : "TBA"} · Paid:{" "}
                    {formatINR(verifiedStats.paid)} · Balance:{" "}
                    {verifiedStats.balance === 0 ? "₹0 (Settled)" : verifiedStats.balance !== null ? formatINR(verifiedStats.balance) : "TBA"} ·{" "}
                    {verifiedStats.payments.length} receipt{verifiedStats.payments.length === 1 ? "" : "s"}
                  </p>
                </div>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <a
                  href={`/admin/invoice/${encodeURIComponent(verifiedRecord.row.reference)}`}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-emerald-300 bg-white px-3.5 text-xs font-bold text-emerald-900 transition hover:bg-emerald-100/70"
                >
                  <Printer className="size-3.5" /> Open / Print
                </a>
                {verifiedStats.paidInFull && verifiedStats.contact.email && (
                  <Button
                    type="button"
                    size="sm"
                    disabled={sendingRef === verifiedRecord.row.reference}
                    onClick={() => handleSendInvoice(verifiedRecord.row.reference, verifiedStats.contact.email)}
                    className="h-9 rounded-xl bg-emerald-600 px-3.5 text-xs font-bold text-white hover:bg-emerald-700 hover:text-white"
                  >
                    <Send className="size-3.5" /> {sendingRef === verifiedRecord.row.reference ? "Sending…" : "Email Paid Invoice"}
                  </Button>
                )}
              </div>
            </div>
          </div>
        )}

        {verifyMissing && (
          <div className="mt-4 flex items-start gap-2.5 rounded-2xl border border-rose-200 bg-rose-50/70 p-4 text-xs text-rose-900 dark:border-rose-900/60 dark:bg-rose-950/30 dark:text-rose-200">
            <ShieldAlert className="mt-0.5 size-5 shrink-0 text-rose-600" />
            <div>
              <p className="font-bold">Unverified — No record matches &ldquo;{verifyMissing}&rdquo;</p>
              <p className="mt-0.5 opacity-85">
                This invoice number does not exist in Through Vacations&apos; live database. Treat any printed or PDF copy as unverified until confirmed.
              </p>
            </div>
          </div>
        )}
      </div>

      {/* Invoices Table */}
      <div className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex gap-1.5">
            {(
              [
                { id: "all", label: "All invoices" },
                { id: "paid", label: "Paid in full" },
                { id: "pending", label: "Partial / Pending" },
              ] as const
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setFilter(tab.id)}
                className={cn(
                  "rounded-xl border px-3 py-1.5 text-xs font-semibold transition",
                  filter === tab.id
                    ? "border-slate-900 bg-slate-900 text-white dark:border-blue-600 dark:bg-blue-600"
                    : "border-border bg-card text-muted-foreground hover:text-foreground"
                )}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <div className="relative w-full sm:w-72">
            <Search className="pointer-events-none absolute top-1/2 left-3 size-3.5 -translate-y-1/2 text-muted-foreground" />
            <Input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Filter by invoice, customer, trip…"
              className="h-9 rounded-xl pl-8 text-xs"
            />
          </div>
        </div>

        {error && (
          <p className="rounded-xl border border-destructive/30 bg-destructive/10 p-3 text-xs text-destructive">
            {error} <button type="button" onClick={refresh} className="ml-2 font-bold underline">Retry</button>
          </p>
        )}

        <div className="overflow-hidden rounded-2xl border bg-card">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Invoice No.</TableHead>
                <TableHead>Customer</TableHead>
                <TableHead>Trip</TableHead>
                <TableHead className="text-right">Total</TableHead>
                <TableHead className="text-right">Paid</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {rows.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={7} className="py-10 text-center text-xs text-muted-foreground">
                    No matching invoices found.
                  </TableCell>
                </TableRow>
              ) : (
                rows.map(({ req, contact, title, paid, total, paidInFull, invoiceNumber }) => (
                  <TableRow key={req.row.reference}>
                    <TableCell>
                      <p className="font-mono text-xs font-bold">{invoiceNumber}</p>
                      <p className="font-mono text-[10px] text-muted-foreground">{req.row.reference}</p>
                    </TableCell>
                    <TableCell>
                      <p className="text-xs font-semibold">{contact.name}</p>
                      <p className="text-[11px] text-muted-foreground">{contact.phone || contact.email}</p>
                    </TableCell>
                    <TableCell className="max-w-[220px] truncate text-xs font-medium">{title}</TableCell>
                    <TableCell className="text-right text-xs font-semibold tabular-nums">
                      {total !== null ? formatINR(total) : "—"}
                    </TableCell>
                    <TableCell className="text-right text-xs font-bold text-emerald-700 tabular-nums dark:text-emerald-400">
                      {formatINR(paid)}
                    </TableCell>
                    <TableCell>
                      <span
                        className={cn(
                          "inline-flex items-center rounded-full px-2.5 py-0.5 text-[10px] font-bold uppercase",
                          paidInFull
                            ? "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300"
                            : "bg-secondary text-muted-foreground"
                        )}
                      >
                        {paidInFull ? "Paid" : requestStatusLabels[req.row.status]}
                      </span>
                    </TableCell>
                    <TableCell className="text-right">
                      <div className="inline-flex items-center gap-1.5">
                        <a
                          href={`/admin/invoice/${encodeURIComponent(req.row.reference)}`}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex h-8 items-center gap-1 rounded-lg border px-2.5 text-xs font-semibold transition hover:bg-muted"
                        >
                          <Printer className="size-3.5" /> Print
                        </a>
                        {paidInFull && contact.email && (
                          <button
                            type="button"
                            disabled={sendingRef === req.row.reference}
                            onClick={() => handleSendInvoice(req.row.reference, contact.email)}
                            className="inline-flex h-8 items-center gap-1 rounded-lg bg-emerald-600 px-2.5 text-xs font-semibold text-white transition hover:bg-emerald-700 disabled:opacity-50"
                          >
                            <Send className="size-3" /> {sendingRef === req.row.reference ? "…" : "Email"}
                          </button>
                        )}
                      </div>
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </div>
      </div>
    </section>
  );
}
