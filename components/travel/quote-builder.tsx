"use client";

import { useState } from "react";
import { ArrowLeft, ArrowRight, FileText, Mail, MessageCircle, Printer } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { COMPANY, siteDefaults, whatsappLink } from "@/lib/site";
import { cn } from "@/lib/utils";

const steps = ["1. Client & Trip", "2. Stays, Transport & Meals", "3. Pricing, Terms & Preview"] as const;

export function QuoteBuilder() {
  const [step, setStep] = useState(0);
  const [q, setQ] = useState(() => {
    const today = new Date().toISOString().slice(0, 10);
    const valid = new Date(Date.now() + 7 * 86400_000).toISOString().slice(0, 10);
    const seq = String(Math.floor(100 + Math.random() * 899));
    return {
      quoteNo: `TV-QT-${today.replaceAll("-", "").slice(2, 6)}-${seq}`,
      quoteDate: today,
      validUntil: valid,
      customerName: "",
      contactDetails: "",
      destination: "",
      travelDates: "",
      passengers: "2 Adults",
      hotelDetails: "",
      roomConfig: "1 Double Room",
      transportation: "Private AC Sedan (incl. driver allowance, tolls & parking)",
      mealPlan: "CP (Daily Breakfast)",
      sightseeing: "",
      inclusions: "Accommodation as specified\nDaily breakfast\nPrivate AC transfers & sightseeing\n24x7 WhatsApp travel support",
      exclusions: "Airfare / train tickets unless stated\nPersonal expenses, tips & laundry\nEntry tickets / camera fees not mentioned\nAnything not listed in inclusions",
      totalPrice: "",
      paymentTerms: "50% advance at the time of booking; remaining 50% as per the payment schedule confirmed during booking.",
      cancellationPolicy: "Final cancellation terms confirmed in writing at the time of booking (subject to supplier rules).",
    };
  });

  const set = (key: keyof typeof q) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) =>
    setQ((prev) => ({ ...prev, [key]: e.target.value }));

  const summaryText = [
    `*THROUGH VACATIONS — QUOTATION ${q.quoteNo}*`,
    `Client: ${q.customerName || "Valued Traveller"}`,
    `Destination: ${q.destination || "Custom Trip"} (${q.travelDates || "Dates TBD"})`,
    `Guests: ${q.passengers}`,
    `Hotel: ${q.hotelDetails || "As discussed"} (${q.roomConfig})`,
    `Vehicle: ${q.transportation}`,
    `Meals: ${q.mealPlan}`,
    `Total Price: ${q.totalPrice || "As confirmed"}`,
    `Valid until: ${q.validUntil}`,
    `Contact: ${COMPANY.emails.sales} | ${siteDefaults.phone}`,
  ].join("\n");

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3 print:hidden">
        <div className="flex flex-wrap gap-2">
          {steps.map((label, idx) => (
            <button
              key={label}
              type="button"
              onClick={() => setStep(idx)}
              className={cn(
                "min-h-10 rounded-full px-4 text-xs font-extrabold transition",
                step === idx ? "bg-primary text-primary-foreground" : "border bg-card hover:border-primary/40",
              )}
            >
              {label}
            </button>
          ))}
        </div>
        <div className="flex flex-wrap gap-2">
          <Button variant="outline" size="sm" onClick={() => window.print()}><Printer className="size-4" /> Print / Save PDF</Button>
          <a href={whatsappLink(summaryText)} target="_blank" rel="noopener noreferrer" className="inline-flex h-9 items-center gap-1.5 rounded-md border bg-card px-3 text-xs font-bold hover:bg-muted">
            <MessageCircle className="size-4 text-emerald-600" /> Share on WhatsApp
          </a>
          <a href={`mailto:?subject=${encodeURIComponent(`Through Vacations Quotation ${q.quoteNo} — ${q.destination}`)}&body=${encodeURIComponent(summaryText)}`} className="inline-flex h-9 items-center gap-1.5 rounded-md border bg-card px-3 text-xs font-bold hover:bg-muted">
            <Mail className="size-4 text-brand" /> Draft Email
          </a>
        </div>
      </div>

      <div className="grid gap-8 xl:grid-cols-[1.05fr_0.95fr] xl:items-start">
        {/* Spacious 3-step input form */}
        <div className="rounded-3xl border bg-card p-6 sm:p-8 print:hidden">
          {step === 0 && (
            <div className="grid gap-x-5 gap-y-5 sm:grid-cols-2">
              <div className="grid gap-2"><Label className="font-bold">1. Quotation number</Label><Input className="h-12" value={q.quoteNo} onChange={set("quoteNo")} /></div>
              <div className="grid gap-2"><Label className="font-bold">2. Quotation date</Label><Input type="date" className="h-12" value={q.quoteDate} onChange={set("quoteDate")} /></div>
              <div className="grid gap-2"><Label className="font-bold">3. Valid until</Label><Input type="date" className="h-12" value={q.validUntil} onChange={set("validUntil")} /></div>
              <div className="grid gap-2"><Label className="font-bold">4. Customer / agency name</Label><Input className="h-12" value={q.customerName} onChange={set("customerName")} placeholder="Client or B2B partner name" /></div>
              <div className="grid gap-2 sm:col-span-2"><Label className="font-bold">5. Contact details (phone / email)</Label><Input className="h-12" value={q.contactDetails} onChange={set("contactDetails")} placeholder="+91 ... · client@email.com" /></div>
              <div className="grid gap-2"><Label className="font-bold">6. Destination</Label><Input className="h-12" value={q.destination} onChange={set("destination")} placeholder="e.g. Munnar & Alleppey / Vietnam" /></div>
              <div className="grid gap-2"><Label className="font-bold">7. Travel dates &amp; duration</Label><Input className="h-12" value={q.travelDates} onChange={set("travelDates")} placeholder="e.g. 15–18 Jan (3N / 4D)" /></div>
              <div className="grid gap-2 sm:col-span-2"><Label className="font-bold">8. Passenger count</Label><Input className="h-12" value={q.passengers} onChange={set("passengers")} placeholder="e.g. 10 Adults + 2 Children" /></div>
            </div>
          )}

          {step === 1 && (
            <div className="grid gap-x-5 gap-y-5 sm:grid-cols-2">
              <div className="grid gap-2 sm:col-span-2"><Label className="font-bold">9. Hotel / resort details</Label><Input className="h-12" value={q.hotelDetails} onChange={set("hotelDetails")} placeholder="Property name(s), star category, location" /></div>
              <div className="grid gap-2"><Label className="font-bold">10. Room configuration</Label><Input className="h-12" value={q.roomConfig} onChange={set("roomConfig")} placeholder="e.g. 3 rooms (3+3+4 sharing)" /></div>
              <div className="grid gap-2"><Label className="font-bold">12. Meal plan</Label><Input className="h-12" value={q.mealPlan} onChange={set("mealPlan")} placeholder="EP / CP / MAP / AP" /></div>
              <div className="grid gap-2 sm:col-span-2"><Label className="font-bold">11. Transportation &amp; vehicle terms</Label><Input className="h-12" value={q.transportation} onChange={set("transportation")} placeholder="Vehicle type, km limit, tolls, driver allowance" /></div>
              <div className="grid gap-2 sm:col-span-2"><Label className="font-bold">13. Sightseeing &amp; day-wise highlights</Label><Textarea rows={5} value={q.sightseeing} onChange={set("sightseeing")} placeholder="Day 1: Pickup & check-in&#10;Day 2: Sightseeing & jeep safari&#10;Day 3: Checkout & drop" /></div>
            </div>
          )}

          {step === 2 && (
            <div className="grid gap-5">
              <div className="grid gap-2"><Label className="font-bold">16. Total package price (INR)</Label><Input className="h-12 font-bold" value={q.totalPrice} onChange={set("totalPrice")} placeholder="e.g. ₹49,990 total (₹4,999 per person)" /></div>
              <div className="grid gap-5 sm:grid-cols-2">
                <div className="grid gap-2"><Label className="font-bold">14. Package inclusions</Label><Textarea rows={5} value={q.inclusions} onChange={set("inclusions")} /></div>
                <div className="grid gap-2"><Label className="font-bold">15. Package exclusions</Label><Textarea rows={5} value={q.exclusions} onChange={set("exclusions")} /></div>
              </div>
              <div className="grid gap-2"><Label className="font-bold">17. Payment terms</Label><Textarea rows={2} value={q.paymentTerms} onChange={set("paymentTerms")} /></div>
              <div className="grid gap-2"><Label className="font-bold">18. Cancellation policy</Label><Textarea rows={2} value={q.cancellationPolicy} onChange={set("cancellationPolicy")} /></div>
            </div>
          )}

          <div className="mt-7 flex items-center justify-between gap-3 border-t pt-5">
            <Button type="button" variant="outline" disabled={step === 0} onClick={() => setStep((s) => Math.max(0, s - 1))}><ArrowLeft className="size-4" /> Previous</Button>
            {step < steps.length - 1 ? (
              <Button type="button" onClick={() => setStep((s) => Math.min(steps.length - 1, s + 1))}>Next step <ArrowRight className="size-4" /></Button>
            ) : (
              <Button type="button" onClick={() => window.print()}><Printer className="size-4" /> Print / Save PDF</Button>
            )}
          </div>
        </div>

        {/* Live Branded 19-Point Quotation Preview Sheet */}
        <article className="rounded-3xl border bg-white p-7 text-slate-900 shadow-sm sm:p-9 print:border-0 print:shadow-none">
          <header className="flex flex-wrap items-start justify-between gap-4 border-b border-slate-200 pb-5">
            <div>
              <p className="flex items-center gap-1.5 text-[10px] font-extrabold tracking-[0.2em] text-[#1e4be6] uppercase"><FileText className="size-3.5" /> Official Travel Quotation</p>
              <h2 className="mt-1 font-display text-3xl font-extrabold tracking-tight text-[#0b1739]">{COMPANY.brand}</h2>
              <p className="text-xs font-semibold text-slate-500">{COMPANY.tagline} · Est. {COMPANY.established}</p>
            </div>
            <div className="text-right font-mono text-xs">
              <p className="font-bold text-slate-900">{q.quoteNo}</p>
              <p className="text-slate-500">Date: {q.quoteDate}</p>
              <p className="text-slate-500">Valid until: {q.validUntil}</p>
            </div>
          </header>

          <dl className="mt-5 grid grid-cols-2 gap-x-6 gap-y-3 text-xs">
            <div><dt className="font-bold text-slate-400 uppercase">Prepared for</dt><dd className="mt-0.5 text-sm font-bold">{q.customerName || "—"}</dd><dd className="text-slate-600">{q.contactDetails}</dd></div>
            <div><dt className="font-bold text-slate-400 uppercase">Destination &amp; Dates</dt><dd className="mt-0.5 text-sm font-bold">{q.destination || "—"}</dd><dd className="text-slate-600">{q.travelDates || "—"} · {q.passengers}</dd></div>
            <div><dt className="font-bold text-slate-400 uppercase">Hotel &amp; Rooms</dt><dd className="mt-0.5 text-slate-700">{q.hotelDetails || "To be confirmed"} ({q.roomConfig})</dd></div>
            <div><dt className="font-bold text-slate-400 uppercase">Transport &amp; Meals</dt><dd className="mt-0.5 text-slate-700">{q.transportation} · {q.mealPlan}</dd></div>
          </dl>

          {q.sightseeing && (
            <div className="mt-5 border-t border-slate-200 pt-4">
              <h3 className="text-[11px] font-extrabold tracking-wider text-[#1e4be6] uppercase">Sightseeing &amp; Itinerary Highlights</h3>
              <p className="mt-1.5 text-xs leading-relaxed whitespace-pre-wrap text-slate-700">{q.sightseeing}</p>
            </div>
          )}

          <div className="mt-5 grid gap-4 border-t border-slate-200 pt-4 sm:grid-cols-2">
            <div>
              <h3 className="text-[11px] font-extrabold tracking-wider text-emerald-700 uppercase">Inclusions</h3>
              <ul className="mt-1.5 list-disc space-y-1 pl-4 text-xs text-slate-700">
                {q.inclusions.split("\n").filter(Boolean).map((line) => <li key={line}>{line}</li>)}
              </ul>
            </div>
            <div>
              <h3 className="text-[11px] font-extrabold tracking-wider text-rose-700 uppercase">Exclusions</h3>
              <ul className="mt-1.5 list-disc space-y-1 pl-4 text-xs text-slate-700">
                {q.exclusions.split("\n").filter(Boolean).map((line) => <li key={line}>{line}</li>)}
              </ul>
            </div>
          </div>

          <div className="mt-5 rounded-2xl bg-[#f3f6ff] p-4">
            <p className="text-[10px] font-extrabold tracking-wider text-[#1e4be6] uppercase">Total Quoted Price</p>
            <p className="mt-0.5 font-display text-2xl font-extrabold text-[#0b1739]">{q.totalPrice || "Price on confirmation"}</p>
            <p className="mt-1 text-[11px] text-slate-500">Subject to availability at the time of booking confirmation. ({COMPANY.gstStatus})</p>
          </div>

          <div className="mt-4 space-y-2 text-[11px] leading-relaxed text-slate-600">
            <p><strong>Payment terms:</strong> {q.paymentTerms}</p>
            <p><strong>Cancellation policy:</strong> {q.cancellationPolicy}</p>
          </div>

          <footer className="mt-6 border-t border-slate-200 pt-4 text-[11px] text-slate-500">
            <p className="font-bold text-slate-800">19. {COMPANY.brand} — {COMPANY.address}</p>
            <p>Phone / WhatsApp: {siteDefaults.phone} · Email: {COMPANY.emails.sales} · Hours: {COMPANY.hours}</p>
          </footer>
        </article>
      </div>
    </div>
  );
}
