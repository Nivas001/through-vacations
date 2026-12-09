"use client";
import { ListSkeleton } from "@/components/ui/loading-skeletons";

import { useMemo, useState } from "react";
import {
  ArrowUpDown, Award, ChevronLeft, ChevronRight, Copy, Download, MessageCircle,
  MoreHorizontal, RefreshCw, Search, ShieldCheck, Sparkles, User, X,
} from "lucide-react";
import { toast } from "sonner";
import { UserAvatar } from "@/components/profile/avatar-picker";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import {
  DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { formatIndianPhoneDisplay, isAdminEmail, toWhatsAppDigits } from "@/lib/phone";
import { formatINR } from "@/lib/site";
import { ACHIEVEMENT_CATALOG } from "@/lib/travel/achievements";
import { postTravel } from "@/lib/travel/client";
import { downloadCsv } from "@/lib/travel/csv-export";
import { indiaDate, type CustomerSummary } from "@/lib/travel/types";
import { cn } from "@/lib/utils";
import { Equaliser, KpiTile, MiniRing } from "./corbel/charts";
import { Delta, Land, RiseTitle, Segmented } from "./corbel/primitives";
import { useTravelFeed } from "./use-travel-feed";

type RoleFilter = "all" | "admin" | "traveler";
type ActivityFilter = "all" | "booked" | "completed" | "badged";
type SortKey = "createdAt" | "name" | "bookingsCount" | "totalPaid";

/**
 * Users & Travellers Data Table modeled after satnaing/shadcn-admin (/users):
 * toolbar search, faceted role/activity filters, sortable columns, row selection,
 * action menus, pagination, CSV export, and slide-over Badge Manager sheet.
 */
export function CustomersDesk() {
  const { data, setData, error, refresh } = useTravelFeed<{ customers: CustomerSummary[] }>("customers");
  const [query, setQuery] = useState("");
  const [roleFilter, setRoleFilter] = useState<RoleFilter>("all");
  const [activityFilter, setActivityFilter] = useState<ActivityFilter>("all");
  const [sortKey, setSortKey] = useState<SortKey>("createdAt");
  const [sortDir, setSortDir] = useState<"asc" | "desc">("desc");
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [selected, setSelected] = useState<CustomerSummary | null>(null);
  const [busySlug, setBusySlug] = useState<string | null>(null);

  const rawCustomers = useMemo(() => data?.customers ?? [], [data?.customers]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return rawCustomers
      .filter((c) => {
        const admin = isAdminEmail(c.email);
        if (roleFilter === "admin" && !admin) return false;
        if (roleFilter === "traveler" && admin) return false;
        if (activityFilter === "booked" && c.bookingsCount === 0) return false;
        if (activityFilter === "completed" && c.completedCount === 0) return false;
        if (activityFilter === "badged" && c.achievements.length === 0) return false;
        if (!q) return true;
        return `${c.name} ${c.email} ${c.phone} ${c.city}`.toLowerCase().includes(q);
      })
      .sort((a, b) => {
        const dir = sortDir === "asc" ? 1 : -1;
        if (sortKey === "name") return a.name.localeCompare(b.name) * dir;
        if (sortKey === "bookingsCount") return (a.bookingsCount - b.bookingsCount) * dir;
        if (sortKey === "totalPaid") return (a.totalPaid - b.totalPaid) * dir;
        return (a.createdAt - b.createdAt) * dir;
      });
  }, [rawCustomers, query, roleFilter, activityFilter, sortKey, sortDir]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize));
  const safePage = Math.min(page, totalPages);
  const paginated = filtered.slice((safePage - 1) * pageSize, safePage * pageSize);

  const isFiltered = Boolean(query.trim() || roleFilter !== "all" || activityFilter !== "all");
  const allVisibleSelected = paginated.length > 0 && paginated.every((c) => selectedIds.includes(c.id));

  function toggleSort(key: SortKey) {
    if (sortKey === key) setSortDir((d) => (d === "asc" ? "desc" : "asc"));
    else {
      setSortKey(key);
      setSortDir(key === "name" ? "asc" : "desc");
    }
  }

  function toggleSelectAll(checked: boolean) {
    if (checked) {
      setSelectedIds((prev) => Array.from(new Set([...prev, ...paginated.map((c) => c.id)])));
    } else {
      const visibleSet = new Set(paginated.map((c) => c.id));
      setSelectedIds((prev) => prev.filter((id) => !visibleSet.has(id)));
    }
  }

  function toggleRow(id: string, checked: boolean) {
    setSelectedIds((prev) => (checked ? [...prev, id] : prev.filter((x) => x !== id)));
  }

  async function toggleAward(customer: CustomerSummary, slug: string) {
    const has = customer.achievements.includes(slug);
    setBusySlug(slug);
    try {
      const res = await postTravel<{ ok: boolean; achievements: { slug: string }[] }>("achievements", {
        action: has ? "revoke" : "grant",
        targetUserId: customer.id,
        slug,
      });
      const nextSlugs = res.achievements.map((a) => a.slug);
      setData((prev) =>
        prev && {
          customers: prev.customers.map((c) => (c.id === customer.id ? { ...c, achievements: nextSlugs } : c)),
        },
      );
      setSelected((cur) => (cur && cur.id === customer.id ? { ...cur, achievements: nextSlugs } : cur));
      toast.success(has ? "Achievement revoked" : "Achievement awarded!");
    } catch (cause) {
      toast.error(cause instanceof Error ? cause.message : "Could not update achievement.");
    } finally {
      setBusySlug(null);
    }
  }

  function exportCsv() {
    const rows = selectedIds.length ? filtered.filter((c) => selectedIds.includes(c.id)) : filtered;
    downloadCsv(
      `through-vacations-users-${indiaDate()}.csv`,
      ["Name", "Email", "Phone", "City", "Role", "Bookings", "Completed", "Total Paid (INR)", "Badges Unlocked", "Joined"],
      rows.map((c) => [
        c.name,
        c.email,
        c.phone,
        c.city,
        isAdminEmail(c.email) ? "Admin" : "Traveler",
        c.bookingsCount,
        c.completedCount,
        c.totalPaid,
        c.achievements.length,
        new Date(c.createdAt).toISOString().slice(0, 10),
      ]),
    );
    toast.success(`Exported ${rows.length} user(s) to CSV`);
  }

  const bookedUsersCount = useMemo(() => rawCustomers.filter((c) => c.bookingsCount > 0).length, [rawCustomers]);
  const badgedUsersCount = useMemo(() => rawCustomers.filter((c) => c.achievements.length > 0).length, [rawCustomers]);
  const bookedPct = rawCustomers.length > 0 ? Math.round((bookedUsersCount / rawCustomers.length) * 100) : 0;

  return (
    <section className="space-y-6">
      <RiseTitle
        title="Users & Travellers"
        subtitle="Manage registered travellers, admin accounts, bookings, and milestone badges."
        actions={
          <>
            <button type="button" disabled={!filtered.length} onClick={exportCsv} className="cb-btn cb-btn-sm disabled:opacity-50">
              <Download className="size-3.5" />
              Export CSV {selectedIds.length > 0 ? `(${selectedIds.length})` : `(${filtered.length})`}
            </button>
            <button type="button" onClick={refresh} className="cb-btn cb-btn-sm">
              <RefreshCw className="size-3.5" /> Refresh
            </button>
          </>
        }
      />

      {/* Corbel KPI Summary Strip */}
      <div className="grid gap-4 sm:grid-cols-3">
        <Land delay={0.04}>
          <KpiTile
            tone="sky"
            label="Total Registered"
            value={rawCustomers.length}
            badge={<Delta tone="up">Synced</Delta>}
            sub="Google & Email accounts"
            visual={<Equaliser />}
          />
        </Land>
        <Land delay={0.09}>
          <KpiTile
            tone="mint"
            label="Booked Travellers"
            value={bookedUsersCount}
            badge={<Delta tone="up">{bookedPct}%</Delta>}
            sub="Users with 1+ bookings"
            visual={<MiniRing percent={bookedPct} />}
          />
        </Land>
        <Land delay={0.14}>
          <KpiTile
            tone="lemon"
            label="Milestone Badged"
            value={badgedUsersCount}
            badge={<Delta tone="neutral">Rewards</Delta>}
            sub="Earned Through Vacations badges"
          />
        </Land>
      </div>

      {/* Corbel Toolbar */}
      <Land delay={0.18} className="flex flex-wrap items-center justify-between gap-2.5">
        <div className="flex flex-1 flex-wrap items-center gap-2">
          <div className="relative w-full sm:w-64">
            <Search className="pointer-events-none absolute top-1/2 left-3.5 size-3.5 -translate-y-1/2 text-[var(--cb-muted)]" />
            <input
              className="h-9 w-full rounded-full border border-[var(--cb-line-2)] bg-[var(--cb-glass-2)] pl-9 pr-3 text-xs outline-none focus:border-[var(--cb-text)]"
              placeholder="Filter users by name, email, phone…"
              value={query}
              onChange={(e) => { setQuery(e.target.value); setPage(1); }}
            />
          </div>

          <Segmented
            layoutId="cb-users-role"
            value={roleFilter}
            onChange={(r) => { setRoleFilter(r); setPage(1); }}
            items={[
              { id: "all", label: "All" },
              { id: "admin", label: "Admin" },
              { id: "traveler", label: "Traveler" },
            ]}
          />

          <Segmented
            layoutId="cb-users-activity"
            value={activityFilter}
            onChange={(a) => { setActivityFilter(a); setPage(1); }}
            items={[
              { id: "all", label: "All activity" },
              { id: "booked", label: "Booked" },
              { id: "completed", label: "Completed" },
              { id: "badged", label: "Badged" },
            ]}
          />

          {isFiltered && (
            <button
              type="button"
              className="cb-btn cb-btn-sm"
              onClick={() => {
                setQuery("");
                setRoleFilter("all");
                setActivityFilter("all");
                setPage(1);
              }}
            >
              Reset <X className="size-3.5" />
            </button>
          )}
        </div>
      </Land>

      {error && <p role="alert" className="rounded-2xl bg-[var(--cb-down-soft)] px-4 py-3 text-sm text-[var(--cb-down)]">{error}</p>}

      {/* Corbel Glass Data Table */}
      <Land delay={0.22}>
      <div className="cb-pane overflow-hidden">
        <div className="overflow-x-auto">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="w-10">
                  <Checkbox
                    checked={allVisibleSelected}
                    onCheckedChange={(v) => toggleSelectAll(Boolean(v))}
                    aria-label="Select all visible users"
                  />
                </TableHead>
                <TableHead>
                  <button type="button" onClick={() => toggleSort("name")} className="inline-flex items-center gap-1 font-semibold hover:text-foreground">
                    User <ArrowUpDown className="size-3.5" />
                  </button>
                </TableHead>
                <TableHead>Phone (+91)</TableHead>
                <TableHead>City</TableHead>
                <TableHead>Role</TableHead>
                <TableHead>
                  <button type="button" onClick={() => toggleSort("bookingsCount")} className="inline-flex items-center gap-1 font-semibold hover:text-foreground">
                    Bookings <ArrowUpDown className="size-3.5" />
                  </button>
                </TableHead>
                <TableHead>
                  <button type="button" onClick={() => toggleSort("totalPaid")} className="inline-flex items-center gap-1 font-semibold hover:text-foreground">
                    Paid <ArrowUpDown className="size-3.5" />
                  </button>
                </TableHead>
                <TableHead>Badges</TableHead>
                <TableHead>
                  <button type="button" onClick={() => toggleSort("createdAt")} className="inline-flex items-center gap-1 font-semibold hover:text-foreground">
                    Joined <ArrowUpDown className="size-3.5" />
                  </button>
                </TableHead>
                <TableHead className="w-12 text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {!data && !error && (
                <TableRow>
                  <TableCell colSpan={10} className="h-24 text-center text-sm text-muted-foreground">
                    <ListSkeleton label="Loading registered users…" />
                  </TableCell>
                </TableRow>
              )}
              {data && paginated.length === 0 && (
                <TableRow>
                  <TableCell colSpan={10} className="h-24 text-center text-sm text-muted-foreground">
                    No matching users found.
                  </TableCell>
                </TableRow>
              )}
              {paginated.map((c) => {
                const admin = isAdminEmail(c.email);
                const waDigits = c.phone ? toWhatsAppDigits(c.phone) : "";
                const waHref = waDigits
                  ? `https://wa.me/${waDigits}?text=${encodeURIComponent(`Hi ${c.name}, greetings from Through Vacations!`)}`
                  : null;
                const isSelected = selectedIds.includes(c.id);

                return (
                  <TableRow key={c.id} data-state={isSelected ? "selected" : undefined}>
                    <TableCell>
                      <Checkbox
                        checked={isSelected}
                        onCheckedChange={(v) => toggleRow(c.id, Boolean(v))}
                        aria-label={`Select ${c.name}`}
                      />
                    </TableCell>
                    <TableCell>
                      <div className="flex items-center gap-2.5">
                        <UserAvatar name={c.name || c.email} className="size-8 rounded-full bg-secondary text-secondary-foreground" textClassName="text-xs" />
                        <div className="min-w-0">
                          <p className="truncate text-sm font-semibold text-foreground">{c.name}</p>
                          <p className="truncate text-xs text-muted-foreground">{c.email}</p>
                        </div>
                      </div>
                    </TableCell>
                    <TableCell className="font-mono text-xs whitespace-nowrap tabular-nums">
                      {c.phone ? formatIndianPhoneDisplay(c.phone) : <span className="text-muted-foreground">—</span>}
                    </TableCell>
                    <TableCell className="text-xs text-muted-foreground">
                      {c.city || "—"}
                    </TableCell>
                    <TableCell>
                      {admin ? (
                        <Badge className="gap-1 bg-primary/15 text-brand hover:bg-primary/20">
                          <ShieldCheck className="size-3" /> Admin
                        </Badge>
                      ) : (
                        <Badge variant="outline" className="gap-1 font-medium text-muted-foreground">
                          <User className="size-3" /> Traveler
                        </Badge>
                      )}
                    </TableCell>
                    <TableCell className="text-xs tabular-nums">
                      <span className="font-semibold text-foreground">{c.bookingsCount}</span>
                      {c.completedCount > 0 && (
                        <span className="ml-1 text-emerald-600 dark:text-emerald-400">({c.completedCount} done)</span>
                      )}
                    </TableCell>
                    <TableCell className="text-xs font-semibold tabular-nums">
                      {c.totalPaid > 0 ? formatINR(c.totalPaid) : <span className="font-normal text-muted-foreground">₹0</span>}
                    </TableCell>
                    <TableCell>
                      <button
                        type="button"
                        onClick={() => setSelected(c)}
                        className="inline-flex items-center gap-1 rounded-full bg-amber-500/12 px-2.5 py-0.5 text-xs font-semibold text-amber-700 transition hover:bg-amber-500/20 dark:text-amber-300"
                      >
                        <Award className="size-3" /> {c.achievements.length}/{ACHIEVEMENT_CATALOG.length}
                      </button>
                    </TableCell>
                    <TableCell className="text-xs whitespace-nowrap text-muted-foreground tabular-nums">
                      {new Date(c.createdAt).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" })}
                    </TableCell>
                    <TableCell className="text-right">
                      <DropdownMenu>
                        <DropdownMenuTrigger
                          aria-label={`Actions for ${c.name}`}
                          className="inline-flex size-8 items-center justify-center rounded-md text-muted-foreground hover:bg-secondary hover:text-foreground"
                        >
                          <MoreHorizontal className="size-4" />
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end" className="w-48">
                          <DropdownMenuItem onClick={() => setSelected(c)}>
                            <Sparkles className="size-4" /> Manage Badges
                          </DropdownMenuItem>
                          {waHref && (
                            <DropdownMenuItem onClick={() => window.open(waHref, "_blank", "noopener,noreferrer")}>
                              <MessageCircle className="size-4 text-emerald-600" /> WhatsApp Chat
                            </DropdownMenuItem>
                          )}
                          <DropdownMenuSeparator />
                          <DropdownMenuItem onClick={() => { navigator.clipboard?.writeText(c.email); toast.success("Email copied"); }}>
                            <Copy className="size-4" /> Copy Email
                          </DropdownMenuItem>
                          {c.phone && (
                            <DropdownMenuItem onClick={() => { navigator.clipboard?.writeText(formatIndianPhoneDisplay(c.phone)); toast.success("Phone copied"); }}>
                              <Copy className="size-4" /> Copy Phone
                            </DropdownMenuItem>
                          )}
                        </DropdownMenuContent>
                      </DropdownMenu>
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        </div>

        {/* shadcn-admin Table Pagination Footer */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-t px-4 py-3 text-xs text-muted-foreground">
          <span>
            {selectedIds.length} of {filtered.length} row(s) selected.
          </span>
          <div className="flex flex-wrap items-center gap-4">
            <label className="flex items-center gap-2">
              <span>Rows per page</span>
              <select
                value={pageSize}
                onChange={(e) => { setPageSize(Number(e.target.value)); setPage(1); }}
                className="h-8 rounded-md border bg-background px-2 text-xs font-medium text-foreground"
              >
                {[10, 20, 50].map((n) => <option key={n} value={n}>{n}</option>)}
              </select>
            </label>
            <span className="font-medium text-foreground tabular-nums">
              Page {safePage} of {totalPages}
            </span>
            <div className="flex items-center gap-1">
              <Button variant="outline" size="icon-sm" disabled={safePage <= 1} onClick={() => setPage((p) => Math.max(1, p - 1))} aria-label="Previous page">
                <ChevronLeft className="size-4" />
              </Button>
              <Button variant="outline" size="icon-sm" disabled={safePage >= totalPages} onClick={() => setPage((p) => Math.min(totalPages, p + 1))} aria-label="Next page">
                <ChevronRight className="size-4" />
              </Button>
            </div>
          </div>
        </div>
      </div>
      </Land>

      {/* Badge Manager Slide-Over Sheet */}
      <Sheet open={Boolean(selected)} onOpenChange={(open) => !open && setSelected(null)}>
        <SheetContent className="w-full overflow-y-auto sm:max-w-lg">
          {selected && (
            <div className="space-y-5 p-2">
              <SheetHeader>
                <SheetTitle className="font-display text-2xl font-extrabold">{selected.name}</SheetTitle>
                <SheetDescription>
                  {selected.email} {selected.phone ? `· ${formatIndianPhoneDisplay(selected.phone)}` : ""} · {selected.bookingsCount} booking{selected.bookingsCount === 1 ? "" : "s"}
                </SheetDescription>
              </SheetHeader>

              <p className="text-xs text-muted-foreground">
                Grant or revoke holographic milestone badges — changes appear immediately in the traveller&apos;s Profile &amp; Account Drawer.
              </p>

              <ul className="space-y-2.5">
                {ACHIEVEMENT_CATALOG.map((ach) => {
                  const unlocked = selected.achievements.includes(ach.slug);
                  const busy = busySlug === ach.slug;
                  return (
                    <li
                      key={ach.slug}
                      className={cn(
                        "flex items-center justify-between gap-3 rounded-xl border p-3.5 transition",
                        unlocked ? "border-primary/40 bg-primary/5" : "bg-card",
                      )}
                    >
                      <div className="min-w-0">
                        <p className="flex items-center gap-1.5 text-sm font-bold">
                          <Sparkles className={cn("size-3.5", unlocked ? "text-amber-500" : "text-muted-foreground")} />
                          {ach.title}
                        </p>
                        <p className="mt-0.5 text-xs text-muted-foreground">{ach.unlock}</p>
                      </div>
                      <Button
                        size="sm"
                        variant={unlocked ? "outline" : "default"}
                        disabled={busy}
                        onClick={() => toggleAward(selected, ach.slug)}
                        className="shrink-0"
                      >
                        {busy ? "…" : unlocked ? "Revoke" : "Award"}
                      </Button>
                    </li>
                  );
                })}
              </ul>
            </div>
          )}
        </SheetContent>
      </Sheet>
    </section>
  );
}
