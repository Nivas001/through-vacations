"use client";
import { PageSkeleton } from "@/components/ui/loading-skeletons";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useEffect, useState } from "react";
import { ArrowLeft, Printer } from "lucide-react";
import { Logo } from "@/components/brand/logo";
import { Button } from "@/components/ui/button";
import { COMPANY, formatINR, siteDefaults } from "@/lib/site";
import { travelApi } from "@/lib/travel/client";
import { requestStatusLabels, type TravelRequest } from "@/lib/travel/types";

export function BookingConfirmation() {
  const { id } = useParams<{ id: string }>();
  const [req, setReq] = useState<TravelRequest | null>(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!id) return;
    travelApi<TravelRequest>(`request?reference=${encodeURIComponent(id)}`)
      .then((res) => setReq(res))
      .catch((e) => setError(e instanceof Error ? e.message : "Could not load booking."))
      .finally(() => setLoading(false));
  }, [id]);

  if (loading) return <PageSkeleton variant="article" />;
  if (error || !req) {
    return (
      <div className="mx-auto max-w-xl p-10 text-center">
        <p className="text-lg font-bold">{error || "Booking not found."}</p>
        <Link href="/admin/website" className="mt-4 inline-block text-sm font-bold text-brand underline">← Back to Travel Desk</Link>
      </div>
    );
  }

  const isBooking = req.kind === "booking";
  const contact = isBooking ? req.row.lead : req.row;
  const title = isBooking ? req.row.packageTitle : req.row.destinations;
  const payments = req.payments ?? [];
  const paid = payments.reduce((n, p) => n + p.amount, 0);
  const total = req.confirmedTotal ?? (isBooking ? req.row.estimate : null);
  const balance = total !== null ? Math.max(0, total - paid) : null;
  const details = req.tripDetails;

  return (
    <div className="mx-auto max-w-3xl px-4 py-8 print:max-w-none print:p-0">
      <div className="mb-6 flex items-center justify-between gap-3 print:hidden">
        <Link href="/admin/website" className="inline-flex items-center gap-1.5 text-sm font-bold text-brand hover:underline">
          <ArrowLeft className="size-4" /> Back to Travel Desk
        </Link>
        <Button onClick={() => window.print()}>
          <Printer className="size-4" /> Print / Save PDF
        </Button>
      </div>

      <article className="space-y-6 rounded-3xl border bg-card p-6 sm:p-10 print:rounded-none print:border-0 print:p-6">
        <header className="flex flex-wrap items-start justify-between gap-4 border-b pb-6">
          <div>
            <Logo />
            <p className="mt-2 text-xs text-muted-foreground">{COMPANY.legalName}</p>
            <p className="text-xs text-muted-foreground">{COMPANY.address}</p>
            <p className="text-xs text-muted-foreground">{siteDefaults.phone} · {COMPANY.emails.general}</p>
          </div>
          <div className="text-right">
            <p className="font-mono text-xs font-extrabold tracking-widest text-brand uppercase">Booking Confirmation</p>
            <p className="mt-1 font-mono text-xl font-extrabold">{req.row.reference}</p>
            <p className="mt-1 inline-block rounded-full bg-secondary px-3 py-0.5 text-xs font-bold uppercase">{requestStatusLabels[req.row.status]}</p>
          </div>
        </header>

        <section className="grid gap-4 border-b pb-6 text-sm sm:grid-cols-2">
          <div>
            <p className="text-xs font-bold uppercase text-muted-foreground">Traveller</p>
            <p className="mt-1 font-display text-lg font-extrabold">{contact.name}</p>
            <p className="text-muted-foreground">{contact.phone}</p>
            {contact.email && <p className="text-muted-foreground">{contact.email}</p>}
          </div>
          <div>
            <p className="text-xs font-bold uppercase text-muted-foreground">Trip Summary</p>
            <p className="mt-1 font-display text-lg font-extrabold">{title}</p>
            {isBooking ? (
              <>
                <p className="text-muted-foreground">Start Date: {req.row.startDate}</p>
                <p className="text-muted-foreground">
                  {req.row.adults} adult{req.row.adults > 1 ? "s" : ""}{req.row.children ? `, ${req.row.children} child${req.row.children > 1 ? "ren" : ""}` : ""} · {req.row.rooms} room{req.row.rooms > 1 ? "s" : ""}
                  {req.row.travellerType ? ` (${req.row.travellerType})` : ""}
                </p>
              </>
            ) : (
              <p className="text-muted-foreground">{req.row.travellers} travellers · {req.row.dates || "Flexible"}</p>
            )}
          </div>
        </section>

        {/* Payment ledger */}
        <section className="border-b pb-6">
          <h2 className="font-display text-lg font-extrabold">Payment Summary</h2>
          <div className="mt-3 grid grid-cols-3 gap-3 text-center text-sm">
            <div className="rounded-xl bg-muted p-3"><p className="text-xs text-muted-foreground">Total</p><p className="font-display text-xl font-extrabold">{total !== null ? formatINR(total) : "TBA"}</p></div>
            <div className="rounded-xl bg-emerald-500/10 p-3"><p className="text-xs text-muted-foreground">Paid</p><p className="font-display text-xl font-extrabold text-emerald-700">{formatINR(paid)}</p></div>
            <div className="rounded-xl bg-amber-500/10 p-3"><p className="text-xs text-muted-foreground">Balance Due</p><p className="font-display text-xl font-extrabold">{balance !== null ? formatINR(balance) : "TBA"}</p></div>
          </div>
          {payments.length > 0 && (
            <table className="mt-4 w-full text-left text-xs">
              <thead><tr className="border-b text-muted-foreground"><th className="py-2">Date</th><th>Method</th><th>Note</th><th className="text-right">Amount</th></tr></thead>
              <tbody className="divide-y">
                {payments.map((p) => (
                  <tr key={p.id}>
                    <td className="py-2">{new Date(p.createdAt).toLocaleDateString("en-IN", { dateStyle: "medium" })}</td>
                    <td className="uppercase">{p.method}</td>
                    <td>{p.note || "—"}</td>
                    <td className="text-right font-bold">{formatINR(p.amount)}</td>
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
                  <strong>{h.name}</strong> ({h.city}) — {h.roomType} · Check-in: {h.checkIn || "TBA"} · Check-out: {h.checkOut || "TBA"}{h.confirmationNo ? ` · Ref: ${h.confirmationNo}` : ""}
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
                  <strong>{t.mode}</strong>{t.flightOrTrainNo ? ` (${t.flightOrTrainNo})` : ""} · Pickup: {t.pickupPoint || "TBA"} · Time: {t.reportingTime || "TBA"}{t.details ? ` — ${t.details}` : ""}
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
                <li key={i}><strong>Day {d.day || i + 1}: {d.title}</strong> — {d.description}{d.overnight ? ` (Stay: ${d.overnight})` : ""}</li>
              ))}
            </ol>
          </section>
        )}

        <footer className="text-[0.7rem] leading-relaxed text-muted-foreground">
          <p>Booking policy: {COMPANY.bookingPolicy.advance} {COMPANY.bookingPolicy.balance}</p>
          <p className="mt-1">Generated from Through Vacations Travel Desk · Track live updates anytime at throughvacations.com/profile</p>
        </footer>
      </article>
    </div>
  );
}
