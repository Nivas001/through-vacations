"use client";
import { ProfileSkeleton, ListSkeleton } from "@/components/ui/loading-skeletons";

import Image from "@/components/ui/loading-image";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useState } from "react";
import {
  ArrowLeft, ArrowRight, ArrowUpRight, Building2, CalendarDays, CalendarPlus, Check, Clock, Copy,
  ExternalLink, FileText, Heart, LayoutDashboard, LogOut, MapPin, MessageCircle, Phone, Plane,
  Printer, Share2, ShieldCheck, Ticket, Trash2, User, Users, Wallet,
} from "lucide-react";
import { toast } from "sonner";
import { MagicBentoCard, MagicBentoGrid } from "@/components/fx/magic-bento";
import { authClient, signOut, useSession } from "@/lib/auth/client";
import { AvatarPicker, UserAvatar } from "./avatar-picker";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { IndiaPhoneInput } from "@/components/ui/india-phone-input";
import { INDIA_PHONE_ERROR, isAdminEmail, isValidIndianMobile, toCanonicalIndianPhone } from "@/lib/phone";
import { ExternalButton, LinkButton } from "@/components/brand/link-button";
import { useSaved } from "@/components/saved/saved-provider";
import { useLivePackages } from "@/lib/data/live";
import { formatINR, siteDefaults, siteUrl, tel, whatsappLink } from "@/lib/site";
import { isSafeHttpUrl } from "@/lib/url-safety";
import { downloadTripIcs } from "@/lib/travel/calendar-ics";
import { postTravel } from "@/lib/travel/client";
import {
  indiaDate, requestStatusLabels, type TravelRequest, type UserAchievement, type UserProfileInfo,
} from "@/lib/travel/types";
import { useTravelFeed } from "@/components/travel/use-travel-feed";
import { AchievementsPanel } from "@/components/achievements/achievements-panel";
import { TripReviewCard } from "./trip-review-card";
import { PartneredCreatorBadge, ProfileCreatorPanel } from "./profile-creator-panel";
import type { UserCreatorSummary } from "@/lib/creators/types";
import { cn } from "@/lib/utils";

type Tab = "active" | "past" | "saved" | "achievements" | "creator" | "account";

function tripPayment(trip: TravelRequest) {
  const paid = (trip.payments ?? []).reduce((sum, payment) => sum + payment.amount, 0);
  const total = trip.confirmedTotal ?? (trip.kind === "booking" ? trip.row.estimate : null);
  const balance = total === null ? null : Math.max(0, total - paid);
  const confirmed = trip.kind === "booking" && ["confirmed", "paid", "completed"].includes(trip.row.status);
  const paidInFull = (total !== null && total > 0 && paid >= total) || ["paid", "completed"].includes(trip.row.status);
  const paymentLabel = paidInFull ? "Paid in full" : "Advance received";
  return { paid, total, balance, confirmed, paidInFull, paymentLabel };
}

function customerStatusLabel(trip: TravelRequest, paidInFull: boolean) {
  if (trip.row.status === "paid" || (paidInFull && !["completed", "cancelled", "closed"].includes(trip.row.status))) {
    return "Paid · Ready for trip";
  }
  return requestStatusLabels[trip.row.status];
}

function paymentChatLink(reference: string, title: string, balance: number | null) {
  const amount = balance === null ? "" : ` of ${formatINR(balance)}`;
  return whatsappLink(`Hi Through Vacations! I'd like to pay the remaining balance${amount} for ${title} (Ref: ${reference}). Please share the payment details.`);
}

const longDate = (iso: string) =>
  new Date(iso.includes("T") ? iso : `${iso}T00:00:00`).toLocaleDateString("en-IN", {
    weekday: "short", day: "numeric", month: "long", year: "numeric",
  });

export function ProfileDashboard() {
  const { data: session, isPending, refetch } = useSession();
  const router = useRouter();
  const user = session?.user;

  if (isPending) {
    return <ProfileSkeleton />;
  }

  if (!user) {
    return (
      <section className="mx-auto max-w-2xl rounded-[2rem] border bg-card p-8 text-center sm:p-12">
        <span className="mx-auto grid size-14 place-items-center rounded-2xl bg-sun text-sun-foreground"><Ticket className="size-7" /></span>
        <h2 className="mt-5 font-display text-4xl font-extrabold">Your travel profile</h2>
        <p className="mx-auto mt-2 max-w-md text-muted-foreground">
          Sign in to track blocked seats on upcoming stranger trips, view your confirmed itinerary, hotels, pickup times, payment receipts, and vouchers.
        </p>
        <div className="mt-7 flex flex-wrap justify-center gap-3">
          <LinkButton href="/sign-in?redirect_url=%2Fprofile" variant="sun" size="lg" className="h-12 px-7">
            Login <ArrowRight />
          </LinkButton>
          <LinkButton href="/sign-up?redirect_url=%2Fprofile" variant="outline" size="lg" className="h-12 border-2 px-6">
            Create an account
          </LinkButton>
        </div>
      </section>
    );
  }

  const isTeam = isAdminEmail(user.email);

  async function handleSignOut() {
    await signOut();
    router.refresh();
    router.push("/");
  }

  return (
    <SignedInProfile
      user={{
        id: user.id,
        name: user.name || user.email?.split("@")[0] || "Traveller",
        email: user.email || "",
        image: user.image ?? null,
      }}
      isTeam={isTeam}
      onSessionUpdated={refetch}
      onSignOut={handleSignOut}
    />
  );
}

function SignedInProfile({
  user, isTeam, onSessionUpdated, onSignOut,
}: {
  user: { id: string; name: string; email: string; image: string | null };
  isTeam: boolean;
  onSessionUpdated: () => Promise<unknown> | void;
  onSignOut: () => void;
}) {
  const { data, error, refresh } = useTravelFeed<{
    requests: TravelRequest[];
    hasMore: boolean;
    profile: UserProfileInfo;
    achievements?: UserAchievement[];
    reviewedBookings?: Record<string, { id: string; published: boolean }>;
    creatorApplications?: UserCreatorSummary[];
    isPartneredCreator?: boolean;
  }>("account?offset=0");
  const { saved, toggle } = useSaved();
  const packages = useLivePackages();
  const searchParams = useSearchParams();
  const rawTabParam = searchParams.get("tab") as Tab | null;
  const validTabs: Tab[] = ["active", "past", "saved", "achievements", "creator", "account"];
  const validUrlTab = rawTabParam && validTabs.includes(rawTabParam) ? rawTabParam : null;
  const [tabSelection, setTabSelection] = useState<{ param: Tab | null; value: Tab }>(() => ({
    param: validUrlTab,
    value: validUrlTab ?? "active",
  }));
  const tab: Tab = tabSelection.param === validUrlTab ? tabSelection.value : (validUrlTab ?? "active");
  const setTab = (next: Tab) => setTabSelection({ param: validUrlTab, value: next });
  const [selectedRef, setSelectedRef] = useState<string | null>(null);
  const [nameDraft, setNameDraft] = useState<string | null>(null);
  const [imageDraft, setImageDraft] = useState<string | null>(null);
  const [phoneDraft, setPhoneDraft] = useState<string | null>(null);
  const [cityDraft, setCityDraft] = useState<string | null>(null);
  const [dismissPhonePrompt, setDismissPhonePrompt] = useState(false);
  const [savingProfile, setSavingProfile] = useState(false);

  const displayName = nameDraft ?? user.name;
  const avatarSrc = imageDraft ?? user.image ?? "";
  const phone = phoneDraft ?? data?.profile?.phone ?? "";
  const city = cityDraft ?? data?.profile?.city ?? "";
  const needsPhone = Boolean(data && !data.profile?.phone?.trim());

  const allRequests = data?.requests ?? [];
  const activeTrips = allRequests.filter((r) => !["completed", "cancelled", "closed"].includes(r.row.status));
  const pastTrips = allRequests.filter((r) => ["completed", "cancelled", "closed"].includes(r.row.status));
  const savedPackages = packages.filter((p) => saved.includes(p.slug));
  const selected = selectedRef ? allRequests.find((r) => r.row.reference === selectedRef) ?? null : null;

  async function saveProfile(e: React.FormEvent) {
    e.preventDefault();
    const trimmedName = displayName.trim();
    if (trimmedName.length < 2) {
      toast.error("Please enter a display name (at least 2 characters).");
      return;
    }
    if (phone.trim() && !isValidIndianMobile(phone)) {
      toast.error(INDIA_PHONE_ERROR);
      return;
    }
    setSavingProfile(true);
    try {
      const userChanged = trimmedName !== user.name || avatarSrc !== (user.image ?? "");
      if (userChanged) {
        const res = await authClient.updateUser({
          name: trimmedName,
          image: avatarSrc || null,
        });
        if (res.error) throw new Error(res.error.message || "Could not update account details.");
      }

      const canonicalPhone = phone.trim() ? toCanonicalIndianPhone(phone) : "";
      await postTravel("profile", { phone: canonicalPhone, city: city.trim() });
      setNameDraft(null);
      setImageDraft(null);
      setPhoneDraft(null);
      setCityDraft(null);
      await onSessionUpdated();
      refresh();
      toast.success("Account & contact details saved");
    } catch (cause) {
      toast.error(cause instanceof Error ? cause.message : "Could not save profile right now.");
    } finally {
      setSavingProfile(false);
    }
  }

  async function saveQuickPhone(e: React.FormEvent) {
    e.preventDefault();
    if (!isValidIndianMobile(phone)) {
      toast.error(INDIA_PHONE_ERROR);
      return;
    }
    setSavingProfile(true);
    try {
      await postTravel("profile", { phone: toCanonicalIndianPhone(phone), city: city.trim() });
      setPhoneDraft(null);
      setCityDraft(null);
      refresh();
      toast.success("Phone number saved to your account");
    } catch (cause) {
      toast.error(cause instanceof Error ? cause.message : "Could not save your phone number right now.");
    } finally {
      setSavingProfile(false);
    }
  }

  if (selected) {
    return (
      <TripDetailView
        trip={selected}
        packages={packages}
        existingReview={data?.reviewedBookings?.[selected.row.reference] ?? null}
        onReviewSubmitted={refresh}
        onBack={() => setSelectedRef(null)}
      />
    );
  }

  if (!data && !error) return <ProfileSkeleton />;

  const creatorApplications = data?.creatorApplications ?? [];
  const isPartneredCreator = Boolean(data?.isPartneredCreator);

  const tabs: { id: Tab; label: string; count?: number }[] = [
    { id: "active", label: "Active trips", count: activeTrips.length },
    { id: "past", label: "Past trips", count: pastTrips.length },
    { id: "saved", label: "Favourites", count: savedPackages.length },
    { id: "achievements", label: "Achievements", count: data?.achievements?.length ?? 0 },
    ...(creatorApplications.length > 0 || tab === "creator"
      ? [{ id: "creator" as Tab, label: "Creator Programme", count: creatorApplications.length }]
      : []),
    { id: "account", label: "Account" },
  ];

  return (
    <div className="space-y-8">
      {/* Profile header card */}
      <section className="flex flex-wrap items-center justify-between gap-4 rounded-[1.75rem] border bg-card p-6 sm:p-8">
        <div className="flex items-center gap-4">
          <button
            type="button"
            onClick={() => setTab("account")}
            title="Edit avatar & account details"
            className="group relative shrink-0 rounded-2xl focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
          >
            <UserAvatar src={user.image} name={user.name} className="size-14 rounded-2xl" textClassName="text-2xl" />
          </button>
          <div>
            <p className="font-mono text-[0.65rem] font-extrabold tracking-[0.18em] text-brand uppercase">Traveller Profile</p>
            <div className="mt-0.5 flex flex-wrap items-center gap-2.5">
              <h2 className="font-display text-2xl font-extrabold sm:text-3xl">{user.name}</h2>
              {isPartneredCreator && <PartneredCreatorBadge />}
            </div>
            <p className="text-sm text-muted-foreground">{user.email}{data?.profile?.phone ? ` · ${data.profile.phone}` : ""}</p>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2.5">
          {isTeam && (
            <LinkButton href="/admin/website" variant="sun" className="h-10 px-4 text-sm">
              <LayoutDashboard className="size-4" /> Admin Travel Desk
            </LinkButton>
          )}
          <Button variant="outline" className="h-10 rounded-full" onClick={onSignOut}>
            <LogOut className="size-4" /> Sign out
          </Button>
        </div>
      </section>

      {/* Phone number onboarding prompt inside Profile when phone is not yet saved */}
      {needsPhone && !dismissPhonePrompt && tab !== "account" && (
        <section className="rounded-[1.5rem] border-2 border-sun/70 bg-accent/60 p-5 sm:p-6">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div className="flex items-start gap-3">
              <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-sun text-sun-foreground">
                <Phone className="size-5" />
              </span>
              <div>
                <p className="font-display text-lg font-extrabold">Complete your account — add your phone number</p>
                <p className="mt-0.5 text-xs text-muted-foreground sm:text-sm">
                  Add your WhatsApp / phone number so our Puducherry desk can share instant trip updates &amp; pre-fill your seat bookings.
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setDismissPhonePrompt(true)}
              className="text-xs font-bold text-muted-foreground hover:text-foreground"
            >
              Later
            </button>
          </div>
          <form onSubmit={saveQuickPhone} noValidate className="mt-4 flex flex-col gap-2.5 sm:flex-row sm:items-start">
            <div className="sm:w-64">
              <IndiaPhoneInput
                required
                value={phone}
                onChange={(val) => setPhoneDraft(val)}
                className="bg-card"
              />
            </div>
            <Input
              placeholder="Departure city (optional)"
              value={city}
              onChange={(e) => setCityDraft(e.target.value)}
              className="h-11 rounded-xl bg-card px-4 sm:max-w-xs"
            />
            <Button type="submit" disabled={savingProfile} className="h-11 rounded-xl px-6 font-bold">
              {savingProfile ? "Saving…" : "Save phone number"}
            </Button>
          </form>
        </section>
      )}

      {/* Tabs */}
      <div role="tablist" aria-label="Profile sections" className="no-scrollbar flex gap-1 overflow-x-auto rounded-full bg-muted p-1 sm:w-fit">
        {tabs.map((t) => (
          <button
            key={t.id}
            type="button"
            role="tab"
            aria-selected={tab === t.id}
            onClick={() => setTab(t.id)}
            className={cn(
              "flex h-10 shrink-0 items-center justify-center gap-2 rounded-full px-4 text-sm font-bold whitespace-nowrap transition sm:px-5",
              tab === t.id ? "bg-card shadow" : "text-muted-foreground hover:text-foreground",
            )}
          >
            {t.label}
            {t.id === "account" && needsPhone && (
              <span className="size-2 rounded-full bg-amber-500" aria-label="Phone number needed" />
            )}
            {typeof t.count === "number" && t.count > 0 && (
              <span className="grid min-w-5 place-items-center rounded-full bg-primary px-1.5 text-[0.65rem] text-primary-foreground">{t.count}</span>
            )}
          </button>
        ))}
      </div>

      {error && (
        <p role="alert" className="rounded-2xl border border-destructive/30 bg-destructive/10 p-4 text-sm text-destructive">
          {error} <button type="button" onClick={refresh} className="ml-2 font-bold underline">Try again</button>
        </p>
      )}

      {/* Active / Past Trips */}
      {(tab === "active" || tab === "past") && (
        <section>
          {!data && !error ? (
            <ListSkeleton label="Loading your trips…" />
          ) : (tab === "active" ? activeTrips : pastTrips).length === 0 ? (
            <div className="rounded-[1.75rem] border border-dashed bg-card p-10 text-center">
              <Ticket className="mx-auto size-10 text-brand" />
              <h3 className="mt-4 font-display text-2xl font-extrabold">
                {tab === "active" ? "No active trips yet" : "No past trips yet"}
              </h3>
              <p className="mx-auto mt-2 max-w-md text-sm text-muted-foreground">
                Block seats on an upcoming stranger trip or book a Domestic / International tour package — all your trip details, payment status, and vouchers will appear right here.
              </p>
              <div className="mt-6 flex flex-wrap justify-center gap-3">
                <LinkButton href="/upcoming" className="h-11 px-6">Explore upcoming events <ArrowUpRight /></LinkButton>
                <LinkButton href="/domestic" variant="outline" className="h-11 border-2 px-5">Domestic tours</LinkButton>
                <LinkButton href="/international" variant="outline" className="h-11 border-2 px-5">International tours</LinkButton>
              </div>
            </div>
          ) : (
            <ul className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {(tab === "active" ? activeTrips : pastTrips).map((trip) => {
                const isBooking = trip.kind === "booking";
                const title = isBooking ? trip.row.packageTitle : trip.row.destinations;
                const pkg = isBooking ? packages.find((p) => p.slug === trip.row.packageSlug) : null;
                const { paid, total, balance, confirmed, paidInFull, paymentLabel } = tripPayment(trip);
                const details = trip.tripDetails?.publishedToProfile ? trip.tripDetails : null;
                const today = indiaDate();
                const daysLeft =
                  isBooking && trip.row.startDate
                    ? Math.ceil((new Date(`${trip.row.startDate}T00:00:00`).getTime() - new Date(`${today}T00:00:00`).getTime()) / 86_400_000)
                    : null;
                const statusText = customerStatusLabel(trip, paidInFull);
                const isReadyPaid = trip.row.status === "paid" || (paidInFull && !["completed", "cancelled", "closed"].includes(trip.row.status));

                return (
                  <li
                    key={trip.row.reference}
                    className="group flex flex-col overflow-hidden rounded-3xl border border-slate-200/90 bg-card shadow-xs transition duration-200 hover:-translate-y-0.5 hover:shadow-md dark:border-slate-800"
                  >
                    <button
                      type="button"
                      onClick={() => setSelectedRef(trip.row.reference)}
                      className="flex w-full flex-1 cursor-pointer flex-col text-left"
                    >
                      {/* Cover photo / header */}
                      <div className="relative aspect-[16/10] w-full overflow-hidden bg-gradient-to-br from-slate-900 via-[#102854] to-blue-900">
                        {pkg && (
                          <Image
                            src={pkg.image}
                            alt=""
                            fill
                            sizes="(min-width:1024px) 33vw, (min-width:640px) 50vw, 100vw"
                            className="object-cover transition duration-500 group-hover:scale-105"
                          />
                        )}
                        <div className="absolute inset-0 bg-gradient-to-t from-slate-950/80 via-slate-950/20 to-black/10" />

                        <span className="absolute top-3 left-3 rounded-full bg-black/45 px-2.5 py-1 font-mono text-[10px] font-bold tracking-wide text-white/95 backdrop-blur-sm">
                          {trip.row.reference}
                        </span>

                        <span
                          className={cn(
                            "absolute top-3 right-3 inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[10px] font-extrabold tracking-wide uppercase shadow-xs backdrop-blur-sm",
                            isReadyPaid
                              ? "bg-emerald-500 text-white"
                              : trip.row.status === "completed"
                                ? "bg-teal-600 text-white"
                                : trip.row.status === "cancelled" || trip.row.status === "closed"
                                  ? "bg-rose-600 text-white"
                                  : "bg-white/95 text-slate-900"
                          )}
                        >
                          {isReadyPaid && <Check className="size-3 stroke-[3]" />}
                          {statusText}
                        </span>

                        <div className="absolute right-3 bottom-3 left-3 flex items-center justify-between gap-2">
                          {trip.departureId ? (
                            <span className="rounded-full bg-amber-400/95 px-2.5 py-0.5 text-[10px] font-extrabold tracking-wide text-slate-950 uppercase">
                              Stranger / Group Event
                            </span>
                          ) : (
                            <span className="rounded-full bg-white/15 px-2.5 py-0.5 text-[10px] font-semibold text-white backdrop-blur-sm">
                              {isBooking ? "Holiday Package" : "Custom Enquiry"}
                            </span>
                          )}
                          {daysLeft !== null && tab === "active" && (
                            <span className="rounded-full bg-white/95 px-2.5 py-0.5 text-[10px] font-extrabold text-slate-900 tabular-nums">
                              {daysLeft > 0 ? `In ${daysLeft}d` : daysLeft === 0 ? "Today" : "In progress"}
                            </span>
                          )}
                        </div>
                      </div>

                      {/* Card Body */}
                      <div className="flex flex-1 flex-col p-5">
                        <h3 className="line-clamp-2 font-display text-lg leading-snug font-extrabold text-foreground transition group-hover:text-brand">
                          {title}
                        </h3>

                        <div className="mt-2.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted-foreground">
                          <span className="inline-flex items-center gap-1">
                            <CalendarDays className="size-3.5 text-brand/80" />
                            {isBooking ? longDate(trip.row.startDate) : trip.row.dates || "Flexible dates"}
                          </span>
                          <span className="inline-flex items-center gap-1">
                            <Users className="size-3.5 text-brand/80" />
                            {isBooking
                              ? `${trip.row.adults + trip.row.children} seat${trip.row.adults + trip.row.children > 1 ? "s" : ""}${trip.row.travellerType ? ` · ${trip.row.travellerType}` : ""}`
                              : `${trip.row.travellers} traveller${trip.row.travellers > 1 ? "s" : ""}`}
                          </span>
                        </div>

                        {(details?.hotels.length || details?.transport.length) ? (
                          <div className="mt-3 flex flex-wrap items-center gap-1.5 text-[11px]">
                            {details?.hotels.length ? (
                              <span className="inline-flex items-center gap-1 rounded-lg bg-slate-100 px-2 py-0.5 font-semibold text-slate-700 dark:bg-slate-800 dark:text-slate-300">
                                <Building2 className="size-3 text-brand" /> Hotels ready
                              </span>
                            ) : null}
                            {details?.transport.length ? (
                              <span className="inline-flex items-center gap-1 rounded-lg bg-slate-100 px-2 py-0.5 font-semibold text-slate-700 dark:bg-slate-800 dark:text-slate-300">
                                <Plane className="size-3 text-brand" /> Transport ready
                              </span>
                            ) : null}
                          </div>
                        ) : null}

                        {/* Payment Status Strip */}
                        <div className="mt-4">
                          {paidInFull ? (
                            <div className="flex items-center justify-between gap-2 rounded-xl border border-emerald-200/80 bg-emerald-50/75 px-3 py-2 text-xs dark:border-emerald-900/60 dark:bg-emerald-950/30">
                              <span className="inline-flex items-center gap-1.5 font-bold text-emerald-800 dark:text-emerald-300">
                                <ShieldCheck className="size-3.5 text-emerald-600" /> Paid in full
                              </span>
                              <span className="font-extrabold tabular-nums text-emerald-900 dark:text-emerald-200">
                                {formatINR(paid || total || 0)}
                              </span>
                            </div>
                          ) : paid > 0 ? (
                            <div className="space-y-1 rounded-xl border border-slate-200/80 bg-slate-50/80 px-3 py-2 text-xs dark:border-slate-800 dark:bg-slate-900/60">
                              <div className="flex items-center justify-between font-bold text-emerald-700 dark:text-emerald-400">
                                <span>{paymentLabel}</span>
                                <span className="tabular-nums">{formatINR(paid)}</span>
                              </div>
                              {balance !== null && balance > 0 && (
                                <div className="flex items-center justify-between text-[11px] text-muted-foreground">
                                  <span>{trip.confirmedTotal == null ? "Est. balance" : "Balance due"}</span>
                                  <span className="font-semibold tabular-nums">{formatINR(balance)}</span>
                                </div>
                              )}
                            </div>
                          ) : (
                            <div className="flex items-center justify-between rounded-xl border border-slate-200/70 bg-slate-50/60 px-3 py-2 text-xs text-muted-foreground dark:border-slate-800 dark:bg-slate-900/40">
                              <span>{trip.row.status === "held" ? "Seats temporarily blocked" : "Awaiting confirmation"}</span>
                              {total !== null && <span className="font-bold tabular-nums text-foreground">{formatINR(total)}</span>}
                            </div>
                          )}
                        </div>
                      </div>
                    </button>

                    {/* Unified Bottom Action Bar */}
                    <div className="mt-auto flex items-center gap-2 border-t border-slate-100 bg-slate-50/50 px-4 py-3 dark:border-slate-800 dark:bg-slate-900/40">
                      <button
                        type="button"
                        onClick={() => setSelectedRef(trip.row.reference)}
                        className="inline-flex h-9 flex-1 cursor-pointer items-center justify-center gap-1.5 rounded-xl bg-slate-900 px-3 text-xs font-bold text-white transition hover:bg-slate-800 dark:bg-blue-600 dark:hover:bg-blue-700"
                      >
                        View trip <ArrowRight className="size-3.5" />
                      </button>

                      {paidInFull ? (
                        <Link
                          href={`/invoice/${encodeURIComponent(trip.row.reference)}`}
                          className="inline-flex h-9 items-center justify-center gap-1.5 rounded-xl border border-emerald-300 bg-emerald-50 px-3 text-xs font-bold text-emerald-800 transition hover:bg-emerald-100 dark:border-emerald-800 dark:bg-emerald-950/50 dark:text-emerald-300"
                        >
                          <FileText className="size-3.5" /> Invoice
                        </Link>
                      ) : tab === "active" && confirmed && balance !== 0 && (balance !== null || paid > 0) ? (
                        <ExternalButton
                          href={paymentChatLink(trip.row.reference, title, trip.confirmedTotal == null ? null : balance)}
                          variant="outline"
                          className="h-9 gap-1.5 rounded-xl px-3 text-xs"
                        >
                          <MessageCircle className="size-3.5 text-emerald-600" /> Pay balance
                        </ExternalButton>
                      ) : null}
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </section>
      )}

      {/* Saved / Favourites */}
      {tab === "saved" && (
        <section>
          {savedPackages.length === 0 ? (
            <div className="rounded-[1.75rem] border border-dashed bg-card p-10 text-center">
              <Heart className="mx-auto size-10 text-rose-500" />
              <h3 className="mt-4 font-display text-2xl font-extrabold">No saved tours yet</h3>
              <p className="mt-2 text-sm text-muted-foreground">Tap the heart icon on any Domestic or International tour to save it here.</p>
              <div className="mt-6 flex flex-wrap justify-center gap-3">
                <LinkButton href="/domestic" className="h-11 px-6">Domestic tours</LinkButton>
                <LinkButton href="/international" variant="outline" className="h-11 border-2 px-6">International tours</LinkButton>
              </div>
            </div>
          ) : (
            <ul className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {savedPackages.map((p) => (
                <li
                  key={p.slug}
                  className="group flex flex-col overflow-hidden rounded-3xl border border-slate-200/90 bg-card shadow-xs transition duration-200 hover:-translate-y-0.5 hover:shadow-md dark:border-slate-800"
                >
                  <Link href={`/packages/${p.slug}`} className="relative block aspect-[16/10] overflow-hidden bg-muted">
                    <Image
                      src={p.image}
                      alt={p.imageAlt}
                      fill
                      sizes="(min-width:1024px) 33vw, (min-width:640px) 50vw, 100vw"
                      className="object-cover transition duration-500 group-hover:scale-105"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-black/55 via-transparent to-transparent" />
                    <span className="absolute bottom-3 left-3 rounded-full bg-white/95 px-2.5 py-0.5 text-[10px] font-extrabold text-slate-900 uppercase">
                      {p.region === "India" ? "Domestic" : "International"} · {p.durationLabel}
                    </span>
                  </Link>
                  <div className="flex flex-1 flex-col p-5">
                    <Link href={`/packages/${p.slug}`} className="line-clamp-2 font-display text-lg leading-snug font-extrabold transition group-hover:text-brand">
                      {p.title}
                    </Link>
                    {p.price !== null && (
                      <p className="mt-1.5 text-xs text-muted-foreground">
                        From <strong className="text-foreground tabular-nums">{formatINR(p.price)}</strong> / person
                      </p>
                    )}
                    <div className="mt-auto flex items-center justify-between gap-2 border-t border-slate-100 pt-3.5 mt-4 dark:border-slate-800">
                      <Link href={`/packages/${p.slug}`} className="inline-flex items-center gap-1 text-xs font-bold text-brand hover:underline">
                        View tour <ArrowRight className="size-3.5" />
                      </Link>
                      <button
                        type="button"
                        onClick={() => toggle(p.slug)}
                        className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-xs font-medium text-muted-foreground transition hover:bg-rose-50 hover:text-destructive dark:hover:bg-rose-950/40"
                      >
                        <Trash2 className="size-3.5" /> Remove
                      </button>
                    </div>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </section>
      )}

      {/* Achievements */}
      {tab === "achievements" && <AchievementsPanel earned={data?.achievements ?? []} />}

      {/* Creator Programme Status & Application Tracker */}
      {tab === "creator" && (
        <ProfileCreatorPanel
          applications={creatorApplications}
          isPartneredCreator={isPartneredCreator}
          userEmail={user.email}
        />
      )}

      {/* Account info */}
      {tab === "account" && (
        <section className="max-w-2xl rounded-[1.75rem] border bg-card p-6 sm:p-8">
          <div className="flex items-center gap-3">
            <span className="grid size-10 place-items-center rounded-xl bg-secondary text-brand"><User className="size-5" /></span>
            <div>
              <h3 className="font-display text-2xl font-extrabold">Account &amp; avatar settings</h3>
              <p className="text-xs text-muted-foreground">Update your display name, avatar, phone number &amp; default departure city.</p>
            </div>
          </div>

          <form onSubmit={saveProfile} className="mt-6 space-y-5">
            <AvatarPicker
              value={avatarSrc}
              name={displayName}
              onChange={(next) => setImageDraft(next)}
            />

            <div className="grid gap-4 sm:grid-cols-2">
              <label className="block space-y-1">
                <span className="text-xs font-bold uppercase text-muted-foreground">Display name</span>
                <Input
                  required
                  value={displayName}
                  onChange={(e) => setNameDraft(e.target.value)}
                  placeholder="Your name"
                />
              </label>

              <label className="block space-y-1">
                <span className="flex items-center justify-between text-xs font-bold uppercase text-muted-foreground">
                  <span>Email</span>
                  <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/15 px-2 py-0.5 text-[0.6rem] font-extrabold text-emerald-700 dark:text-emerald-300">
                    <ShieldCheck className="size-3" /> Verified
                  </span>
                </span>
                <Input value={user.email} disabled />
              </label>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div className="block space-y-1">
                <label htmlFor="profile-phone" className="text-xs font-bold uppercase text-muted-foreground">WhatsApp / Phone number</label>
                <IndiaPhoneInput
                  id="profile-phone"
                  value={phone}
                  onChange={(val) => setPhoneDraft(val)}
                />
              </div>

              <label className="block space-y-1">
                <span className="text-xs font-bold uppercase text-muted-foreground">Default departure city</span>
                <Input
                  placeholder="Puducherry, Chennai, Bengaluru…"
                  value={city}
                  onChange={(e) => setCityDraft(e.target.value)}
                />
              </label>
            </div>

            <Button type="submit" disabled={savingProfile} className="h-11 rounded-full px-6 font-bold">
              {savingProfile ? "Saving…" : "Save account changes"}
            </Button>
          </form>
        </section>
      )}
    </div>
  );
}

const progressSteps = ["Requested / Blocked", "Confirmed", "Paid", "Travelling", "Completed"] as const;

function stepIndex(trip: TravelRequest, today: string): number {
  const s = trip.row.status;
  if (s === "completed") return 4;
  if (trip.kind === "booking" && trip.row.startDate <= today && ["confirmed", "paid"].includes(s)) return 3;
  if (s === "paid") return 2;
  if (s === "confirmed" || s === "won") return 1;
  return 0;
}

function TripDetailView({
  trip, packages, existingReview, onReviewSubmitted, onBack,
}: {
  trip: TravelRequest;
  packages: ReturnType<typeof useLivePackages>;
  existingReview?: { id: string; published: boolean } | null;
  onReviewSubmitted: () => void;
  onBack: () => void;
}) {
  const isBooking = trip.kind === "booking";
  const pkg = isBooking ? packages.find((p) => p.slug === trip.row.packageSlug) : null;
  const title = isBooking ? trip.row.packageTitle : trip.row.destinations;
  const today = indiaDate();
  const step = stepIndex(trip, today);
  const cancelled = trip.row.status === "cancelled" || trip.row.status === "closed";
  const daysLeft = isBooking ? Math.ceil((new Date(`${trip.row.startDate}T00:00:00`).getTime() - new Date(`${today}T00:00:00`).getTime()) / 86_400_000) : null;

  const payments = trip.payments ?? [];
  const { paid: totalPaid, total: totalAmount, balance: due, confirmed, paidInFull, paymentLabel } = tripPayment(trip);
  const details = trip.tripDetails?.publishedToProfile ? trip.tripDetails : null;
  const [ticked, setTicked] = useState<Record<string, boolean>>({});

  function copyRef() {
    navigator.clipboard?.writeText(trip.row.reference).then(
      () => toast.success(`Copied ${trip.row.reference}`),
      () => toast.info(trip.row.reference),
    );
  }

  function addToCalendar() {
    if (!isBooking) return;
    const firstTransport = details?.transport?.[0];
    const pickupInfo = firstTransport
      ? [firstTransport.mode, firstTransport.pickupPoint, firstTransport.reportingTime].filter(Boolean).join(" · ")
      : undefined;
    const coordinator = details?.coordinator?.name
      ? `${details.coordinator.name}${details.coordinator.phone ? ` (${details.coordinator.phone})` : ""}`
      : undefined;
    downloadTripIcs({
      reference: trip.row.reference,
      title,
      startDate: trip.row.startDate,
      nights: pkg?.nights ?? 3,
      location: pkg?.destination || details?.hotels?.[0]?.city || title,
      pickupInfo,
      coordinator,
      notes: details?.welcomeNote || trip.row.notes || undefined,
    });
    toast.success("Calendar invite (.ics) downloaded");
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3 print:hidden">
        <button type="button" onClick={onBack} className="inline-flex items-center gap-2 text-sm font-bold text-brand hover:underline">
          <ArrowLeft className="size-4" /> Back to my trips
        </button>

        <div className="flex flex-wrap items-center gap-2">
          <Button type="button" variant="outline" size="sm" className="h-9 rounded-full" onClick={copyRef}>
            <Copy className="size-3.5" /> Copy ref
          </Button>
          {isBooking && !cancelled && (
            <Button type="button" variant="outline" size="sm" className="h-9 rounded-full" onClick={addToCalendar}>
              <CalendarPlus className="size-3.5" /> Add to Calendar
            </Button>
          )}
          {paidInFull && (
            <Link
              href={`/invoice/${encodeURIComponent(trip.row.reference)}`}
              className="inline-flex h-9 items-center gap-1.5 rounded-full bg-emerald-600 px-4 text-xs font-bold text-white shadow-xs transition hover:bg-emerald-700"
            >
              <FileText className="size-3.5" /> Paid Invoice
            </Link>
          )}
          <Button type="button" variant="outline" size="sm" className="h-9 rounded-full" onClick={() => window.print()}>
            <Printer className="size-3.5" /> Print / Save PDF
          </Button>
          {trip.departureId && !cancelled && (
            <a
              href={`https://wa.me/?text=${encodeURIComponent(`I'm joining the ${title} trip with Through Vacations! Check the itinerary and open seats here: ${siteUrl}/upcoming/${trip.departureId}`)}`}
              target="_blank"
              rel="noreferrer"
              className="inline-flex h-9 items-center gap-1.5 rounded-full border bg-card px-3.5 text-xs font-bold transition hover:border-brand hover:text-brand"
            >
              <Share2 className="size-3.5" /> Invite a friend
            </a>
          )}
        </div>
      </div>

      <MagicBentoGrid className="grid gap-3 lg:grid-cols-12">
        <MagicBentoCard className={trip.row.status === "held" ? "lg:col-span-8" : "lg:col-span-12"}>
          <div className="relative flex flex-1 flex-col justify-end overflow-hidden rounded-[inherit] bg-[#102b55] text-white">
            {pkg && <Image src={pkg.image} alt="" fill priority sizes="100vw" className="object-cover" />}
            <div className="absolute inset-0 bg-gradient-to-tr from-[#06122d] via-[#0a1d40]/75 to-transparent" />
            <div className="relative flex flex-wrap items-end justify-between gap-6 p-6 sm:p-10">
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <span
                    className={cn(
                      "rounded-full px-3 py-1 text-xs font-extrabold uppercase",
                      paidInFull && !cancelled ? "bg-emerald-500 text-white" : "bg-sun text-sun-foreground"
                    )}
                  >
                    {customerStatusLabel(trip, paidInFull)}
                  </span>
                  <span className="font-mono text-xs text-white/80">{trip.row.reference}</span>
                </div>
                <h2 className="mt-3 font-display text-4xl leading-none font-extrabold sm:text-5xl">{title}</h2>
                {isBooking && (
                  <p className="mt-3 text-sm text-white/85">
                    {longDate(trip.row.startDate)} · {trip.row.adults + trip.row.children} traveller{trip.row.adults + trip.row.children > 1 ? "s" : ""}
                    {trip.row.travellerType ? ` (${trip.row.travellerType}${trip.row.sharingPreference ? ` · ${trip.row.sharingPreference}` : ""})` : ""}
                  </p>
                )}
              </div>
              {!cancelled && daysLeft !== null && (
                <div className="rounded-2xl bg-white/15 px-5 py-4 text-center backdrop-blur">
                  {daysLeft > 0 ? (
                    <>
                      <p className="font-display text-4xl leading-none font-extrabold">{daysLeft}</p>
                      <p className="mt-1 text-[0.65rem] font-bold tracking-widest uppercase">days to go</p>
                    </>
                  ) : (
                    <p className="font-display text-xl font-extrabold">{step >= 4 ? "Welcome back" : "Have a great trip!"}</p>
                  )}
                </div>
              )}
            </div>
          </div>
        </MagicBentoCard>
        {/* Hold notice */}
        {trip.row.status === "held" && (
          <MagicBentoCard className="lg:col-span-4">
            <div className="flex h-full flex-col items-start justify-between gap-5 rounded-[inherit] bg-[#ffedb8] p-6 text-[#412e0d]">
              <Clock className="size-6" />
              <div>
                <p className="font-display text-lg font-extrabold text-[#412e0d]">Finalize your seat hold</p>
                <p className="mt-0.5 text-sm text-[#5f481b]">
                  Complete your discussion &amp; advance payment on WhatsApp so our team can confirm your booking and publish your full trip details here.
                </p>
              </div>
              <ExternalButton
                href={whatsappLink(`Hi Through Vacations! Following up on my blocked seats for ${title} (Ref: ${trip.row.reference}).`)}
                className="h-10 bg-[#124a37] px-5 text-white hover:bg-[#093b2a]"
              >
                <MessageCircle className="size-4" /> Continue on WhatsApp
              </ExternalButton>
            </div>
          </MagicBentoCard>
        )}
      </MagicBentoGrid>

      {/* Post-trip verified review card (unlocks Trip Stories achievement once approved) */}
      {isBooking && trip.row.status === "completed" && (
        <TripReviewCard
          reference={trip.row.reference}
          tripTitle={title}
          existingReview={existingReview}
          onSubmitted={onReviewSubmitted}
        />
      )}

      {/* Progress bar */}
      {!cancelled && (
        <ol className="grid grid-cols-5 rounded-2xl border bg-card p-3 sm:p-4" aria-label="Trip progress">
          {progressSteps.map((s, i) => (
            <li key={s} aria-current={i === step ? "step" : undefined} className="relative flex flex-col items-center gap-1.5 text-center">
              {i < progressSteps.length - 1 && <span aria-hidden="true" className={cn("absolute top-4 left-1/2 h-0.5 w-full overflow-hidden sm:top-[1.125rem]", i < step ? "bg-emerald-500" : "bg-border", i === step && "booking-beam")} />}
              <span className={cn("relative grid size-8 place-items-center rounded-full text-xs font-bold transition sm:size-9", i < step ? "bg-emerald-500 text-white" : i === step ? "bg-primary text-primary-foreground ring-4 ring-primary/20" : "bg-muted text-muted-foreground")}>
                {i < step ? <Check className="size-4" /> : i + 1}
              </span>
              <span className={cn("text-[0.6rem] font-semibold sm:text-xs", i > step && "text-muted-foreground")}>{s}</span>
            </li>
          ))}
        </ol>
      )}

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,1.45fr)_minmax(0,1fr)]">
        {/* Left column: Booking overview + Admin-Published Confirmed Trip Details */}
        <div className="space-y-6">
          {/* Welcome Note from Admin */}
          {details?.welcomeNote && (
            <section className="rounded-2xl border border-brand/30 bg-brand/[0.06] p-5 sm:p-6">
              <p className="font-mono text-[0.65rem] font-extrabold tracking-[0.18em] text-brand uppercase">Note from your Through Vacations planner</p>
              <p className="mt-2 whitespace-pre-wrap text-sm leading-relaxed text-foreground">{details.welcomeNote}</p>
            </section>
          )}

          {/* Core Booking Summary */}
          <section className="rounded-2xl border bg-card p-5 sm:p-6">
            <h3 className="ui-heading text-lg">Booking summary</h3>
            <dl className="mt-4 grid grid-cols-1 gap-4 text-sm sm:grid-cols-2">
              {isBooking ? (
                <>
                  <InfoRow icon={CalendarDays} k="Start date" v={longDate(trip.row.startDate)} />
                  <InfoRow icon={Clock} k="Duration" v={pkg?.durationLabel ?? "As confirmed"} />
                  <InfoRow icon={Users} k="Travellers" v={`${trip.row.adults} adult${trip.row.adults > 1 ? "s" : ""}${trip.row.children ? `, ${trip.row.children} child${trip.row.children > 1 ? "ren" : ""}` : ""} · ${trip.row.rooms} room${trip.row.rooms > 1 ? "s" : ""}`} />
                  <InfoRow icon={MapPin} k="Traveller type" v={`${trip.row.travellerType ?? "Standard"}${trip.row.sharingPreference ? ` · ${trip.row.sharingPreference}` : ""}`} />
                </>
              ) : (
                <>
                  <InfoRow icon={CalendarDays} k="Dates" v={trip.row.dates || "Flexible"} />
                  <InfoRow icon={Users} k="Travellers" v={String(trip.row.travellers)} />
                </>
              )}
            </dl>
          </section>

          {/* Admin-Confirmed Details */}
          {details ? (
            <>
              {/* Hotels */}
              {details.hotels.length > 0 && (
                <section className="rounded-2xl border bg-card p-5 sm:p-6">
                  <h3 className="ui-heading flex items-center gap-2 text-lg"><Building2 className="size-5 text-brand" /> Confirmed stays &amp; hotels</h3>
                  <ul className="mt-4 grid gap-3">
                    {details.hotels.map((h, i) => (
                      <li key={`${h.name}-${i}`} className="rounded-xl border bg-background p-4 text-sm">
                        <div className="flex flex-wrap items-start justify-between gap-2">
                          <div>
                            <p className="font-display text-base font-extrabold">{h.name}</p>
                            <p className="text-xs text-muted-foreground">{h.city}{h.roomType ? ` · ${h.roomType}` : ""}</p>
                          </div>
                          {h.confirmationNo && <span className="rounded-full bg-secondary px-2.5 py-0.5 font-mono text-xs font-bold">Ref: {h.confirmationNo}</span>}
                        </div>
                        {(h.checkIn || h.checkOut) && (
                          <p className="mt-2 text-xs text-muted-foreground">Check-in: <strong className="text-foreground">{h.checkIn || "TBA"}</strong> · Check-out: <strong className="text-foreground">{h.checkOut || "TBA"}</strong></p>
                        )}
                        {isSafeHttpUrl(h.mapUrl) && (
                          <a href={h.mapUrl} target="_blank" rel="noreferrer" className="mt-2 inline-flex items-center gap-1 text-xs font-bold text-brand hover:underline">
                            Open on Google Maps <ExternalLink className="size-3" />
                          </a>
                        )}
                      </li>
                    ))}
                  </ul>
                </section>
              )}

              {/* Transport & Pickup */}
              {details.transport.length > 0 && (
                <section className="rounded-2xl border bg-card p-5 sm:p-6">
                  <h3 className="ui-heading flex items-center gap-2 text-lg"><Plane className="size-5 text-brand" /> Pickup, transport &amp; flights</h3>
                  <ul className="mt-4 grid gap-3">
                    {details.transport.map((t, i) => (
                      <li key={`${t.mode}-${i}`} className="rounded-xl border bg-background p-4 text-sm">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <span className="font-display text-base font-extrabold">{t.mode}</span>
                          {t.flightOrTrainNo && <span className="rounded-full bg-secondary px-2.5 py-0.5 font-mono text-xs font-bold">{t.flightOrTrainNo}</span>}
                        </div>
                        {(t.pickupPoint || t.reportingTime) && (
                          <p className="mt-1.5 text-xs text-muted-foreground">
                            {t.pickupPoint && <>Pickup: <strong className="text-foreground">{t.pickupPoint}</strong></>}
                            {t.pickupPoint && t.reportingTime ? " · " : ""}
                            {t.reportingTime && <>Time: <strong className="text-foreground">{t.reportingTime}</strong></>}
                          </p>
                        )}
                        {t.details && <p className="mt-1.5 text-xs leading-relaxed text-muted-foreground">{t.details}</p>}
                      </li>
                    ))}
                  </ul>
                </section>
              )}

              {/* Final Confirmed Itinerary */}
              {details.finalItinerary.length > 0 && (
                <section className="rounded-2xl border bg-card p-5 sm:p-6">
                  <h3 className="ui-heading text-lg">Your confirmed day-by-day itinerary</h3>
                  <ol className="mt-4 grid gap-4">
                    {details.finalItinerary.map((d, i) => (
                      <li key={`${d.title}-${i}`} className="flex gap-3.5">
                        <span className="grid size-8 shrink-0 place-items-center rounded-full bg-secondary font-display text-xs font-extrabold text-brand">D{d.day || i + 1}</span>
                        <div className="min-w-0 flex-1 border-b pb-3.5 last:border-0 last:pb-0">
                          <p className="font-bold">{d.title}</p>
                          {d.description && <p className="mt-1 text-sm text-muted-foreground">{d.description}</p>}
                          {(d.meals || d.overnight) && (
                            <p className="mt-1.5 text-xs text-brand">
                              {d.meals ? `Meals: ${d.meals}` : ""}{d.meals && d.overnight ? " · " : ""}{d.overnight ? `Stay: ${d.overnight}` : ""}
                            </p>
                          )}
                        </div>
                      </li>
                    ))}
                  </ol>
                </section>
              )}

              {/* Rules & Interactive Packing Checklist */}
              {(details.rulesAndNotes.length > 0 || details.packingChecklist.length > 0) && (
                <section className="rounded-2xl border bg-card p-5 sm:p-6 space-y-5">
                  {details.rulesAndNotes.length > 0 && (
                    <div>
                      <h3 className="font-display text-xl font-extrabold">Important trip instructions</h3>
                      <ul className="mt-3 space-y-2 text-sm text-muted-foreground">
                        {details.rulesAndNotes.map((r, i) => <li key={i} className="flex gap-2"><Check className="mt-0.5 size-4 shrink-0 text-brand" />{r}</li>)}
                      </ul>
                    </div>
                  )}
                  {details.packingChecklist.length > 0 && (
                    <div className={cn(details.rulesAndNotes.length > 0 && "border-t pt-5")}>
                      <h3 className="font-display text-xl font-extrabold">Before-you-go checklist</h3>
                      <ul className="mt-3 grid gap-2 text-sm sm:grid-cols-2">
                        {details.packingChecklist.map((item) => (
                          <li key={item}>
                            <label className="flex cursor-pointer items-start gap-2.5">
                              <input type="checkbox" checked={Boolean(ticked[item])} onChange={() => setTicked((t) => ({ ...t, [item]: !t[item] }))} className="mt-0.5 size-4 accent-[var(--primary)]" />
                              <span className={cn(ticked[item] && "line-through text-muted-foreground")}>{item}</span>
                            </label>
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}
                </section>
              )}
            </>
          ) : (
            <section className="rounded-2xl border border-dashed bg-card p-6 text-sm text-muted-foreground">
              <p className="font-display text-lg font-extrabold text-foreground">Confirmed trip details will appear here</p>
              <p className="mt-1.5 leading-relaxed">
                Your planner will share hotel, transport and itinerary details here as they become available.
              </p>
            </section>
          )}
        </div>

        {/* Right column: Payments, Vouchers, Coordinator, Support */}
        <div className="space-y-6">
          {/* Payment Summary (Live D1) */}
          <section className="rounded-2xl border bg-card p-5 sm:p-6">
            <h3 className="ui-heading flex items-center gap-2 text-lg"><Wallet className="size-5 text-brand" /> Payment status</h3>
            {totalPaid > 0 && (
              <p className="mt-3 text-sm font-semibold text-emerald-700 dark:text-emerald-300">
                {paymentLabel}{confirmed && trip.departureId && !cancelled ? " · Seats reserved" : ""}
              </p>
            )}
            {totalAmount !== null ? (
              <>
                <div className="mt-4 grid grid-cols-3 gap-2 text-center">
                  <div className="rounded-xl bg-muted px-2 py-3">
                    <p className="truncate text-sm font-extrabold tabular-nums">{formatINR(totalAmount)}</p>
                    <p className="text-[0.7rem] text-muted-foreground">{trip.confirmedTotal !== null && trip.confirmedTotal !== undefined ? "Confirmed" : "Estimate"}</p>
                  </div>
                  <div className="rounded-xl bg-emerald-500/12 px-2 py-3">
                    <p className="truncate text-sm font-extrabold text-emerald-700 tabular-nums dark:text-emerald-300">{formatINR(totalPaid)}</p>
                    <p className="text-[0.7rem] text-muted-foreground">Paid</p>
                  </div>
                  <div className={cn("rounded-xl px-2 py-3", due && due > 0 ? "bg-amber-500/12" : "bg-emerald-500/12")}>
                    <p className="truncate text-sm font-extrabold tabular-nums">{due && due > 0 ? formatINR(due) : "Nil"}</p>
                    <p className="text-[0.7rem] text-muted-foreground">{trip.confirmedTotal == null ? "Estimated balance" : "Balance due"}</p>
                  </div>
                </div>
                {totalAmount > 0 && (
                  <div className="mt-3 h-2 overflow-hidden rounded-full bg-muted">
                    <div className="h-full rounded-full bg-emerald-500 transition-all" style={{ width: `${Math.min(100, (totalPaid / totalAmount) * 100)}%` }} />
                  </div>
                )}
              </>
            ) : (
              <p className="mt-3 text-sm text-muted-foreground">Final price will be updated here once confirmed on WhatsApp.</p>
            )}

            {payments.length > 0 && (
              <div className="mt-4 border-t pt-3">
                <p className="text-xs font-bold tracking-wider text-muted-foreground uppercase">Recorded payments</p>
                <ul className="mt-2 divide-y text-sm">
                  {payments.map((p) => (
                    <li key={p.id} className="flex items-center justify-between gap-2 py-2">
                      <span className="min-w-0 text-xs text-muted-foreground">
                        <span className="font-semibold text-foreground uppercase">{p.method}</span> · {new Date(p.createdAt).toLocaleDateString("en-IN", { dateStyle: "medium" })}
                        {p.note ? ` · ${p.note}` : ""}
                      </span>
                      <span className="shrink-0 font-bold tabular-nums">{formatINR(p.amount)}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {!cancelled && trip.row.status !== "completed" && (due !== null ? due > 0 : confirmed && totalPaid > 0) && (
              <ExternalButton
                href={paymentChatLink(trip.row.reference, title, trip.confirmedTotal == null ? null : due)}
                className="mt-4 h-10 w-full gap-2 bg-primary text-sm text-primary-foreground"
              >
                <MessageCircle className="size-4" /> Pay balance on WhatsApp
              </ExternalButton>
            )}
          </section>

          {/* Vouchers & Documents */}
          {details && details.vouchers.length > 0 && (
            <section className="rounded-2xl border bg-card p-5 sm:p-6">
              <h3 className="flex items-center gap-2 font-display text-xl font-extrabold"><FileText className="size-5 text-brand" /> Vouchers &amp; documents</h3>
              <ul className="mt-4 grid gap-2.5">
                  {details.vouchers.filter((v) => isSafeHttpUrl(v.url, true)).map((v, i) => (
                    <li key={`${v.label}-${i}`}>
                      <a
                        href={v.url}
                        target="_blank"
                        rel="noreferrer"
                        className="flex items-center justify-between gap-3 rounded-xl border bg-background px-4 py-3 text-sm font-bold transition hover:border-brand hover:text-brand"
                      >
                        <span className="min-w-0 truncate">{v.label}</span>
                        <span className="inline-flex shrink-0 items-center gap-1 text-xs uppercase text-muted-foreground">{v.category} <ExternalLink className="size-3.5" /></span>
                      </a>
                    </li>
                  ))}
              </ul>
            </section>
          )}

          {/* Trip Coordinator */}
          {details?.coordinator?.name && (
            <section className="rounded-2xl border bg-card p-5 sm:p-6">
              <p className="font-mono text-[0.65rem] font-extrabold tracking-[0.18em] text-brand uppercase">{details.coordinator.role || "Trip Coordinator"}</p>
              <p className="mt-1 font-display text-xl font-extrabold">{details.coordinator.name}</p>
              <div className="mt-4 grid grid-cols-2 gap-2">
                {details.coordinator.whatsapp && (
                  <a
                    href={`https://wa.me/${details.coordinator.whatsapp.replace(/\D/g, "")}?text=${encodeURIComponent(`Hi ${details.coordinator.name}! Reaching out regarding trip ${trip.row.reference} (${title}).`)}`}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex h-10 items-center justify-center gap-1.5 rounded-full bg-[#25D366] text-xs font-bold text-white"
                  >
                    <MessageCircle className="size-4" /> WhatsApp
                  </a>
                )}
                {details.coordinator.phone && (
                  <a href={tel(details.coordinator.phone)} className="inline-flex h-10 items-center justify-center gap-1.5 rounded-full border-2 border-foreground text-xs font-bold">
                    <Phone className="size-4" /> Call
                  </a>
                )}
              </div>
            </section>
          )}

          {/* Puducherry Support Card */}
          <section className="rounded-2xl bg-ink p-5 text-white sm:p-6">
            <h3 className="font-display text-xl font-extrabold">Need help with this trip?</h3>
            <p className="mt-1 text-sm text-white/75">Our Puducherry travel desk is here to assist you ({siteDefaults.phone}).</p>
            <div className="mt-4 grid grid-cols-2 gap-2">
              <a href={whatsappLink(`Hi Through Vacations! A question about my trip ${trip.row.reference} (${title}).`)} target="_blank" rel="noreferrer" className="inline-flex h-11 items-center justify-center gap-2 rounded-full bg-[#25D366] text-sm font-bold text-white">
                <MessageCircle className="size-4" /> WhatsApp
              </a>
              <a href={tel()} className="inline-flex h-11 items-center justify-center gap-2 rounded-full border-2 border-white text-sm font-bold">
                <Phone className="size-4" /> Call
              </a>
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}

function InfoRow({ icon: Icon, k, v }: { icon: React.ComponentType<{ className?: string }>; k: string; v: string }) {
  return (
    <div className="flex gap-3">
      <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-secondary text-brand"><Icon className="size-4" /></span>
      <span className="min-w-0"><dt className="text-xs text-muted-foreground">{k}</dt><dd className="font-semibold">{v}</dd></span>
    </div>
  );
}
