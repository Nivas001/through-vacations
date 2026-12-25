"use client";
import { ListSkeleton } from "@/components/ui/loading-skeletons";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import {
  AlertTriangle, ArrowLeft, BarChart3, BellRing, Calendar, CalendarDays, Clapperboard, Compass, Download,
  FileSpreadsheet, Inbox, LayoutDashboard, LayoutGrid, Megaphone, MessageCircle, Moon, MoreHorizontal, Package,
  Palette, Plus, ReceiptText, RefreshCw, Search, Send, Settings2, ShieldCheck, Snowflake, Star, Sun, TicketCheck,
  Unlock, Users,
} from "lucide-react";
import { toast } from "sonner";
import { DepartureEditor } from "@/components/admin/departures-admin";
import { UserMenu } from "@/components/auth/user-menu";
import { Logo } from "@/components/brand/logo";
import { LiquidGlass } from "@/components/fx/liquid-glass";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import {
  DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Sheet, SheetContent } from "@/components/ui/sheet";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { TooltipProvider } from "@/components/ui/tooltip";
import { addDays } from "@/lib/data/live";
import { formatIndianPhoneDisplay, toWhatsAppDigits } from "@/lib/phone";
import { formatINR } from "@/lib/site";
import { postTravel, travelApi } from "@/lib/travel/client";
import { downloadCsv } from "@/lib/travel/csv-export";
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
import { FloatingBannerCms } from "./floating-banner-cms";
import { InvoicesDesk } from "./invoices-desk";
import { OverviewDesk } from "./overview-desk";
import { PackagesDesk } from "./packages-desk";
import { QuoteBuilder } from "./quote-builder";
import { ReviewsAndSubscribersPanel, ServiceEnquiriesPanel } from "./service-desk-panels";
import { SiteCmsDesk } from "./site-cms-desk";
import { ThemeControlDesk } from "./theme-control-desk";
import { TripManagerSheet } from "./trip-manager-sheet";
import { useTravelFeed } from "./use-travel-feed";
import { CorbelThemeProvider, useCorbelTheme } from "./corbel/theme-context";
import { CORBEL_EASE, Land, LivePulsePill, PalettePicker, RiseTitle, StatusDot } from "./corbel/primitives";
import { MiniRing } from "./corbel/charts";

function makeDepartureBannerId(depId: string) {
  return `banner-${depId}-${Date.now().toString(36)}`;
}

type NavItem = {
  id: AdminSectionId;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  keywords: string;
};

const NAV_GROUPS: { label: string; items: NavItem[] }[] = [
  {
    label: "General",
    items: [
      { id: "overview", label: "Dashboard", icon: LayoutDashboard, keywords: "kpi revenue overview chart" },
      { id: "analytics", label: "Analytics", icon: BarChart3, keywords: "posthog traffic visitors funnel heatmaps replays behaviour" },
      { id: "bookings", label: "Bookings & Holds", icon: TicketCheck, keywords: "requests reservations payments seats" },
      { id: "invoices", label: "Invoices", icon: ReceiptText, keywords: "invoice verify receipt paid billing anti-fraud" },
      { id: "events", label: "Upcoming Events", icon: Compass, keywords: "stranger trips departures manali seats" },
      { id: "calendar", label: "Calendar", icon: Calendar, keywords: "schedule dates timeline" },
    ],
  },
  {
    label: "Users & CRM",
    items: [
      { id: "users", label: "Users", icon: Users, keywords: "customers travellers badges roles" },
      { id: "creators", label: "Creator Programme", icon: Clapperboard, keywords: "creators influencers pondicherry token reels applications" },
      { id: "broadcasts", label: "Email Broadcasts", icon: Send, keywords: "campaigns newsletter resend announcement batch email" },
      { id: "reviews", label: "Reviews & Subscribers", icon: Star, keywords: "testimonials newsletter ratings" },
      { id: "enquiries", label: "Service Enquiries", icon: Inbox, keywords: "contact callback b2b flights passport" },
    ],
  },
  {
    label: "Catalogue & Site",
    items: [
      { id: "banner", label: "Floating Banner", icon: Megaphone, keywords: "notification popup bottom right stranger trip" },
      { id: "themes", label: "Website Themes", icon: Snowflake, keywords: "christmas snow theme default public visibility admin preview holiday" },
      { id: "packages", label: "Tour Packages", icon: Package, keywords: "domestic international itineraries prices" },
      { id: "cms", label: "Site CMS", icon: Settings2, keywords: "settings ticker offers faqs gallery" },
      { id: "quote-builder", label: "19-Point Quote Builder", icon: FileSpreadsheet, keywords: "quotation whatsapp builder" },
    ],
  },
];

const ALL_NAV_ITEMS = NAV_GROUPS.flatMap((g) => g.items);

const DOCK_PRIMARY_IDS: AdminSectionId[] = ["overview", "analytics", "bookings", "invoices", "events", "users"];
const MOBILE_DOCK_IDS: AdminSectionId[] = ["overview", "analytics", "bookings", "events"];

/**
 * Pure Corbel Glass Travel Desk shell (no bulky sidebar):
 * - Floating slim vertical icon dock on desktop with hover tooltips & active dot
 * - Frosted glass top bar with domain group pills, live pulsing holds odometer,
 *   live alerts bell popover, ⌘K command jump, 4-palette switcher & Light/Dark toggle
 * - Contextual animated sub-section pill bar for 1-click access to all 14 desks
 * - Mobile floating bottom dock + frosted More sheet
 */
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
  const [scrolled, setScrolled] = useState(false);
  const { isDark, toggleDark } = useCorbelTheme();
  const { data: liveReqData } = useTravelFeed<{ requests: TravelRequest[]; hasMore: boolean }>("requests?offset=0");
  const liveRequests = liveReqData?.requests ?? [];
  const activeHoldsCount = liveRequests.filter((r) => r.row.status === "held").length;
  const overdueHolds = liveRequests.filter(
    (r) =>
      r.kind === "booking" &&
      r.row.status === "held" &&
      Boolean(r.row.holdExpiresAt && r.row.holdExpiresAt < new Date().toISOString()),
  );
  const newRequests = liveRequests.filter((r) => r.row.status === "new").slice(0, 4);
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

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 12);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  const currentGroup = NAV_GROUPS.find((g) => g.items.some((i) => i.id === section)) ?? NAV_GROUPS[0];
  const dockNavItems = DOCK_PRIMARY_IDS.map((id) => ALL_NAV_ITEMS.find((i) => i.id === id)!).filter(Boolean);
  const mobileDockItems = MOBILE_DOCK_IDS.map((id) => ALL_NAV_ITEMS.find((i) => i.id === id)!).filter(Boolean);
  const matchingCmds = ALL_NAV_ITEMS.filter((i) =>
    `${i.label} ${i.keywords}`.toLowerCase().includes(cmdQuery.trim().toLowerCase()),
  );

  return (
    <TooltipProvider>
      <div className="relative flex min-h-screen w-full">
        {/* Desktop Floating Left Liquid Glass Icon Dock */}
        <aside
          aria-label="Primary desk dock"
          className="cb-liquid-dock fixed left-3.5 top-1/2 z-40 hidden -translate-y-1/2 flex-col items-center gap-2 rounded-full px-2 py-3 lg:flex print:hidden"
        >
          <Link
            href={adminSectionHref("overview")}
            title="Through Vacations Travel Desk"
            className="mb-1 grid size-10 place-items-center rounded-full bg-white/15 font-display text-xs font-extrabold tracking-tight text-white transition hover:bg-white/25"
          >
            TV
          </Link>

          <div className="flex flex-col items-center gap-1">
            {dockNavItems.map((item) => {
              const Icon = item.icon;
              const active = section === item.id;
              return (
                <Link
                  key={item.id}
                  href={adminSectionHref(item.id)}
                  aria-label={item.label}
                  aria-current={active ? "page" : undefined}
                  className="cb-dock-btn"
                >
                  <Icon className="size-[18px]" />
                  <span className="cb-tipr">{item.label}</span>
                </Link>
              );
            })}

            <button
              type="button"
              aria-label={`All ${ALL_NAV_ITEMS.length} admin desks`}
              data-on={moreOpen ? "true" : undefined}
              onClick={() => setMoreOpen(true)}
              className="cb-dock-btn"
            >
              <LayoutGrid className="size-[18px]" />
              <span className="cb-tipr">All {ALL_NAV_ITEMS.length} Desks</span>
            </button>
          </div>

          <div className="my-1 h-px w-6 bg-white/15" />

          <Link
            href="/"
            aria-label="Back to Website"
            className="cb-dock-btn"
          >
            <ArrowLeft className="size-[17px]" />
            <span className="cb-tipr">Back to Website</span>
          </Link>
        </aside>

        {/* Main Fluid Workspace (No bulky sidebar) */}
        <div className="flex min-h-screen w-full flex-1 flex-col lg:pl-[82px]">
          {/* Floating Liquid Glass Pill Navbar + Centered Sub-Section Capsule */}
          <header className="pointer-events-none sticky top-3 z-30 px-3 sm:px-5 lg:px-8 print:hidden">
            <div className="mx-auto flex w-full max-w-[1360px] flex-col items-center gap-2">
              <LiquidGlass
                radius={999}
                bezel={14}
                strength={34}
                frost={6}
                data-scrolled={scrolled ? "true" : undefined}
                className="cb-liquid-pill pointer-events-auto flex h-14 w-full items-center justify-between gap-2 px-2.5 sm:px-3.5"
              >
                {/* Brand */}
                <div className="flex min-w-0 shrink-0 items-center gap-2 pl-0.5">
                  <div className="hidden sm:block">
                    <Logo
                      light={isDark}
                      className="gap-2 [&_img]:size-8 [&_img]:rounded-full [&_span:first-of-type>span:first-child]:text-[1.28rem] [&_span:first-of-type>span:last-child]:text-[0.52rem] [&_span:first-of-type>span:last-child]:tracking-[0.26em]"
                    />
                  </div>
                  <Link
                    href={adminSectionHref("overview")}
                    aria-label="Through Vacations Admin"
                    className="grid size-9 place-items-center rounded-full bg-[var(--cb-pill)] font-display text-xs font-extrabold text-[var(--cb-on-pill)] sm:hidden"
                  >
                    TV
                  </Link>
                  <span className="hidden rounded-full bg-[var(--cb-well)] px-2 py-0.5 font-mono text-[10px] font-bold tracking-[0.14em] text-[var(--cb-muted)] uppercase xl:inline-flex">
                    Admin
                  </span>
                </div>

                {/* Centered Domain Group Pill Switcher */}
                <nav
                  aria-label="Admin domains"
                  className="cb-glass-well hidden items-center gap-0.5 rounded-full p-1 md:inline-flex"
                >
                  {NAV_GROUPS.map((group) => {
                    const active = group.label === currentGroup.label;
                    return (
                      <button
                        key={group.label}
                        type="button"
                        onClick={() => setSection(group.items[0].id)}
                        className={cn(
                          "relative z-10 whitespace-nowrap rounded-full px-3.5 py-1.5 text-xs font-semibold transition-colors",
                          active ? "text-[var(--cb-on-pill)]" : "text-[var(--cb-muted)] hover:text-[var(--cb-text)]",
                        )}
                      >
                        {active && (
                          <motion.span
                            layoutId="cb-domain-pill"
                            transition={{ type: "spring", stiffness: 460, damping: 36 }}
                            className="absolute inset-0 -z-10 rounded-full bg-[var(--cb-pill)] shadow-sm"
                          />
                        )}
                        {group.label}
                      </button>
                    );
                  })}
                </nav>

                {/* Right Glass Utility Cluster */}
                <div className="flex shrink-0 items-center gap-1.5">
                  <LivePulsePill
                    value={activeHoldsCount}
                    label={activeHoldsCount === 1 ? "hold live" : "holds live"}
                    title="Active seat holds awaiting confirmation"
                    onClick={() => setSection("bookings")}
                    className="h-[34px]"
                  />

                  {/* Live Alerts Bell Popover */}
                  <DropdownMenu>
                    <DropdownMenuTrigger
                      render={
                        <button
                          type="button"
                          aria-label="Live alerts"
                          className="cb-glass-icon-btn relative size-[34px]"
                        />
                      }
                    >
                      <BellRing className="size-4" />
                      {alertsCount > 0 && (
                        <span className="absolute -right-0.5 -top-0.5 grid size-4 place-items-center rounded-full bg-[var(--cb-down)] text-[9px] font-bold text-white shadow-sm">
                          {alertsCount > 9 ? "9+" : alertsCount}
                        </span>
                      )}
                    </DropdownMenuTrigger>
                    <DropdownMenuContent
                      align="end"
                      className="w-80 rounded-2xl border border-[var(--cb-line-2)] bg-[var(--cb-float)]/95 p-3 text-[var(--cb-text)] shadow-[var(--cb-shadow-pop)] backdrop-blur-2xl"
                    >
                      <div className="mb-2 flex items-center justify-between px-1">
                        <p className="text-[11px] font-bold uppercase tracking-wider text-[var(--cb-muted)]">
                          Live Operations Alerts
                        </p>
                        <span className="text-[11px] font-semibold text-[var(--cb-faint)]">
                          {alertsCount} active
                        </span>
                      </div>

                      {alertsCount === 0 ? (
                        <p className="rounded-xl bg-[var(--cb-well)] px-3 py-4 text-center text-xs text-[var(--cb-muted)]">
                          All clear — no overdue holds or unread leads!
                        </p>
                      ) : (
                        <div className="space-y-1.5">
                          {overdueHolds.slice(0, 3).map((r) => (
                            <button
                              key={r.row.reference}
                              type="button"
                              onClick={() => setSection("bookings")}
                              className="flex w-full items-start gap-2.5 rounded-xl bg-[var(--cb-down-soft)] px-3 py-2 text-left text-xs transition hover:brightness-95"
                            >
                              <AlertTriangle className="mt-0.5 size-3.5 shrink-0 text-[var(--cb-down)]" />
                              <div className="min-w-0 flex-1">
                                <p className="truncate font-semibold text-[var(--cb-text)]">
                                  Overdue Hold · {r.kind === "booking" ? r.row.lead.name : r.row.name}
                                </p>
                                <p className="truncate text-[11px] text-[var(--cb-muted)]">
                                  {r.row.reference} · {r.kind === "booking" ? r.row.packageTitle : r.row.destinations}
                                </p>
                              </div>
                            </button>
                          ))}
                          {newRequests.map((r) => (
                            <button
                              key={r.row.reference}
                              type="button"
                              onClick={() => setSection("bookings")}
                              className="flex w-full items-start gap-2.5 rounded-xl bg-[var(--cb-well)] px-3 py-2 text-left text-xs transition hover:bg-[var(--cb-line)]"
                            >
                              <Inbox className="mt-0.5 size-3.5 shrink-0 text-[var(--cb-primary)]" />
                              <div className="min-w-0 flex-1">
                                <p className="truncate font-semibold text-[var(--cb-text)]">
                                  New {r.kind === "booking" ? "Booking" : "Quote"} · {r.kind === "booking" ? r.row.lead.name : r.row.name}
                                </p>
                                <p className="truncate text-[11px] text-[var(--cb-muted)]">
                                  {r.kind === "booking" ? r.row.packageTitle : r.row.destinations}
                                </p>
                              </div>
                            </button>
                          ))}
                        </div>
                      )}
                    </DropdownMenuContent>
                  </DropdownMenu>

                  <button
                    type="button"
                    aria-label="Quick command jump (⌘K)"
                    onClick={() => setCmdOpen(true)}
                    className="cb-glass-icon-btn h-[34px] w-[34px] gap-2 text-xs text-[var(--cb-muted)] xl:w-auto xl:px-3"
                  >
                    <Search className="size-3.5 shrink-0" />
                    <span className="hidden xl:inline">Search…</span>
                    <kbd className="hidden rounded-full bg-[var(--cb-well)] px-1.5 py-0.5 font-mono text-[0.6rem] font-semibold text-[var(--cb-text)] xl:inline">
                      ⌘K
                    </kbd>
                  </button>

                  {/* Corbel Palette Picker Dropdown */}
                  <DropdownMenu>
                    <DropdownMenuTrigger
                      render={
                        <button
                          type="button"
                          aria-label="Switch dashboard palette"
                          className="cb-glass-icon-btn size-[34px]"
                        />
                      }
                    >
                      <Palette className="size-4" />
                    </DropdownMenuTrigger>
                    <DropdownMenuContent
                      align="end"
                      className="w-64 rounded-2xl border border-[var(--cb-line-2)] bg-[var(--cb-float)]/95 p-3 text-[var(--cb-text)] shadow-[var(--cb-shadow-pop)] backdrop-blur-2xl"
                    >
                      <p className="mb-2 px-1 text-[11px] font-bold uppercase tracking-wider text-[var(--cb-muted)]">
                        Dashboard Palette
                      </p>
                      <PalettePicker compact />
                      {adminEmail && (
                        <p className="mt-3 border-t border-[var(--cb-line)] pt-2 text-center font-mono text-[10px] text-[var(--cb-faint)]">
                          {adminEmail}
                        </p>
                      )}
                    </DropdownMenuContent>
                  </DropdownMenu>

                  <button
                    type="button"
                    aria-label="Toggle theme"
                    onClick={toggleDark}
                    className="cb-glass-icon-btn size-[34px]"
                  >
                    {isDark ? <Sun className="size-4" /> : <Moon className="size-4" />}
                  </button>

                  <div className="pl-0.5">
                    <UserMenu />
                  </div>
                </div>
              </LiquidGlass>

              {/* Secondary Centered Floating Liquid Glass Sub-Section Capsule */}
              <nav
                aria-label="Section navigation"
                data-scrolled={scrolled ? "true" : undefined}
                className="cb-liquid-subpill cb-no-scrollbar pointer-events-auto inline-flex max-w-full items-center gap-1 overflow-x-auto px-1.5 py-1"
              >
                {currentGroup.items.map((item) => {
                  const Icon = item.icon;
                  const active = section === item.id;
                  return (
                    <Link
                      key={item.id}
                      href={adminSectionHref(item.id)}
                      className={cn(
                        "relative z-10 inline-flex shrink-0 items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-semibold transition-colors",
                        active ? "text-[var(--cb-on-pill)]" : "text-[var(--cb-muted)] hover:bg-[var(--cb-well)] hover:text-[var(--cb-text)]",
                      )}
                    >
                      {active && (
                        <motion.span
                          layoutId="cb-subnav-pill"
                          transition={{ type: "spring", stiffness: 460, damping: 36 }}
                          className="absolute inset-0 -z-10 rounded-full bg-[var(--cb-pill)] shadow-sm"
                        />
                      )}
                      <Icon className="size-3.5" />
                      <span>{item.label}</span>
                    </Link>
                  );
                })}

                <span aria-hidden className="mx-1 h-4 w-px shrink-0 bg-[var(--cb-line-2)]" />

                <button
                  type="button"
                  onClick={() => setMoreOpen(true)}
                  className="inline-flex shrink-0 items-center gap-1.5 rounded-full bg-[var(--cb-well)] px-3 py-1.5 text-xs font-semibold text-[var(--cb-muted)] transition hover:bg-[var(--cb-line)] hover:text-[var(--cb-text)]"
                >
                  <LayoutGrid className="size-3.5" />
                  <span className="hidden sm:inline">All {ALL_NAV_ITEMS.length} Desks</span>
                </button>
              </nav>
            </div>
          </header>

          {/* Active workspace view with kinetic transition */}
          <main className="mx-auto w-full max-w-[1440px] flex-1 px-4 pb-24 pt-6 sm:px-6 lg:px-8 lg:pb-12 lg:pt-7">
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

        {/* Mobile Floating Bottom Dock */}
        <nav
          aria-label="Mobile quick navigation"
          className="fixed inset-x-0 bottom-3 z-40 flex justify-center px-4 lg:hidden print:hidden"
        >
          <div className="cb-liquid-dock flex items-center gap-1 rounded-full px-2 py-1.5">
            {mobileDockItems.map((item) => {
              const Icon = item.icon;
              const active = section === item.id;
              return (
                <Link
                  key={item.id}
                  href={adminSectionHref(item.id)}
                  aria-label={item.label}
                  aria-current={active ? "page" : undefined}
                  className="cb-dock-btn"
                >
                  <Icon className="size-4" />
                </Link>
              );
            })}
            <button
              type="button"
              aria-label="All sections"
              data-on={moreOpen ? "true" : undefined}
              onClick={() => setMoreOpen(true)}
              className="cb-dock-btn"
            >
              <LayoutGrid className="size-4" />
            </button>
          </div>
        </nav>

        {/* All 14 Desks Frosted Sheet (Desktop & Mobile) */}
        <Sheet open={moreOpen} onOpenChange={setMoreOpen}>
          <SheetContent side="right" className="w-full max-w-md overflow-y-auto border-l border-[var(--cb-line-2)] bg-[var(--cb-float)] p-6 text-[var(--cb-text)]">
            <div className="mb-5 flex items-center justify-between">
              <div>
                <h2 className="font-display text-xl font-bold">Through Vacations Desks</h2>
                <p className="text-xs text-[var(--cb-muted)]">Jump to any of the {ALL_NAV_ITEMS.length} admin workspaces</p>
              </div>
            </div>

            <div className="mb-6">
              <p className="mb-2 text-[11px] font-bold uppercase tracking-wider text-[var(--cb-muted)]">
                Palette
              </p>
              <PalettePicker compact />
            </div>

            <div className="space-y-5">
              {NAV_GROUPS.map((group) => (
                <div key={group.label}>
                  <p className="mb-2 text-[11px] font-bold uppercase tracking-wider text-[var(--cb-faint)]">
                    {group.label}
                  </p>
                  <div className="grid grid-cols-2 gap-2">
                    {group.items.map((item) => {
                      const Icon = item.icon;
                      const active = section === item.id;
                      return (
                        <button
                          key={item.id}
                          type="button"
                          onClick={() => {
                            setSection(item.id);
                            setMoreOpen(false);
                          }}
                          className={cn(
                            "flex items-center gap-2 rounded-2xl px-3 py-2.5 text-left text-xs font-semibold transition",
                            active
                              ? "bg-[var(--cb-pill)] text-[var(--cb-on-pill)]"
                              : "bg-[var(--cb-well)] text-[var(--cb-text)] hover:bg-[var(--cb-line)]",
                          )}
                        >
                          <Icon className="size-4 shrink-0" />
                          <span className="truncate">{item.label}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              ))}
            </div>

            <div className="mt-6 border-t border-[var(--cb-line)] pt-4">
              <Link
                href="/"
                className="cb-btn w-full"
              >
                <ArrowLeft className="size-3.5" /> Back to Public Website
              </Link>
            </div>
          </SheetContent>
        </Sheet>

        {/* Quick Command Jump Dialog (⌘K) */}
        <Dialog open={cmdOpen} onOpenChange={setCmdOpen}>
          <DialogContent className="rounded-2xl border border-[var(--cb-line-2)] bg-[var(--cb-float)] p-0 text-[var(--cb-text)] shadow-[var(--cb-shadow-pop)] sm:max-w-md">
            <DialogHeader className="border-b border-[var(--cb-line)] px-4 py-3">
              <DialogTitle className="sr-only">Jump to admin section</DialogTitle>
              <div className="flex items-center gap-2">
                <Search className="size-4 text-[var(--cb-muted)]" />
                <input
                  autoFocus
                  value={cmdQuery}
                  onChange={(e) => setCmdQuery(e.target.value)}
                  placeholder="Jump to Users, Bookings, Floating Banner…"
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
                <p className="px-3 py-6 text-center text-xs text-[var(--cb-muted)]">No matching sections.</p>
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
  const [templateSlug, setTemplateSlug] = useState(packages.find((p) => p.slug === "manali")?.slug ?? packages[0]?.slug ?? "");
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

  function create(slugOverride?: string) {
    const pkg = packages.find((p) => p.slug === (slugOverride || templateSlug)) ?? packages[0];
    if (!pkg) return;
    const start = addDays(today, 21);
    const end = pkg.days > 1 ? addDays(start, pkg.days - 1) : "";
    edit({
      id: crypto.randomUUID(),
      packageSlug: pkg.slug,
      title: `${pkg.title} — Stranger Trip`,
      startDate: start,
      endDate: end,
      from: pkg.region === "International" ? "Chennai International Airport" : "Delhi / Chennai",
      seatsTotal: 30,
      seatsBooked: 0,
      price: pkg.price,
      status: "open",
      note: "Open to Solo travellers, Couples, Families & Friends. Read the trip rules before applying.",
      published: true,
      travellerTypes: ["Solo", "Couples", "Family", "Group"],
      holdHours: 48,
      meetingPoint: pkg.region === "International" ? "Chennai Airport Departure Gate (3 hrs prior)" : "Majnu Ka Tilla / Boarding Point (30 mins prior)",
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
        description: `Starts ${date.startDate} from ${date.from}. Limited seats — read trip rules & apply before it fills up.`,
        image: pkg?.image || "/media/manali.webp",
        ctaLabel: "View rules & join",
        href: `/upcoming/${date.id}`,
        updatedAt: new Date().toISOString(),
      };
      await postTravel("cms", { key: "floating_banner", data: payload });
      refreshBanner();
      toast.success(`"${title}" pushed to the website bottom-right notification banner!`);
    } catch {
      toast.error("Could not push banner right now.");
    } finally {
      setPushingId(null);
    }
  }

  return (
    <section className="space-y-6">
      <RiseTitle
        title="Upcoming Stranger Trips"
        subtitle="Create limited-seat group departures with pre-application rules, and push any event live to the bottom-right notification banner."
        actions={
          <>
            <select
              aria-label="Choose package template"
              value={templateSlug}
              onChange={(e) => setTemplateSlug(e.target.value)}
              className="h-9 max-w-[220px] rounded-full border border-[var(--cb-line-2)] bg-[var(--cb-glass-2)] px-3.5 text-xs font-semibold text-[var(--cb-text)]"
            >
              {packages.map((p) => (
                <option key={p.slug} value={p.slug}>{p.title} ({p.region})</option>
              ))}
            </select>
            <button
              type="button"
              onClick={() => create(templateSlug)}
              disabled={!data || !packages.length}
              className="cb-btn cb-btn-ink cb-btn-sm disabled:opacity-50"
            >
              <Plus className="size-3.5" /> Create event
            </button>
            <button type="button" onClick={onOpenBanner} className="cb-btn cb-btn-sm">
              <Megaphone className="size-3.5" /> Banner Settings
            </button>
          </>
        }
      />

      <div className="flex items-center justify-between gap-3">
        <label className="flex items-center gap-2 text-xs font-semibold text-[var(--cb-muted)]">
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
          Add an upcoming stranger / group event and switch on visibility when ready.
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
                      <span className="inline-flex items-center gap-1.5 rounded-full bg-[var(--cb-primary-soft)] px-2.5 py-0.5 text-[11px] font-bold text-[var(--cb-primary-ink)]">
                        <CalendarDays className="size-3" /> {date.startDate}{date.endDate ? ` → ${date.endDate}` : ""}
                      </span>
                      {isLiveBanner && <StatusDot status="success" label="Live on Banner" />}
                      <StatusDot
                        status={date.published && date.status !== "closed" ? "info" : "neutral"}
                        label={date.published && date.status !== "closed" ? "Published" : "Hidden"}
                      />
                    </div>
                    <h2 className="mt-2.5 font-display text-xl font-bold text-[var(--cb-text)]">{title}</h2>
                    <p className="mt-1 text-xs text-[var(--cb-muted)]">
                      <strong className="text-[var(--cb-text)]">{left} of {date.seatsTotal} seats left</strong> · {date.websiteSeats} online · {date.seatsBooked} pre-booked · From {date.from}
                    </p>
                    {date.rules && date.rules.length > 0 && (
                      <p className="mt-1.5 text-[0.72rem] text-[var(--cb-faint)]">
                        {date.rules.length} pre-apply rules configured · {date.price ? formatINR(date.price) : "Quote"}/person
                      </p>
                    )}
                  </div>
                  <div className="flex flex-col items-center gap-1">
                    <MiniRing percent={fillPct} size={48} stroke={5} />
                    <span className="text-[10px] font-bold text-[var(--cb-muted)] tabular-nums">{fillPct}%</span>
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
                    {pushingId === date.id ? "Pushing…" : isLiveBanner ? "Re-push to Banner" : "Push to Floating Banner"}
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
        title="Bookings & Seat Holds"
        subtitle="Manage bookings, 48-hour stranger trip seat holds, payments, and live itineraries."
        actions={
          <>
            <button type="button" disabled={!visible.length} onClick={exportRequestsCsv} className="cb-btn cb-btn-sm disabled:opacity-50">
              <Download className="size-3.5" /> Export CSV ({visible.length})
            </button>
            <button type="button" disabled={checkingHolds} onClick={runHoldDigest} className="cb-btn cb-btn-sm disabled:opacity-50">
              <BellRing className="size-3.5" /> {checkingHolds ? "Checking…" : "Check holds"}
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
            className="h-9 w-full rounded-full border border-[var(--cb-line-2)] bg-[var(--cb-glass-2)] pl-9 pr-4 text-xs outline-none focus:border-[var(--cb-text)]"
            placeholder="Search ref, customer, phone, or trip…"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
        <div className="flex flex-wrap gap-1.5">
          {filterOptions.map((f) => {
            const count = f === "all" ? all.length : f === "overdue" ? overdueCount : all.filter((r) => r.row.status === f).length;
            const isOverdueAlert = f === "overdue" && count > 0;
            return (
              <button
                key={f}
                type="button"
                onClick={() => setFilter(f)}
                className={cn(
                  "h-8 rounded-full px-3 text-xs font-semibold transition",
                  filter === f
                    ? isOverdueAlert ? "bg-[var(--cb-down)] text-white" : "bg-[var(--cb-pill)] text-[var(--cb-on-pill)]"
                    : isOverdueAlert ? "bg-[var(--cb-down-soft)] text-[var(--cb-down)]" : "bg-[var(--cb-well)] text-[var(--cb-muted)] hover:text-[var(--cb-text)]",
                )}
              >
                {f === "all" ? "All" : f === "overdue" ? "Overdue" : requestStatusLabels[f]} ({count})
              </button>
            );
          })}
        </div>
      </Land>

      <FeedStatus ready={Boolean(data)} error={error} refresh={refresh} />

      {/* Corbel Glass Bookings Data Table */}
      <Land delay={0.1}>
        <div className="cb-pane overflow-hidden">
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                <TableHead>Reference</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Trip / Request</TableHead>
                <TableHead>Customer</TableHead>
                <TableHead>Date &amp; Pax</TableHead>
                <TableHead>Paid / Total</TableHead>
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
                    <TableCell className="font-mono text-xs font-semibold whitespace-nowrap">
                      {req.row.reference}
                      {req.departureId && (
                        <span className="mt-1 block w-fit rounded bg-sun/25 px-1.5 py-0.5 text-[0.6rem] font-bold text-foreground">
                          Stranger Hold
                        </span>
                      )}
                    </TableCell>
                    <TableCell>
                      <div className="flex flex-col gap-1">
                        <Badge
                          className={cn(
                            "w-fit text-[0.65rem] uppercase",
                            req.row.status === "held" ? "bg-amber-500/20 text-amber-800 hover:bg-amber-500/20 dark:text-amber-300"
                              : req.row.status === "paid" || req.row.status === "confirmed" ? "bg-emerald-500/15 text-emerald-700 hover:bg-emerald-500/15 dark:text-emerald-300"
                                : req.row.status === "cancelled" ? "bg-destructive/15 text-destructive hover:bg-destructive/15"
                                  : "bg-secondary text-secondary-foreground hover:bg-secondary",
                          )}
                        >
                          {requestStatusLabels[req.row.status]}
                        </Badge>
                        {holdExpired && (
                          <span className="inline-flex items-center gap-1 text-[0.65rem] font-bold text-rose-600">
                            <AlertTriangle className="size-3" /> Hold expired
                          </span>
                        )}
                        {req.tripDetails?.publishedToProfile && (
                          <span className="inline-flex items-center gap-1 text-[0.65rem] font-semibold text-emerald-600">
                            <ShieldCheck className="size-3" /> On Profile
                          </span>
                        )}
                      </div>
                    </TableCell>
                    <TableCell className="max-w-[260px]">
                      <p className="truncate text-sm font-semibold text-foreground">{title}</p>
                      {req.row.notes && (
                        <p className="mt-0.5 truncate text-xs text-muted-foreground">{req.row.notes}</p>
                      )}
                    </TableCell>
                    <TableCell>
                      <p className="text-sm font-semibold text-foreground">{contact.name}</p>
                      <p className="font-mono text-xs text-muted-foreground tabular-nums">
                        {formatIndianPhoneDisplay(contact.phone)}
                      </p>
                    </TableCell>
                    <TableCell className="text-xs whitespace-nowrap text-muted-foreground">
                      {isBooking ? (
                        <>
                          <span className="block font-medium text-foreground">{req.row.startDate}</span>
                          <span>{req.row.adults + req.row.children} pax{req.row.travellerType ? ` · ${req.row.travellerType}` : ""}</span>
                        </>
                      ) : (
                        <>
                          <span className="block font-medium text-foreground">{req.row.dates || "Flexible"}</span>
                          <span>{req.row.travellers} pax · Quote</span>
                        </>
                      )}
                    </TableCell>
                    <TableCell className="text-xs whitespace-nowrap tabular-nums">
                      <span className="font-semibold text-foreground">{formatINR(paid)}</span>
                      {total !== null && <span className="text-muted-foreground"> / {formatINR(total)}</span>}
                    </TableCell>
                    <TableCell className="text-right">
                      <div className="inline-flex items-center gap-1.5">
                        <Button size="sm" variant="outline" className="h-8 text-xs" onClick={() => setManaging(req)}>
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
