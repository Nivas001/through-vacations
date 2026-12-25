"use client";

import Image from "next/image";
import Link from "next/link";
import { useMemo, useState } from "react";
import {
  ArrowRight, AtSign, Award, BadgeCheck, Camera, CheckCircle2, Coffee, Compass, Gift, HeartHandshake, Mail, MapPin,
  MessageCircle, Play, Radio, Search, ShieldAlert, Users, Video,
} from "lucide-react";
import { COMPANY, IG, siteDefaults, whatsappLink } from "@/lib/site";
import {
  CREATOR_PROGRAMME_FAQS,
  CREATOR_PROGRAMME_RULES,
  type CreatorBatch,
} from "@/lib/creators/types";
import { StudioAccordionItem, StudioInput } from "./creator-studio-controls";

const PLATFORMS = [
  {
    name: "YouTube",
    tagline: "Vlogs, travel films & Shorts",
    icon: Play,
    accent: "border-red-200 bg-red-50 text-red-600",
  },
  {
    name: "Instagram",
    tagline: "Reels, Stories & visual carousels",
    icon: AtSign,
    accent: "border-pink-200 bg-pink-50 text-pink-600",
  },
  {
    name: "Twitch & Live",
    tagline: "IRL streams & community travel",
    icon: Radio,
    accent: "border-purple-200 bg-purple-50 text-purple-600",
  },
  {
    name: "Photo & Film",
    tagline: "Editorial stills & drone cinema",
    icon: Camera,
    accent: "border-amber-200 bg-amber-50 text-amber-700",
  },
];

const OBJECTIVES = [
  "Connect travel enthusiasts and content creators across India.",
  "Curate photogenic, story-rich destination batches.",
  "Champion authentic, unscripted travel storytelling.",
  "Build a verified community of partnered travel creators.",
  "Promote responsible and sustainable coastal & heritage tourism.",
  "Support long-term collaborations between creators and travel brands.",
  "Give emerging creators real portfolio trips and brand exposure.",
];

const WHO_CAN_APPLY = [
  { icon: Video, label: "YouTubers & Travel Vloggers", note: "Long-form episodes & Shorts", tone: "bg-red-50 text-red-600" },
  { icon: AtSign, label: "Instagram Reels Creators", note: "Aesthetic edits & daily stories", tone: "bg-pink-50 text-pink-600" },
  { icon: Radio, label: "Twitch & IRL Streamers", note: "Live community adventures", tone: "bg-purple-50 text-purple-600" },
  { icon: Camera, label: "Photographers & Filmmakers", note: "Editorial stills & gimbal cinema", tone: "bg-amber-50 text-amber-700" },
  { icon: Coffee, label: "Lifestyle & Culture Creators", note: "Cafes, fashion & heritage", tone: "bg-blue-50 text-[#1e4be6]" },
  { icon: Compass, label: "Food & Experience Creators", note: "Local cuisine & hidden gems", tone: "bg-emerald-50 text-emerald-700" },
  { icon: Users, label: "Emerging Storytellers", note: "Passionate beginners welcome", tone: "bg-indigo-50 text-indigo-600" },
  { icon: HeartHandshake, label: "Group Travel Enthusiasts", note: "Collaborative & community-first", tone: "bg-sky-50 text-sky-700" },
];

const ELIGIBILITY = [
  "Applicants must be at least 18 years old.",
  "Provide accurate personal & emergency contact info.",
  "Have at least one active public social channel.",
  "Passionate about filming & sharing travel stories.",
  "Comfortable participating in group activities.",
  "Agree to programme rules, safety & deadlines.",
];

const HOW_IT_WORKS = [
  { step: "01", title: "Apply Online", desc: "Complete the 5-step Creator Studio application with your channels and best work." },
  { step: "02", title: "Instant Token", desc: "Receive your unique Application Token (TV-CR-2026-XXXX) immediately on submit." },
  { step: "03", title: "Editorial Review", desc: "Our curation team reviews your storytelling quality, consistency, and travel fit." },
  { step: "04", title: "Selection & Badge", desc: "Selected creators are notified via Email/WhatsApp and unlock their Partnered Creator badge." },
  { step: "05", title: "Confirm Seat", desc: "Review exact batch dates, inclusions, exclusions, and confirm your participation." },
  { step: "06", title: "Pre-Trip Brief", desc: "Receive the full itinerary, shot list guidance, and group meet-up details." },
  { step: "07", title: "Travel & Create", desc: "Explore together, shoot unforgettable stories, and publish agreed deliverables." },
];

const EXPECTATIONS = [
  "Create at least one Instagram Reel or equivalent short-form video.",
  "Share at least three Instagram Stories or live trip updates.",
  "Tag the official Through Vacations account (@throughvacations).",
  "Mention Through Vacations in agreed travel-related content.",
  "Share original high-resolution photos or clips where agreed.",
  "Participate actively in planned group experiences.",
  "Submit agreed deliverables within the communicated deadline.",
];

export function CreatorHubClient({ batches }: { batches: CreatorBatch[] }) {
  const activeBatches = batches;
  /** Undefined while every trip is closed; people can still apply for a future one. */
  const featuredBatch: CreatorBatch | undefined = activeBatches.find((b) => b.featured) ?? activeBatches[0];

  const [faqQuery, setFaqQuery] = useState("");

  const filteredFaqs = useMemo(() => {
    const q = faqQuery.trim().toLowerCase();
    if (!q) return CREATOR_PROGRAMME_FAQS;
    return CREATOR_PROGRAMME_FAQS.filter(
      (f) => f.q.toLowerCase().includes(q) || f.a.toLowerCase().includes(q),
    );
  }, [faqQuery]);

  const applyHref = (batch?: CreatorBatch) =>
    batch ? `/creator-opportunities/apply?batch=${encodeURIComponent(batch.id)}` : "/creator-opportunities/apply";

  return (
    <div className="bg-[#f8f9fb] pb-24 text-slate-900 selection:bg-[#ffd23f] selection:text-slate-950">
      {/* 1. LUMINOUS EDITORIAL CREATOR STUDIO HERO */}
      <section className="relative overflow-hidden border-b border-slate-200/80 bg-gradient-to-b from-white via-[#f9fbff] to-[#f8f9fb]">
        <div
          aria-hidden
          className="pointer-events-none absolute -top-28 right-0 h-[420px] w-[520px] rounded-full bg-[radial-gradient(circle,rgba(30,75,230,0.09),transparent_68%)]"
        />
        <div
          aria-hidden
          className="pointer-events-none absolute bottom-0 left-0 h-[340px] w-[420px] rounded-full bg-[radial-gradient(circle,rgba(255,210,63,0.16),transparent_70%)]"
        />

        <div className="mx-auto max-w-7xl px-4 pt-12 pb-16 sm:px-6 lg:px-8 lg:pt-18 lg:pb-22">
          <div className="grid gap-12 lg:grid-cols-[1.12fr_0.88fr] lg:items-center">
            <div>
              <div className="inline-flex items-center gap-2 rounded-full border border-[#1e4be6]/20 bg-[#1e4be6]/8 px-4 py-1.5 text-[11px] font-bold tracking-[0.18em] text-[#1e4be6] uppercase">
                Official Creator Partner Programme
              </div>

              <h1 className="mt-5 font-display text-4xl leading-[1.03] font-extrabold tracking-[-0.03em] text-slate-950 sm:text-5xl lg:text-[3.75rem]">
                Create Stories That{" "}
                <span className="text-[#1e4be6]">Move People.</span>
              </h1>

              <p className="mt-5 max-w-xl text-base leading-relaxed text-slate-600 sm:text-lg">
                Built for <strong className="text-slate-900">YouTubers, Twitch streamers, Instagram Reels creators, photographers, and filmmakers</strong>. Travel to curated destinations with Through Vacations, collaborate with fellow creators, and earn your verified{" "}
                <span className="font-semibold text-[#1e4be6]">Partnered Creator</span> badge.
              </p>

              {/* Platform Identity Strip */}
              <div className="mt-7 grid grid-cols-2 gap-3 sm:grid-cols-4">
                {PLATFORMS.map(({ name, tagline, icon: Icon, accent }) => (
                  <div
                    key={name}
                    className="rounded-2xl border border-slate-200/90 bg-white p-3.5 shadow-[0_2px_10px_rgba(15,23,42,0.03)]"
                  >
                    <span className={`inline-flex size-8 items-center justify-center rounded-xl border ${accent}`}>
                      <Icon className="size-4" />
                    </span>
                    <div className="mt-2.5 text-xs font-extrabold text-slate-900">{name}</div>
                    <div className="text-[11px] leading-snug text-slate-500">{tagline}</div>
                  </div>
                ))}
              </div>

              <div className="mt-8 flex flex-wrap items-center gap-3">
                <Link
                  href={applyHref(featuredBatch)}
                  className="inline-flex h-12 cursor-pointer items-center gap-2 rounded-full bg-[#1e4be6] px-7 text-sm font-bold text-white shadow-md shadow-[#1e4be6]/20 transition hover:bg-[#1a3fc4]"
                >
                  Sign Up for Content Creation <ArrowRight className="size-4" />
                </Link>
                <a
                  href="#opportunities"
                  className="inline-flex h-12 cursor-pointer items-center gap-2 rounded-full border border-slate-300 bg-white px-6 text-sm font-bold text-slate-800 transition hover:border-slate-400 hover:bg-slate-50"
                >
                  {featuredBatch ? "Explore Featured Trip" : "Upcoming Trips"}
                </a>
                <Link
                  href="/creator-opportunities/track"
                  className="inline-flex h-12 cursor-pointer items-center gap-2 rounded-full px-4 text-sm font-bold text-[#1e4be6] transition hover:bg-[#1e4be6]/8"
                >
                  Track Application <ArrowRight className="size-3.5" />
                </Link>
              </div>
            </div>

            {/* Right: Editorial Hero Photo + Floating Creator Partner Pass */}
            <div className="space-y-4">
              <div className="relative aspect-[16/11] overflow-hidden rounded-[2rem] border border-slate-200/90 bg-white shadow-[0_20px_50px_rgba(15,23,42,0.08)]">
                <Image
                  src="/media/creators/hero-creator.webp"
                  alt="Travel creator filming along a dramatic coastline at golden hour"
                  fill
                  priority
                  sizes="(min-width: 1024px) 44vw, 100vw"
                  className="object-cover"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-slate-950/65 via-transparent to-transparent" />
                <div className="absolute top-4 right-4 inline-flex items-center gap-1.5 rounded-full bg-white/95 px-3.5 py-1.5 text-[11px] font-extrabold text-emerald-700 shadow-sm backdrop-blur-sm">
                  <span className="size-2 rounded-full bg-emerald-500" /> {featuredBatch ? "Applications Open" : "Apply for Future Trips"}
                </div>
                <div className="absolute right-5 bottom-5 left-5 text-white">
                  <div className="font-mono text-[10px] font-bold tracking-[0.18em] text-[#ffd23f] uppercase">
                    Through Vacations Creator Community
                  </div>
                  <div className="mt-0.5 font-display text-xl font-extrabold">
                    Travel, explore, create, connect
                  </div>
                </div>
              </div>

              {/* Clean Light Partner Pass Strip */}
              <div className="grid grid-cols-2 gap-3 rounded-[1.5rem] border border-slate-200/90 bg-white p-4 shadow-xs sm:grid-cols-3">
                <div className="rounded-xl bg-slate-50 p-3">
                  <div className="font-mono text-[10px] font-bold tracking-wider text-slate-500 uppercase">
                    Featured Batch
                  </div>
                  <div className="mt-1 font-display text-sm font-extrabold text-slate-900">
                    {featuredBatch?.destination ?? "Coming soon"}
                  </div>
                  <div className="text-[11px] text-slate-500">{featuredBatch?.durationLabel ?? "Next trip to be announced"}</div>
                </div>
                <div className="rounded-xl bg-slate-50 p-3">
                  <div className="font-mono text-[10px] font-bold tracking-wider text-slate-500 uppercase">
                    Token Format
                  </div>
                  <div className="mt-1 font-mono text-xs font-black text-[#1e4be6]">
                    TV-CR-2026-XXXX
                  </div>
                  <div className="text-[11px] text-slate-500">Live Profile Sync</div>
                </div>
                <div className="col-span-2 rounded-xl border border-amber-200/80 bg-amber-50/70 p-3 sm:col-span-1">
                  <div className="flex items-center gap-1 font-mono text-[10px] font-bold tracking-wider text-amber-800 uppercase">
                    <BadgeCheck className="size-3.5 text-amber-600" /> Partner Badge
                  </div>
                  <div className="mt-1 text-xs font-bold text-slate-900">
                    Selected Creators
                  </div>
                  <div className="text-[11px] text-slate-600">Unlocked in /profile</div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 2. ABOUT & WHO CAN APPLY (PICTORIAL EDITORIAL SPLIT) */}
      <section className="mx-auto max-w-7xl px-4 pt-20 sm:px-6 lg:px-8">
        <div className="grid gap-10 lg:grid-cols-[0.95fr_1.05fr] lg:items-center">
          {/* Pictorial Community Frame */}
          <div className="overflow-hidden rounded-[2rem] border border-slate-200/90 bg-white shadow-sm">
            <div className="relative aspect-[4/3] w-full">
              <Image
                src="/media/creators/creators-community.webp"
                alt="Travel creators exploring dramatic landscapes together"
                fill
                sizes="(min-width: 1024px) 45vw, 100vw"
                className="object-cover"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-slate-950/75 via-slate-950/15 to-transparent" />
              <div className="absolute right-6 bottom-6 left-6">
                <span className="inline-flex items-center gap-1.5 rounded-full bg-white/95 px-3 py-1 text-[11px] font-bold text-slate-900 shadow-xs">
                  <Users className="size-3.5 text-[#1e4be6]" /> Built for Storytellers at Every Stage
                </span>
                <p className="mt-2 font-display text-2xl font-extrabold text-white">
                  Every journey has a frame worth sharing.
                </p>
              </div>
            </div>
            <div className="p-6">
              <p className="font-mono text-xs font-bold tracking-[0.16em] text-[#1e4be6] uppercase">
                Why Creators Join Us
              </p>
              <ul className="mt-3.5 grid gap-2.5 sm:grid-cols-2">
                {OBJECTIVES.map((obj) => (
                  <li key={obj} className="flex items-start gap-2 text-xs leading-relaxed text-slate-600">
                    <CheckCircle2 className="mt-0.5 size-3.5 shrink-0 text-[#1e4be6]" />
                    <span>{obj}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>

          {/* Right: Creator Archetypes + Eligibility */}
          <div className="space-y-6">
            <div>
              <p className="font-mono text-xs font-bold tracking-[0.18em] text-[#1e4be6] uppercase">
                Who Can Apply
              </p>
              <h2 className="mt-2 font-display text-3xl font-extrabold tracking-tight text-slate-950 sm:text-4xl">
                Whether you have 1K or 1M followers, craft wins here.
              </h2>
              <p className="mt-3 text-sm leading-relaxed text-slate-600 sm:text-base">
                We curate mixed creator cohorts so vloggers, photographers, live streamers, and emerging storytellers can collaborate on real trips.
              </p>
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              {WHO_CAN_APPLY.map(({ icon: Icon, label, note, tone }) => (
                <div
                  key={label}
                  className="flex items-start gap-3.5 rounded-2xl border border-slate-200/90 bg-white p-4 shadow-[0_2px_8px_rgba(15,23,42,0.03)] transition hover:border-slate-300"
                >
                  <div className={`flex size-10 shrink-0 items-center justify-center rounded-xl ${tone}`}>
                    <Icon className="size-5" />
                  </div>
                  <div className="min-w-0">
                    <div className="text-sm font-bold text-slate-900">{label}</div>
                    <div className="mt-0.5 text-xs text-slate-500">{note}</div>
                  </div>
                </div>
              ))}
            </div>

            <div className="rounded-2xl border border-blue-200/80 bg-blue-50/60 p-5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="font-display text-base font-extrabold text-slate-900">
                  Basic Eligibility Checklist
                </h3>
                <span className="rounded-full bg-emerald-100 px-2.5 py-0.5 text-[11px] font-bold text-emerald-800">
                  18+ · Open Nationwide
                </span>
              </div>
              <ul className="mt-3.5 grid gap-2 sm:grid-cols-2">
                {ELIGIBILITY.map((item) => (
                  <li key={item} className="flex items-start gap-2 text-xs text-slate-700">
                    <CheckCircle2 className="mt-0.5 size-3.5 shrink-0 text-emerald-600" />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      </section>

      {/* 3. FEATURED CREATOR EXPERIENCE — PONDICHERRY 1N/2D (FIXED: ZERO PHOTO STRETCH) */}
      {!featuredBatch && (
        <section id="opportunities" className="mx-auto max-w-7xl scroll-mt-24 px-4 pt-24 sm:px-6 lg:px-8">
          <div className="rounded-[2rem] border border-slate-200/90 bg-white p-8 shadow-md sm:p-12">
            <h2 className="font-display text-3xl font-extrabold tracking-tight text-slate-950 sm:text-4xl">No creator trip is open right now</h2>
            <p className="mt-3 max-w-2xl text-base leading-relaxed text-slate-600">You can still apply. We will match you with the next trip and message you when its dates are set.</p>
            <Link href={applyHref()} className="mt-6 inline-flex h-12 items-center gap-2 rounded-full bg-[#1e4be6] px-7 text-sm font-bold text-white transition hover:bg-[#1a3fc4]">
              Apply for a future trip <ArrowRight className="size-4" />
            </Link>
          </div>
        </section>
      )}
      {featuredBatch && <section id="opportunities" className="mx-auto max-w-7xl scroll-mt-24 px-4 pt-24 sm:px-6 lg:px-8">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="font-mono text-xs font-bold tracking-[0.18em] text-[#1e4be6] uppercase">
              Featured Creator Batch
            </p>
            <h2 className="mt-1.5 font-display text-3xl font-extrabold tracking-tight text-slate-950 sm:text-4xl">
              {featuredBatch.title}
            </h2>
          </div>
          <span className="inline-flex items-center gap-1.5 rounded-full border border-[#1e4be6]/25 bg-[#1e4be6]/8 px-4 py-1.5 text-xs font-bold text-[#1e4be6]">
            <MapPin className="size-3.5" /> {featuredBatch.destination} · {featuredBatch.durationLabel}
          </span>
        </div>

        {/* lg:items-start + fixed-aspect sticky image guarantees opening Exclusions NEVER stretches the photo */}
        <div className="mt-8 grid gap-8 lg:grid-cols-[0.92fr_1.08fr] lg:items-start">
          {/* Self-contained fixed-aspect photo card */}
          <div className="overflow-hidden rounded-[2rem] border border-slate-200/90 bg-white shadow-md lg:sticky lg:top-28">
            <div className="relative aspect-[4/4.6] w-full">
              <Image
                src="/media/creators/pondicherry-editorial.webp"
                alt="Yellow heritage doorway and French Quarter street in Pondicherry"
                fill
                sizes="(min-width: 1024px) 42vw, 100vw"
                className="object-cover"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-slate-950/85 via-slate-950/20 to-transparent" />
              <div className="absolute right-6 bottom-6 left-6 text-white">
                <div className="inline-flex items-center gap-1.5 rounded-full bg-[#ffd23f] px-3.5 py-1 text-[11px] font-extrabold text-slate-950">
                  {featuredBatch.durationLabel} · Creator Group Trip
                </div>
                <p className="mt-2.5 text-sm leading-relaxed text-white/95">
                  {featuredBatch.summary}
                </p>
                <div className="mt-3.5 flex flex-wrap gap-2 text-xs">
                  <span className="rounded-lg bg-white/15 px-3 py-1.5 text-white backdrop-blur-md">
                    Dates: {featuredBatch.travelDatesLabel}
                  </span>
                  <span className="rounded-lg bg-white/15 px-3 py-1.5 text-white backdrop-blur-md">
                    Fee: {featuredBatch.feeDisplayText}
                  </span>
                </div>
              </div>
            </div>
          </div>

          {/* Independent Details Column */}
          <div className="space-y-6 rounded-[2rem] border border-slate-200/90 bg-white p-6 shadow-sm sm:p-8">
            <div className="grid gap-6 sm:grid-cols-2">
              <div>
                <h3 className="font-mono text-xs font-bold tracking-[0.16em] text-[#1e4be6] uppercase">
                  Package Highlights
                </h3>
                <ul className="mt-3.5 space-y-2.5">
                  {featuredBatch.highlights.map((h) => (
                    <li key={h} className="flex items-start gap-2.5 text-xs leading-relaxed text-slate-700 sm:text-sm">
                      <CheckCircle2 className="mt-0.5 size-4 shrink-0 text-emerald-600" />
                      <span>{h}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="space-y-6">
                <div>
                  <h3 className="font-mono text-xs font-bold tracking-[0.16em] text-[#1e4be6] uppercase">
                    Curated Experiences
                  </h3>
                  <ul className="mt-3.5 space-y-2.5">
                    {featuredBatch.experiences.map((exp) => (
                      <li key={exp} className="flex items-start gap-2.5 text-xs leading-relaxed text-slate-700 sm:text-sm">
                        <Compass className="mt-0.5 size-4 shrink-0 text-[#1e4be6]" />
                        <span>{exp}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="rounded-2xl border border-amber-200 bg-amber-50/60 p-4">
                  <div className="flex items-center gap-2 text-xs font-extrabold tracking-wider text-amber-900 uppercase">
                    <Gift className="size-4 text-amber-600" /> Creator Welcome Kit
                  </div>
                  <div className="mt-3 flex flex-wrap gap-1.5">
                    {featuredBatch.welcomeKit.map((item) => (
                      <span
                        key={item}
                        className="rounded-full border border-amber-200 bg-white px-3 py-1 text-[11px] font-semibold text-slate-800"
                      >
                        {item}
                      </span>
                    ))}
                  </div>
                  <p className="mt-2.5 text-[11px] text-slate-500">
                    Welcome kit items are subject to final confirmed batch details.
                  </p>
                </div>
              </div>
            </div>

            {/* Isolated Exclusions Accordion — never affects the left photo */}
            <StudioAccordionItem
              title="Important Package Information & Exclusions"
              icon={<ShieldAlert className="size-4 text-amber-600" />}
            >
              <ul className="space-y-2 text-xs leading-relaxed text-slate-600">
                {featuredBatch.exclusions.map((ex) => (
                  <li key={ex} className="flex items-start gap-2">
                    <span className="mt-1.5 size-1.5 shrink-0 rounded-full bg-amber-500" />
                    <span>{ex}</span>
                  </li>
                ))}
              </ul>
            </StudioAccordionItem>

            <div className="flex flex-wrap items-center justify-between gap-4 border-t border-slate-100 pt-5">
              <div>
                <div className="font-mono text-[10px] font-bold tracking-wider text-slate-500 uppercase">
                  Participation Fee
                </div>
                <div className="mt-0.5 text-sm font-extrabold text-slate-900">
                  {featuredBatch.feeDisplayText}
                </div>
              </div>
              <Link
                href={applyHref(featuredBatch)}
                className="inline-flex h-12 cursor-pointer items-center gap-2 rounded-full bg-[#1e4be6] px-7 text-sm font-bold text-white shadow-md shadow-[#1e4be6]/20 transition hover:bg-[#1a3fc4]"
              >
                Apply for {featuredBatch.destination} <ArrowRight className="size-4" />
              </Link>
            </div>
          </div>
        </div>

        {/* Additional Batches (when admins publish Goa / Munnar / etc.) */}
        {activeBatches.length > 1 && (
          <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {activeBatches
              .filter((b) => b.id !== featuredBatch.id)
              .map((batch) => (
                <div
                  key={batch.id}
                  className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-5 shadow-xs transition hover:border-slate-300"
                >
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-mono text-xs font-bold text-[#1e4be6] uppercase">
                        {batch.destination}
                      </span>
                      <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-[11px] font-semibold text-slate-600">
                        {batch.durationLabel}
                      </span>
                    </div>
                    <h3 className="mt-2 font-display text-lg font-extrabold text-slate-900">
                      {batch.title}
                    </h3>
                    <p className="mt-1.5 text-xs leading-relaxed text-slate-600">{batch.summary}</p>
                  </div>
                  <Link
                    href={applyHref(batch)}
                    className="mt-4 inline-flex cursor-pointer items-center gap-1.5 text-xs font-bold text-[#1e4be6] hover:underline"
                  >
                    Apply for {batch.destination} <ArrowRight className="size-3.5" />
                  </Link>
                </div>
              ))}
          </div>
        )}
      </section>}

      {/* 4. HOW IT WORKS & DELIVERABLES (WITH PRODUCTION PHOTO) */}
      <section className="mx-auto max-w-7xl px-4 pt-24 sm:px-6 lg:px-8">
        <div className="grid gap-10 lg:grid-cols-[1.15fr_0.85fr] lg:items-center">
          <div>
            <p className="font-mono text-xs font-bold tracking-[0.18em] text-[#1e4be6] uppercase">
              Production Workflow
            </p>
            <h2 className="mt-2 font-display text-3xl font-extrabold tracking-tight text-slate-950 sm:text-4xl">
              From application to shooting on location in 7 steps
            </h2>
            <p className="mt-3 max-w-xl text-sm leading-relaxed text-slate-600">
              Transparent selection, zero guesswork, and real-time tracking from the moment your token is generated.
            </p>
          </div>
          <div className="relative aspect-[16/10] overflow-hidden rounded-[1.75rem] border border-slate-200 bg-white shadow-sm">
            <Image
              src="/media/creators/workflow-shoot.webp"
              alt="Creator camera and tripod set up on a coastal beach shoot"
              fill
              sizes="(min-width: 1024px) 40vw, 100vw"
              className="object-cover"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-slate-950/65 via-transparent to-transparent" />
            <div className="absolute bottom-4 left-4 rounded-full bg-white/95 px-3.5 py-1 text-[11px] font-bold text-slate-900 shadow-xs">
              On-Location Creator Shoots · Real Itineraries
            </div>
          </div>
        </div>

        <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {HOW_IT_WORKS.map((item) => (
            <div
              key={item.step}
              className="rounded-2xl border border-slate-200/90 bg-white p-5 shadow-[0_2px_8px_rgba(15,23,42,0.03)] transition hover:border-slate-300"
            >
              <div className="inline-flex rounded-lg bg-[#1e4be6]/10 px-2.5 py-0.5 font-mono text-xs font-black text-[#1e4be6]">
                STEP {item.step}
              </div>
              <h3 className="mt-3 font-display text-base font-extrabold text-slate-900">
                {item.title}
              </h3>
              <p className="mt-1.5 text-xs leading-relaxed text-slate-600">{item.desc}</p>
            </div>
          ))}
        </div>

        <div className="mt-8 rounded-[2rem] border border-slate-200/90 bg-white p-6 shadow-sm sm:p-8">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h3 className="font-display text-xl font-extrabold text-slate-900">
                Creator Deliverables &amp; Participation Expectations
              </h3>
              <p className="mt-1 text-xs text-slate-500">
                All exact deliverables, deadlines, and platform formats are shared in writing before confirmation.
              </p>
            </div>
            <span className="inline-flex items-center gap-1.5 rounded-full border border-[#1e4be6]/25 bg-[#1e4be6]/8 px-4 py-1.5 text-xs font-bold text-[#1e4be6]">
              <Award className="size-3.5" /> Official Tag: @throughvacations
            </span>
          </div>
          <ul className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {EXPECTATIONS.map((exp) => (
              <li key={exp} className="flex items-start gap-2.5 text-xs leading-relaxed text-slate-700">
                <CheckCircle2 className="mt-0.5 size-4 shrink-0 text-[#1e4be6]" />
                <span>{exp}</span>
              </li>
            ))}
          </ul>
        </div>
      </section>

      {/* 5. DEDICATED CREATOR SIGN-UP STUDIO CTA */}
      <section id="apply" className="mx-auto max-w-5xl scroll-mt-24 px-4 pt-24 sm:px-6 lg:px-8">
        <div className="relative overflow-hidden rounded-[2rem] border border-[#1e4be6]/20 bg-gradient-to-br from-[#0d1b4a] via-[#163394] to-[#1e4be6] p-8 text-center text-white shadow-[0_24px_60px_-20px_rgba(30,75,230,0.45)] sm:p-12">
          <div aria-hidden className="pointer-events-none absolute -top-20 -right-20 size-64 rounded-full bg-[#ffd23f]/20 blur-3xl" />
          <div aria-hidden className="pointer-events-none absolute -bottom-24 -left-16 size-72 rounded-full bg-sky-400/20 blur-3xl" />

          <p className="relative inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/10 px-4 py-1.5 font-mono text-[11px] font-bold tracking-[0.18em] text-[#ffd23f] uppercase">
            Apply Online · 5-Step Creator Studio
          </p>
          <h2 className="relative mt-4 font-display text-3xl font-extrabold tracking-tight sm:text-4xl lg:text-5xl">
            Ready to Film Your Next Story?
          </h2>
          <p className="relative mx-auto mt-3 max-w-xl text-sm leading-relaxed text-blue-100/90 sm:text-base">
            Complete our dedicated Creator Sign-Up Studio in ~3 minutes and receive your unique Application Token immediately on submit.
          </p>
          <div className="relative mt-7 flex flex-wrap items-center justify-center gap-3">
            <Link
              href={applyHref(featuredBatch)}
              className="inline-flex h-12 items-center gap-2 rounded-full bg-[#ffd23f] px-8 text-sm font-extrabold text-slate-950 shadow-lg transition hover:brightness-105"
            >
              Sign Up for Content Creation <ArrowRight className="size-4" />
            </Link>
            <Link
              href="/creator-opportunities/track"
              className="inline-flex h-12 items-center gap-2 rounded-full border border-white/30 bg-white/10 px-6 text-sm font-bold text-white backdrop-blur-xs transition hover:bg-white/20"
            >
              Track Application <ArrowRight className="size-3.5" />
            </Link>
          </div>
        </div>
      </section>

      {/* 6. RULES & REGULATIONS (SPLIT VISUAL + INDEPENDENT ACCORDIONS — ZERO SIBLING STRETCH) */}
      <section id="rules" className="mx-auto max-w-7xl scroll-mt-24 px-4 pt-24 sm:px-6 lg:px-8">
        <div className="grid gap-10 lg:grid-cols-[0.82fr_1.18fr] lg:items-start">
          {/* Left Sticky Visual Panel */}
          <div className="space-y-5 lg:sticky lg:top-28">
            <div>
              <p className="font-mono text-xs font-bold tracking-[0.18em] text-[#1e4be6] uppercase">
                Programme Guidelines
              </p>
              <h2 className="mt-2 font-display text-3xl font-extrabold tracking-tight text-slate-950 sm:text-4xl">
                Rules &amp; Regulations
              </h2>
              <p className="mt-2.5 text-sm leading-relaxed text-slate-600">
                Clear, creator-friendly expectations so every trip runs smoothly, safely, and respectfully. Tap any clause to expand.
              </p>
            </div>

            <div className="overflow-hidden rounded-[1.75rem] border border-slate-200/90 bg-white shadow-sm">
              <div className="relative aspect-[16/10] w-full">
                <Image
                  src="/media/creators/rules-studio.webp"
                  alt="Creator studio workstation and gear preparation"
                  fill
                  sizes="(min-width: 1024px) 36vw, 100vw"
                  className="object-cover"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-slate-950/75 via-transparent to-transparent" />
                <div className="absolute right-4 bottom-4 left-4 text-xs font-semibold text-white">
                  12 transparent guidelines covering safety, content credit, and respectful group travel.
                </div>
              </div>
            </div>
          </div>

          {/* Right: Independent Accordion Stack (No Grid Row Stretch Bug!) */}
          <div className="space-y-3">
            {CREATOR_PROGRAMME_RULES.map((rule) => (
              <StudioAccordionItem
                key={rule.number}
                badge={String(rule.number).padStart(2, "0")}
                title={rule.title}
              >
                <ul className="space-y-2 text-xs leading-relaxed text-slate-600 sm:text-sm">
                  {rule.points.map((pt) => (
                    <li key={pt} className="flex items-start gap-2.5">
                      <span className="mt-2 size-1.5 shrink-0 rounded-full bg-[#1e4be6]" />
                      <span>{pt}</span>
                    </li>
                  ))}
                </ul>
              </StudioAccordionItem>
            ))}
          </div>
        </div>
      </section>

      {/* 7. FREQUENTLY ASKED QUESTIONS (WITH VISUAL COMPANION & LIVE FILTER) */}
      <section id="faq" className="mx-auto max-w-7xl scroll-mt-24 px-4 pt-24 sm:px-6 lg:px-8">
        <div className="grid gap-10 lg:grid-cols-[0.82fr_1.18fr] lg:items-start">
          <div className="space-y-5 lg:sticky lg:top-28">
            <div>
              <p className="font-mono text-xs font-bold tracking-[0.18em] text-[#1e4be6] uppercase">
                Creator Support FAQ
              </p>
              <h2 className="mt-2 font-display text-3xl font-extrabold tracking-tight text-slate-950 sm:text-4xl">
                Frequently Asked Questions
              </h2>
              <p className="mt-2.5 text-sm leading-relaxed text-slate-600">
                Quick answers on follower counts, fees, bike rentals, deliverables, and how selection works.
              </p>
            </div>

            <StudioInput
              leftIcon={<Search className="size-4" />}
              value={faqQuery}
              onChange={(e) => setFaqQuery(e.target.value)}
              placeholder="Search questions (e.g., followers, Pondicherry, fee)..."
              aria-label="Search frequently asked questions"
            />

            <div className="overflow-hidden rounded-[1.75rem] border border-slate-200/90 bg-white shadow-sm">
              <div className="relative aspect-[16/10] w-full">
                <Image
                  src="/media/creators/faq-support.webp"
                  alt="Creator reviewing travel photography and editing workflow"
                  fill
                  sizes="(min-width: 1024px) 36vw, 100vw"
                  className="object-cover"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-slate-950/75 via-transparent to-transparent" />
                <div className="absolute right-4 bottom-4 left-4 text-xs font-semibold text-white">
                  Still unsure? Message our Creator Desk directly on WhatsApp below.
                </div>
              </div>
            </div>
          </div>

          <div className="space-y-3">
            {filteredFaqs.length === 0 ? (
              <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-500">
                No questions matched &ldquo;{faqQuery}&rdquo;. Try another keyword or reach out to our Creator Desk below.
              </div>
            ) : (
              filteredFaqs.map((faq) => (
                <StudioAccordionItem key={faq.q} title={faq.q}>
                  <p className="text-sm leading-relaxed text-slate-600">{faq.a}</p>
                </StudioAccordionItem>
              ))
            )}
          </div>
        </div>
      </section>

      {/* 8. TRACK APPLICATION & DIRECT CREATOR DESK */}
      <section id="contact-creators" className="mx-auto max-w-7xl scroll-mt-24 px-4 pt-24 sm:px-6 lg:px-8">
        <div className="grid gap-6 lg:grid-cols-2">
          <div className="flex flex-col justify-between rounded-[2rem] border border-[#1e4be6]/20 bg-gradient-to-br from-[#1e4be6] via-[#1a3fc4] to-[#132d8f] p-7 text-white shadow-lg sm:p-9">
            <div>
              <div className="font-mono text-xs font-bold tracking-[0.18em] text-[#ffd23f] uppercase">
                Already Applied?
              </div>
              <h3 className="mt-2 font-display text-2xl font-extrabold sm:text-3xl">
                Track Your Application Status
              </h3>
              <p className="mt-2.5 text-sm leading-relaxed text-white/85">
                Enter your Application Token (<code className="font-mono text-[#ffd23f]">TV-CR-2026-XXXX</code>) and registered email or mobile to view live review milestones—or sign in to your{" "}
                <Link href="/profile?tab=creator" className="font-semibold text-[#ffd23f] underline underline-offset-4">
                  Profile
                </Link>{" "}
                for automatic tracking.
              </p>
            </div>
            <div className="mt-7 flex flex-wrap gap-3">
              <Link
                href="/creator-opportunities/track"
                className="inline-flex h-12 cursor-pointer items-center gap-2 rounded-full bg-[#ffd23f] px-6 text-sm font-extrabold text-slate-950 transition hover:bg-[#ffd23f]/90"
              >
                Track Your Application <ArrowRight className="size-4" />
              </Link>
              <Link
                href="/profile?tab=creator"
                className="inline-flex h-12 cursor-pointer items-center gap-2 rounded-full border border-white/25 bg-white/10 px-5 text-sm font-semibold text-white transition hover:bg-white/20"
              >
                Open in Profile
              </Link>
            </div>
          </div>

          <div className="flex flex-col justify-between rounded-[2rem] border border-slate-200/90 bg-white p-7 shadow-sm sm:p-9">
            <div>
              <div className="font-mono text-xs font-bold tracking-[0.18em] text-[#1e4be6] uppercase">
                Creator Partnerships Desk
              </div>
              <h3 className="mt-2 font-display text-2xl font-extrabold text-slate-950 sm:text-3xl">
                Talk to Our Creator Team
              </h3>
              <p className="mt-2.5 text-sm leading-relaxed text-slate-600">
                Questions about upcoming batches, brand collaborations, media kits, or group shoots? Reach our Puducherry team directly.
              </p>
            </div>

            <div className="mt-6 space-y-3 text-sm">
              <a
                href={`mailto:${COMPANY.emails.general}`}
                className="flex cursor-pointer items-center gap-3 rounded-xl border border-slate-200 bg-slate-50/70 px-4 py-3 font-semibold text-slate-800 transition hover:border-[#1e4be6]/40 hover:bg-blue-50/40 hover:text-[#1e4be6]"
              >
                <Mail className="size-4 text-[#1e4be6]" /> {COMPANY.emails.general}
              </a>
              <a
                href={whatsappLink("Hi Through Vacations! I have a question about the Creator Programme.")}
                target="_blank"
                rel="noopener noreferrer"
                className="flex cursor-pointer items-center gap-3 rounded-xl border border-slate-200 bg-slate-50/70 px-4 py-3 font-semibold text-slate-800 transition hover:border-emerald-300 hover:bg-emerald-50/50 hover:text-emerald-700"
              >
                <MessageCircle className="size-4 text-emerald-600" /> WhatsApp / Call: {siteDefaults.phone}
              </a>
              <a
                href={IG}
                target="_blank"
                rel="noopener noreferrer"
                className="flex cursor-pointer items-center gap-3 rounded-xl border border-slate-200 bg-slate-50/70 px-4 py-3 font-semibold text-slate-800 transition hover:border-pink-300 hover:bg-pink-50/50 hover:text-pink-700"
              >
                <AtSign className="size-4 text-pink-600" /> Instagram: @throughvacations
              </a>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
