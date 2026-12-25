"use client";
import { Skeleton } from "@/components/ui/skeleton";
import { LoadingRegion } from "@/components/ui/loading-skeletons";

import Image from "@/components/ui/loading-image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import {
  ArrowRight, Award, BadgeCheck, CalendarCheck2, CheckCircle2, Heart, History,
  LayoutDashboard, Loader2, LogOut, Mail, MapPin, Pencil, Settings, ShieldCheck, Ticket, X,
} from "lucide-react";
import { toast } from "sonner";
import { authClient, signOut, useSession } from "@/lib/auth/client";
import { AvatarPicker, UserAvatar } from "@/components/profile/avatar-picker";
import { useSaved } from "@/components/saved/saved-provider";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { IndiaPhoneInput } from "@/components/ui/india-phone-input";
import { Sheet, SheetContent, SheetTitle } from "@/components/ui/sheet";
import {
  formatIndianPhoneDisplay, INDIA_PHONE_ERROR, isAdminEmail, isValidIndianMobile, toCanonicalIndianPhone,
} from "@/lib/phone";
import { postTravel, travelApi } from "@/lib/travel/client";
import { indiaDate, type TravelRequest, type UserAchievement, type UserProfileInfo } from "@/lib/travel/types";
import { cn } from "@/lib/utils";

type AccountPayload = {
  /** Someone who can open the admin. */
  team?: boolean;
  requests: TravelRequest[];
  profile: UserProfileInfo;
  achievements: UserAchievement[];
};

export function AccountDrawer({
  open,
  onOpenChange,
}: {
  open: boolean;
  onOpenChange: (next: boolean) => void;
}) {
  const { data: session, refetch } = useSession();
  const { saved } = useSaved();
  const router = useRouter();
  const user = session?.user;

  const [mode, setMode] = useState<"overview" | "edit">("overview");
  const [account, setAccount] = useState<AccountPayload | null>(null);
  const [loadedForUser, setLoadedForUser] = useState<string | null>(null);

  // Inline edit fields (Screenshot 2 design)
  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [phone, setPhone] = useState("");
  const [city, setCity] = useState("");
  const [avatarUrl, setAvatarUrl] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<{ name?: string; phone?: string; city?: string }>({});
  const [saving, setSaving] = useState(false);

  const loadingAccount = Boolean(open && user && loadedForUser !== user.id);

  useEffect(() => {
    if (!open || !user) return;
    let active = true;
    travelApi<AccountPayload>("account")
      .then((res) => {
        if (!active) return;
        setAccount(res);
        setLoadedForUser(user.id);
        setPhone(res.profile?.phone || "");
        setCity(res.profile?.city || "");
        const parts = (user.name || "").trim().split(/\s+/).filter(Boolean);
        setFirstName(parts[0] || "");
        setLastName(parts.slice(1).join(" "));
        setAvatarUrl(user.image ?? null);
        setFieldErrors({});
      })
      .catch(() => {
        if (active) setLoadedForUser(user.id);
      });
    return () => {
      active = false;
    };
  }, [open, user]);

  if (!user) return null;

  const isAdmin = isAdminEmail(user.email) || (loadedForUser === user.id && Boolean(account?.team));
  const today = indiaDate();
  const items = account?.requests ?? [];
  const bookings = items.filter((i): i is Extract<TravelRequest, { kind: "booking" }> => i.kind === "booking");
  const activeTours = bookings.filter(
    (b) => !["completed", "cancelled"].includes(b.row.status) && (!b.row.startDate || b.row.startDate >= today || b.row.status === "confirmed" || b.row.status === "paid"),
  );
  const pastTours = bookings.filter(
    (b) => b.row.status === "completed" || b.row.status === "cancelled" || (b.row.startDate < today && b.row.status !== "confirmed" && b.row.status !== "paid"),
  );
  const badgeCount = account?.achievements?.length ?? 0;

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    const nextErrors: { name?: string; phone?: string; city?: string } = {};
    const fullName = `${firstName.trim()} ${lastName.trim()}`.trim();
    if (fullName.length < 2) nextErrors.name = "Please enter your name (at least 2 characters).";
    if (phone && !isValidIndianMobile(phone)) nextErrors.phone = INDIA_PHONE_ERROR;
    if (city.trim() && city.trim().length < 2) nextErrors.city = "Enter a valid city name.";

    if (Object.keys(nextErrors).length) {
      setFieldErrors(nextErrors);
      return;
    }

    setSaving(true);
    setFieldErrors({});
    try {
      const canonicalPhone = phone ? toCanonicalIndianPhone(phone) : "";
      const tasks: Promise<unknown>[] = [
        postTravel("profile", { phone: canonicalPhone, city: city.trim() }),
      ];
      if (fullName !== (user?.name || "").trim() || avatarUrl !== (user?.image ?? null)) {
        tasks.push(
          authClient.updateUser({
            name: fullName,
            ...(avatarUrl !== (user?.image ?? null) ? { image: avatarUrl || undefined } : {}),
          }),
        );
      }
      await Promise.all(tasks);
      setAccount((prev) =>
        prev ? { ...prev, profile: { phone: canonicalPhone, city: city.trim() } } : prev,
      );
      await refetch?.();
      toast.success("Profile updated");
      setMode("overview");
    } catch (cause) {
      toast.error(cause instanceof Error ? cause.message : "Could not save profile changes.");
    } finally {
      setSaving(false);
    }
  }

  async function handleSignOut() {
    onOpenChange(false);
    await signOut();
    router.refresh();
    router.push("/");
  }

  function go(href: string) {
    onOpenChange(false);
    router.push(href);
  }

  return (
    <Sheet open={open} onOpenChange={(next) => { if (!next) setMode("overview"); onOpenChange(next); }}>
      <SheetContent
        side="right"
        showCloseButton={false}
        className="flex h-full w-full max-w-[420px] flex-col gap-0 overflow-hidden border-l bg-background p-0 shadow-2xl"
      >
        <SheetTitle className="sr-only">Account drawer</SheetTitle>

        {/* Scrollable body */}
        <div className="flex-1 overflow-y-auto">
          {/* Top scenic banner + overlapping avatar (Screenshot 2 inspired) */}
          <div className="relative h-28 w-full overflow-hidden bg-gradient-to-tr from-[#1e4be6] via-[#5c7cfa] to-[#ffdb65]">
            <Image
              src="/media/maldives.webp"
              alt=""
              fill
              sizes="420px"
              className="object-cover opacity-55 mix-blend-overlay"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-black/35 via-transparent to-black/15" />
            <button
              type="button"
              onClick={() => onOpenChange(false)}
              aria-label="Close account drawer"
              className="absolute top-3 right-3 grid size-8 place-items-center rounded-full bg-black/30 text-white backdrop-blur-sm transition hover:bg-black/50"
            >
              <X className="size-4" />
            </button>
          </div>

          <div className="px-6 pb-6">
            {/* Avatar + quick icon actions row */}
            <div className="-mt-10 flex items-end justify-between gap-3">
              <div className="relative">
                <UserAvatar
                  src={avatarUrl ?? user.image}
                  name={user.name || user.email}
                  className="size-20 rounded-full border-4 border-background bg-primary text-primary-foreground shadow-md"
                  textClassName="text-2xl"
                />
                <span
                  title="Verified account"
                  className="absolute right-0.5 bottom-0.5 grid size-6 place-items-center rounded-full border-2 border-background bg-[#1e4be6] text-white"
                >
                  <BadgeCheck className="size-3.5" />
                </span>
              </div>

              <div className="flex items-center gap-1.5 pb-1">
                <button
                  type="button"
                  onClick={() => setMode(mode === "edit" ? "overview" : "edit")}
                  title={mode === "edit" ? "Back to overview" : "Edit profile settings"}
                  aria-label={mode === "edit" ? "Back to overview" : "Edit profile settings"}
                  className={cn(
                    "grid size-9 place-items-center rounded-xl border transition",
                    mode === "edit"
                      ? "border-primary bg-primary text-primary-foreground"
                      : "border-border bg-card text-muted-foreground hover:border-primary/40 hover:text-foreground",
                  )}
                >
                  {mode === "edit" ? <X className="size-4" /> : <Pencil className="size-4" />}
                </button>
                <button
                  type="button"
                  onClick={() => go("/profile?tab=account")}
                  title="Full account settings"
                  aria-label="Full account settings"
                  className="grid size-9 place-items-center rounded-xl border border-border bg-card text-muted-foreground transition hover:border-primary/40 hover:text-foreground"
                >
                  <Settings className="size-4" />
                </button>
                <button
                  type="button"
                  onClick={handleSignOut}
                  title="Sign out"
                  aria-label="Sign out"
                  className="grid size-9 place-items-center rounded-xl border border-border bg-card text-muted-foreground transition hover:border-destructive/40 hover:text-destructive"
                >
                  <LogOut className="size-4" />
                </button>
              </div>
            </div>

            {/* Name + email + admin badge */}
            <div className="mt-3">
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="font-display text-xl font-extrabold tracking-tight text-foreground">
                  {user.name || user.email?.split("@")[0] || "Traveller"}
                </h2>
                {isAdmin && (
                  <span className="inline-flex items-center gap-1 rounded-full bg-primary/10 px-2.5 py-0.5 font-mono text-[0.62rem] font-extrabold tracking-wider text-brand uppercase">
                    <ShieldCheck className="size-3" /> Admin
                  </span>
                )}
              </div>
              <p className="mt-0.5 truncate text-xs text-muted-foreground">{user.email}</p>
              {account?.profile?.phone && mode === "overview" && (
                <p className="mt-1 font-mono text-[0.72rem] text-muted-foreground">
                  {formatIndianPhoneDisplay(account.profile.phone)}
                  {account.profile.city ? ` · ${account.profile.city}` : ""}
                </p>
              )}
            </div>

            {/* 4-column stat strip (Active / Past / Saved / Badges) */}
            <div className="mt-4 grid grid-cols-4 gap-2 border-y border-dashed py-3.5">
              {[
                { label: "Active", value: loadingAccount ? "…" : String(activeTours.length), href: "/profile?tab=active" },
                { label: "Past", value: loadingAccount ? "…" : String(pastTours.length), href: "/profile?tab=past" },
                { label: "Saved", value: String(saved.length), href: "/profile?tab=saved" },
                { label: "Badges", value: loadingAccount ? "…" : String(badgeCount), href: "/profile?tab=achievements" },
              ].map((stat) => (
                <button
                  key={stat.label}
                  type="button"
                  onClick={() => go(stat.href)}
                  className="rounded-xl px-1 py-1 text-left transition hover:bg-secondary/70"
                >
                  <span className="block text-[0.68rem] font-medium text-muted-foreground">{stat.label}</span>
                  <div className="mt-0.5 block font-display text-lg font-extrabold text-foreground tabular-nums">
                    {stat.value === "…" ? <LoadingRegion label={`Loading ${stat.label.toLowerCase()}…`}><Skeleton className="h-6 w-8" /></LoadingRegion> : stat.value}
                  </div>
                </button>
              ))}
            </div>

            {mode === "overview" ? (
              <div className="mt-5 space-y-3">
                {/* Admin Desk quick card (for the team) */}
                {isAdmin && (
                  <button
                    type="button"
                    onClick={() => go("/admin/website")}
                    className="flex w-full items-center justify-between gap-3 rounded-2xl border border-primary/30 bg-primary/8 px-4 py-3.5 text-left transition hover:border-primary hover:bg-primary/12"
                  >
                    <span className="flex items-center gap-3">
                      <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-primary text-primary-foreground">
                        <LayoutDashboard className="size-5" />
                      </span>
                      <span>
                        <span className="block text-sm font-bold text-foreground">Travel Desk Admin</span>
                        <span className="block text-xs text-muted-foreground">Bookings, Users, Events &amp; Floating Banner</span>
                      </span>
                    </span>
                    <ArrowRight className="size-4 shrink-0 text-brand" />
                  </button>
                )}

                {/* Active Tours shortcut */}
                <button
                  type="button"
                  onClick={() => go("/profile?tab=active")}
                  className="flex w-full items-center justify-between gap-3 rounded-2xl border bg-card px-4 py-3.5 text-left transition hover:border-primary/40"
                >
                  <span className="flex min-w-0 items-center gap-3">
                    <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-emerald-500/12 text-emerald-700 dark:text-emerald-400">
                      <CalendarCheck2 className="size-5" />
                    </span>
                    <span className="min-w-0">
                      <span className="block text-sm font-bold text-foreground">Active Tours ({activeTours.length})</span>
                      <span className="block truncate text-xs text-muted-foreground">
                        {activeTours[0]
                          ? `${activeTours[0].row.packageTitle} · ${activeTours[0].row.startDate}`
                          : "View blocked seats, itineraries & vouchers"}
                      </span>
                    </span>
                  </span>
                  <ArrowRight className="size-4 shrink-0 text-muted-foreground" />
                </button>

                {/* Past Tours shortcut */}
                <button
                  type="button"
                  onClick={() => go("/profile?tab=past")}
                  className="flex w-full items-center justify-between gap-3 rounded-2xl border bg-card px-4 py-3.5 text-left transition hover:border-primary/40"
                >
                  <span className="flex min-w-0 items-center gap-3">
                    <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-secondary text-secondary-foreground">
                      <History className="size-5" />
                    </span>
                    <span className="min-w-0">
                      <span className="block text-sm font-bold text-foreground">Past Tours ({pastTours.length})</span>
                      <span className="block truncate text-xs text-muted-foreground">
                        Completed holidays, receipts &amp; trip reviews
                      </span>
                    </span>
                  </span>
                  <ArrowRight className="size-4 shrink-0 text-muted-foreground" />
                </button>

                {/* Saved & Badges compact row */}
                <div className="grid grid-cols-2 gap-2.5">
                  <button
                    type="button"
                    onClick={() => go("/profile?tab=saved")}
                    className="flex items-center gap-2.5 rounded-2xl border bg-card px-3.5 py-3 text-left transition hover:border-primary/40"
                  >
                    <Heart className="size-4 shrink-0 text-rose-500" />
                    <span className="min-w-0">
                      <span className="block text-xs font-bold">Saved ({saved.length})</span>
                      <span className="block truncate text-[0.68rem] text-muted-foreground">Shortlist</span>
                    </span>
                  </button>
                  <button
                    type="button"
                    onClick={() => go("/profile?tab=achievements")}
                    className="flex items-center gap-2.5 rounded-2xl border bg-card px-3.5 py-3 text-left transition hover:border-primary/40"
                  >
                    <Award className="size-4 shrink-0 text-amber-500" />
                    <span className="min-w-0">
                      <span className="block text-xs font-bold">Badges ({badgeCount})</span>
                      <span className="block truncate text-[0.68rem] text-muted-foreground">Milestones</span>
                    </span>
                  </button>
                </div>

                {/* Quick phone prompt if missing */}
                {!loadingAccount && !account?.profile?.phone && (
                  <div className="rounded-2xl border border-amber-500/30 bg-amber-500/8 p-3.5">
                    <p className="text-xs font-bold text-foreground">Add your +91 WhatsApp number</p>
                    <p className="mt-0.5 text-[0.72rem] text-muted-foreground">
                      Speeds up booking confirmations and instant itinerary updates.
                    </p>
                    <button
                      type="button"
                      onClick={() => setMode("edit")}
                      className="mt-2 inline-flex items-center gap-1 text-xs font-bold text-brand hover:underline"
                    >
                      Add now <ArrowRight className="size-3" />
                    </button>
                  </div>
                )}

                <div className="grid grid-cols-2 gap-2.5 pt-2">
                  <Button variant="outline" className="h-10 rounded-xl" onClick={() => setMode("edit")}>
                    <Pencil className="size-3.5" /> Edit profile
                  </Button>
                  <Button className="h-10 rounded-xl" onClick={() => go("/profile")}>
                    <Ticket className="size-3.5" /> Full Profile
                  </Button>
                </div>
              </div>
            ) : (
              /* Inline Edit Profile form matching Screenshot 2 */
              <form id="account-drawer-edit-form" onSubmit={handleSave} noValidate className="mt-5 space-y-4">
                <div>
                  <label className="mb-1.5 block text-xs font-bold text-foreground">Name *</label>
                  <div className="grid grid-cols-2 gap-2.5">
                    <Input
                      value={firstName}
                      onChange={(e) => setFirstName(e.target.value)}
                      placeholder="First name"
                      aria-label="First name"
                      aria-invalid={Boolean(fieldErrors.name)}
                      className="h-10 rounded-xl"
                    />
                    <Input
                      value={lastName}
                      onChange={(e) => setLastName(e.target.value)}
                      placeholder="Last name"
                      aria-label="Last name"
                      className="h-10 rounded-xl"
                    />
                  </div>
                  {fieldErrors.name && (
                    <p role="alert" className="mt-1 text-xs font-medium text-destructive">{fieldErrors.name}</p>
                  )}
                </div>

                <div>
                  <label className="mb-1.5 block text-xs font-bold text-foreground">Email *</label>
                  <div className="flex h-10 items-center gap-2 rounded-xl border bg-muted/50 px-3 text-sm text-muted-foreground">
                    <Mail className="size-4 shrink-0" />
                    <span className="truncate">{user.email}</span>
                  </div>
                  <p className="mt-1.5 inline-flex items-center gap-1 text-xs font-semibold text-brand">
                    <CheckCircle2 className="size-3.5" /> Verified account
                  </p>
                </div>

                <div>
                  <label htmlFor="drawer-phone" className="mb-1.5 block text-xs font-bold text-foreground">
                    WhatsApp / Mobile Number
                  </label>
                  <IndiaPhoneInput
                    id="drawer-phone"
                    value={phone}
                    onChange={setPhone}
                    error={fieldErrors.phone}
                    hint="10-digit Indian mobile number (+91 added automatically)"
                  />
                </div>

                <div>
                  <label htmlFor="drawer-city" className="mb-1.5 block text-xs font-bold text-foreground">
                    Departure City
                  </label>
                  <div className="relative">
                    <MapPin className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
                    <Input
                      id="drawer-city"
                      value={city}
                      onChange={(e) => setCity(e.target.value)}
                      placeholder="Puducherry, Chennai, Bengaluru…"
                      className="h-10 rounded-xl pl-9"
                    />
                  </div>
                  {fieldErrors.city && (
                    <p role="alert" className="mt-1 text-xs font-medium text-destructive">{fieldErrors.city}</p>
                  )}
                </div>

                <div className="border-t pt-3">
                  <p className="mb-2 text-xs font-bold text-foreground">Avatar</p>
                  <AvatarPicker
                    value={avatarUrl ?? ""}
                    name={user.name || user.email || "Traveller"}
                    onChange={(next) => setAvatarUrl(next)}
                  />
                </div>
              </form>
            )}
          </div>
        </div>

        {/* Sticky footer */}
        {mode === "edit" ? (
          <div className="flex items-center justify-end gap-2.5 border-t bg-card px-6 py-4">
            <Button type="button" variant="outline" className="h-10 rounded-xl px-5" onClick={() => setMode("overview")} disabled={saving}>
              Cancel
            </Button>
            <Button type="submit" form="account-drawer-edit-form" className="h-10 rounded-xl px-6" disabled={saving}>
              {saving ? <><Loader2 className="size-4 animate-spin" /> Saving…</> : "Save"}
            </Button>
          </div>
        ) : (
          <div className="flex items-center justify-between border-t bg-card/70 px-6 py-3.5 text-xs text-muted-foreground">
            <span>Through Vacations</span>
            <Link href="/upcoming" onClick={() => onOpenChange(false)} className="font-bold text-brand hover:underline">
              Explore upcoming trips
            </Link>
          </div>
        )}
      </SheetContent>
    </Sheet>
  );
}
