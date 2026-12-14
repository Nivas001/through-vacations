"use client";

import { useEffect, useMemo, useState } from "react";
import {
  ArrowLeft,
  ArrowRight,
  BookmarkCheck,
  BookmarkPlus,
  Check,
  Copy,
  FilePlus2,
  FileText,
  FolderOpen,
  Loader2,
  Mail,
  MessageCircle,
  Printer,
  Save,
  Search,
  Trash2,
} from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { COMPANY, siteDefaults, whatsappLink } from "@/lib/site";
import type { SavedQuoteItinerary } from "@/lib/travel/types";
import { Land, RiseTitle, Segmented } from "./corbel/primitives";

const steps = ["1. Client & Trip", "2. Stays, Transport & Meals", "3. Pricing, Terms & Preview"] as const;
const LOCAL_STORAGE_KEY = "tv_admin_quote_itineraries_v1";

function createBlankQuote() {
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
}

function makeTemplateId() {
  return `qt-itin-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
}

function formatUpdatedDate(iso: string) {
  try {
    return new Date(iso).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" });
  } catch {
    return "";
  }
}

export function QuoteBuilder() {
  const [step, setStep] = useState(0);
  const [q, setQ] = useState(createBlankQuote);

  // Saved custom itineraries library state
  const [savedItineraries, setSavedItineraries] = useState<SavedQuoteItinerary[]>([]);
  const [loadingLibrary, setLoadingLibrary] = useState(true);
  const [savingLibrary, setSavingLibrary] = useState(false);
  const [libraryOpen, setLibraryOpen] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");
  const [activeTemplateId, setActiveTemplateId] = useState<string | null>(null);
  const [templateTitle, setTemplateTitle] = useState("");

  useEffect(() => {
    const controller = new AbortController();
    fetch("/api/travel/cms?key=quote_itineraries", { signal: controller.signal })
      .then((res) => (res.ok ? res.json() : null))
      .then((payload: { data?: SavedQuoteItinerary[] | null } | null) => {
        if (controller.signal.aborted) return;
        if (Array.isArray(payload?.data)) {
          setSavedItineraries(payload.data);
          try {
            localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(payload.data));
          } catch {
            // ignore storage quota errors
          }
        } else {
          try {
            const cached = localStorage.getItem(LOCAL_STORAGE_KEY);
            if (cached) {
              const parsed = JSON.parse(cached);
              if (Array.isArray(parsed)) setSavedItineraries(parsed);
            }
          } catch {
            // ignore parse errors
          }
        }
      })
      .catch(() => {
        if (controller.signal.aborted) return;
        try {
          const cached = localStorage.getItem(LOCAL_STORAGE_KEY);
          if (cached) {
            const parsed = JSON.parse(cached);
            if (Array.isArray(parsed)) setSavedItineraries(parsed);
          }
        } catch {
          // ignore
        }
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoadingLibrary(false);
      });
    return () => controller.abort();
  }, []);

  const filteredItineraries = useMemo(() => {
    const term = searchQuery.trim().toLowerCase();
    if (!term) return savedItineraries;
    return savedItineraries.filter(
      (item) =>
        item.title.toLowerCase().includes(term) ||
        item.destination.toLowerCase().includes(term) ||
        item.sightseeing.toLowerCase().includes(term),
    );
  }, [savedItineraries, searchQuery]);

  const activeTemplate = useMemo(
    () => savedItineraries.find((item) => item.id === activeTemplateId) ?? null,
    [savedItineraries, activeTemplateId],
  );

  async function persistItineraries(nextList: SavedQuoteItinerary[], successMsg: string) {
    setSavingLibrary(true);
    try {
      const res = await fetch("/api/travel/cms", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ key: "quote_itineraries", data: nextList }),
      });
      if (!res.ok) {
        const err = (await res.json().catch(() => null)) as { error?: string } | null;
        throw new Error(err?.error || "Could not save itinerary to server.");
      }
      setSavedItineraries(nextList);
      try {
        localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(nextList));
      } catch {
        // ignore
      }
      toast.success(successMsg);
      return true;
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to save itinerary.");
      return false;
    } finally {
      setSavingLibrary(false);
    }
  }

  function buildTemplatePayload(id: string, title: string): SavedQuoteItinerary {
    return {
      id,
      title: title.trim(),
      destination: q.destination,
      travelDates: q.travelDates,
      passengers: q.passengers,
      hotelDetails: q.hotelDetails,
      roomConfig: q.roomConfig,
      transportation: q.transportation,
      mealPlan: q.mealPlan,
      sightseeing: q.sightseeing,
      inclusions: q.inclusions,
      exclusions: q.exclusions,
      totalPrice: q.totalPrice,
      paymentTerms: q.paymentTerms,
      cancellationPolicy: q.cancellationPolicy,
      updatedAt: new Date().toISOString(),
    };
  }

  async function handleSaveItinerary(mode: "update" | "new") {
    const fallbackTitle = [q.destination.trim(), q.travelDates.trim()].filter(Boolean).join(" — ");
    const resolvedTitle = (templateTitle.trim() || fallbackTitle).slice(0, 160);
    if (!resolvedTitle) {
      toast.error("Enter an itinerary name or destination before saving.");
      return;
    }

    if (mode === "update" && activeTemplateId) {
      const updated = buildTemplatePayload(activeTemplateId, resolvedTitle);
      const nextList = savedItineraries.map((item) => (item.id === activeTemplateId ? updated : item));
      const ok = await persistItineraries(nextList, `Updated saved itinerary "${resolvedTitle}".`);
      if (ok) setTemplateTitle(resolvedTitle);
      return;
    }

    const newId = makeTemplateId();
    const created = buildTemplatePayload(newId, resolvedTitle);
    const nextList = [created, ...savedItineraries];
    const ok = await persistItineraries(nextList, `Saved itinerary "${resolvedTitle}" for reuse.`);
    if (ok) {
      setActiveTemplateId(newId);
      setTemplateTitle(resolvedTitle);
    }
  }

  function handleLoadItinerary(item: SavedQuoteItinerary) {
    const fresh = createBlankQuote();
    setQ((prev) => ({
      ...fresh,
      // Keep client name/contact if the agent already typed them for a customer
      customerName: prev.customerName,
      contactDetails: prev.contactDetails,
      destination: item.destination,
      travelDates: item.travelDates,
      passengers: item.passengers,
      hotelDetails: item.hotelDetails,
      roomConfig: item.roomConfig,
      transportation: item.transportation,
      mealPlan: item.mealPlan,
      sightseeing: item.sightseeing,
      inclusions: item.inclusions,
      exclusions: item.exclusions,
      totalPrice: item.totalPrice,
      paymentTerms: item.paymentTerms,
      cancellationPolicy: item.cancellationPolicy,
    }));
    setActiveTemplateId(item.id);
    setTemplateTitle(item.title);
    toast.success(`Loaded "${item.title}" — edit any details and print or update.`);
  }

  async function handleDuplicateItinerary(item: SavedQuoteItinerary) {
    const copyTitle = `${item.title} (Copy)`.slice(0, 160);
    const copy: SavedQuoteItinerary = {
      ...item,
      id: makeTemplateId(),
      title: copyTitle,
      updatedAt: new Date().toISOString(),
    };
    const ok = await persistItineraries([copy, ...savedItineraries], `Duplicated "${item.title}".`);
    if (ok) handleLoadItinerary(copy);
  }

  async function handleDeleteItinerary(item: SavedQuoteItinerary) {
    if (!window.confirm(`Delete saved itinerary "${item.title}"? This cannot be undone.`)) return;
    const nextList = savedItineraries.filter((x) => x.id !== item.id);
    const ok = await persistItineraries(nextList, `Deleted "${item.title}".`);
    if (ok && activeTemplateId === item.id) {
      setActiveTemplateId(null);
      setTemplateTitle("");
    }
  }

  function handleNewBlankQuote() {
    setQ(createBlankQuote());
    setActiveTemplateId(null);
    setTemplateTitle("");
    setStep(0);
    toast.info("Started a fresh blank quotation.");
  }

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
      <RiseTitle
        title="19-Point Quote Builder"
        subtitle="Build, save & reuse custom itineraries for print-ready & WhatsApp-ready client quotations."
        className="print:hidden"
        actions={
          <>
            <button
              type="button"
              onClick={() => setLibraryOpen((v) => !v)}
              className="cb-btn cb-btn-sm"
            >
              <FolderOpen className="size-3.5" />
              Saved Itineraries ({savedItineraries.length})
            </button>
            <button type="button" onClick={handleNewBlankQuote} className="cb-btn cb-btn-sm">
              <FilePlus2 className="size-3.5" /> New Blank
            </button>
            <button type="button" onClick={() => window.print()} className="cb-btn cb-btn-sm">
              <Printer className="size-3.5" /> Print / Save PDF
            </button>
            <a href={whatsappLink(summaryText)} target="_blank" rel="noopener noreferrer" className="cb-btn cb-btn-sm">
              <MessageCircle className="size-3.5 text-[var(--cb-up)]" /> Share on WhatsApp
            </a>
            <a href={`mailto:?subject=${encodeURIComponent(`Through Vacations Quotation ${q.quoteNo} — ${q.destination}`)}&body=${encodeURIComponent(summaryText)}`} className="cb-btn cb-btn-ink cb-btn-sm">
              <Mail className="size-3.5" /> Draft Email
            </a>
          </>
        }
      />

      {/* Saved Custom Itineraries Library & Quick-Save Bar */}
      <Land delay={0.03} className="print:hidden">
        <div className="cb-pane space-y-4 p-5 sm:p-6">
          {/* Save / Update current itinerary controls */}
          <div className="flex flex-col gap-3 lg:flex-row lg:items-end lg:justify-between">
            <div className="min-w-0 flex-1 space-y-1.5">
              <div className="flex flex-wrap items-center gap-2">
                <Label htmlFor="qt-template-title" className="text-xs font-extrabold tracking-wider uppercase">
                  Save Custom Itinerary Template
                </Label>
                {activeTemplate && (
                  <span className="inline-flex items-center gap-1 rounded-full bg-brand/10 px-2.5 py-0.5 text-[11px] font-bold text-brand">
                    <BookmarkCheck className="size-3" /> Editing: {activeTemplate.title}
                  </span>
                )}
              </div>
              <Input
                id="qt-template-title"
                className="h-11"
                value={templateTitle}
                onChange={(e) => setTemplateTitle(e.target.value)}
                placeholder={
                  q.destination
                    ? `e.g. ${q.destination}${q.travelDates ? ` (${q.travelDates})` : ""} — Custom Itinerary`
                    : "Name this itinerary (e.g. Munnar & Alleppey 3N/4D Family)"
                }
              />
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {activeTemplate ? (
                <>
                  <Button
                    type="button"
                    disabled={savingLibrary}
                    onClick={() => void handleSaveItinerary("update")}
                    className="h-11"
                  >
                    {savingLibrary ? <Loader2 className="size-4 animate-spin" /> : <Save className="size-4" />}
                    Update Saved Itinerary
                  </Button>
                  <Button
                    type="button"
                    variant="outline"
                    disabled={savingLibrary}
                    onClick={() => void handleSaveItinerary("new")}
                    className="h-11"
                  >
                    <BookmarkPlus className="size-4" /> Save as New
                  </Button>
                </>
              ) : (
                <Button
                  type="button"
                  disabled={savingLibrary}
                  onClick={() => void handleSaveItinerary("new")}
                  className="h-11"
                >
                  {savingLibrary ? <Loader2 className="size-4 animate-spin" /> : <BookmarkPlus className="size-4" />}
                  Save Itinerary for Reuse
                </Button>
              )}
            </div>
          </div>

          {/* Expandable Saved Itineraries Grid */}
          {libraryOpen && (
            <div className="border-t pt-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <p className="text-xs font-semibold text-muted-foreground">
                  Click any saved itinerary below to load it into the builder — only edit what changed for your new client.
                </p>
                {savedItineraries.length > 0 && (
                  <div className="relative w-full sm:w-64">
                    <Search className="pointer-events-none absolute top-1/2 left-3 size-3.5 -translate-y-1/2 text-muted-foreground" />
                    <Input
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      placeholder="Search saved itineraries..."
                      className="h-9 pl-8 text-xs"
                    />
                  </div>
                )}
              </div>

              {loadingLibrary ? (
                <div className="mt-3 flex items-center gap-2 text-xs text-muted-foreground">
                  <Loader2 className="size-3.5 animate-spin" /> Loading saved itineraries...
                </div>
              ) : filteredItineraries.length === 0 ? (
                <div className="mt-3 rounded-xl border border-dashed p-4 text-center text-xs text-muted-foreground">
                  {savedItineraries.length === 0
                    ? "No saved itineraries yet. Fill out a quote below and click \"Save Itinerary for Reuse\" so your team never has to re-type it."
                    : `No saved itineraries match "${searchQuery}".`}
                </div>
              ) : (
                <div className="mt-3 grid gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
                  {filteredItineraries.map((item) => {
                    const isActive = item.id === activeTemplateId;
                    return (
                      <div
                        key={item.id}
                        className={`flex flex-col justify-between rounded-xl border p-3.5 transition ${
                          isActive
                            ? "border-brand bg-brand/[0.04] ring-1 ring-brand/30"
                            : "bg-card hover:border-brand/40"
                        }`}
                      >
                        <div>
                          <div className="flex items-start justify-between gap-2">
                            <p className="line-clamp-1 text-sm font-extrabold text-foreground">{item.title}</p>
                            {isActive && (
                              <span className="inline-flex shrink-0 items-center gap-0.5 rounded-full bg-brand px-2 py-0.5 text-[10px] font-bold text-white">
                                <Check className="size-2.5" /> Loaded
                              </span>
                            )}
                          </div>
                          <p className="mt-0.5 line-clamp-1 text-xs text-muted-foreground">
                            {[item.destination, item.travelDates].filter(Boolean).join(" · ") || "Custom itinerary"}
                          </p>
                          <div className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-muted-foreground">
                            {item.totalPrice && <span className="font-bold text-foreground">{item.totalPrice}</span>}
                            {item.updatedAt && <span>Saved {formatUpdatedDate(item.updatedAt)}</span>}
                          </div>
                        </div>

                        <div className="mt-3 flex items-center gap-1.5 border-t pt-2.5">
                          <Button
                            type="button"
                            size="sm"
                            variant={isActive ? "default" : "outline"}
                            className="h-8 flex-1 text-xs"
                            onClick={() => handleLoadItinerary(item)}
                          >
                            Load &amp; Edit
                          </Button>
                          <Button
                            type="button"
                            size="icon"
                            variant="ghost"
                            className="size-8"
                            title="Duplicate itinerary"
                            aria-label={`Duplicate ${item.title}`}
                            disabled={savingLibrary}
                            onClick={() => void handleDuplicateItinerary(item)}
                          >
                            <Copy className="size-3.5" />
                          </Button>
                          <Button
                            type="button"
                            size="icon"
                            variant="ghost"
                            className="size-8 text-destructive hover:text-destructive"
                            title="Delete itinerary"
                            aria-label={`Delete ${item.title}`}
                            disabled={savingLibrary}
                            onClick={() => void handleDeleteItinerary(item)}
                          >
                            <Trash2 className="size-3.5" />
                          </Button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}
        </div>
      </Land>

      <Land delay={0.05} className="print:hidden">
        <Segmented
          layoutId="cb-quote-step"
          value={String(step)}
          onChange={(v) => setStep(Number(v))}
          items={steps.map((label, idx) => ({ id: String(idx), label }))}
        />
      </Land>

      <div className="grid gap-8 xl:grid-cols-[1.05fr_0.95fr] xl:items-start">
        {/* Spacious 3-step input form */}
        <div className="cb-pane p-6 sm:p-8 print:hidden">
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

          <div className="mt-7 flex flex-wrap items-center justify-between gap-3 border-t pt-5">
            <Button type="button" variant="outline" disabled={step === 0} onClick={() => setStep((s) => Math.max(0, s - 1))}><ArrowLeft className="size-4" /> Previous</Button>
            <div className="flex flex-wrap items-center gap-2">
              <Button
                type="button"
                variant="outline"
                disabled={savingLibrary}
                onClick={() => void handleSaveItinerary(activeTemplateId ? "update" : "new")}
              >
                {savingLibrary ? <Loader2 className="size-4 animate-spin" /> : <Save className="size-4" />}
                {activeTemplateId ? "Update Itinerary" : "Save Itinerary"}
              </Button>
              {step < steps.length - 1 ? (
                <Button type="button" onClick={() => setStep((s) => Math.min(steps.length - 1, s + 1))}>Next step <ArrowRight className="size-4" /></Button>
              ) : (
                <Button type="button" onClick={() => window.print()}><Printer className="size-4" /> Print / Save PDF</Button>
              )}
            </div>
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
                {q.inclusions.split("\n").filter(Boolean).map((line, i) => <li key={`${i}-${line}`}>{line}</li>)}
              </ul>
            </div>
            <div>
              <h3 className="text-[11px] font-extrabold tracking-wider text-rose-700 uppercase">Exclusions</h3>
              <ul className="mt-1.5 list-disc space-y-1 pl-4 text-xs text-slate-700">
                {q.exclusions.split("\n").filter(Boolean).map((line, i) => <li key={`${i}-${line}`}>{line}</li>)}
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
