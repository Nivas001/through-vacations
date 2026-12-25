"use client";

import { useEffect, useState } from "react";
import { ChevronRight, Download, MessageCircle, Phone, RefreshCw, Search } from "lucide-react";
import { toast } from "sonner";
import { ListSkeleton } from "@/components/ui/loading-skeletons";
import { formatIndianPhoneDisplay } from "@/lib/phone";
import { formatINR } from "@/lib/site";
import { travelApi } from "@/lib/travel/client";
import { downloadCsv } from "@/lib/travel/csv-export";
import { customerName } from "@/lib/travel/customers";
import { formatDay } from "@/lib/travel/dates";
import { indiaDate, type CustomerSummary, type TravelRequest } from "@/lib/travel/types";
import type { TravelPackage } from "@/lib/types";
import { cn } from "@/lib/utils";
import { FOCUS, Notice } from "./booking/parts";
import { Land, RiseTitle, StatusDot } from "./corbel/primitives";
import { CustomerSheet, customerWhatsApp } from "./customer-sheet";
import { useCan } from "./team/access";
import { TripManagerSheet } from "./trip-manager-sheet";

type View = "all" | "booked" | "completed" | "achievements" | "team";
type Sort = "newest" | "name" | "bookings" | "paid";
const VIEWS: Record<View, string> = { all: "All", booked: "Have booked", completed: "Have travelled", achievements: "Have achievements", team: "Our team" };
const SORTS: Record<Sort, string> = { newest: "Newest first", name: "Name, A to Z", bookings: "Most bookings", paid: "Paid the most" };
const STEP = 50;

const inView = (c: CustomerSummary, view: View) =>
  view === "all" ? true : view === "booked" ? c.bookingsCount > 0 : view === "completed" ? c.completedCount > 0 : view === "achievements" ? c.achievements.length > 0 : Boolean(c.team);

const joined = (c: CustomerSummary) => formatDay(new Date(c.createdAt).toISOString());

/** Every customer, page by page, so search and the numbers cover all of them. */
async function loadCustomers(signal: AbortSignal): Promise<CustomerSummary[]> {
  const all = new Map<string, CustomerSummary>();
  for (let offset = 0; ; offset += 200) {
    const page = await travelApi<{ customers: CustomerSummary[]; hasMore: boolean }>(`customers?offset=${offset}`, { signal });
    for (const customer of page.customers) all.set(customer.id, customer);
    if (!page.hasMore || !page.customers.length) return [...all.values()];
  }
}

export function CustomersDesk({ packages }: { packages: TravelPackage[] }) {
  const can = useCan();
  const [customers, setCustomers] = useState<CustomerSummary[] | null>(null);
  const [error, setError] = useState(false);
  const [version, setVersion] = useState(0);
  const [query, setQuery] = useState("");
  const [view, setView] = useState<View>("all");
  const [sort, setSort] = useState<Sort>("newest");
  const [shown, setShown] = useState(STEP);
  const [openId, setOpenId] = useState<string | null>(null);
  const [trip, setTrip] = useState<TravelRequest | null>(null);
  const reload = () => setVersion((v) => v + 1);

  useEffect(() => {
    const controller = new AbortController();
    loadCustomers(controller.signal)
      .then((all) => { setCustomers(all); setError(false); })
      .catch(() => { if (!controller.signal.aborted) setError(true); });
    return () => controller.abort();
  }, [version]);

  const words = query.trim().toLowerCase();
  const digits = words.replace(/\D/g, "");
  const found = (customers ?? []).filter((c) => !words || `${c.name} ${c.email} ${c.city}`.toLowerCase().includes(words) || (digits.length >= 4 && c.phone.replace(/\D/g, "").includes(digits)));
  const list = found.filter((c) => inView(c, view)).sort((a, b) =>
    sort === "name" ? customerName(a).localeCompare(customerName(b)) : sort === "bookings" ? b.bookingsCount - a.bookingsCount : sort === "paid" ? b.totalPaid - a.totalPaid : b.createdAt - a.createdAt);
  const narrow = (change: () => void) => { change(); setShown(STEP); };

  function exportCsv() {
    downloadCsv(
      `through-vacations-users-${indiaDate()}.csv`,
      ["Name", "Email", "Phone", "City", "Role", "Bookings", "Completed", "Total Paid (INR)", "Badges Unlocked", "Joined"],
      list.map((c) => [c.name, c.email, c.phone, c.city, c.team ? "Team" : "Customer", c.bookingsCount, c.completedCount, c.totalPaid, c.achievements.length, joined(c)]),
    );
    toast.success(`Downloaded ${list.length} ${list.length === 1 ? "customer" : "customers"}`);
  }

  return (
    <section className="space-y-6">
      <RiseTitle
        title="Customers"
        subtitle="Everyone with an account on the website."
        actions={
          <>
            {can("reports") && <button type="button" disabled={!list.length} onClick={exportCsv} className="cb-btn cb-btn-sm disabled:opacity-50"><Download className="size-3.5" /> Download list</button>}
            <button type="button" onClick={reload} className="cb-btn cb-btn-sm"><RefreshCw className="size-3.5" /> Refresh</button>
          </>
        }
      />
      {error && <div role="alert"><Notice tone="bad">The customers could not be loaded. Check your internet connection and try again. <button type="button" onClick={reload} className="font-semibold underline">Try again</button></Notice></div>}
      {!customers && !error && <ListSkeleton label="Loading customers…" />}

      {customers && (
        <>
          <Land delay={0.05} className="space-y-3">
            <div className="flex flex-wrap gap-2">
              <label className="relative min-w-0 flex-1 basis-full sm:max-w-md sm:basis-64">
                <Search className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-[var(--cb-muted)]" />
                <input value={query} onChange={(e) => narrow(() => setQuery(e.target.value))} placeholder="Search name, email, phone or city" aria-label="Search customers" className="h-10 w-full border pr-3 pl-10 text-sm" />
              </label>
              <select aria-label="Order" value={sort} onChange={(e) => narrow(() => setSort(e.target.value as Sort))} className="h-10 rounded-xl border px-2.5 text-sm max-sm:flex-1">
                {Object.entries(SORTS).map(([value, name]) => <option key={value} value={value}>{name}</option>)}
              </select>
            </div>
            <div role="group" aria-label="Show" className="-mx-4 flex gap-1.5 overflow-x-auto px-4 py-1 [scrollbar-width:none] sm:mx-0 sm:flex-wrap sm:px-0">
              {(Object.keys(VIEWS) as View[]).map((v) => (
                <button key={v} type="button" aria-pressed={view === v} onClick={() => narrow(() => setView(v))} className={cn("h-9 shrink-0 rounded-full px-3.5 text-[13px] font-semibold transition", FOCUS, view === v ? "bg-[var(--cb-pill)] text-[var(--cb-on-pill)]" : "bg-[var(--cb-well)] text-[var(--cb-muted)] hover:text-[var(--cb-text)]")}>{VIEWS[v]} ({found.filter((c) => inView(c, v)).length})</button>
              ))}
            </div>
          </Land>

          {list.length === 0 ? (
            <div className="cb-pane p-8 text-center text-sm text-[var(--cb-muted)]">
              {!customers.length ? "Nobody has an account yet." : <>Nobody matches. <button type="button" onClick={() => narrow(() => { setQuery(""); setView("all"); })} className="font-semibold text-[var(--cb-text)] underline">Show everyone</button></>}
            </div>
          ) : (
            <ul className="cb-pane divide-y divide-[var(--cb-line)] overflow-hidden">
              {list.slice(0, shown).map((c) => (
                <li key={c.id} className="cb-row relative flex items-center gap-4 px-4 py-3.5 sm:px-5">
                  <div className="grid min-w-0 flex-1 gap-x-6 gap-y-0.5 text-sm md:grid-cols-[1.4fr_1fr_1fr]">
                    <div className="min-w-0">
                      <p className="flex items-center gap-2">
                        <button type="button" onClick={() => setOpenId(c.id)} className={cn("min-w-0 truncate rounded text-left text-base font-semibold after:absolute after:inset-0", FOCUS)}><span className="sr-only">Open </span>{customerName(c)}</button>
                        {c.team && <StatusDot status="info" label="Team" />}
                      </p>
                      <p className="truncate text-[var(--cb-muted)]">{c.email}</p>
                    </div>
                    <div className="min-w-0"><p className="truncate font-medium">{c.phone ? formatIndianPhoneDisplay(c.phone) : "No phone number"}</p><p className="truncate text-[var(--cb-muted)]">{[c.city, `Joined ${joined(c)}`].filter(Boolean).join(" · ")}</p></div>
                    <div className="min-w-0"><p className="truncate font-medium">{c.bookingsCount ? `${c.bookingsCount} ${c.bookingsCount === 1 ? "booking" : "bookings"}` : "No bookings"}</p>{c.totalPaid > 0 && <p className="truncate text-[var(--cb-muted)]">{formatINR(c.totalPaid)} paid</p>}</div>
                  </div>
                  <span className="relative z-10 hidden w-[200px] shrink-0 justify-end gap-2 lg:flex">
                    {c.phone && (
                      <>
                        <a href={`tel:${c.phone}`} aria-label={`Call ${customerName(c)}`} className="cb-btn cb-btn-sm"><Phone className="size-3.5" /> Call</a>
                        <a href={customerWhatsApp(c)} target="_blank" rel="noreferrer" aria-label={`WhatsApp ${customerName(c)}`} className="cb-btn cb-btn-sm"><MessageCircle className="size-3.5" /> WhatsApp</a>
                      </>
                    )}
                  </span>
                  <ChevronRight aria-hidden="true" className="size-5 shrink-0 text-[var(--cb-faint)]" />
                </li>
              ))}
            </ul>
          )}
          {list.length > shown && (
            <div className="text-center"><button type="button" onClick={() => setShown((n) => n + STEP)} className="cb-btn">Show more</button><p className="mt-2 text-[13px] text-[var(--cb-muted)]">Showing {shown} of {list.length}</p></div>
          )}
        </>
      )}

      <CustomerSheet
        customer={customers?.find((c) => c.id === openId) ?? null}
        hidden={Boolean(trip)}
        onAchievements={(id, achievements) => setCustomers((now) => now?.map((c) => (c.id === id ? { ...c, achievements } : c)) ?? null)}
        onOpenTrip={setTrip}
        onClose={() => setOpenId(null)}
      />
      {/* Closing a booking goes back to the customer, with the numbers read again. */}
      <TripManagerSheet request={trip} packages={packages} onUpdated={setTrip} onClose={() => { setTrip(null); reload(); }} />
    </section>
  );
}
