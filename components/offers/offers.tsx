"use client";
import { CardGridSkeleton } from "@/components/ui/loading-skeletons";

import Image from "@/components/ui/loading-image";
import Link from "next/link";
import { useState } from "react";
import { ArrowUpRight, CalendarClock, MessageCircle, Tag } from "lucide-react";
import { SwipeRail } from "@/components/ui/swipe-rail";
import { useLiveOffersList, useLivePackages } from "@/lib/data/live";
import { formatINR, monthName } from "@/lib/site";
import type { Offer, TravelPackage } from "@/lib/types";
import { cn } from "@/lib/utils";

const today = () => new Date().toISOString().slice(0, 10);

/** Offers that are switched on, not expired, and point at a published holiday. */
export function useLiveOffers() {
  const { offers: rawOffers, loaded } = useLiveOffersList();
  const list = useLivePackages();
  const [day] = useState(today);
  const offers = rawOffers
    .filter((o) => o.active && (!o.validUntil || o.validUntil >= day))
    .map((o) => ({ o, p: list.find((p) => p.slug === o.packageSlug) }))
    .filter((x): x is { o: Offer; p: TravelPackage } => !!x.p);
  return { offers, hydrated: loaded };
}

function daysLeft(iso: string) {
  return Math.ceil((new Date(iso).getTime() - new Date(today()).getTime()) / 864e5);
}

export function OfferCard({ o, p, compact }: { o: Offer; p: TravelPackage; compact?: boolean }) {
  const left = o.validUntil ? daysLeft(o.validUntil) : null;
  return (
    <article className="group card-lift flex min-w-0 flex-col overflow-hidden rounded-[1.25rem] border bg-card sm:rounded-[1.5rem]">
      <Link href={`/packages/${p.slug}`} className={cn("relative block overflow-hidden", compact ? "aspect-[16/9]" : "aspect-[16/10] sm:aspect-[4/3]")}>
        <Image src={p.image} alt={p.imageAlt} fill sizes={compact ? "(min-width:1024px) 33vw, 75vw" : "(min-width:1024px) 33vw, 50vw"} className="object-cover transition duration-700 group-hover:scale-105" />
        <span className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-transparent" />
        <span className="glass-tag absolute top-2 left-2 inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[0.58rem] font-bold tracking-wide uppercase sm:top-3 sm:left-3 sm:gap-1.5 sm:px-3 sm:py-1 sm:text-[0.7rem]"><Tag className="size-3 text-sun sm:size-3.5" />{o.badge || "Offer"}</span>
        {left !== null && left <= 14 && <span className="absolute top-2 right-2 rounded-full bg-rose-500 px-2 py-0.5 text-[0.58rem] font-bold text-white sm:top-3 sm:right-3 sm:px-2.5 sm:py-1 sm:text-[0.7rem]">{left <= 1 ? "Last day" : `${left}d left`}</span>}
        <span className="absolute inset-x-2.5 bottom-2 truncate text-[0.65rem] font-semibold text-white sm:inset-x-4 sm:bottom-3 sm:text-sm">{p.durationLabel} · {p.destination}</span>
      </Link>
      <div className="flex flex-1 flex-col p-3 sm:p-5">
        <h3 className="line-clamp-2 text-base leading-tight font-extrabold sm:line-clamp-none sm:text-2xl">{o.title}</h3>
        {!compact && <p className="mt-1.5 hidden text-sm text-muted-foreground sm:mt-2 sm:block">{o.description}</p>}
        <div className="mt-auto pt-3 sm:pt-5">
          <div className="flex flex-col items-start gap-2 border-t-2 border-dashed pt-3 sm:flex-row sm:items-end sm:justify-between sm:gap-3 sm:pt-4">
            <div>
              <p className="text-[0.6rem] text-muted-foreground sm:text-xs">From, per person</p>
              <p className="font-display text-xl leading-none font-extrabold text-brand sm:text-3xl">{o.price ? formatINR(o.price) : "On request"}{o.was && o.price && o.was > o.price ? <span className="ml-1.5 align-middle text-xs font-semibold text-muted-foreground line-through sm:ml-2 sm:text-base">{formatINR(o.was)}</span> : null}</p>
            </div>
            <Link href={`/plan?trip=${p.slug}`} className="inline-flex h-8 shrink-0 items-center gap-1 rounded-full bg-primary px-3 text-xs font-bold text-primary-foreground transition hover:bg-sun hover:text-sun-foreground sm:h-10 sm:gap-1.5 sm:px-4 sm:text-sm">Claim <ArrowUpRight className="size-3.5 sm:size-4" /></Link>
          </div>
          {o.validUntil && <p className="mt-2 hidden items-center gap-1.5 text-xs text-muted-foreground sm:flex"><CalendarClock className="size-3.5" /> Valid until {new Date(o.validUntil).toLocaleDateString("en-IN", { dateStyle: "medium" })}</p>}
        </div>
      </div>
    </article>
  );
}

export function OffersGrid() {
  const { offers, hydrated } = useLiveOffers();
  if (!hydrated) return <CardGridSkeleton label="Loading offers…" />;
  if (!offers.length)
    return (
      <div className="rounded-[1.5rem] border border-dashed bg-card p-10 text-center">
        <Tag className="mx-auto size-8 text-brand" />
        <p className="mt-3 text-xl font-extrabold">New offers are on the way</p>
        <p className="mt-1 text-sm text-muted-foreground">Subscribe at the bottom of the page and we will send them first.</p>
      </div>
    );
  return (
    <div className="grid grid-cols-2 gap-2.5 sm:gap-6 lg:grid-cols-3">
      {offers.map(({ o, p }) => <OfferCard key={o.id} o={o} p={p} />)}
      <Link href="/plan" className="group grain relative col-span-2 flex flex-col justify-between overflow-hidden rounded-[1.5rem] bg-primary p-5 text-white transition hover:-translate-y-1 sm:col-span-1 sm:min-h-80 sm:p-6">
        <MessageCircle className="size-7 text-sun sm:size-8" />
        <div className="mt-4 sm:mt-0">
          <p className="font-display text-2xl leading-tight font-extrabold sm:text-3xl">Your own deal</p>
          <p className="mt-1.5 text-xs text-white/80 sm:mt-2 sm:text-sm">Tell us where, when and your budget per person. We find the best value dates and stays for you.</p>
          <span className="mt-4 inline-flex h-10 items-center gap-1.5 rounded-full bg-sun px-5 text-xs font-bold text-sun-foreground transition group-hover:bg-white sm:mt-5 sm:text-sm">Get a custom quote <ArrowUpRight className="size-4" /></span>
        </div>
      </Link>
    </div>
  );
}

/** The three months ahead, each with the holidays at their best then. */
export function SeasonalPicks() {
  const list = useLivePackages();
  const [month] = useState(() => new Date().getMonth() + 1);
  const months = [0, 1, 2].map((i) => ((month - 1 + i) % 12) + 1);
  // Each month leads with places not already shown for an earlier month, so the three lists differ.
  const shown = new Set<string>();
  const picksFor = months.map((m) => {
    const fit = list.filter((p) => p.bestMonths.includes(m));
    const picks = [...fit.filter((p) => !shown.has(p.slug)), ...fit.filter((p) => shown.has(p.slug))].slice(0, 4);
    picks.forEach((p) => shown.add(p.slug));
    return picks;
  });
  return (
    <SwipeRail
      label="Seasonal picks by month"
      hint="Swipe months"
      desktopGridClassName="lg:grid lg:grid-cols-3 lg:gap-5 lg:overflow-visible"
    >
      {months.map((m, i) => {
        const picks = picksFor[i];
        return (
          <div key={m} className={cn("w-[78vw] max-w-[300px] shrink-0 snap-start rounded-[1.35rem] p-4 sm:rounded-[1.5rem] sm:p-6 lg:w-auto lg:max-w-none", i === 0 ? "bg-primary text-white" : "border bg-card")}>
            <p className={cn("text-xs font-bold tracking-[0.2em] uppercase", i === 0 ? "text-sun" : "text-brand")}>{i === 0 ? "This month" : i === 1 ? "Next month" : "Coming up"}</p>
            <p className="mt-1 font-display text-2xl font-extrabold sm:text-3xl">{monthName(m)}</p>
            <ul className="mt-3.5 space-y-1.5 sm:mt-4 sm:space-y-2">
              {picks.map((p) => (
                <li key={p.slug}>
                  <Link href={`/packages/${p.slug}`} className={cn("flex items-center gap-3 rounded-xl p-1.5 pr-2 transition", i === 0 ? "hover:bg-white/10" : "hover:bg-secondary")}>
                    <Image src={p.image} alt="" width={56} height={56} className="size-11 rounded-lg object-cover sm:size-12" />
                    <span className="min-w-0 flex-1"><span className="block truncate text-sm font-semibold sm:text-base">{p.title}</span><span className={cn("block text-xs", i === 0 ? "text-white/70" : "text-muted-foreground")}>{p.durationLabel}</span></span>
                    <ArrowUpRight className={cn("size-4 shrink-0", i === 0 ? "text-sun" : "text-brand")} />
                  </Link>
                </li>
              ))}
              {!picks.length && <li className="text-sm opacity-70">Ask us for ideas for this month.</li>}
            </ul>
          </div>
        );
      })}
    </SwipeRail>
  );
}

/** Compact strip for the homepage; hidden when there are no live offers. */
export function OffersStrip() {
  const { offers, hydrated } = useLiveOffers();
  if (!hydrated) return <CardGridSkeleton label="Loading offers…" className="mx-auto max-w-7xl px-4 pt-14 sm:px-6" />;
  if (!offers.length) return null;
  return (
    <section className="mx-auto max-w-7xl px-3.5 pt-9 sm:px-6 sm:pt-14 lg:pt-24" aria-label="Current offers">
      <div className="flex flex-wrap items-end justify-between gap-2.5 lg:gap-4">
        <div>
          <p className="mb-1.5 inline-flex items-center gap-1.5 rounded-full bg-sun px-2.5 py-0.5 text-[0.58rem] font-bold tracking-[0.16em] text-sun-foreground uppercase sm:mb-3 sm:px-3 sm:py-1 sm:text-[0.65rem] lg:mb-4 lg:gap-2 lg:px-3.5 lg:py-1.5 lg:text-[0.7rem] lg:tracking-[0.18em]"><Tag className="size-3 lg:size-3.5" /> Offers</p>
          <h2 className="text-[1.6rem] leading-[1.05] font-extrabold sm:text-4xl lg:text-6xl lg:leading-[1.02]">Deals <span className="accent-word text-brand">worth</span> packing for</h2>
        </div>
        <Link href="/offers" className="inline-flex h-8 items-center gap-1.5 rounded-full border-2 border-foreground px-3.5 text-[0.72rem] font-bold transition hover:bg-foreground hover:text-background sm:h-10 sm:gap-2 sm:px-5 sm:text-xs lg:h-11 lg:px-6 lg:text-sm">All offers <ArrowUpRight className="size-3.5 lg:size-4" /></Link>
      </div>
      <SwipeRail
        label="Current offers"
        className="mt-4 sm:mt-6 lg:mt-8"
        hint="Swipe deals"
        desktopGridClassName="sm:grid sm:grid-cols-2 sm:gap-5 sm:overflow-visible lg:grid-cols-3"
      >
        {offers.slice(0, 6).map(({ o, p }) => (
          <div key={o.id} className="w-[74vw] max-w-[270px] shrink-0 snap-start sm:w-auto sm:max-w-none">
            <OfferCard o={o} p={p} compact />
          </div>
        ))}
      </SwipeRail>
    </section>
  );
}
