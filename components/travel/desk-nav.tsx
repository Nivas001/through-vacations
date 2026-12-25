"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef } from "react";
import {
  BarChart3, Calendar, Car, Clapperboard, ClipboardCheck, Compass, BedDouble, FileCheck2, FileCog, FileSpreadsheet, Inbox, LayoutDashboard, Megaphone, Package, ReceiptText,
  Plane, Send, Settings2, ShieldCheck, Snowflake, Star, Ticket, TicketCheck, Tickets, TicketsPlane, TrainFront, Users,
} from "lucide-react";
import { canOpen, type Permission } from "@/lib/auth/permissions";
import { adminSectionFromPathname, adminSectionHref, type AdminSectionId } from "@/lib/travel/admin-sections";
import { cn } from "@/lib/utils";

type Page = {
  id: AdminSectionId;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  /** Other words the team may search for. */
  keywords: string;
};
/** A place in the menu. `id` is the page it opens first. */
type NavItem = Page & { /** The pages shown as tabs inside it, each with its own address. */ pages?: (Page & { tab: string })[] };

/** Every admin page, grouped by the job it is for. Page titles use the same names. */
export const NAV_GROUPS: { label: string; items: NavItem[] }[] = [
  {
    label: "Every day",
    items: [
      { id: "overview", label: "Dashboard", icon: LayoutDashboard, keywords: "home kpi revenue overview chart" },
      { id: "bookings", label: "Bookings", icon: TicketCheck, keywords: "requests reservations payments seats holds quotes" },
      { id: "enquiries", label: "Enquiries", icon: Inbox, keywords: "service contact callback b2b flights passport" },
      { id: "events", label: "Group trips", icon: Compass, keywords: "stranger trips departures upcoming events seats" },
      { id: "calendar", label: "Calendar", icon: Calendar, keywords: "schedule dates timeline" },
      { id: "invoices", label: "Invoices", icon: ReceiptText, keywords: "invoice verify receipt paid billing" },
    ],
  },
  {
    label: "Quotations and vouchers",
    items: [
      {
        id: "quote-builder", label: "Tours", icon: FileSpreadsheet, keywords: "",
        pages: [
          { id: "quote-builder", tab: "Quotations", label: "Tour quotations", icon: FileSpreadsheet, keywords: "quote builder whatsapp itinerary pdf package thv" },
        ],
      },
      {
        id: "hotel-quotations", label: "Hotels", icon: BedDouble, keywords: "",
        pages: [
          { id: "hotel-quotations", tab: "Quotations", label: "Hotel quotations", icon: BedDouble, keywords: "rooms quote price hotel only" },
          { id: "hotel-vouchers", tab: "Vouchers", label: "Hotel vouchers", icon: FileCheck2, keywords: "confirmation check-in guest day use refreshment" },
        ],
      },
      {
        id: "transport-quotations", label: "Transport", icon: Car, keywords: "",
        pages: [
          { id: "transport-quotations", tab: "Quotations", label: "Transport quotations", icon: Car, keywords: "vehicle cab taxi bus tempo traveller innova rental quote km" },
          { id: "transport-vouchers", tab: "Vouchers", label: "Transport vouchers", icon: ClipboardCheck, keywords: "driver vehicle number pickup trip sheet cab" },
        ],
      },
      {
        id: "flight-quotations", label: "Flights and trains", icon: Plane, keywords: "",
        pages: [
          { id: "flight-quotations", tab: "Flights", label: "Flight quotations", icon: Plane, keywords: "air ticket airline fare airport pnr passport quote" },
          { id: "train-quotations", tab: "Trains", label: "Train quotations", icon: TrainFront, keywords: "rail irctc ticket fare berth station quote" },
          { id: "tickets", tab: "Tickets", label: "Ticket confirmations", icon: TicketsPlane, keywords: "flight train voucher pnr e-ticket seat berth" },
        ],
      },
      {
        id: "activity-quotations", label: "Activities", icon: Ticket, keywords: "",
        pages: [
          { id: "activity-quotations", tab: "Quotations", label: "Activity quotations", icon: Ticket, keywords: "sightseeing scuba diving boating trekking safari tickets quote experience" },
          { id: "activity-vouchers", tab: "Vouchers", label: "Activity vouchers", icon: Tickets, keywords: "confirmation slot tickets provider reporting" },
        ],
      },
      { id: "document-settings", label: "Document settings", icon: FileCog, keywords: "bank details terms notes consultants numbering hotels quotation" },
    ],
  },
  {
    label: "Website",
    items: [
      { id: "packages", label: "Tour packages", icon: Package, keywords: "domestic international itineraries prices photos" },
      { id: "cms", label: "Website content", icon: Settings2, keywords: "cms settings ticker offers journal faqs gallery contact" },
      { id: "banner", label: "Floating banner", icon: Megaphone, keywords: "notification popup bottom right" },
      { id: "reviews", label: "Reviews", icon: Star, keywords: "testimonials newsletter subscribers ratings" },
      { id: "themes", label: "Theme", icon: Snowflake, keywords: "christmas snow default colours holiday" },
    ],
  },
  {
    label: "People and marketing",
    items: [
      { id: "users", label: "Customers", icon: Users, keywords: "users travellers badges roles accounts" },
      { id: "creators", label: "Creators", icon: Clapperboard, keywords: "influencers programme token reels applications" },
      { id: "broadcasts", label: "Email campaigns", icon: Send, keywords: "broadcasts newsletter resend announcement" },
      { id: "analytics", label: "Analytics", icon: BarChart3, keywords: "posthog traffic visitors funnel heatmaps" },
      { id: "team", label: "Team", icon: ShieldCheck, keywords: "staff roles permissions access history owner manager activity" },
    ],
  },
];

const MENU = NAV_GROUPS.flatMap((group) => group.items);
/** Every page by itself, for searching and for titles. */
export const ALL_NAV_ITEMS: Page[] = MENU.flatMap((item) => item.pages?.map((page) => ({ ...page, keywords: `${item.label} ${page.keywords}` })) ?? [item]);
const holds = (item: NavItem, section: AdminSectionId) => item.id === section || Boolean(item.pages?.some((page) => page.id === section));
export const isDocumentPage = (section: AdminSectionId) => MENU.some((item) => item.pages && holds(item, section));

/** The tabs of the open page, such as quotations and vouchers for hotels. Shows nothing for a page that has none. */
export function PageTabs() {
  const section = adminSectionFromPathname(usePathname());
  const item = MENU.find((one) => holds(one, section));
  if (!item?.pages || item.pages.length < 2) return null;
  return (
    <nav aria-label={item.label} className="flex max-w-full gap-1.5 overflow-x-auto [scrollbar-width:none]">
      {item.pages.map(({ id, tab }) => <Link key={id} href={adminSectionHref(id)} aria-current={section === id ? "page" : undefined} className={cn("cb-btn shrink-0", section === id && "cb-btn-ink")}>{tab}</Link>)}
    </nav>
  );
}

/** The one admin menu: the side menu on computers and the menu panel on phones. */
export function DeskNav({ section, can, counts = {}, compact = false, onPick }: {
  section: AdminSectionId;
  /** Pages this person can't use are left out. */
  can: readonly Permission[];
  /** Items waiting for the team, shown beside the page name. */
  counts?: Partial<Record<AdminSectionId, number>>;
  /** Icons only; names move to tooltips. */
  compact?: boolean;
  onPick?: () => void;
}) {
  const list = useRef<HTMLElement>(null);
  // The menu is longer than most screens, so the page someone is on is brought into view.
  useEffect(() => { list.current?.querySelector('[aria-current="page"]')?.scrollIntoView({ block: "nearest" }); }, [section]);
  return (
    <nav ref={list} aria-label="Admin pages" className={cn("grid", compact ? "gap-3" : "gap-5")}>
      {NAV_GROUPS.map((group) => ({ ...group, items: group.items.filter((item) => canOpen(can, item.id)) })).filter((group) => group.items.length).map((group) => (
        <div key={group.label}>
          {compact ? <span className="sr-only">{group.label}</span> : <p className="mb-1.5 px-[11px] text-[13px] font-semibold text-[var(--cb-faint)]">{group.label}</p>}
          <ul className={cn("grid gap-0.5", compact && "border-t border-[var(--cb-line)] pt-3")}>
            {group.items.map((item) => {
              const { id, label, icon: Icon } = item;
              const waiting = counts[id] ?? 0;
              return (
                <li key={id}>
                  <Link
                    href={adminSectionHref(id)}
                    onClick={onPick}
                    aria-current={holds(item, section) ? "page" : undefined}
                    aria-label={waiting ? `${label}, ${waiting} waiting` : compact ? label : undefined}
                    title={compact ? label : undefined}
                    className={cn("cb-nav-link relative", compact && "justify-center px-0")}
                  >
                    <Icon className="size-[18px] shrink-0" />
                    {!compact && <span className="min-w-0 flex-1 truncate">{label}</span>}
                    {waiting > 0 && (
                      <span className={cn("grid h-5 min-w-5 place-items-center rounded-full bg-[var(--cb-down)] px-1.5 text-xs font-bold text-white tabular-nums dark:text-[#1a1a1a]", compact && "absolute -top-1 -right-0.5")}>
                        {waiting > 99 ? "99+" : waiting}
                      </span>
                    )}
                  </Link>
                </li>
              );
            })}
          </ul>
        </div>
      ))}
    </nav>
  );
}
