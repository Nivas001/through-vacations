"use client";
import { ListSkeleton } from "@/components/ui/loading-skeletons";

import dynamic from "next/dynamic";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState, useSyncExternalStore } from "react";
import { AnimatePresence, motion } from "motion/react";
import {
  AlertTriangle, BellRing, CalendarDays, Download, ExternalLink, Inbox, Megaphone, Menu, MessageCircle, Moon,
  MoreHorizontal, Palette, PanelLeftClose, PanelLeftOpen, Plus, RefreshCw, Search, Settings2, ShieldCheck, Sun, Unlock,
} from "lucide-react";
import { toast } from "sonner";
import { DepartureEditor } from "@/components/admin/departures-admin";
import { UserMenu } from "@/components/auth/user-menu";
import { Logo } from "@/components/brand/logo";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import {
  DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Sheet, SheetContent, SheetTitle } from "@/components/ui/sheet";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { TooltipProvider } from "@/components/ui/tooltip";
import { addDays } from "@/lib/data/live";
import { formatIndianPhoneDisplay, toWhatsAppDigits } from "@/lib/phone";
import { formatINR } from "@/lib/site";
import { postTravel, travelApi } from "@/lib/travel/client";
import { downloadCsv } from "@/lib/travel/csv-export";
import { formatDay, formatDays } from "@/lib/travel/dates";
import {
  indiaDate, requestStatusLabels, type FloatingBannerConfig, type PublishedDeparture, type TravelRequest,
} from "@/lib/travel/types";
import type { Departure, TravelPackage } from "@/lib/types";
import { cn } from "@/lib/utils";
import { adminSectionFromPathname, adminSectionHref, type AdminSectionId } from "@/lib/travel/admin-sections";
import { AnalyticsDesk } from "./analytics-desk";
import { BroadcastsDesk } from "./broadcasts-desk";
import { CalendarDesk } from "./calendar-desk";
import { CreatorsDesk } from "./creators-desk";
import { CustomersDesk } from "./customers-desk";
import { ALL_NAV_ITEMS, DeskNav } from "./desk-nav";
import { FloatingBannerCms } from "./floating-banner-cms";
import { InvoicesDesk } from "./invoices-desk";
import { OverviewDesk } from "./overview-desk";
import { PackagesDesk } from "./packages-desk";
import { ReviewsAndSubscribersPanel, ServiceEnquiriesPanel } from "./service-desk-panels";
import { SiteCmsDesk } from "./site-cms-desk";
import { ThemeControlDesk } from "./theme-control-desk";
import { TripManagerSheet } from "./trip-manager-sheet";
import { useTravelFeed } from "./use-travel-feed";
import { CorbelThemeProvider, useCorbelTheme } from "./corbel/theme-context";
import { CORBEL_EASE, Land, PalettePicker, RiseTitle, StatusDot } from "./corbel/primitives";
import { MiniRing } from "./corbel/charts";

// The quote number is random, so this form is only drawn in the browser.
const QuoteBuilder = dynamic(() => import("./quote-builder").then((m) => m.QuoteBuilder), { ssr: false, loading: () => <ListSkeleton label="Loading the quote builder…" /> });

function makeDepartureBannerId(depId: string) {
  return `banner-${depId}-${Date.now().toString(36)}`;
}

const MOBILE_DOCK_IDS: AdminSectionId[] = ["overview", "bookings", "events", "packages"];
const COMPACT_KEY = "tv-admin-menu-compact";

function subscribeCompact(callback: () => void) {
  window.addEventListener("storage", callback);
  window.addEventListener(COMPACT_KEY, callback);
  return () => {
    window.removeEventListener("storage", callback);
    window.removeEventListener(COMPACT_KEY, callback);
  };
}

function readCompact() {
  try {
    return localStorage.getItem(COMPACT_KEY) === "1";
  } catch {
    return false;
  }
}

function toggleCompact() {
  try {
    localStorage.setItem(COMPACT_KEY, readCompact() ? "0" : "1");
    window.dispatchEvent(new Event(COMPACT_KEY));
  } catch {
    // Private windows may refuse storage; the menu simply stays as it is.
  }
}

/** Travel desk: one side menu with every page, a slim top bar, and the open page. */
export function WebsiteDesk({
  packages,
  adminEmail,
  initialSection = "overview",
}: {
  packages: TravelPackage[];
  adminEmail?: string;
  initialSection?: AdminSectionId;
}) {
  return (
    <CorbelThemeProvider>
      <WebsiteDeskShell
        packages={packages}
        adminEmail={adminEmail}
        initialSection={initialSection}
      />
    </CorbelThemeProvider>
  );
}

function WebsiteDeskShell({
  packages,
  adminEmail,
  initialSection = "overview",
}: {
  packages: TravelPackage[];
  adminEmail?: string;
  initialSection?: AdminSectionId;
}) {
  const router = useRouter();
  const pathname = usePathname();
  const section = pathname ? adminSectionFromPathname(pathname) : initialSection;
  const setSection = (next: AdminSectionId) => {
    router.push(adminSectionHref(next));
  };
  const [cmdOpen, setCmdOpen] = useState(false);
  const [cmdQuery, setCmdQuery] = useState("");
  const [moreOpen, setMoreOpen] = useState(false);
  const compact = useSyncExternalStore(subscribeCompact, readCompact, () => false);
  const { isDark, toggleDark } = useCorbelTheme();
  const { data: liveReqData } = useTravelFeed<{ requests: TravelRequest[]; hasMore: boolean }>("requests?offset=0");
  const liveRequests = liveReqData?.requests ?? [];
  const overdueHolds = liveRequests.filter(
    (r) =>
      r.kind === "booking" &&
      r.row.status === "held" &&
      Boolean(r.row.holdExpiresAt && r.row.holdExpiresAt < new Date().toISOString()),
  );
  const newRequests = liveRequests.filter((r) => r.row.status === "new");
  const alertsCount = overdueHolds.length + newRequests.length;

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setCmdOpen((o) => !o);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const current = ALL_NAV_ITEMS.find((item) => item.id === section) ?? ALL_NAV_ITEMS[0];
  const mobileDockItems = MOBILE_DOCK_IDS.map((id) => ALL_NAV_ITEMS.find((i) => i.id === id)!);
  const waiting = { bookings: alertsCount };
  const matchingCmds = ALL_NAV_ITEMS.filter((i) =>
    `${i.label} ${i.keywords}`.toLowerCase().includes(cmdQuery.trim().toLowerCase()),
  );

  return (
    <TooltipProvider>
      <div className="relative flex min-h-screen w-full">
        <aside
          className={cn(
            "sticky top-0 z-40 hidden h-dvh shrink-0 flex-col border-r border-[var(--cb-line)] bg-[var(--cb-float)] lg:flex print:hidden",
            compact ? "w-[72px]" : "w-[232px]",
          )}
        >
          <div className={cn("flex h-[68px] shrink-0 items-center px-4", compact && "justify-center px-0")}>
            {compact ? (
              <Link href={adminSectionHref("overview")} aria-label="Admin dashboard" className="grid size-10 place-items-center rounded-xl bg-[var(--cb-pill)] font-display text-sm font-extrabold text-[var(--cb-on-pill)]">TV</Link>
            ) : (
              <Logo light={isDark} className="gap-2.5 [&_img]:size-9 [&_span:first-of-type>span:first-child]:text-[1.35rem] [&_span:first-of-type>span:last-child]:text-[0.6rem]" />
            )}
          </div>
          <div className="min-h-0 flex-1 overflow-y-auto px-3 pt-1 pb-4 [scrollbar-width:thin]">
            <DeskNav section={section} counts={waiting} compact={compact} />
          </div>
          <div className={cn("grid shrink-0 gap-0.5 border-t border-[var(--cb-line)] p-3")}>
            <a href="/" target="_blank" rel="noreferrer" title={compact ? "Open website" : undefined} aria-label="Open website" className={cn("cb-nav-link", compact && "justify-center px-0")}>
              <ExternalLink className="size-[18px] shrink-0" /> {!compact && "Open website"}
            </a>
            <button type="button" onClick={toggleCompact} title={compact ? "Show page names" : undefined} aria-label={compact ? "Show page names" : "Hide page names"} className={cn("cb-nav-link w-full", compact && "justify-center px-0")}>
              {compact ? <PanelLeftOpen className="size-[18px] shrink-0" /> : <PanelLeftClose className="size-[18px] shrink-0" />} {!compact && "Hide page names"}
            </button>
          </div>
        </aside>

        <div className="flex min-h-screen min-w-0 flex-1 flex-col">
          <header className="sticky top-0 z-30 border-b border-[var(--cb-line)] bg-[color-mix(in_srgb,var(--cb-bg)_88%,transparent)] backdrop-blur-xl print:hidden">
            <div className="mx-auto flex h-[60px] w-full max-w-[1440px] items-center gap-3 px-4 sm:px-6 lg:h-[68px] lg:px-8">
              <span className="shrink-0 lg:hidden"><button type="button" onClick={() => setMoreOpen(true)} aria-label="Open menu" className="cb-glass-icon-btn size-10"><Menu className="size-5" /></button></span>
              <p className="min-w-0 flex-1 truncate text-base font-semibold lg:hidden">{current.label}</p>
              <button
                type="button"
                onClick={() => setCmdOpen(true)}
                aria-label="Find a page"
                className="cb-glass-icon-btn size-10 shrink-0 text-[var(--cb-muted)] lg:h-10 lg:w-72 lg:justify-start lg:gap-2.5 lg:px-3.5"
              >
                <Search className="size-[18px] shrink-0" />
                <span className="hidden flex-1 text-left text-sm lg:block">Find a page</span>
                <kbd className="hidden font-sans text-xs lg:block">Ctrl K</kbd>
              </button>
              <div className="flex shrink-0 items-center gap-2 lg:ml-auto">
                  {/* What needs attention */}
                  <DropdownMenu>
                    <DropdownMenuTrigger
                      render={
                        <button
                          type="button"
                          aria-label={alertsCount ? `${alertsCount} things need attention` : "Nothing needs attention"}
                          className="cb-glass-icon-btn relative size-10"
                        />
                      }
                    >
                      <BellRing className="size-4" />
                      {alertsCount > 0 && (
                        <span className="absolute -right-0.5 -top-0.5 grid h-[18px] min-w-[18px] place-items-center px-1 rounded-full bg-[var(--cb-down)] text-xs font-bold text-white shadow-sm">
                          {alertsCount > 9 ? "9+" : alertsCount}
                        </span>
                      )}
                    </DropdownMenuTrigger>
                    <DropdownMenuContent
                      align="end"
                      className="w-80 rounded-2xl border border-[var(--cb-line-2)] bg-[var(--cb-float)]/95 p-3 text-[var(--cb-text)] shadow-[var(--cb-shadow-pop)] backdrop-blur-2xl"
                    >
                      <div className="mb-2 flex items-center justify-between px-1">
                        <p className="text-sm font-semibold">Needs attention</p>
                      </div>

                      {alertsCount === 0 ? (
                        <p className="rounded-xl bg-[var(--cb-well)] px-3 py-4 text-center text-[13px] text-[var(--cb-muted)]">
                          Nothing is waiting for you.
                        </p>
                      ) : (
                        <div className="space-y-1.5">
                          {overdueHolds.slice(0, 3).map((r) => (
                            <button
                              key={r.row.reference}
                              type="button"
                              onClick={() => setSection("bookings")}
                              className="flex w-full items-start gap-2.5 rounded-xl bg-[var(--cb-down-soft)] px-3 py-2 text-left text-[13px] transition hover:brightness-95"
                            >
                              <AlertTriangle className="mt-0.5 size-3.5 shrink-0 text-[var(--cb-down)]" />
                              <div className="min-w-0 flex-1">
                                <p className="truncate font-semibold text-[var(--cb-text)]">
                                  Hold expired · {r.kind === "booking" ? r.row.lead.name : r.row.name}
                                </p>
                                <p className="truncate text-xs text-[var(--cb-muted)]">
                                  {r.row.reference} · {r.kind === "booking" ? r.row.packageTitle : r.row.destinations}
                                </p>
                              </div>
                            </button>
                          ))}
                          {newRequests.slice(0, 5).map((r) => (
                            <button
                              key={r.row.reference}
                              type="button"
                              onClick={() => setSection("bookings")}
                              className="flex w-full items-start gap-2.5 rounded-xl bg-[var(--cb-well)] px-3 py-2 text-left text-[13px] transition hover:bg-[var(--cb-line)]"
                            >
                              <Inbox className="mt-0.5 size-3.5 shrink-0 text-[var(--cb-primary)]" />
                              <div className="min-w-0 flex-1">
                                <p className="truncate font-semibold text-[var(--cb-text)]">
                                  New {r.kind === "booking" ? "booking" : "quote request"} · {r.kind === "booking" ? r.row.lead.name : r.row.name}
                                </p>
                                <p className="truncate text-xs text-[var(--cb-muted)]">
                                  {r.kind === "booking" ? r.row.packageTitle : r.row.destinations}
                                </p>
                              </div>
                            </button>
                          ))}
                        </div>
                      )}
                    </DropdownMenuContent>
                  </DropdownMenu>

                  <DropdownMenu>
                    <DropdownMenuTrigger render={<button type="button" aria-label="Admin colours" className="cb-glass-icon-btn size-10 max-sm:!hidden" />}>
                      <Palette className="size-[18px]" />
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="end" className="w-64 rounded-2xl p-3">
                      <p className="mb-2 px-1 text-sm font-semibold">Admin colours</p>
                      <PalettePicker compact />
                      <button type="button" onClick={toggleDark} className="cb-btn cb-btn-sm mt-3 w-full">
                        {isDark ? <Sun className="size-4" /> : <Moon className="size-4" />} {isDark ? "Use light mode" : "Use dark mode"}
                      </button>
                      {adminEmail && <p className="mt-3 border-t border-[var(--cb-line)] pt-2 text-xs break-all text-[var(--cb-muted)]">Signed in as {adminEmail}</p>}
                    </DropdownMenuContent>
                  </DropdownMenu>
                <UserMenu />
              </div>
            </div>
          </header>

          {/* Active workspace view with kinetic transition */}
          <main className="mx-auto w-full min-w-0 max-w-[1440px] flex-1 px-4 pb-28 pt-6 sm:px-6 lg:px-8 lg:pb-12">
            <AnimatePresence mode="wait" initial={false}>
              <motion.div
                key={section}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -6 }}
                transition={{ duration: 0.24, ease: CORBEL_EASE }}
              >
                {section === "overview" && <OverviewDesk onNavigate={setSection} packages={packages} />}
                {section === "analytics" && <AnalyticsDesk />}
                {section === "bookings" && <RequestQueue packages={packages} />}
                {section === "invoices" && <InvoicesDesk />}
                {section === "events" && <Schedule packages={packages} onOpenBanner={() => setSection("banner")} />}
                {section === "calendar" && <CalendarDesk />}
                {section === "users" && <CustomersDesk />}
                {section === "creators" && <CreatorsDesk />}
                {section === "broadcasts" && <BroadcastsDesk />}
                {section === "banner" && <FloatingBannerCms packages={packages} />}
                {section === "themes" && <ThemeControlDesk />}
                {section === "packages" && <PackagesDesk initial={packages} />}
                {section === "cms" && <SiteCmsDesk packages={packages} />}
                {section === "quote-builder" && <QuoteBuilder />}
                {section === "reviews" && <ReviewsAndSubscribersPanel />}
                {section === "enquiries" && <ServiceEnquiriesPanel />}
              </motion.div>
            </AnimatePresence>
          </main>
        </div>

        {/* Phones: the four busiest pages, plus the full menu */}
        <nav aria-label="Main admin pages" className="fixed inset-x-0 bottom-0 z-40 border-t border-[var(--cb-line)] bg-[var(--cb-float)] pb-[env(safe-area-inset-bottom)] lg:hidden print:hidden">
          <div className="mx-auto grid max-w-lg grid-cols-5">
            {mobileDockItems.map(({ id, label, icon: Icon }) => (
              <Link
                key={id}
                href={adminSectionHref(id)}
                aria-current={section === id ? "page" : undefined}
                className="relative grid min-h-[58px] place-items-center content-center gap-1 text-xs font-medium text-[var(--cb-muted)] aria-[current=page]:font-bold aria-[current=page]:text-[var(--cb-text)]"
              >
                <Icon className="size-5" />
                {id === "packages" ? "Packages" : label}
                {id === "bookings" && waiting.bookings > 0 && <span className="absolute top-1.5 left-1/2 ml-2 h-2.5 w-2.5 rounded-full bg-[var(--cb-down)]"><span className="sr-only">{waiting.bookings} waiting</span></span>}
              </Link>
            ))}
            <button type="button" onClick={() => setMoreOpen(true)} className="grid min-h-[58px] place-items-center content-center gap-1 text-xs font-medium text-[var(--cb-muted)]"><Menu className="size-5" /> Menu</button>
          </div>
        </nav>

        <Sheet open={moreOpen} onOpenChange={setMoreOpen}>
          <SheetContent side="left" className="overflow-y-auto px-4 pt-5 pb-8 data-[side=left]:w-[86%] data-[side=left]:sm:max-w-xs">
            <SheetTitle className="px-[11px] font-display text-xl font-bold">Menu</SheetTitle>
            <DeskNav section={section} counts={waiting} onPick={() => setMoreOpen(false)} />
            <div className="border-t border-[var(--cb-line)] pt-4">
              <p className="mb-2 px-[11px] text-[13px] font-semibold text-[var(--cb-faint)]">Admin colours</p>
              <PalettePicker compact />
              <button type="button" onClick={toggleDark} className="cb-btn cb-btn-sm mt-2 w-full">{isDark ? <Sun className="size-4" /> : <Moon className="size-4" />} {isDark ? "Use light mode" : "Use dark mode"}</button>
            </div>
            <a href="/" target="_blank" rel="noreferrer" className="cb-nav-link"><ExternalLink className="size-[18px]" /> Open website</a>
          </SheetContent>
        </Sheet>

        {/* Find a page (Ctrl K) */}
        <Dialog open={cmdOpen} onOpenChange={setCmdOpen}>
          <DialogContent className="rounded-2xl border border-[var(--cb-line-2)] bg-[var(--cb-float)] p-0 text-[var(--cb-text)] shadow-[var(--cb-shadow-pop)] sm:max-w-md">
            <DialogHeader className="border-b border-[var(--cb-line)] px-4 py-3">
              <DialogTitle className="sr-only">Find a page</DialogTitle>
              <div className="flex items-center gap-2">
                <Search className="size-4 text-[var(--cb-muted)]" />
                <input
                  autoFocus
                  value={cmdQuery}
                  onChange={(e) => setCmdQuery(e.target.value)}
                  placeholder="Type a page name, such as offers or invoices"
                  className="w-full bg-transparent text-sm outline-none placeholder:text-[var(--cb-faint)]"
                />
              </div>
            </DialogHeader>
            <div className="max-h-72 overflow-y-auto p-2">
              {matchingCmds.map((item) => {
                const Icon = item.icon;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      setSection(item.id);
                      setCmdOpen(false);
                      setCmdQuery("");
                    }}
                    className={cn(
                      "flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-left text-sm transition hover:bg-[var(--cb-well)]",
                      section === item.id && "bg-[var(--cb-pill)] font-semibold text-[var(--cb-on-pill)] hover:bg-[var(--cb-pill)]",
                    )}
                  >
                    <Icon className="size-4 shrink-0" />
                    <span>{item.label}</span>
                  </button>
                );
              })}
              {matchingCmds.length === 0 && (
                <p className="px-3 py-6 text-center text-[13px] text-[var(--cb-muted)]">No page matches that.</p>
              )}
            </div>
          </DialogContent>
        </Dialog>
      </div>
    </TooltipProvider>
  );
}

const DEFAULT_STRANGER_RULES = [
  "Carry a valid government photo ID (Aadhaar / Passport) matching your booking name.",
  "Arrive at the reporting point 20 minutes before scheduled departure; coach leaves on time.",
  "50% advance payment confirms your blocked seats within 48 hours; balance is due 7 days before departure.",
  "Respect fellow solo travellers, couples, and families — zero tolerance for misconduct or nuisance.",
  "Itinerary timings may adjust slightly for mountain weather or local road conditions with coordinator guidance.",
];

function Schedule({ packages, onOpenBanner }: { packages: TravelPackage[]; onOpenBanner: () => void }) {
  const { data, setData, error, refresh } = useTravelFeed<PublishedDeparture[]>("schedule");
  const { data: bannerData, refresh: refreshBanner } = useTravelFeed<{ key: string; data: FloatingBannerConfig | null }>("cms?key=floating_banner");
  const [editing, setEditing] = useState<Departure | null>(null);
  const [busy, setBusy] = useState(false);
  const [pushingId, setPushingId] = useState<string | null>(null);
  const [saveError, setSaveError] = useState("");
  const [showPast, setShowPast] = useState(false);
  const today = indiaDate();
  const dates = data?.filter((date) => showPast || date.startDate >= today);
  const activeBanner = bannerData?.data?.enabled ? bannerData.data : null;

  function edit(date: Departure) {
    setSaveError("");
    setEditing(date);
  }

  function create() {
    const pkg = packages[0];
    if (!pkg) return;
    const start = addDays(today, 21);
    edit({
      id: crypto.randomUUID(),
      packageSlug: pkg.slug,
      title: "",
      startDate: start,
      endDate: pkg.days > 1 ? addDays(start, pkg.days - 1) : "",
      from: "Chennai",
      seatsTotal: 30,
      seatsBooked: 0,
      price: pkg.price,
      status: "open",
      note: "",
      published: true,
      travellerTypes: ["Solo", "Couples", "Family", "Group"],
      holdHours: 48,
      meetingPoint: "",
      cancellationNote: "50% advance confirms blocked seats. Free date shift up to 14 days before departure; standard supplier cancellation applies thereafter.",
      rules: [...DEFAULT_STRANGER_RULES],
    });
  }

  async function save(date: Departure) {
    if (busy) return;
    setBusy(true);
    setSaveError("");
    try {
      const saved = await postTravel<PublishedDeparture>("schedule", date);
      setData((rows) => [...(rows ?? []).filter((row) => row.id !== saved.id), saved].sort((a, b) => a.startDate.localeCompare(b.startDate)));
      setEditing(null);
      toast.success("Upcoming trip saved");
    } catch (cause) {
      setSaveError(errorMessage(cause));
    } finally {
      setBusy(false);
    }
  }

  async function remove() {
    if (busy || !editing) return;
    setBusy(true);
    setSaveError("");
    try {
      await travelApi(`schedule?id=${encodeURIComponent(editing.id)}`, { method: "DELETE" });
      setData((rows) => rows?.filter((row) => row.id !== editing.id) ?? []);
      setEditing(null);
      toast.success("Upcoming event deleted");
    } catch (cause) {
      setSaveError(errorMessage(cause));
    } finally {
      setBusy(false);
    }
  }

  async function pushToBanner(date: PublishedDeparture) {
    const pkg = packages.find((p) => p.slug === date.packageSlug);
    const title = date.title || pkg?.title || date.packageSlug;
    const left = date.status === "closed" || date.status === "full"
      ? 0
      : Math.max(0, date.seatsTotal - date.seatsBooked - date.websiteSeats);
    setPushingId(date.id);
    try {
      const payload: FloatingBannerConfig = {
        id: makeDepartureBannerId(date.id),
        enabled: true,
        departureId: date.id,
        badge: left > 0 ? `${left}/${date.seatsTotal} seats left` : "Stranger Trip",
        title: left > 0 ? `${title} — ${left} seats left!` : title,
        description: `Starts ${formatDay(date.startDate)} from ${date.from}. Limited seats — read trip rules & apply before it fills up.`,
        image: pkg?.image || "/media/manali.webp",
        ctaLabel: "View rules & join",
        href: `/upcoming/${date.id}`,
        updatedAt: new Date().toISOString(),
      };
      await postTravel("cms", { key: "floating_banner", data: payload });
      refreshBanner();
      toast.success(`"${title}" is now in the floating banner`);
    } catch {
      toast.error("Could not push banner right now.");
    } finally {
      setPushingId(null);
    }
  }

  return (
    <section className="space-y-6">
      <RiseTitle
        title="Group trips"
        subtitle="Fixed-date stranger and group trips. Visitors block seats online."
        actions={
          <>
            <button type="button" onClick={create} disabled={!data || !packages.length} className="cb-btn cb-btn-ink cb-btn-sm disabled:opacity-50">
              <Plus className="size-4" /> Add group trip
            </button>
            <button type="button" onClick={onOpenBanner} className="cb-btn cb-btn-sm">
              <Megaphone className="size-3.5" /> Banner settings
            </button>
          </>
        }
      />

      <div className="flex items-center justify-between gap-3">
        <label className="flex items-center gap-2 text-[13px] font-semibold text-[var(--cb-muted)]">
          <input type="checkbox" checked={showPast} onChange={(event) => setShowPast(event.target.checked)} />
          Show past dates
        </label>
        <button type="button" onClick={refresh} className="cb-btn cb-btn-sm">
          <RefreshCw className="size-3.5" /> Refresh
        </button>
      </div>

      <FeedStatus ready={Boolean(data)} error={error} refresh={refresh} />
      {dates?.length === 0 && (
        <p className="cb-pane p-8 text-center text-sm text-[var(--cb-muted)]">
          No trips yet. Add one, and switch it on when it is ready for visitors.
        </p>
      )}

      <div className="grid gap-4 md:grid-cols-2">
        {dates?.map((date, idx) => {
          const pkg = packages.find((p) => p.slug === date.packageSlug);
          const title = date.title || pkg?.title || date.packageSlug;
          const filled = Math.min(date.seatsTotal, date.seatsBooked + date.websiteSeats);
          const left = date.status === "closed" || date.status === "full" ? 0 : Math.max(0, date.seatsTotal - filled);
          const fillPct = date.seatsTotal > 0 ? Math.round((filled / date.seatsTotal) * 100) : 0;
          const isLiveBanner = activeBanner?.departureId === date.id;
          return (
            <Land key={date.id} delay={Math.min(idx * 0.05, 0.3)}>
              <div className="cb-pane flex h-full flex-col justify-between gap-4 p-5 sm:p-6">
                <div className="flex items-start justify-between gap-4">
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="inline-flex items-center gap-1.5 rounded-full bg-[var(--cb-primary-soft)] px-2.5 py-0.5 text-xs font-bold text-[var(--cb-primary-ink)]">
                        <CalendarDays className="size-3" /> {formatDays(date.startDate, date.endDate)}
                      </span>
                      {isLiveBanner && <StatusDot status="success" label="In banner" />}
                      <StatusDot
                        status={date.published && date.status !== "closed" ? "info" : "neutral"}
                        label={date.published && date.status !== "closed" ? "Published" : "Hidden"}
                      />
                    </div>
                    <h2 className="mt-2.5 font-display text-xl font-bold text-[var(--cb-text)]">{title}</h2>
                    <p className="mt-1 text-[13px] text-[var(--cb-muted)]">
                      <strong className="text-[var(--cb-text)]">{left} of {date.seatsTotal} seats left</strong> · {date.websiteSeats} booked online · {date.seatsBooked} booked offline · From {date.from}
                    </p>
                    {date.rules && date.rules.length > 0 && (
                      <p className="mt-1.5 text-xs text-[var(--cb-faint)]">
                        {date.price ? `${formatINR(date.price)} per person` : "Price on request"}
                      </p>
                    )}
                  </div>
                  <div className="flex flex-col items-center gap-1">
                    <MiniRing percent={fillPct} size={48} stroke={5} />
                    <span className="text-xs font-bold text-[var(--cb-muted)] tabular-nums">{fillPct}%</span>
                  </div>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[var(--cb-line)] pt-3.5">
                  <button
                    type="button"
                    disabled={pushingId === date.id}
                    onClick={() => pushToBanner(date)}
                    className={cn("cb-btn cb-btn-sm disabled:opacity-50", !isLiveBanner && "cb-btn-ink")}
                  >
                    <Megaphone className="size-3.5" />
                    {pushingId === date.id ? "Updating…" : isLiveBanner ? "Update banner" : "Show in floating banner"}
                  </button>
                  <div className="flex items-center gap-2">
                    <Link
                      href={`/upcoming/${date.id}`}
                      target="_blank"
                      className="cb-btn cb-btn-sm"
                    >
                      Preview
                    </Link>
                    <button type="button" onClick={() => edit(date)} aria-label={`Edit ${title}`} className="cb-btn cb-btn-sm">
                      Edit
                    </button>
                  </div>
                </div>
              </div>
            </Land>
          );
        })}
      </div>

      <Sheet open={Boolean(editing)} onOpenChange={(open) => { if (!open && !busy) setEditing(null); }}>
        <SheetContent className="overflow-y-auto data-[side=right]:w-full data-[side=right]:sm:max-w-2xl">
          {editing && (
            <DepartureEditor
              key={editing.id}
              d={editing}
              pkgs={packages}
              isNew={!data?.some((row) => row.id === editing.id)}
              onSave={save}
              onDelete={remove}
              shared
              busy={busy}
              error={saveError}
            />
          )}
        </SheetContent>
      </Sheet>
    </section>
  );
}

const filterOptions = ["all", "overdue", "held", "new", "confirmed", "paid", "completed", "cancelled"] as const;

function isHoldExpired(req: TravelRequest) {
  return req.kind === "booking" && req.row.status === "held" && Boolean(req.row.holdExpiresAt && req.row.holdExpiresAt < new Date().toISOString());
}

function RequestQueue({ packages }: { packages: TravelPackage[] }) {
  const [page, setPage] = useState(0);
  return <RequestsPage key={page} page={page} setPage={setPage} packages={packages} />;
}

function RequestsPage({ page, setPage, packages }: PageControls & { packages: TravelPackage[] }) {
  const { data, setData, error, refresh } = useTravelFeed<{ requests: TravelRequest[]; hasMore: boolean }>(`requests?offset=${page * 50}`);
  const [filter, setFilter] = useState<(typeof filterOptions)[number]>("all");
  const [search, setSearch] = useState("");
  const [managing, setManaging] = useState<TravelRequest | null>(null);
  const [releasingRef, setReleasingRef] = useState<string | null>(null);
  const [checkingHolds, setCheckingHolds] = useState(false);

  function update(next: TravelRequest) {
    setData((list) => list && { ...list, requests: list.requests.map((item) => item.row.reference === next.row.reference ? next : item) });
  }

  async function releaseHold(req: TravelRequest) {
    setReleasingRef(req.row.reference);
    try {
      await postTravel("requests", { reference: req.row.reference, status: "cancelled" });
      if (req.kind === "booking") update({ ...req, row: { ...req.row, status: "cancelled" } });
      toast.success("Held seats released back to the event!");
    } catch (cause) {
      toast.error(errorMessage(cause));
    } finally {
      setReleasingRef(null);
    }
  }

  async function runHoldDigest() {
    setCheckingHolds(true);
    try {
      const res = await postTravel<{ expiredCount: number; emailSent: boolean }>("hold-check", { forceEmail: true });
      if (res.expiredCount === 0) toast.success("No expired seat holds right now!");
      else if (res.emailSent) toast.success(`Emailed digest for ${res.expiredCount} overdue seat hold(s).`);
      else toast.info(`Found ${res.expiredCount} overdue seat hold(s).`);
    } catch (cause) {
      toast.error(errorMessage(cause));
    } finally {
      setCheckingHolds(false);
    }
  }

  const all = data?.requests ?? [];
  const overdueCount = all.filter(isHoldExpired).length;
  const q = search.trim().toLowerCase();
  const visible = all.filter((r) => {
    const matchesStatus = filter === "all" ? true : filter === "overdue" ? isHoldExpired(r) : r.row.status === filter;
    if (!matchesStatus) return false;
    if (!q) return true;
    const isBooking = r.kind === "booking";
    const contact = isBooking ? r.row.lead : r.row;
    const title = isBooking ? r.row.packageTitle : r.row.destinations;
    return `${r.row.reference} ${title} ${contact.name} ${contact.phone} ${contact.email}`.toLowerCase().includes(q);
  });

  function exportRequestsCsv() {
    downloadCsv(
      `through-vacations-bookings-${indiaDate()}.csv`,
      ["Reference", "Type", "Status", "Trip / Destination", "Start Date", "Seats", "Traveller Type", "Customer Name", "Phone", "Email", "Confirmed / Est Total (INR)", "Paid (INR)", "Balance (INR)", "Created At"],
      visible.map((r) => {
        const isBooking = r.kind === "booking";
        const contact = isBooking ? r.row.lead : r.row;
        const paid = (r.payments ?? []).reduce((n, p) => n + p.amount, 0);
        const total = r.confirmedTotal ?? (isBooking ? r.row.estimate : null) ?? 0;
        return [
          r.row.reference,
          r.departureId ? "Stranger Event Hold" : isBooking ? "Tour Booking" : "Custom Quote",
          requestStatusLabels[r.row.status],
          isBooking ? r.row.packageTitle : r.row.destinations,
          isBooking ? r.row.startDate : r.row.dates || "",
          isBooking ? r.row.adults + r.row.children : r.row.travellers,
          isBooking ? r.row.travellerType ?? "" : "",
          contact.name,
          contact.phone,
          contact.email,
          total,
          paid,
          Math.max(0, total - paid),
          r.row.createdAt,
        ];
      }),
    );
    toast.success(`Exported ${visible.length} row(s) to CSV`);
  }

  return (
    <section className="space-y-6">
      <RiseTitle
        title="Bookings"
        subtitle="Bookings, quote requests and blocked seats. Open one to record payments and share trip details."
        actions={
          <>
            <button type="button" disabled={!visible.length} onClick={exportRequestsCsv} className="cb-btn cb-btn-sm disabled:opacity-50">
              <Download className="size-3.5" /> Download list
            </button>
            <button type="button" disabled={checkingHolds} onClick={runHoldDigest} className="cb-btn cb-btn-sm disabled:opacity-50">
              <BellRing className="size-3.5" /> {checkingHolds ? "Checking…" : "Check expired holds"}
            </button>
            <button type="button" onClick={refresh} className="cb-btn cb-btn-sm">
              <RefreshCw className="size-3.5" /> Refresh
            </button>
          </>
        }
      />

      {/* Corbel Filter toolbar */}
      <Land delay={0.05} className="flex flex-wrap items-center justify-between gap-3">
        <div className="relative w-full max-w-sm">
          <Search className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-[var(--cb-muted)]" />
          <input
            className="h-9 w-full rounded-full border border-[var(--cb-line-2)] bg-[var(--cb-glass-2)] pl-9 pr-4 text-[13px] outline-none focus:border-[var(--cb-text)]"
            placeholder="Search name, phone, trip or reference"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
        <div className="-mx-4 flex gap-1.5 overflow-x-auto px-4 pb-1 [scrollbar-width:none] sm:mx-0 sm:flex-wrap sm:px-0 sm:pb-0">
          {filterOptions.map((f) => {
            const count = f === "all" ? all.length : f === "overdue" ? overdueCount : all.filter((r) => r.row.status === f).length;
            const isOverdueAlert = f === "overdue" && count > 0;
            return (
              <button
                key={f}
                type="button"
                onClick={() => setFilter(f)}
                className={cn(
                  "h-9 shrink-0 rounded-full px-3.5 text-[13px] font-semibold transition",
                  filter === f
                    ? isOverdueAlert ? "bg-[var(--cb-down)] text-white" : "bg-[var(--cb-pill)] text-[var(--cb-on-pill)]"
                    : isOverdueAlert ? "bg-[var(--cb-down-soft)] text-[var(--cb-down)]" : "bg-[var(--cb-well)] text-[var(--cb-muted)] hover:text-[var(--cb-text)]",
                )}
              >
                {f === "all" ? "All" : f === "overdue" ? "Expired holds" : requestStatusLabels[f]} ({count})
              </button>
            );
          })}
        </div>
      </Land>

      <FeedStatus ready={Boolean(data)} error={error} refresh={refresh} />

      {/* Phones: one card per booking, because the table needs more width */}
      <ul className="grid gap-3 md:hidden">
        {data && visible.length === 0 && <li className="cb-pane p-6 text-center text-sm text-[var(--cb-muted)]">No bookings match this filter.</li>}
        {visible.map((req) => {
          const booking = req.kind === "booking";
          const contact = booking ? req.row.lead : req.row;
          const paid = (req.payments ?? []).reduce((n, p) => n + p.amount, 0);
          const total = req.confirmedTotal ?? (booking ? req.row.estimate : null);
          return (
            <li key={req.row.reference}>
              <button type="button" onClick={() => setManaging(req)} className="cb-pane block w-full p-4 text-left">
                <span className="flex items-start justify-between gap-3">
                  <span className="min-w-0 text-base font-semibold break-words">{contact.name}</span>
                  <span className="shrink-0"><StatusDot status={isHoldExpired(req) || req.row.status === "cancelled" ? "danger" : req.row.status === "held" ? "warn" : req.row.status === "paid" || req.row.status === "confirmed" ? "success" : "info"} label={isHoldExpired(req) ? "Hold expired" : requestStatusLabels[req.row.status]} /></span>
                </span>
                <span className="mt-1 block text-sm">{booking ? req.row.packageTitle : req.row.destinations}</span>
                <span className="mt-1 block text-[13px] text-[var(--cb-muted)]">
                  {booking ? `${formatDay(req.row.startDate)} · ${req.row.adults + req.row.children} people` : `${req.row.dates || "Flexible dates"} · ${req.row.travellers} people · Quote request`}
                </span>
                {total !== null && <span className="mt-2 block text-sm font-medium tabular-nums">{formatINR(paid)} paid of {formatINR(total)}</span>}
              </button>
            </li>
          );
        })}
      </ul>

      <Land delay={0.1} className="hidden md:block">
        <div className="cb-pane overflow-hidden">
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                <TableHead>Reference</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Trip</TableHead>
                <TableHead>Customer</TableHead>
                <TableHead>Date and people</TableHead>
                <TableHead>Paid of total</TableHead>
                <TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {data && visible.length === 0 && (
                <TableRow>
                  <TableCell colSpan={7} className="h-24 text-center text-sm text-muted-foreground">
                    No bookings or seat holds match this filter.
                  </TableCell>
                </TableRow>
              )}
              {visible.map((req) => {
                const isBooking = req.kind === "booking";
                const contact = isBooking ? req.row.lead : req.row;
                const title = isBooking ? req.row.packageTitle : req.row.destinations;
                const paid = (req.payments ?? []).reduce((n, p) => n + p.amount, 0);
                const total = req.confirmedTotal ?? (isBooking ? req.row.estimate : null);
                const holdExpired = isHoldExpired(req);
                const waDigits = contact.phone ? toWhatsAppDigits(contact.phone) : "";
                const waHref = waDigits
                  ? `https://wa.me/${waDigits}?text=${encodeURIComponent(`Hi ${contact.name}, Through Vacations here regarding your trip ${title} (Ref: ${req.row.reference}).`)}`
                  : null;

                return (
                  <TableRow key={req.row.reference}>
                    <TableCell className="font-mono text-[13px] font-semibold whitespace-nowrap">
                      {req.row.reference}
                      {req.departureId && (
                        <span className="mt-1 block w-fit rounded bg-sun/25 px-1.5 py-0.5 text-xs font-bold text-foreground">
                          Stranger Hold
                        </span>
                      )}
                    </TableCell>
                    <TableCell>
                      <div className="flex flex-col gap-1">
                        <Badge
                          className={cn(
                            "w-fit text-xs font-semibold",
                            req.row.status === "held" ? "bg-amber-500/20 text-amber-800 hover:bg-amber-500/20 dark:text-amber-300"
                              : req.row.status === "paid" || req.row.status === "confirmed" ? "bg-emerald-500/15 text-emerald-700 hover:bg-emerald-500/15 dark:text-emerald-300"
                                : req.row.status === "cancelled" ? "bg-destructive/15 text-destructive hover:bg-destructive/15"
                                  : "bg-secondary text-secondary-foreground hover:bg-secondary",
                          )}
                        >
                          {requestStatusLabels[req.row.status]}
                        </Badge>
                        {holdExpired && (
                          <span className="inline-flex items-center gap-1 text-xs font-bold text-rose-600">
                            <AlertTriangle className="size-3" /> Hold expired
                          </span>
                        )}
                        {req.tripDetails?.publishedToProfile && (
                          <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-600">
                            <ShieldCheck className="size-3" /> On Profile
                          </span>
                        )}
                      </div>
                    </TableCell>
                    <TableCell className="max-w-[260px]">
                      <p className="truncate text-sm font-semibold text-foreground">{title}</p>
                      {req.row.notes && (
                        <p className="mt-0.5 truncate text-[13px] text-muted-foreground">{req.row.notes}</p>
                      )}
                    </TableCell>
                    <TableCell>
                      <p className="text-sm font-semibold text-foreground">{contact.name}</p>
                      <p className="text-[13px] text-muted-foreground tabular-nums">
                        {formatIndianPhoneDisplay(contact.phone)}
                      </p>
                    </TableCell>
                    <TableCell className="text-[13px] whitespace-nowrap text-muted-foreground">
                      {isBooking ? (
                        <>
                          <span className="block font-medium text-foreground">{formatDay(req.row.startDate)}</span>
                          <span>{req.row.adults + req.row.children} people{req.row.travellerType ? ` · ${req.row.travellerType}` : ""}</span>
                        </>
                      ) : (
                        <>
                          <span className="block font-medium text-foreground">{req.row.dates || "Flexible"}</span>
                          <span>{req.row.travellers} people · Quote request</span>
                        </>
                      )}
                    </TableCell>
                    <TableCell className="text-[13px] whitespace-nowrap tabular-nums">
                      <span className="font-semibold text-foreground">{formatINR(paid)}</span>
                      {total !== null && <span className="text-muted-foreground"> / {formatINR(total)}</span>}
                    </TableCell>
                    <TableCell className="text-right">
                      <div className="inline-flex items-center gap-1.5">
                        <Button size="sm" variant="outline" className="h-8 text-[13px]" onClick={() => setManaging(req)}>
                          Manage
                        </Button>
                        <DropdownMenu>
                          <DropdownMenuTrigger
                            aria-label={`More actions for ${req.row.reference}`}
                            className="inline-flex size-8 items-center justify-center rounded-md text-muted-foreground hover:bg-secondary hover:text-foreground"
                          >
                            <MoreHorizontal className="size-4" />
                          </DropdownMenuTrigger>
                          <DropdownMenuContent align="end" className="w-48">
                            <DropdownMenuItem onClick={() => setManaging(req)}>
                              <Settings2 className="size-4" /> Manage &amp; Trip Details
                            </DropdownMenuItem>
                            {waHref && (
                              <DropdownMenuItem onClick={() => window.open(waHref, "_blank", "noopener,noreferrer")}>
                                <MessageCircle className="size-4 text-emerald-600" /> WhatsApp Customer
                              </DropdownMenuItem>
                            )}
                            {req.row.status === "held" && (
                              <>
                                <DropdownMenuSeparator />
                                <DropdownMenuItem
                                  disabled={releasingRef === req.row.reference}
                                  onClick={() => releaseHold(req)}
                                  className="text-destructive focus:text-destructive"
                                >
                                  <Unlock className="size-4" /> Release Held Seats
                                </DropdownMenuItem>
                              </>
                            )}
                          </DropdownMenuContent>
                        </DropdownMenu>
                      </div>
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        </div>
      </div>
      </Land>

      <Pagination page={page} setPage={setPage} hasMore={data?.hasMore} />

      <Sheet open={Boolean(managing)} onOpenChange={(o) => !o && setManaging(null)}>
        <SheetContent
          side="top"
          showCloseButton={false}
          className="h-dvh w-full gap-0 overflow-hidden bg-slate-100 p-0 dark:bg-slate-950 data-[side=top]:h-dvh"
        >
          {managing && (
            <TripManagerSheet
              key={managing.row.reference}
              request={managing}
              packages={packages}
              onUpdated={(next) => { update(next); setManaging(next); }}
              onClose={() => setManaging(null)}
            />
          )}
        </SheetContent>
      </Sheet>
    </section>
  );
}

type PageControls = { page: number; setPage: (page: number) => void };
function Pagination({ page, setPage, hasMore }: PageControls & { hasMore?: boolean }) {
  if (!page && !hasMore) return null;
  return (
    <div className="mt-4 flex gap-2">
      <Button variant="outline" size="sm" disabled={!page} onClick={() => setPage(page - 1)}>Previous</Button>
      <Button variant="outline" size="sm" disabled={!hasMore} onClick={() => setPage(page + 1)}>Next</Button>
    </div>
  );
}

function FeedStatus({ ready, error, refresh }: { ready: boolean; error: string; refresh: () => void }) {
  if (error) return <p role="alert" className="mb-4 text-sm text-destructive">{error} <button type="button" onClick={refresh} className="underline">Try again</button></p>;
  return ready ? null : <ListSkeleton label="Loading Travel Desk records…" />;
}

function errorMessage(cause: unknown) {
  return cause instanceof Error ? cause.message : "Something went wrong. Please try again.";
}
