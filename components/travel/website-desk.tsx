"use client";
import { ListSkeleton } from "@/components/ui/loading-skeletons";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import {
  AlertTriangle, ArrowLeft, BarChart3, BellRing, Calendar, CalendarDays, Compass, Download,
  FileSpreadsheet, Inbox, LayoutDashboard, LayoutGrid, Megaphone, MessageCircle, Moon, MoreHorizontal,
  Package, Palette, Plus, ReceiptText, RefreshCw, Search, Send, Settings2, ShieldCheck, Sparkles, Star, Sun,
  TicketCheck, Unlock, Users,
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
import { Input } from "@/components/ui/input";
import { Separator } from "@/components/ui/separator";
import { Sheet, SheetContent } from "@/components/ui/sheet";
import {
  Sidebar, SidebarContent, SidebarFooter, SidebarGroup, SidebarGroupContent, SidebarGroupLabel,
  SidebarHeader, SidebarInset, SidebarMenu, SidebarMenuButton, SidebarMenuItem, SidebarProvider,
  SidebarRail, SidebarTrigger,
} from "@/components/ui/sidebar";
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
import { CustomersDesk } from "./customers-desk";
import { FloatingBannerCms } from "./floating-banner-cms";
import { InvoicesDesk } from "./invoices-desk";
import { OverviewDesk } from "./overview-desk";
import { PackagesDesk } from "./packages-desk";
import { QuoteBuilder } from "./quote-builder";
import { ReviewsAndSubscribersPanel, ServiceEnquiriesPanel } from "./service-desk-panels";
import { SiteCmsDesk } from "./site-cms-desk";
import { TripManagerSheet } from "./trip-manager-sheet";
import { useTravelFeed } from "./use-travel-feed";
import { CorbelThemeProvider, useCorbelTheme } from "./corbel/theme-context";
import { CORBEL_EASE, LivePulsePill, PalettePicker } from "./corbel/primitives";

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
      { id: "broadcasts", label: "Email Broadcasts", icon: Send, keywords: "campaigns newsletter resend announcement batch email" },
      { id: "reviews", label: "Reviews & Subscribers", icon: Star, keywords: "testimonials newsletter ratings" },
      { id: "enquiries", label: "Service Enquiries", icon: Inbox, keywords: "contact callback b2b flights passport" },
    ],
  },
  {
    label: "Catalogue & Site",
    items: [
      { id: "banner", label: "Floating Banner", icon: Megaphone, keywords: "notification popup bottom right stranger trip" },
      { id: "packages", label: "Tour Packages", icon: Package, keywords: "domestic international itineraries prices" },
      { id: "cms", label: "Site CMS", icon: Settings2, keywords: "settings ticker offers faqs gallery" },
      { id: "quote-builder", label: "19-Point Quote Builder", icon: FileSpreadsheet, keywords: "quotation whatsapp builder" },
    ],
  },
];

const ALL_NAV_ITEMS = NAV_GROUPS.flatMap((g) => g.items);

const QUICK_PILL_IDS: AdminSectionId[] = ["overview", "analytics", "bookings", "events"];

/**
 * Hybrid Corbel Glass Travel Desk shell:
 * frosted-glass collapsible sidebar for all 14 sections, floating glass header with quick pills,
 * live pulsing holds indicator, palette switcher (Mono / Pastel / Ocean / Sage), ⌘K command jump,
 * and mobile floating bottom dock with More sheet.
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
  const { isDark, toggleDark } = useCorbelTheme();
  const { data: liveReqData } = useTravelFeed<{ requests: TravelRequest[]; hasMore: boolean }>("requests?offset=0");
  const activeHoldsCount = (liveReqData?.requests ?? []).filter((r) => r.row.status === "held").length;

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

  const currentNav = ALL_NAV_ITEMS.find((i) => i.id === section) ?? ALL_NAV_ITEMS[0];
  const quickNavItems = QUICK_PILL_IDS.map((id) => ALL_NAV_ITEMS.find((i) => i.id === id)!).filter(Boolean);
  const matchingCmds = ALL_NAV_ITEMS.filter((i) =>
    `${i.label} ${i.keywords}`.toLowerCase().includes(cmdQuery.trim().toLowerCase()),
  );

  return (
    <TooltipProvider>
      <SidebarProvider defaultOpen>
        <Sidebar
          collapsible="icon"
          variant="inset"
          className="border-r border-[var(--cb-line)] bg-transparent [&_[data-sidebar=sidebar]]:bg-[var(--cb-glass-2)] [&_[data-sidebar=sidebar]]:backdrop-blur-xl"
        >
          <SidebarHeader className="border-b border-[var(--cb-line)] px-3 py-3">
            <div className="flex items-center gap-2.5 overflow-hidden">
              <div className="min-w-0 flex-1 group-data-[collapsible=icon]:hidden">
                <Logo />
                <p className="mt-1 font-mono text-[0.6rem] font-bold tracking-[0.16em] text-[var(--cb-muted)] uppercase">
                  Travel Desk Admin
                </p>
              </div>
              <span className="hidden size-8 shrink-0 place-items-center rounded-xl bg-[var(--cb-pill)] font-display text-sm font-extrabold text-[var(--cb-on-pill)] group-data-[collapsible=icon]:grid">
                TV
              </span>
            </div>
          </SidebarHeader>

          <SidebarContent>
            {NAV_GROUPS.map((group) => (
              <SidebarGroup key={group.label}>
                <SidebarGroupLabel className="text-[11px] font-bold uppercase tracking-wider text-[var(--cb-faint)]">
                  {group.label}
                </SidebarGroupLabel>
                <SidebarGroupContent>
                  <SidebarMenu>
                    {group.items.map((item) => {
                      const Icon = item.icon;
                      const isActive = section === item.id;
                      return (
                        <SidebarMenuItem key={item.id}>
                          <SidebarMenuButton
                            render={<Link href={adminSectionHref(item.id)} />}
                            isActive={isActive}
                            tooltip={item.label}
                            className={cn(
                              "relative rounded-xl transition-colors",
                              isActive
                                ? "bg-[var(--cb-pill)] font-semibold text-[var(--cb-on-pill)] hover:bg-[var(--cb-pill)] hover:text-[var(--cb-on-pill)]"
                                : "text-[var(--cb-muted)] hover:bg-[var(--cb-well)] hover:text-[var(--cb-text)]",
                            )}
                          >
                            <Icon className="size-4" />
                            <span>{item.label}</span>
                          </SidebarMenuButton>
                        </SidebarMenuItem>
                      );
                    })}
                  </SidebarMenu>
                </SidebarGroupContent>
              </SidebarGroup>
            ))}
          </SidebarContent>

          <SidebarFooter className="border-t border-[var(--cb-line)] p-3">
            <div className="flex items-center justify-between gap-2 group-data-[collapsible=icon]:justify-center">
              <Link
                href="/"
                className="inline-flex items-center gap-1.5 truncate text-xs font-semibold text-[var(--cb-muted)] transition hover:text-[var(--cb-text)] group-data-[collapsible=icon]:hidden"
              >
                <ArrowLeft className="size-3.5" /> Back to Website
              </Link>
              <Link
                href="/"
                aria-label="Back to Website"
                className="hidden size-8 place-items-center rounded-xl text-[var(--cb-muted)] hover:bg-[var(--cb-well)] hover:text-[var(--cb-text)] group-data-[collapsible=icon]:grid"
              >
                <ArrowLeft className="size-4" />
              </Link>
            </div>
            {adminEmail && (
              <p className="mt-1 truncate font-mono text-[0.62rem] text-[var(--cb-faint)] group-data-[collapsible=icon]:hidden">
                {adminEmail}
              </p>
            )}
          </SidebarFooter>
          <SidebarRail />
        </Sidebar>

        <SidebarInset className="min-h-screen bg-transparent">
          {/* Frosted Corbel Glass Top Bar */}
          <header className="sticky top-0 z-30 flex h-16 shrink-0 items-center justify-between gap-3 border-b border-[var(--cb-line)] bg-[var(--cb-glass)] px-4 backdrop-blur-xl sm:px-6 print:hidden">
            <div className="flex items-center gap-2.5">
              <SidebarTrigger className="-ml-1 text-[var(--cb-text)]" />
              <Separator orientation="vertical" className="h-4 bg-[var(--cb-line-2)]" />
              <span className="font-display text-sm font-bold text-[var(--cb-text)]">{currentNav.label}</span>

              {/* Quick section glass pills on wide desktop */}
              <nav
                aria-label="Quick sections"
                className="ml-3 hidden items-center gap-1 rounded-full bg-[var(--cb-well)] p-1 xl:inline-flex"
              >
                {quickNavItems.map((item) => {
                  const active = section === item.id;
                  return (
                    <Link
                      key={item.id}
                      href={adminSectionHref(item.id)}
                      className={cn(
                        "relative z-10 rounded-full px-3 py-1 text-xs font-semibold transition-colors",
                        active ? "text-[var(--cb-on-pill)]" : "text-[var(--cb-muted)] hover:text-[var(--cb-text)]",
                      )}
                    >
                      {active && (
                        <motion.span
                          layoutId="cb-topbar-pill"
                          transition={{ type: "spring", stiffness: 460, damping: 36 }}
                          className="absolute inset-0 -z-10 rounded-full bg-[var(--cb-pill)] shadow-sm"
                        />
                      )}
                      {item.label}
                    </Link>
                  );
                })}
              </nav>
            </div>

            <div className="flex items-center gap-2">
              <LivePulsePill
                value={activeHoldsCount}
                label={activeHoldsCount === 1 ? "seat hold live" : "seat holds live"}
                title="Active seat holds awaiting confirmation"
                onClick={() => setSection("bookings")}
              />

              <button
                type="button"
                onClick={() => setCmdOpen(true)}
                className="hidden h-[34px] w-44 items-center justify-between rounded-full bg-[var(--cb-glass-2)] px-3 text-xs text-[var(--cb-muted)] shadow-[inset_0_0_0_1px_var(--cb-line-2)] transition hover:bg-[var(--cb-glass-3)] sm:inline-flex"
              >
                <span className="inline-flex items-center gap-1.5">
                  <Search className="size-3.5" /> Search…
                </span>
                <kbd className="rounded-full bg-[var(--cb-well)] px-1.5 py-0.5 font-mono text-[0.6rem] font-semibold text-[var(--cb-text)]">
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
                      className="inline-flex size-[34px] items-center justify-center rounded-full bg-[var(--cb-glass-2)] text-[var(--cb-text)] shadow-[inset_0_0_0_1px_var(--cb-line-2)] transition hover:bg-[var(--cb-glass-3)]"
                    />
                  }
                >
                  <Palette className="size-4" />
                </DropdownMenuTrigger>
                <DropdownMenuContent
                  align="end"
                  className="w-64 rounded-2xl border border-[var(--cb-line-2)] bg-[var(--cb-float)] p-3 text-[var(--cb-text)] shadow-[var(--cb-shadow-pop)]"
                >
                  <p className="mb-2 px-1 text-[11px] font-bold uppercase tracking-wider text-[var(--cb-muted)]">
                    Dashboard Palette
                  </p>
                  <PalettePicker compact />
                </DropdownMenuContent>
              </DropdownMenu>

              <button
                type="button"
                aria-label="Toggle theme"
                onClick={toggleDark}
                className="inline-flex size-[34px] items-center justify-center rounded-full bg-[var(--cb-glass-2)] text-[var(--cb-text)] shadow-[inset_0_0_0_1px_var(--cb-line-2)] transition hover:bg-[var(--cb-glass-3)]"
              >
                {isDark ? <Sun className="size-4" /> : <Moon className="size-4" />}
              </button>

              <UserMenu />
            </div>
          </header>

          {/* Active workspace view with kinetic transition */}
          <main className="mx-auto w-full max-w-[1440px] flex-1 p-4 pb-24 sm:p-6 sm:pb-24 lg:p-8 lg:pb-10">
            <AnimatePresence mode="wait" initial={false}>
              <motion.div
                key={section}
                initial={{ opacity: 0, y: 8 }}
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
                {section === "broadcasts" && <BroadcastsDesk />}
                {section === "banner" && <FloatingBannerCms packages={packages} />}
                {section === "packages" && <PackagesDesk initial={packages} />}
                {section === "cms" && <SiteCmsDesk packages={packages} />}
                {section === "quote-builder" && <QuoteBuilder />}
                {section === "reviews" && <ReviewsAndSubscribersPanel />}
                {section === "enquiries" && <ServiceEnquiriesPanel />}
              </motion.div>
            </AnimatePresence>
          </main>
        </SidebarInset>

        {/* Mobile Floating Bottom Dock (Corbel signature) */}
        <nav
          aria-label="Mobile quick navigation"
          className="fixed inset-x-0 bottom-3 z-40 flex justify-center px-4 lg:hidden print:hidden"
        >
          <div className="flex items-center gap-1 rounded-full bg-[var(--cb-dock)] px-2 py-1.5 text-[var(--cb-on-dock)] shadow-[var(--cb-shadow-pop)] backdrop-blur-xl">
            {quickNavItems.map((item) => {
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

        {/* Mobile More Sheet */}
        <Sheet open={moreOpen} onOpenChange={setMoreOpen}>
          <SheetContent side="bottom" className="max-h-[82vh] overflow-y-auto rounded-t-3xl border-t border-[var(--cb-line-2)] bg-[var(--cb-float)] p-5 text-[var(--cb-text)]">
            <div className="mb-4 flex items-center justify-between">
              <h2 className="font-display text-lg font-bold">All Admin Desks</h2>
              <span className="text-xs text-[var(--cb-muted)]">14 sections</span>
            </div>

            <div className="mb-5">
              <p className="mb-2 text-[11px] font-bold uppercase tracking-wider text-[var(--cb-muted)]">
                Palette
              </p>
              <PalettePicker />
            </div>

            <div className="space-y-4">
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
          </SheetContent>
        </Sheet>

        {/* Quick Command Jump Dialog (⌘K) */}
        <Dialog open={cmdOpen} onOpenChange={setCmdOpen}>
          <DialogContent className="p-0 sm:max-w-md">
            <DialogHeader className="border-b px-4 py-3">
              <DialogTitle className="sr-only">Jump to admin section</DialogTitle>
              <div className="flex items-center gap-2">
                <Search className="size-4 text-muted-foreground" />
                <input
                  autoFocus
                  value={cmdQuery}
                  onChange={(e) => setCmdQuery(e.target.value)}
                  placeholder="Jump to Users, Bookings, Floating Banner…"
                  className="w-full bg-transparent text-sm outline-none placeholder:text-muted-foreground"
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
                      "flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-left text-sm transition hover:bg-secondary",
                      section === item.id && "bg-primary/10 font-semibold text-brand",
                    )}
                  >
                    <Icon className="size-4 shrink-0" />
                    <span>{item.label}</span>
                  </button>
                );
              })}
              {matchingCmds.length === 0 && (
                <p className="px-3 py-6 text-center text-xs text-muted-foreground">No matching sections.</p>
              )}
            </div>
          </DialogContent>
        </Dialog>
      </SidebarProvider>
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
      seatsBooked: 20,
      price: pkg.price,
      status: "filling",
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
      toast.success("Upcoming event saved to Cloudflare D1");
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
    <section className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl font-bold tracking-tight sm:text-3xl">Upcoming Stranger Trips</h1>
          <p className="text-sm text-muted-foreground">
            Create limited-seat group departures with pre-application rules, and push any event live to the bottom-right notification banner.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <select
            aria-label="Choose package template"
            value={templateSlug}
            onChange={(e) => setTemplateSlug(e.target.value)}
            className="h-9 max-w-[220px] rounded-lg border bg-background px-2.5 text-xs font-semibold"
          >
            {packages.map((p) => (
              <option key={p.slug} value={p.slug}>{p.title} ({p.region})</option>
            ))}
          </select>
          <Button size="sm" onClick={() => create(templateSlug)} disabled={!data || !packages.length}>
            <Plus className="size-4" /> Create event
          </Button>
          <Button size="sm" variant="outline" onClick={onOpenBanner}>
            <Megaphone className="size-4" /> Banner Settings
          </Button>
        </div>
      </div>

      <div className="flex items-center justify-between gap-3">
        <label className="flex items-center gap-2 text-xs font-semibold text-muted-foreground">
          <input type="checkbox" checked={showPast} onChange={(event) => setShowPast(event.target.checked)} />
          Show past dates
        </label>
        <Button variant="outline" size="sm" onClick={refresh}>
          <RefreshCw className="size-3.5" /> Refresh
        </Button>
      </div>

      <FeedStatus ready={Boolean(data)} error={error} refresh={refresh} />
      {dates?.length === 0 && (
        <p className="rounded-xl border border-dashed bg-card p-6 text-sm text-muted-foreground">
          Add an upcoming stranger / group event and switch on visibility when ready.
        </p>
      )}

      <div className="grid gap-4 md:grid-cols-2">
        {dates?.map((date) => {
          const pkg = packages.find((p) => p.slug === date.packageSlug);
          const title = date.title || pkg?.title || date.packageSlug;
          const left = date.status === "closed" || date.status === "full" ? 0 : Math.max(0, date.seatsTotal - date.seatsBooked - date.websiteSeats);
          const isLiveBanner = activeBanner?.departureId === date.id;
          return (
            <div key={date.id} className="flex flex-col justify-between gap-4 rounded-xl border bg-card p-5">
              <div>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="flex items-center gap-1.5 text-xs font-bold text-brand">
                    <CalendarDays className="size-3.5" /> {date.startDate}{date.endDate ? ` → ${date.endDate}` : ""}
                  </p>
                  <div className="flex items-center gap-1.5">
                    {isLiveBanner && (
                      <Badge className="gap-1 bg-emerald-500/15 text-emerald-700 hover:bg-emerald-500/20 dark:text-emerald-300">
                        <Sparkles className="size-3" /> Live on Banner
                      </Badge>
                    )}
                    <Badge variant={date.published && date.status !== "closed" ? "default" : "secondary"}>
                      {date.published && date.status !== "closed" ? "Published" : "Hidden"}
                    </Badge>
                  </div>
                </div>
                <h2 className="mt-2 font-display text-xl font-bold">{title}</h2>
                <p className="mt-1 text-xs text-muted-foreground">
                  <strong className="text-foreground">{left} of {date.seatsTotal} seats left</strong> · {date.websiteSeats} online · {date.seatsBooked} pre-booked · From {date.from}
                </p>
                {date.rules && date.rules.length > 0 && (
                  <p className="mt-1.5 text-[0.72rem] text-muted-foreground">
                    {date.rules.length} pre-apply rules configured · {date.price ? formatINR(date.price) : "Quote"}/person
                  </p>
                )}
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 border-t pt-3">
                <Button
                  size="sm"
                  variant={isLiveBanner ? "outline" : "default"}
                  disabled={pushingId === date.id}
                  onClick={() => pushToBanner(date)}
                >
                  <Megaphone className="size-3.5" />
                  {pushingId === date.id ? "Pushing…" : isLiveBanner ? "Re-push to Banner" : "Push to Floating Banner"}
                </Button>
                <div className="flex items-center gap-2">
                  <Link
                    href={`/upcoming/${date.id}`}
                    target="_blank"
                    className="inline-flex h-8 items-center rounded-md border px-2.5 text-xs font-semibold hover:bg-secondary"
                  >
                    Preview
                  </Link>
                  <Button size="sm" variant="outline" onClick={() => edit(date)} aria-label={`Edit ${title}`}>
                    Edit
                  </Button>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      <Sheet open={Boolean(editing)} onOpenChange={(open) => { if (!open && !busy) setEditing(null); }}>
        <SheetContent className="w-full overflow-y-auto sm:max-w-lg">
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
    <section className="space-y-4">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl font-bold tracking-tight sm:text-3xl">Bookings &amp; Seat Holds</h1>
          <p className="text-sm text-muted-foreground">Manage bookings, 48-hour stranger trip seat holds, payments, and live itineraries.</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Button variant="outline" size="sm" disabled={!visible.length} onClick={exportRequestsCsv}>
            <Download className="size-3.5" /> Export CSV ({visible.length})
          </Button>
          <Button variant="outline" size="sm" disabled={checkingHolds} onClick={runHoldDigest}>
            <BellRing className="size-3.5" /> {checkingHolds ? "Checking…" : "Check holds"}
          </Button>
          <Button variant="outline" size="sm" onClick={refresh}>
            <RefreshCw className="size-3.5" /> Refresh
          </Button>
        </div>
      </div>

      {/* Filter toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="relative w-full max-w-sm">
          <Search className="pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            className="h-9 pl-8 text-sm"
            placeholder="Search ref, customer, phone, or trip…"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
        <div className="flex flex-wrap gap-1">
          {filterOptions.map((f) => {
            const count = f === "all" ? all.length : f === "overdue" ? overdueCount : all.filter((r) => r.row.status === f).length;
            const isOverdueAlert = f === "overdue" && count > 0;
            return (
              <button
                key={f}
                type="button"
                onClick={() => setFilter(f)}
                className={cn(
                  "h-8 rounded-lg border px-2.5 text-xs font-semibold transition",
                  filter === f
                    ? isOverdueAlert ? "border-rose-600 bg-rose-600 text-white" : "border-primary bg-primary text-primary-foreground"
                    : isOverdueAlert ? "border-rose-500/40 bg-rose-500/10 text-rose-700 dark:text-rose-300" : "bg-card text-muted-foreground hover:text-foreground",
                )}
              >
                {f === "all" ? "All" : f === "overdue" ? "Overdue" : requestStatusLabels[f]} ({count})
              </button>
            );
          })}
        </div>
      </div>

      <FeedStatus ready={Boolean(data)} error={error} refresh={refresh} />

      {/* shadcn-admin Bookings Data Table */}
      <div className="overflow-hidden rounded-xl border bg-card">
        <div className="overflow-x-auto">
          <Table>
            <TableHeader>
              <TableRow className="bg-muted/40 hover:bg-muted/40">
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
