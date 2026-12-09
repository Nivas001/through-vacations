"use client";

import { useMemo, useState } from "react";
import { CheckCircle2, Printer, Search, Send, ShieldAlert, ShieldCheck } from "lucide-react";
import { toast } from "sonner";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { formatINR } from "@/lib/site";
import { postTravel, travelApi } from "@/lib/travel/client";
import { requestStatusLabels, type TravelRequest } from "@/lib/travel/types";
import { KpiTile, MiniBars, MiniRing, Spark } from "./corbel/charts";
import { Delta, Land, RiseTitle, Segmented, StatusDot } from "./corbel/primitives";
import { useTravelFeed } from "./use-travel-feed";

function getInvoiceStats(req: TravelRequest) {
  const isBooking = req.kind === "booking";
  const contact = isBooking ? req.row.lead : req.row;
  const title = isBooking ? req.row.packageTitle : req.row.destinations;
  const payments = req.payments ?? [];
  const paid = payments.reduce((sum, p) => sum + p.amount, 0);
  const total = req.confirmedTotal ?? (isBooking ? req.row.estimate : null);
  const balance = total !== null ? Math.max(0, total - paid) : null;
  const paidInFull =
    (total !== null && total > 0 && paid >= total) || ["paid", "completed"].includes(req.row.status);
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

  const allStats = useMemo(
    () => (data?.requests ?? []).map((req) => ({ req, ...getInvoiceStats(req) })),
    [data],
  );

  const rows = useMemo(() => {
    return allStats.filter((item) => {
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
  }, [allStats, filter, search]);

  const paidCount = useMemo(() => allStats.filter((r) => r.paidInFull).length, [allStats]);
  const totalCollected = useMemo(() => allStats.reduce((sum, r) => sum + r.paid, 0), [allStats]);
  const pendingBalance = useMemo(
    () =>
      allStats
        .filter((r) => !["cancelled", "closed"].includes(r.req.row.status))
        .reduce((sum, r) => sum + (r.balance ?? 0), 0),
    [allStats],
  );
  const paidPct = allStats.length > 0 ? Math.round((paidCount / allStats.length) * 100) : 0;

  const verifiedStats = verifiedRecord ? getInvoiceStats(verifiedRecord) : null;

  return (
    <section className="space-y-6">
      <RiseTitle
        title="Invoices & Verification"
        subtitle="Verify any Invoice Number (INV-…) against live D1 records and email official paid receipts."
      />

      {/* Corbel KPI Summary Strip */}
      <div className="grid gap-4 sm:grid-cols-3">
        <Land delay={0.04}>
          <KpiTile
            tone="sky"
            label="Total Collected"
            value={totalCollected}
            formatValue={(n) => formatINR(Math.round(n))}
            badge={<Delta tone="up">Verified</Delta>}
            sub="Recorded across all D1 receipts"
            visual={<Spark values={allStats.slice(0, 10).map((s) => s.paid).reverse()} />}
          />
        </Land>
        <Land delay={0.09}>
          <KpiTile
            tone="mint"
            label="Paid in Full"
            value={paidCount}
            badge={<Delta tone="up">{paidPct}%</Delta>}
            sub={`of ${allStats.length} total booking invoices`}
            visual={<MiniRing percent={paidPct} />}
          />
        </Land>
        <Land delay={0.14}>
          <KpiTile
            tone="lemon"
            label="Pending Balance"
            value={pendingBalance}
            formatValue={(n) => formatINR(Math.round(n))}
            badge={<Delta tone="warn">Receivable</Delta>}
            sub="Open balance on active bookings"
            visual={<MiniBars values={allStats.slice(0, 7).map((s) => s.balance ?? 0)} />}
          />
        </Land>
      </div>

      {/* Instant Anti-Forgery Verification Bar */}
      <Land delay={0.18}>
        <div className="cb-pane p-5 sm:p-6">
          <div className="flex items-center gap-2 text-xs font-bold tracking-wider text-[var(--cb-primary)] uppercase">
            <ShieldCheck className="size-4" /> Instant Invoice Authenticity Check
          </div>
          <p className="mt-1 text-xs text-[var(--cb-muted)]">
            Paste an Invoice Number (e.g. <code className="font-mono">INV-EA2D2F94526D</code>) or Booking Reference (<code className="font-mono">TV-EA2D2F94526D</code>) to verify it directly from Cloudflare D1.
          </p>

          <form onSubmit={handleVerify} className="mt-4 flex flex-col gap-2.5 sm:flex-row">
            <div className="relative flex-1">
              <Search className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-[var(--cb-muted)]" />
              <input
                value={verifyInput}
                onChange={(e) => setVerifyInput(e.target.value)}
                placeholder="Enter Invoice No. (INV-...) or Booking Ref (TV-...)"
                className="h-11 w-full rounded-full border border-[var(--cb-line-2)] bg-[var(--cb-glass-2)] pl-10 pr-4 font-mono text-sm uppercase outline-none focus:border-[var(--cb-text)]"
              />
            </div>
            <button
              type="submit"
              disabled={verifying || !verifyInput.trim()}
              className="cb-btn cb-btn-ink h-11 px-6 disabled:opacity-50"
            >
              <ShieldCheck className="size-4" /> {verifying ? "Verifying…" : "Verify invoice"}
            </button>
          </form>

          {verifiedRecord && verifiedStats && (
            <div className="mt-4 rounded-2xl bg-[var(--cb-up-soft)] p-4">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="flex items-start gap-2.5">
                  <CheckCircle2 className="mt-0.5 size-5 shrink-0 text-[var(--cb-up)]" />
                  <div>
                    <p className="font-display text-base font-bold text-[var(--cb-text)]">
                      Genuine Invoice Verified · {verifiedStats.invoiceNumber}
                    </p>
                    <p className="mt-0.5 text-xs text-[var(--cb-muted)]">
                      {verifiedStats.contact.name} ({verifiedStats.contact.phone}
                      {verifiedStats.contact.email ? ` · ${verifiedStats.contact.email}` : ""}) —{" "}
                      <strong className="text-[var(--cb-text)]">{verifiedStats.title}</strong>
                    </p>
                    <p className="mt-1 text-xs font-semibold text-[var(--cb-text)]">
                      Total: {verifiedStats.total !== null ? formatINR(verifiedStats.total) : "TBA"} · Paid:{" "}
                      {formatINR(verifiedStats.paid)} · Balance:{" "}
                      {verifiedStats.balance === 0
                        ? "₹0 (Settled)"
                        : verifiedStats.balance !== null
                          ? formatINR(verifiedStats.balance)
                          : "TBA"}{" "}
                      · {verifiedStats.payments.length} receipt{verifiedStats.payments.length === 1 ? "" : "s"}
                    </p>
                  </div>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <a
                    href={`/admin/invoice/${encodeURIComponent(verifiedRecord.row.reference)}`}
                    target="_blank"
                    rel="noreferrer"
                    className="cb-btn cb-btn-sm"
                  >
                    <Printer className="size-3.5" /> Open / Print
                  </a>
                  {verifiedStats.paidInFull && verifiedStats.contact.email && (
                    <button
                      type="button"
                      disabled={sendingRef === verifiedRecord.row.reference}
                      onClick={() => handleSendInvoice(verifiedRecord.row.reference, verifiedStats.contact.email)}
                      className="cb-btn cb-btn-ink cb-btn-sm disabled:opacity-50"
                    >
                      <Send className="size-3.5" />{" "}
                      {sendingRef === verifiedRecord.row.reference ? "Sending…" : "Email Paid Invoice"}
                    </button>
                  )}
                </div>
              </div>
            </div>
          )}

          {verifyMissing && (
            <div className="mt-4 flex items-start gap-2.5 rounded-2xl bg-[var(--cb-down-soft)] p-4 text-xs text-[var(--cb-down)]">
              <ShieldAlert className="mt-0.5 size-5 shrink-0" />
              <div>
                <p className="font-bold">Unverified — No record matches &ldquo;{verifyMissing}&rdquo;</p>
                <p className="mt-0.5 opacity-90">
                  This invoice number does not exist in Through Vacations&apos; live database. Treat any printed or PDF copy as unverified until confirmed.
                </p>
              </div>
            </div>
          )}
        </div>
      </Land>

      {/* Invoices Ledger */}
      <Land delay={0.22} className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <Segmented
            layoutId="cb-inv-filter"
            value={filter}
            onChange={setFilter}
            items={[
              { id: "all", label: "All invoices" },
              { id: "paid", label: "Paid in full" },
              { id: "pending", label: "Partial / Pending" },
            ]}
          />

          <div className="relative w-full sm:w-72">
            <Search className="pointer-events-none absolute top-1/2 left-3.5 size-3.5 -translate-y-1/2 text-[var(--cb-muted)]" />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Filter by invoice, customer, trip…"
              className="h-9 w-full rounded-full border border-[var(--cb-line-2)] bg-[var(--cb-glass-2)] pl-9 pr-3 text-xs outline-none focus:border-[var(--cb-text)]"
            />
          </div>
        </div>

        {error && (
          <p className="rounded-2xl bg-[var(--cb-down-soft)] p-3 text-xs text-[var(--cb-down)]">
            {error}{" "}
            <button type="button" onClick={refresh} className="ml-2 font-bold underline">
              Retry
            </button>
          </p>
        )}

        <div className="cb-pane overflow-hidden">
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
                  <TableCell colSpan={7} className="py-10 text-center text-xs text-[var(--cb-muted)]">
                    No matching invoices found.
                  </TableCell>
                </TableRow>
              ) : (
                rows.map(({ req, contact, title, paid, total, paidInFull, invoiceNumber }) => (
                  <TableRow key={req.row.reference}>
                    <TableCell>
                      <p className="font-mono text-xs font-bold text-[var(--cb-text)]">{invoiceNumber}</p>
                      <p className="font-mono text-[10px] text-[var(--cb-faint)]">{req.row.reference}</p>
                    </TableCell>
                    <TableCell>
                      <p className="text-xs font-semibold text-[var(--cb-text)]">{contact.name}</p>
                      <p className="text-[11px] text-[var(--cb-muted)]">{contact.phone || contact.email}</p>
                    </TableCell>
                    <TableCell className="max-w-[220px] truncate text-xs font-medium text-[var(--cb-text)]">
                      {title}
                    </TableCell>
                    <TableCell className="text-right text-xs font-semibold tabular-nums text-[var(--cb-text)]">
                      {total !== null ? formatINR(total) : "—"}
                    </TableCell>
                    <TableCell className="text-right text-xs font-bold tabular-nums text-[var(--cb-up)]">
                      {formatINR(paid)}
                    </TableCell>
                    <TableCell>
                      <StatusDot
                        status={paidInFull ? "success" : req.row.status === "held" ? "warn" : "neutral"}
                        label={paidInFull ? "Paid" : requestStatusLabels[req.row.status]}
                      />
                    </TableCell>
                    <TableCell className="text-right">
                      <div className="inline-flex items-center gap-1.5">
                        <a
                          href={`/admin/invoice/${encodeURIComponent(req.row.reference)}`}
                          target="_blank"
                          rel="noreferrer"
                          className="cb-btn cb-btn-sm"
                        >
                          <Printer className="size-3.5" /> Print
                        </a>
                        {paidInFull && contact.email && (
                          <button
                            type="button"
                            disabled={sendingRef === req.row.reference}
                            onClick={() => handleSendInvoice(req.row.reference, contact.email)}
                            className="cb-btn cb-btn-ink cb-btn-sm disabled:opacity-50"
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
      </Land>
    </section>
  );
}
