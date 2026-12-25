"use client";
import { PageSkeleton } from "@/components/ui/loading-skeletons";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useEffect, useState } from "react";
import { ArrowLeft, Phone, Printer, UserCheck } from "lucide-react";
import { Logo } from "@/components/brand/logo";
import { Button } from "@/components/ui/button";
import { BrandedInvoiceQr } from "@/components/admin/invoice-qr";
import { COMPANY, formatINR, siteDefaults, siteUrl } from "@/lib/site";
import { travelApi } from "@/lib/travel/client";
import { invoiceNumberOf, paymentSummary, sharedTripDetails } from "@/lib/travel/booking";
import { type TravelRequest } from "@/lib/travel/types";

type InvoiceRequest = TravelRequest & { invoiceVerifySig?: string };

export function BookingConfirmation({ mode = "admin" }: { mode?: "admin" | "customer" }) {
  const { id } = useParams<{ id: string }>();
  const [req, setReq] = useState<InvoiceRequest | null>(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);

  const backHref = mode === "customer" ? "/profile" : "/admin/website";
  const backLabel = mode === "customer" ? "Back to My Profile" : "Back to Travel Desk";

  useEffect(() => {
    if (!id) return;
    const endpoint = mode === "customer" ? "my-invoice" : "request";
    travelApi<InvoiceRequest>(`${endpoint}?reference=${encodeURIComponent(id)}`)
      .then((res) => setReq(res))
      .catch((e) => setError(e instanceof Error ? e.message : "Could not load invoice."))
      .finally(() => setLoading(false));
  }, [id, mode]);

  if (loading) return <PageSkeleton variant="article" />;
  if (error || !req) {
    return (
      <div className="mx-auto max-w-xl p-10 text-center">
        <p className="font-display text-xl font-extrabold text-foreground">{error || "Invoice not found."}</p>
        <p className="mt-2 text-sm text-muted-foreground">
          {mode === "customer"
            ? "Invoices become available in your profile once your trip payment is settled in full."
            : "Check the booking reference and try again."}
        </p>
        <Link href={backHref} className="mt-5 inline-flex items-center gap-1.5 text-sm font-bold text-brand underline">
          <ArrowLeft className="size-4" /> {backLabel}
        </Link>
      </div>
    );
  }

  const isBooking = req.kind === "booking";
  const contact = isBooking ? req.row.lead : req.row;
  const title = isBooking ? req.row.packageTitle : req.row.destinations;
  const payments = req.payments ?? [];
  const { paid, total, balance } = paymentSummary(req);
  // The printed copy shows the customer only what they can already see online.
  const details = sharedTripDetails(req);
  const invoiceNumber = invoiceNumberOf(req.row.reference);
  const lastPaymentDate = payments.length > 0 ? payments[payments.length - 1].createdAt : req.row.createdAt;
  const issueDate = new Date(lastPaymentDate).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" });
  const verifyUrl = `${siteUrl}/verify-invoice?code=${encodeURIComponent(invoiceNumber)}${req.invoiceVerifySig ? `&sig=${encodeURIComponent(req.invoiceVerifySig)}` : ""}`;
  const coordinator = details?.coordinator;
  const hasCoordinator = Boolean(coordinator?.name?.trim() || coordinator?.phone?.trim());

  return (
    <div className="mx-auto max-w-3xl px-4 py-8 print:max-w-none print:p-0">
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3 print:hidden">
        <Link href={backHref} className="inline-flex items-center gap-1.5 text-sm font-bold text-brand hover:underline">
          <ArrowLeft className="size-4" /> {backLabel}
        </Link>
        <Button
          onClick={() => window.print()}
          className="h-10 rounded-xl bg-slate-900 px-5 text-xs font-bold text-white hover:bg-slate-800 hover:text-white"
        >
          <Printer className="size-4" /> Print / Save PDF
        </Button>
      </div>

      <article className="space-y-6 rounded-3xl border bg-card p-6 sm:p-10 print:rounded-none print:border-0 print:p-6">
        {/* Clean Classic Header */}
        <header className="flex flex-col justify-between gap-4 border-b pb-6 sm:flex-row sm:items-start">
          <div className="min-w-0">
            <Logo />
            <p className="mt-2.5 text-xs font-medium text-foreground">{COMPANY.legalName}</p>
            <p className="mt-0.5 text-xs text-muted-foreground">{COMPANY.address}</p>
            <p className="mt-0.5 text-xs text-muted-foreground">
              {siteDefaults.phone} · {COMPANY.emails.general}
            </p>
          </div>
          <div className="shrink-0 text-left sm:text-right">
            <p className="font-mono text-lg font-extrabold">{invoiceNumber}</p>
            <p className="mt-0.5 text-xs text-muted-foreground">
              Ref {req.row.reference} · {issueDate}
            </p>
          </div>
        </header>

        {/* Traveller & Trip Summary */}
        <section className="grid gap-6 border-b pb-6 text-sm sm:grid-cols-2">
          <div>
            <p className="text-xs font-bold text-muted-foreground uppercase">Traveller</p>
            <p className="mt-1 font-display text-lg font-extrabold">{contact.name}</p>
            {contact.phone && <p className="text-muted-foreground">{contact.phone}</p>}
            {contact.email && <p className="text-muted-foreground">{contact.email}</p>}
          </div>
          <div>
            <p className="text-xs font-bold text-muted-foreground uppercase">Trip Summary</p>
            <p className="mt-1 font-display text-lg font-extrabold">{title}</p>
            {isBooking ? (
              <>
                <p className="text-muted-foreground">
                  Start Date:{" "}
                  {req.row.startDate
                    ? new Date(`${req.row.startDate}T00:00:00`).toLocaleDateString("en-IN", { day: "numeric", month: "long", year: "numeric" })
                    : "Flexible"}
                </p>
                <p className="text-muted-foreground">
                  {req.row.adults} adult{req.row.adults > 1 ? "s" : ""}
                  {req.row.children ? `, ${req.row.children} child${req.row.children > 1 ? "ren" : ""}` : ""} · {req.row.rooms} room
                  {req.row.rooms > 1 ? "s" : ""}
                  {req.row.travellerType ? ` (${req.row.travellerType})` : ""}
                </p>
              </>
            ) : (
              <p className="text-muted-foreground">
                {req.row.travellers} travellers · {req.row.dates || "Flexible"}
              </p>
            )}
          </div>
        </section>

        {/* Payment Summary */}
        <section className="border-b pb-6">
          <h2 className="font-display text-lg font-extrabold">Payment Summary</h2>
          <div className="mt-3 grid grid-cols-3 gap-3 text-center text-sm">
            <div className="rounded-xl bg-muted p-3">
              <p className="text-xs text-muted-foreground">Total</p>
              <p className="font-display text-xl font-extrabold tabular-nums">{total !== null ? formatINR(total) : "TBA"}</p>
            </div>
            <div className="rounded-xl bg-emerald-500/10 p-3">
              <p className="text-xs text-muted-foreground">Paid</p>
              <p className="font-display text-xl font-extrabold tabular-nums text-emerald-700 dark:text-emerald-300">{formatINR(paid)}</p>
            </div>
            <div className="rounded-xl bg-muted/60 p-3">
              <p className="text-xs text-muted-foreground">Balance Due</p>
              <p className="font-display text-xl font-extrabold tabular-nums">
                {balance !== null ? (balance === 0 ? "₹0" : formatINR(balance)) : "TBA"}
              </p>
            </div>
          </div>
          {payments.length > 0 && (
            <table className="mt-4 w-full text-left text-xs">
              <thead>
                <tr className="border-b text-muted-foreground">
                  <th className="py-2">Date</th>
                  <th>Method</th>
                  <th>Note</th>
                  <th className="text-right">Amount</th>
                </tr>
              </thead>
              <tbody className="divide-y">
                {payments.map((p) => (
                  <tr key={p.id}>
                    <td className="py-2">{new Date(p.createdAt).toLocaleDateString("en-IN", { dateStyle: "medium" })}</td>
                    <td className="uppercase">{p.method}</td>
                    <td>{p.note || "—"}</td>
                    <td className="text-right font-bold tabular-nums">{formatINR(p.amount)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </section>

        {details && details.hotels.length > 0 && (
          <section className="border-b pb-6">
            <h2 className="font-display text-lg font-extrabold">Confirmed Hotels</h2>
            <ul className="mt-2 space-y-2 text-xs">
              {details.hotels.map((h, i) => (
                <li key={i} className="rounded-xl border p-3">
                  <strong>{h.name}</strong>{h.city ? ` (${h.city})` : ""}{h.roomType ? ` — ${h.roomType}` : ""} · Check-in: {h.checkIn || "TBA"} · Check-out: {h.checkOut || "TBA"}
                  {h.confirmationNo ? ` · Ref: ${h.confirmationNo}` : ""}
                </li>
              ))}
            </ul>
          </section>
        )}

        {details && details.transport.length > 0 && (
          <section className="border-b pb-6">
            <h2 className="font-display text-lg font-extrabold">Transport &amp; Pickup</h2>
            <ul className="mt-2 space-y-2 text-xs">
              {details.transport.map((t, i) => (
                <li key={i} className="rounded-xl border p-3">
                  <strong>{t.mode}</strong>
                  {t.flightOrTrainNo ? ` (${t.flightOrTrainNo})` : ""} · Pickup: {t.pickupPoint || "TBA"} · Time: {t.reportingTime || "TBA"}
                  {t.details ? ` — ${t.details}` : ""}
                </li>
              ))}
            </ul>
          </section>
        )}

        {details && details.finalItinerary.length > 0 && (
          <section className="border-b pb-6">
            <h2 className="font-display text-lg font-extrabold">Confirmed Itinerary</h2>
            <ol className="mt-2 space-y-2 text-xs">
              {details.finalItinerary.map((d, i) => (
                <li key={i}>
                  <strong>
                    Day {i + 1}: {d.title}
                  </strong>
                  {d.description ? ` — ${d.description}` : ""}
                  {d.overnight ? ` (Stay: ${d.overnight})` : ""}
                </li>
              ))}
            </ol>
          </section>
        )}

        {/* Support & Branded QR Authenticity Strip */}
        <section className="flex flex-col justify-between gap-5 border-b pb-6 sm:flex-row sm:items-center">
          <div className="space-y-3 text-xs">
            {hasCoordinator && coordinator && (
              <div>
                <p className="flex items-center gap-1.5 font-bold text-foreground">
                  <UserCheck className="size-3.5 text-brand" /> Trip Coordinator
                </p>
                <p className="mt-0.5 text-muted-foreground">
                  {coordinator.name}
                  {coordinator.role ? ` (${coordinator.role})` : ""}
                  {coordinator.phone ? ` · ${coordinator.phone}` : ""}
                </p>
              </div>
            )}
            <div>
              <p className="flex items-center gap-1.5 font-bold text-foreground">
                <Phone className="size-3.5 text-brand" /> Support Desk
              </p>
              <p className="mt-0.5 text-muted-foreground">
                {siteDefaults.phone} · {COMPANY.emails.general} ({COMPANY.hours})
              </p>
            </div>
            <p className="text-[11px] text-muted-foreground">
              Scan the QR code or visit <span className="font-mono font-semibold text-foreground">throughvacations.com/verify-invoice</span>{" "}
              with <span className="font-mono font-semibold text-foreground">{invoiceNumber}</span> to verify this document.
            </p>
          </div>

          <div className="flex shrink-0 flex-col items-center gap-1">
            <BrandedInvoiceQr value={verifyUrl} size={108} />
            <span className="font-mono text-[10px] font-semibold text-muted-foreground">SCAN TO VERIFY</span>
          </div>
        </section>

        <footer className="text-[0.7rem] leading-relaxed text-muted-foreground">
          <p>
            Booking policy: {COMPANY.bookingPolicy.advance} {COMPANY.bookingPolicy.balance}
          </p>
          <p className="mt-1">Generated from Through Vacations Travel Desk · Track live updates anytime at throughvacations.com/profile</p>
        </footer>
      </article>
    </div>
  );
}
