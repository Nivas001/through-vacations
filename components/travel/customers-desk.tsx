"use client";
import { useState } from "react";
import { Award, Download, MessageCircle, Search, Sparkles } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { formatINR } from "@/lib/site";
import { ACHIEVEMENT_CATALOG } from "@/lib/travel/achievements";
import { postTravel } from "@/lib/travel/client";
import { downloadCsv } from "@/lib/travel/csv-export";
import { indiaDate, type CustomerSummary } from "@/lib/travel/types";
import { cn } from "@/lib/utils";
import { useTravelFeed } from "./use-travel-feed";

export function CustomersDesk() {
  const { data, setData, error, refresh } = useTravelFeed<{ customers: CustomerSummary[] }>("customers");
  const [query, setQuery] = useState("");
  const [selected, setSelected] = useState<CustomerSummary | null>(null);
  const [busySlug, setBusySlug] = useState<string | null>(null);

  const list = (data?.customers ?? []).filter((c) => {
    const q = query.trim().toLowerCase();
    if (!q) return true;
    return `${c.name} ${c.email} ${c.phone} ${c.city}`.toLowerCase().includes(q);
  });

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
      setData((prev) => prev && {
        customers: prev.customers.map((c) => (c.id === customer.id ? { ...c, achievements: nextSlugs } : c)),
      });
      setSelected((cur) => (cur && cur.id === customer.id ? { ...cur, achievements: nextSlugs } : cur));
      toast.success(has ? "Achievement revoked" : "Achievement awarded!");
    } catch (cause) {
      toast.error(cause instanceof Error ? cause.message : "Could not update achievement.");
    } finally {
      setBusySlug(null);
    }
  }

  return (
    <section className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="relative w-full max-w-sm">
          <Search className="absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input className="pl-9" placeholder="Search travellers by name, email, phone…" value={query} onChange={(e) => setQuery(e.target.value)} />
        </div>
        <div className="flex items-center gap-2">
          <Button
            variant="outline"
            size="sm"
            disabled={!list.length}
            onClick={() => {
              downloadCsv(
                `through-vacations-customers-${indiaDate()}.csv`,
                ["Name", "Email", "Phone", "City", "Role", "Bookings", "Completed", "Total Paid (INR)", "Badges Unlocked", "Joined"],
                list.map((c) => [c.name, c.email, c.phone, c.city, c.role, c.bookingsCount, c.completedCount, c.totalPaid, c.achievements.length, new Date(c.createdAt).toISOString().slice(0, 10)]),
              );
              toast.success(`Exported ${list.length} customer(s) to CSV`);
            }}
          >
            <Download className="size-3.5" /> Export CSV ({list.length})
          </Button>
          <Button variant="outline" size="sm" onClick={refresh}>Refresh</Button>
        </div>
      </div>

      {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
      {!data && !error && <p className="text-sm text-muted-foreground">Loading registered travellers…</p>}

      <ul className="grid gap-3 md:grid-cols-2">
        {list.map((c) => {
          const cleanPhone = c.phone.replace(/\D/g, "");
          const waHref = cleanPhone
            ? `https://wa.me/${cleanPhone.length === 10 ? `91${cleanPhone}` : cleanPhone}?text=${encodeURIComponent(`Hi ${c.name}, greeting from Through Vacations!`)}`
            : null;

          return (
            <li key={c.id} className="flex flex-col justify-between gap-3 rounded-2xl border bg-card p-5">
              <div>
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <h3 className="truncate font-display text-xl font-extrabold">{c.name}</h3>
                    <p className="truncate text-xs text-muted-foreground">{c.email}</p>
                    {(c.phone || c.city) && (
                      <p className="mt-0.5 text-xs text-muted-foreground">
                        {c.phone}{c.phone && c.city ? " · " : ""}{c.city}
                      </p>
                    )}
                  </div>
                  <span className="shrink-0 rounded-full bg-secondary px-2.5 py-0.5 text-[0.65rem] font-bold uppercase">{c.role}</span>
                </div>

                <div className="mt-3 flex flex-wrap gap-2 text-xs">
                  <span className="rounded-full bg-muted px-2.5 py-1 font-semibold">{c.bookingsCount} booking{c.bookingsCount === 1 ? "" : "s"}</span>
                  <span className="rounded-full bg-emerald-500/12 px-2.5 py-1 font-semibold text-emerald-700 dark:text-emerald-300">Paid {formatINR(c.totalPaid)}</span>
                  <span className="inline-flex items-center gap-1 rounded-full bg-sun/25 px-2.5 py-1 font-semibold">
                    <Award className="size-3.5" /> {c.achievements.length}/{ACHIEVEMENT_CATALOG.length} badges
                  </span>
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 border-t pt-3">
                <span className="text-[0.7rem] text-muted-foreground">Joined {new Date(c.createdAt).toLocaleDateString("en-IN", { dateStyle: "medium" })}</span>
                <div className="flex items-center gap-2">
                  {waHref && (
                    <a href={waHref} target="_blank" rel="noreferrer" className="inline-flex h-8 items-center gap-1 rounded-full bg-[#25D366] px-3 text-xs font-bold text-white">
                      <MessageCircle className="size-3.5" /> WhatsApp
                    </a>
                  )}
                  <Button size="sm" variant="outline" className="h-8 rounded-full text-xs" onClick={() => setSelected(c)}>
                    <Sparkles className="size-3.5" /> Badges
                  </Button>
                </div>
              </div>
            </li>
          );
        })}
      </ul>

      <Sheet open={Boolean(selected)} onOpenChange={(o) => !o && setSelected(null)}>
        <SheetContent className="w-full overflow-y-auto sm:max-w-lg">
          {selected && (
            <div className="space-y-4 px-4 pb-10">
              <SheetHeader className="px-0">
                <SheetTitle className="font-display text-2xl font-extrabold">{selected.name} — Achievements</SheetTitle>
                <SheetDescription>Click any holographic card to manually award or revoke it for {selected.email}.</SheetDescription>
              </SheetHeader>
              <ul className="grid gap-2">
                {ACHIEVEMENT_CATALOG.map((card) => {
                  const has = selected.achievements.includes(card.slug);
                  return (
                    <li key={card.slug} className={cn("flex items-center justify-between gap-3 rounded-xl border p-3", has && "border-emerald-500/40 bg-emerald-500/[0.06]")}>
                      <div className="min-w-0">
                        <p className="truncate text-sm font-bold">{card.name}</p>
                        <p className="truncate text-xs text-muted-foreground">{card.unlock}</p>
                      </div>
                      <Button
                        size="sm"
                        variant={has ? "outline" : "default"}
                        disabled={busySlug === card.slug}
                        onClick={() => toggleAward(selected, card.slug)}
                      >
                        {busySlug === card.slug ? "…" : has ? "Revoke" : "Award"}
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
