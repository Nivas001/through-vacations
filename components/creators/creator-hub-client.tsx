"use client";

import Image from "next/image";
import Link from "next/link";
import { useMemo, useState } from "react";
import {
  ArrowRight,
  AtSign,
  Award,
  BadgeCheck,
  Camera,
  CheckCircle2,
  Compass,
  Gift,
  HeartHandshake,
  Mail,
  MapPin,
  MessageCircle,
  Play,
  Radio,
  Search,
  ShieldAlert,
  Sparkles,
  Users,
  Video,
} from "lucide-react";
import { COMPANY, IG, siteDefaults, whatsappLink } from "@/lib/site";
import {
  CREATOR_PROGRAMME_FAQS,
  CREATOR_PROGRAMME_RULES,
  DEFAULT_PONDICHERRY_BATCH,
  type CreatorBatch,
} from "@/lib/creators/types";
import { CreatorApplicationForm } from "./creator-application-form";
import { StudioAccordionItem, StudioInput } from "./creator-studio-controls";

const PLATFORMS = [
  {
    name: "YouTube",
    tagline: "Vlogs, travel films & Shorts",
    icon: Play,
    accent: "border-red-500/30 bg-red-500/10 text-red-400",
  },
  {
    name: "Instagram",
    tagline: "Reels, Stories & visual carousels",
    icon: AtSign,
    accent: "border-pink-500/30 bg-pink-500/10 text-pink-400",
  },
  {
    name: "Twitch & Live",
    tagline: "IRL streams & community travel",
    icon: Radio,
    accent: "border-purple-500/30 bg-purple-500/10 text-purple-400",
  },
  {
    name: "Photo & Film",
    tagline: "Editorial stills & drone cinema",
    icon: Camera,
    accent: "border-amber-400/30 bg-amber-400/10 text-[#ffd23f]",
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
  { icon: Video, label: "YouTubers & Travel Vloggers", note: "Long-form episodes & Shorts" },
  { icon: AtSign, label: "Instagram Reels Creators", note: "Aesthetic edits & daily stories" },
  { icon: Radio, label: "Twitch & IRL Streamers", note: "Live community adventures" },
  { icon: Camera, label: "Photographers & Filmmakers", note: "Editorial stills & gimbal cinema" },
  { icon: Sparkles, label: "Lifestyle & Culture Creators", note: "Cafes, fashion & heritage" },
  { icon: Compass, label: "Food & Experience Creators", note: "Local cuisine & hidden gems" },
  { icon: Users, label: "Emerging Storytellers", note: "Passionate beginners welcome" },
  { icon: HeartHandshake, label: "Group Travel Enthusiasts", note: "Collaborative & community-first" },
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
  const activeBatches = batches.length ? batches : [DEFAULT_PONDICHERRY_BATCH];
  const featuredBatch = activeBatches.find((b) => b.featured) ?? activeBatches[0];

  const [selectedBatchId, setSelectedBatchId] = useState<string>(featuredBatch.id);
  const [selectedDestination, setSelectedDestination] = useState<string>(featuredBatch.destination);
  const [faqQuery, setFaqQuery] = useState("");

  const filteredFaqs = useMemo(() => {
    const q = faqQuery.trim().toLowerCase();
    if (!q) return CREATOR_PROGRAMME_FAQS;
    return CREATOR_PROGRAMME_FAQS.filter(
      (f) => f.q.toLowerCase().includes(q) || f.a.toLowerCase().includes(q),
    );
  }, [faqQuery]);

  function jumpToApply(batch?: CreatorBatch) {
    if (batch) {
      setSelectedBatchId(batch.id);
      setSelectedDestination(batch.destination);
    }
    const el = document.getElementById("apply");
    el?.scrollIntoView({ behavior: "smooth", block: "start" });
  }

  return (
    <div className="bg-[#09090b] pb-24 text-zinc-100 selection:bg-[#ffd23f] selection:text-[#09090b]">
      {/* 1. CINEMATIC CREATOR STUDIO HERO */}
      <section className="relative isolate overflow-hidden border-b border-white/10">
        <div className="absolute inset-0 -z-10">
          <Image
            src="/media/creators/hero-creator.webp"
            alt="Travel creator filming along a dramatic coastline at golden hour"
            fill
            priority
            sizes="100vw"
            className="object-cover object-center opacity-35"
          />
          <div className="absolute inset-0 bg-gradient-to-b from-[#09090b]/80 via-[#09090b]/75 to-[#09090b]" />
          <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top_right,rgba(255,210,63,0.12),transparent_55%)]" />
        </div>

        <div className="mx-auto max-w-7xl px-4 pt-12 pb-16 sm:px-6 lg:px-8 lg:pt-20 lg:pb-24">
          <div className="grid gap-12 lg:grid-cols-[1.2fr_0.8fr] lg:items-center">
            <div>
              <div className="inline-flex items-center gap-2 rounded-full border border-[#ffd23f]/30 bg-[#ffd23f]/10 px-4 py-1.5 text-[11px] font-bold tracking-[0.2em] text-[#ffd23f] uppercase">
                <Sparkles className="size-3.5" /> Official Creator Partner Programme
              </div>

              <h1 className="mt-5 font-display text-4xl leading-[1.02] font-extrabold tracking-[-0.03em] text-white sm:text-5xl lg:text-[3.85rem]">
                Create Stories That{" "}
                <span className="bg-gradient-to-r from-[#ffd23f] via-amber-200 to-white bg-clip-text text-transparent">
                  Move People.
                </span>
              </h1>

              <p className="mt-5 max-w-xl text-base leading-relaxed text-zinc-300 sm:text-lg">
                Built for <strong className="text-white">YouTubers, Twitch streamers, Instagram Reels creators, photographers, and filmmakers</strong>. Travel to curated destinations with Through Vacations, collaborate with fellow creators, and earn your verified{" "}
                <span className="font-semibold text-[#ffd23f]">Partnered Creator</span> status.
              </p>

              {/* Platform Strip */}
              <div className="mt-7 grid grid-cols-2 gap-2.5 sm:grid-cols-4">
                {PLATFORMS.map(({ name, tagline, icon: Icon, accent }) => (
                  <div
                    key={name}
                    className="rounded-2xl border border-white/10 bg-white/[0.04] p-3 backdrop-blur-sm"
                  >
                    <span className={`inline-flex size-8 items-center justify-center rounded-xl border ${accent}`}>
                      <Icon className="size-4" />
                    </span>
                    <div className="mt-2 text-xs font-extrabold text-white">{name}</div>
                    <div className="text-[11px] leading-snug text-zinc-400">{tagline}</div>
                  </div>
                ))}
              </div>

              <div className="mt-8 flex flex-wrap items-center gap-3">
                <button
                  type="button"
                  onClick={() => jumpToApply(featuredBatch)}
                  className="inline-flex h-12 cursor-pointer items-center gap-2 rounded-full bg-[#ffd23f] px-7 text-sm font-extrabold text-[#09090b] shadow-lg transition hover:bg-[#ffd23f]/90"
                >
                  Apply to Join <ArrowRight className="size-4" />
                </button>
                <a
                  href="#opportunities"
                  className="inline-flex h-12 cursor-pointer items-center gap-2 rounded-full border border-white/20 bg-white/8 px-6 text-sm font-semibold text-white backdrop-blur-sm transition hover:bg-white/15"
                >
                  Explore Featured Trip
                </a>
                <Link
                  href="/creator-opportunities/track"
                  className="inline-flex h-12 cursor-pointer items-center gap-2 rounded-full border border-white/15 px-5 text-sm font-semibold text-zinc-200 transition hover:border-white/35 hover:text-white"
                >
                  Track Application
                </Link>
              </div>
            </div>

            {/* Creator Studio Partner Pass Card */}
            <div className="rounded-[2rem] border border-white/15 bg-[#11131b]/90 p-6 shadow-2xl backdrop-blur-xl sm:p-7">
              <div className="flex items-start justify-between gap-3 border-b border-white/10 pb-5">
                <div>
                  <div className="inline-flex items-center gap-1.5 font-mono text-[10px] font-bold tracking-[0.2em] text-[#ffd23f] uppercase">
                    <BadgeCheck className="size-3.5" /> Creator Partner Pass
                  </div>
                  <div className="mt-1 font-display text-xl font-extrabold text-white">
                    Through Vacations Studio
                  </div>
                </div>
                <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-400/30 bg-emerald-500/15 px-3 py-1 text-[11px] font-bold text-emerald-300">
                  <span className="size-1.5 rounded-full bg-emerald-400" /> Open Now
                </span>
              </div>

              <div className="mt-5 grid grid-cols-2 gap-3 text-xs">
                <div className="rounded-2xl border border-white/8 bg-[#090b10] p-4">
                  <div className="font-mono text-[10px] tracking-wider text-zinc-400 uppercase">
                    Active Batch
                  </div>
                  <div className="mt-1.5 font-display text-base font-extrabold text-white">
                    {featuredBatch.destination}
                  </div>
                  <div className="text-zinc-400">{featuredBatch.durationLabel}</div>
                </div>
                <div className="rounded-2xl border border-white/8 bg-[#090b10] p-4">
                  <div className="font-mono text-[10px] tracking-wider text-zinc-400 uppercase">
                    Tracking Token
                  </div>
                  <div className="mt-1.5 font-mono text-sm font-black text-[#ffd23f]">
                    TV-CR-2026-XXXX
                  </div>
                  <div className="text-zinc-400">Live status + Profile sync</div>
                </div>
                <div className="col-span-2 rounded-2xl border border-[#ffd23f]/20 bg-[#ffd23f]/[0.06] p-4">
                  <div className="flex items-center gap-2 text-xs font-extrabold text-[#ffd23f]">
                    <BadgeCheck className="size-4" /> Selected Creators Unlock Profile Badge
                  </div>
                  <p className="mt-1.5 text-xs leading-relaxed text-zinc-300">
                    No mandatory follower threshold. Creativity, visual craft, and genuine travel passion come first — selected creators automatically unlock the{" "}
                    <strong className="text-white">Partnered Creator</strong> badge in their profile.
                  </p>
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
          <div className="relative overflow-hidden rounded-[2rem] border border-white/10 bg-[#11131b]">
            <div className="relative aspect-[4/3] w-full">
              <Image
                src="/media/creators/creators-community.webp"
                alt="Travel creators exploring dramatic landscapes together"
                fill
                sizes="(min-width: 1024px) 45vw, 100vw"
                className="object-cover"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-[#09090b]/90 via-[#09090b]/20 to-transparent" />
              <div className="absolute right-6 bottom-6 left-6">
                <span className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-1 text-[11px] font-bold text-white backdrop-blur-md">
                  <Users className="size-3.5 text-[#ffd23f]" /> Built for Storytellers at Every Stage
                </span>
                <p className="mt-2 font-display text-2xl font-extrabold text-white">
                  Every journey has a frame worth sharing.
                </p>
              </div>
            </div>
            <div className="border-t border-white/10 p-6">
              <p className="text-xs font-bold tracking-[0.16em] text-[#ffd23f] uppercase">
                Why Creators Join Us
              </p>
              <ul className="mt-3.5 grid gap-2.5 sm:grid-cols-2">
                {OBJECTIVES.map((obj) => (
                  <li key={obj} className="flex items-start gap-2 text-xs leading-relaxed text-zinc-300">
                    <CheckCircle2 className="mt-0.5 size-3.5 shrink-0 text-[#ffd23f]" />
                    <span>{obj}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>

          {/* Right: Creator Archetypes + Eligibility */}
          <div className="space-y-6">
            <div>
              <p className="font-mono text-xs font-bold tracking-[0.18em] text-[#ffd23f] uppercase">
                Who Can Apply
              </p>
              <h2 className="mt-2 font-display text-3xl font-extrabold tracking-tight text-white sm:text-4xl">
                Whether you have 1K or 1M followers, craft wins here.
              </h2>
              <p className="mt-3 text-sm leading-relaxed text-zinc-400 sm:text-base">
                We curate mixed creator cohorts so vloggers, photographers, live streamers, and emerging storytellers can collaborate on real trips.
              </p>
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              {WHO_CAN_APPLY.map(({ icon: Icon, label, note }) => (
                <div
                  key={label}
                  className="flex items-start gap-3.5 rounded-2xl border border-white/10 bg-[#11131b] p-4 transition hover:border-white/20"
                >
                  <div className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-[#ffd23f]/12 text-[#ffd23f]">
                    <Icon className="size-5" />
                  </div>
                  <div className="min-w-0">
                    <div className="text-sm font-bold text-white">{label}</div>
                    <div className="mt-0.5 text-xs text-zinc-400">{note}</div>
                  </div>
                </div>
              ))}
            </div>

            <div className="rounded-2xl border border-white/10 bg-[#11131b] p-5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="font-display text-base font-extrabold text-white">
                  Basic Eligibility Checklist
                </h3>
                <span className="rounded-full bg-emerald-500/15 px-2.5 py-0.5 text-[11px] font-bold text-emerald-300">
                  18+ · Open Nationwide
                </span>
              </div>
              <ul className="mt-3.5 grid gap-2 sm:grid-cols-2">
                {ELIGIBILITY.map((item) => (
                  <li key={item} className="flex items-start gap-2 text-xs text-zinc-300">
                    <CheckCircle2 className="mt-0.5 size-3.5 shrink-0 text-emerald-400" />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      </section>

      {/* 3. FEATURED CREATOR EXPERIENCE — PONDICHERRY 1N/2D (FIXED: ZERO PHOTO STRETCH) */}
      <section id="opportunities" className="mx-auto max-w-7xl scroll-mt-24 px-4 pt-24 sm:px-6 lg:px-8">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="font-mono text-xs font-bold tracking-[0.18em] text-[#ffd23f] uppercase">
              Featured Creator Batch
            </p>
            <h2 className="mt-1.5 font-display text-3xl font-extrabold tracking-tight text-white sm:text-4xl">
              {featuredBatch.title}
            </h2>
          </div>
          <span className="inline-flex items-center gap-1.5 rounded-full border border-[#ffd23f]/30 bg-[#ffd23f]/10 px-4 py-1.5 text-xs font-bold text-[#ffd23f]">
            <MapPin className="size-3.5" /> {featuredBatch.destination} · {featuredBatch.durationLabel}
          </span>
        </div>

        {/* NOTE: lg:items-start + fixed-aspect sticky image guarantees opening Exclusions NEVER stretches the photo */}
        <div className="mt-8 grid gap-8 lg:grid-cols-[0.92fr_1.08fr] lg:items-start">
          {/* Self-contained fixed-aspect photo card */}
          <div className="overflow-hidden rounded-[2rem] border border-white/12 bg-[#11131b] lg:sticky lg:top-28">
            <div className="relative aspect-[4/4.6] w-full">
              <Image
                src="/media/creators/pondicherry-editorial.webp"
                alt="Yellow heritage doorway and French Quarter street in Pondicherry"
                fill
                sizes="(min-width: 1024px) 42vw, 100vw"
                className="object-cover"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-[#09090b]/95 via-[#09090b]/25 to-transparent" />
              <div className="absolute right-6 bottom-6 left-6">
                <div className="inline-flex items-center gap-1.5 rounded-full bg-[#ffd23f] px-3.5 py-1 text-[11px] font-extrabold text-[#09090b]">
                  {featuredBatch.durationLabel} · Creator Group Trip
                </div>
                <p className="mt-2.5 text-sm leading-relaxed text-zinc-100">
                  {featuredBatch.summary}
                </p>
                <div className="mt-3.5 flex flex-wrap gap-2 text-xs">
                  <span className="rounded-lg border border-white/15 bg-black/50 px-3 py-1.5 text-zinc-100 backdrop-blur-md">
                    Dates: {featuredBatch.travelDatesLabel}
                  </span>
                  <span className="rounded-lg border border-white/15 bg-black/50 px-3 py-1.5 text-zinc-100 backdrop-blur-md">
                    Fee: {featuredBatch.feeDisplayText}
                  </span>
                </div>
              </div>
            </div>
          </div>

          {/* Independent Details Column */}
          <div className="space-y-6 rounded-[2rem] border border-white/12 bg-[#11131b] p-6 sm:p-8">
            <div className="grid gap-6 sm:grid-cols-2">
              <div>
                <h3 className="font-mono text-xs font-bold tracking-[0.16em] text-[#ffd23f] uppercase">
                  Package Highlights
                </h3>
                <ul className="mt-3.5 space-y-2.5">
                  {featuredBatch.highlights.map((h) => (
                    <li key={h} className="flex items-start gap-2.5 text-xs leading-relaxed text-zinc-200 sm:text-sm">
                      <CheckCircle2 className="mt-0.5 size-4 shrink-0 text-emerald-400" />
                      <span>{h}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="space-y-6">
                <div>
                  <h3 className="font-mono text-xs font-bold tracking-[0.16em] text-[#ffd23f] uppercase">
                    Curated Experiences
                  </h3>
                  <ul className="mt-3.5 space-y-2.5">
                    {featuredBatch.experiences.map((exp) => (
                      <li key={exp} className="flex items-start gap-2.5 text-xs leading-relaxed text-zinc-200 sm:text-sm">
                        <Compass className="mt-0.5 size-4 shrink-0 text-[#ffd23f]" />
                        <span>{exp}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="rounded-2xl border border-[#ffd23f]/25 bg-[#ffd23f]/[0.06] p-4">
                  <div className="flex items-center gap-2 text-xs font-extrabold tracking-wider text-[#ffd23f] uppercase">
                    <Gift className="size-4" /> Creator Welcome Kit
                  </div>
                  <div className="mt-3 flex flex-wrap gap-1.5">
                    {featuredBatch.welcomeKit.map((item) => (
                      <span
                        key={item}
                        className="rounded-full border border-white/15 bg-[#090b10] px-3 py-1 text-[11px] font-semibold text-zinc-100"
                      >
                        {item}
                      </span>
                    ))}
                  </div>
                  <p className="mt-2.5 text-[11px] text-zinc-400">
                    Welcome kit items are subject to final confirmed batch details.
                  </p>
                </div>
              </div>
            </div>

            {/* Isolated Exclusions Accordion — never affects the left photo */}
            <StudioAccordionItem
              title="Important Package Information & Exclusions"
              icon={<ShieldAlert className="size-4 text-amber-400" />}
            >
              <ul className="space-y-2 text-xs leading-relaxed text-zinc-300">
                {featuredBatch.exclusions.map((ex) => (
                  <li key={ex} className="flex items-start gap-2">
                    <span className="mt-1.5 size-1.5 shrink-0 rounded-full bg-amber-400" />
                    <span>{ex}</span>
                  </li>
                ))}
              </ul>
            </StudioAccordionItem>

            <div className="flex flex-wrap items-center justify-between gap-4 border-t border-white/10 pt-5">
              <div>
                <div className="font-mono text-[10px] font-bold tracking-wider text-zinc-400 uppercase">
                  Participation Fee
                </div>
                <div className="mt-0.5 text-sm font-extrabold text-white">
                  {featuredBatch.feeDisplayText}
                </div>
              </div>
              <button
                type="button"
                onClick={() => jumpToApply(featuredBatch)}
                className="inline-flex h-12 cursor-pointer items-center gap-2 rounded-full bg-[#ffd23f] px-7 text-sm font-extrabold text-[#09090b] shadow-lg transition hover:bg-[#ffd23f]/90"
              >
                Apply for {featuredBatch.destination} <ArrowRight className="size-4" />
              </button>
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
                  className="flex flex-col justify-between rounded-2xl border border-white/10 bg-[#11131b] p-5 transition hover:border-white/25"
                >
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-mono text-xs font-bold text-[#ffd23f] uppercase">
                        {batch.destination}
                      </span>
                      <span className="rounded-full bg-white/8 px-2.5 py-0.5 text-[11px] font-semibold text-zinc-300">
                        {batch.durationLabel}
                      </span>
                    </div>
                    <h3 className="mt-2 font-display text-lg font-extrabold text-white">
                      {batch.title}
                    </h3>
                    <p className="mt-1.5 text-xs leading-relaxed text-zinc-400">{batch.summary}</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => jumpToApply(batch)}
                    className="mt-4 inline-flex cursor-pointer items-center gap-1.5 text-xs font-bold text-[#ffd23f] hover:underline"
                  >
                    Apply for {batch.destination} <ArrowRight className="size-3.5" />
                  </button>
                </div>
              ))}
          </div>
        )}
      </section>

      {/* 4. HOW IT WORKS & DELIVERABLES (WITH PRODUCTION PHOTO) */}
      <section className="mx-auto max-w-7xl px-4 pt-24 sm:px-6 lg:px-8">
        <div className="grid gap-10 lg:grid-cols-[1.15fr_0.85fr] lg:items-center">
          <div>
            <p className="font-mono text-xs font-bold tracking-[0.18em] text-[#ffd23f] uppercase">
              Production Workflow
            </p>
            <h2 className="mt-2 font-display text-3xl font-extrabold tracking-tight text-white sm:text-4xl">
              From application to shooting on location in 7 steps
            </h2>
            <p className="mt-3 max-w-xl text-sm leading-relaxed text-zinc-400">
              Transparent selection, zero guesswork, and real-time tracking from the moment your token is generated.
            </p>
          </div>
          <div className="relative aspect-[16/10] overflow-hidden rounded-[1.75rem] border border-white/10 bg-[#11131b]">
            <Image
              src="/media/creators/workflow-shoot.webp"
              alt="Creator camera and tripod set up on a coastal beach shoot"
              fill
              sizes="(min-width: 1024px) 40vw, 100vw"
              className="object-cover"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-[#09090b]/80 via-transparent to-transparent" />
            <div className="absolute bottom-4 left-4 rounded-full border border-white/15 bg-black/55 px-3.5 py-1 text-[11px] font-bold text-white backdrop-blur-md">
              On-Location Creator Shoots · Real Itineraries
            </div>
          </div>
        </div>

        <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {HOW_IT_WORKS.map((item) => (
            <div
              key={item.step}
              className="rounded-2xl border border-white/10 bg-[#11131b] p-5 transition hover:border-white/20"
            >
              <div className="inline-flex rounded-lg bg-[#ffd23f]/12 px-2.5 py-0.5 font-mono text-xs font-black text-[#ffd23f]">
                STEP {item.step}
              </div>
              <h3 className="mt-3 font-display text-base font-extrabold text-white">
                {item.title}
              </h3>
              <p className="mt-1.5 text-xs leading-relaxed text-zinc-400">{item.desc}</p>
            </div>
          ))}
        </div>

        <div className="mt-8 rounded-[2rem] border border-white/12 bg-[#11131b] p-6 sm:p-8">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h3 className="font-display text-xl font-extrabold text-white">
                Creator Deliverables &amp; Participation Expectations
              </h3>
              <p className="mt-1 text-xs text-zinc-400">
                All exact deliverables, deadlines, and platform formats are shared in writing before confirmation.
              </p>
            </div>
            <span className="inline-flex items-center gap-1.5 rounded-full border border-[#ffd23f]/30 bg-[#ffd23f]/10 px-4 py-1.5 text-xs font-bold text-[#ffd23f]">
              <Award className="size-3.5" /> Official Tag: @throughvacations
            </span>
          </div>
          <ul className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {EXPECTATIONS.map((exp) => (
              <li key={exp} className="flex items-start gap-2.5 text-xs leading-relaxed text-zinc-200">
                <CheckCircle2 className="mt-0.5 size-4 shrink-0 text-[#ffd23f]" />
                <span>{exp}</span>
              </li>
            ))}
          </ul>
        </div>
      </section>

      {/* 5. 5-STEP CREATOR APPLICATION STUDIO */}
      <section id="apply" className="mx-auto max-w-4xl scroll-mt-24 px-4 pt-24 sm:px-6 lg:px-8">
        <div className="mb-8 text-center">
          <p className="font-mono text-xs font-bold tracking-[0.18em] text-[#ffd23f] uppercase">
            Apply Online
          </p>
          <h2 className="mt-2 font-display text-3xl font-extrabold tracking-tight text-white sm:text-4xl">
            Submit Your Creator Application
          </h2>
          <p className="mx-auto mt-2.5 max-w-xl text-sm text-zinc-400">
            Takes ~3 minutes. You&apos;ll receive your unique Application Token instantly on completion.
          </p>
        </div>

        <CreatorApplicationForm
          batches={activeBatches}
          selectedBatchId={selectedBatchId}
          selectedDestination={selectedDestination}
        />
      </section>

      {/* 6. RULES & REGULATIONS (SPLIT VISUAL + INDEPENDENT ACCORDIONS — ZERO SIBLING STRETCH) */}
      <section id="rules" className="mx-auto max-w-7xl scroll-mt-24 px-4 pt-24 sm:px-6 lg:px-8">
        <div className="grid gap-10 lg:grid-cols-[0.82fr_1.18fr] lg:items-start">
          {/* Left Sticky Visual Panel */}
          <div className="space-y-5 lg:sticky lg:top-28">
            <div>
              <p className="font-mono text-xs font-bold tracking-[0.18em] text-[#ffd23f] uppercase">
                Programme Guidelines
              </p>
              <h2 className="mt-2 font-display text-3xl font-extrabold tracking-tight text-white sm:text-4xl">
                Rules &amp; Regulations
              </h2>
              <p className="mt-2.5 text-sm leading-relaxed text-zinc-400">
                Clear, creator-friendly expectations so every trip runs smoothly, safely, and respectfully. Tap any clause to expand.
              </p>
            </div>

            <div className="overflow-hidden rounded-[1.75rem] border border-white/10 bg-[#11131b]">
              <div className="relative aspect-[16/10] w-full">
                <Image
                  src="/media/creators/rules-studio.webp"
                  alt="Creator studio workstation and gear preparation"
                  fill
                  sizes="(min-width: 1024px) 36vw, 100vw"
                  className="object-cover"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-[#09090b]/85 via-transparent to-transparent" />
                <div className="absolute right-4 bottom-4 left-4 text-xs font-semibold text-zinc-200">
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
                <ul className="space-y-2 text-xs leading-relaxed text-zinc-300 sm:text-sm">
                  {rule.points.map((pt) => (
                    <li key={pt} className="flex items-start gap-2.5">
                      <span className="mt-2 size-1.5 shrink-0 rounded-full bg-[#ffd23f]" />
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
              <p className="font-mono text-xs font-bold tracking-[0.18em] text-[#ffd23f] uppercase">
                Creator Support FAQ
              </p>
              <h2 className="mt-2 font-display text-3xl font-extrabold tracking-tight text-white sm:text-4xl">
                Frequently Asked Questions
              </h2>
              <p className="mt-2.5 text-sm leading-relaxed text-zinc-400">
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

            <div className="overflow-hidden rounded-[1.75rem] border border-white/10 bg-[#11131b]">
              <div className="relative aspect-[16/10] w-full">
                <Image
                  src="/media/creators/faq-support.webp"
                  alt="Creator reviewing travel photography and editing workflow"
                  fill
                  sizes="(min-width: 1024px) 36vw, 100vw"
                  className="object-cover"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-[#09090b]/85 via-transparent to-transparent" />
                <div className="absolute right-4 bottom-4 left-4 text-xs font-semibold text-zinc-200">
                  Still unsure? Message our Creator Desk directly on WhatsApp below.
                </div>
              </div>
            </div>
          </div>

          <div className="space-y-3">
            {filteredFaqs.length === 0 ? (
              <div className="rounded-2xl border border-white/10 bg-[#11131b] p-8 text-center text-sm text-zinc-400">
                No questions matched &ldquo;{faqQuery}&rdquo;. Try another keyword or reach out to our Creator Desk below.
              </div>
            ) : (
              filteredFaqs.map((faq) => (
                <StudioAccordionItem key={faq.q} title={faq.q}>
                  <p className="text-sm leading-relaxed text-zinc-300">{faq.a}</p>
                </StudioAccordionItem>
              ))
            )}
          </div>
        </div>
      </section>

      {/* 8. TRACK APPLICATION & DIRECT CREATOR DESK */}
      <section id="contact-creators" className="mx-auto max-w-7xl scroll-mt-24 px-4 pt-24 sm:px-6 lg:px-8">
        <div className="grid gap-6 lg:grid-cols-2">
          <div className="flex flex-col justify-between rounded-[2rem] border border-[#ffd23f]/30 bg-gradient-to-br from-[#191d2b] via-[#131622] to-[#0d0f16] p-7 sm:p-9">
            <div>
              <div className="font-mono text-xs font-bold tracking-[0.18em] text-[#ffd23f] uppercase">
                Already Applied?
              </div>
              <h3 className="mt-2 font-display text-2xl font-extrabold text-white sm:text-3xl">
                Track Your Application Status
              </h3>
              <p className="mt-2.5 text-sm leading-relaxed text-zinc-300">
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
                className="inline-flex h-12 cursor-pointer items-center gap-2 rounded-full bg-[#ffd23f] px-6 text-sm font-extrabold text-[#09090b] transition hover:bg-[#ffd23f]/90"
              >
                Track Your Application <ArrowRight className="size-4" />
              </Link>
              <Link
                href="/profile?tab=creator"
                className="inline-flex h-12 cursor-pointer items-center gap-2 rounded-full border border-white/15 bg-white/5 px-5 text-sm font-semibold text-white transition hover:bg-white/10"
              >
                Open in Profile
              </Link>
            </div>
          </div>

          <div className="flex flex-col justify-between rounded-[2rem] border border-white/12 bg-[#11131b] p-7 sm:p-9">
            <div>
              <div className="font-mono text-xs font-bold tracking-[0.18em] text-[#ffd23f] uppercase">
                Creator Partnerships Desk
              </div>
              <h3 className="mt-2 font-display text-2xl font-extrabold text-white sm:text-3xl">
                Talk to Our Creator Team
              </h3>
              <p className="mt-2.5 text-sm leading-relaxed text-zinc-400">
                Questions about upcoming batches, brand collaborations, media kits, or group shoots? Reach our Puducherry team directly.
              </p>
            </div>

            <div className="mt-6 space-y-3 text-sm">
              <a
                href={`mailto:${COMPANY.emails.general}`}
                className="flex cursor-pointer items-center gap-3 rounded-xl border border-white/10 bg-[#0d0f14] px-4 py-3 font-semibold text-zinc-100 transition hover:border-[#ffd23f]/40 hover:text-[#ffd23f]"
              >
                <Mail className="size-4 text-[#ffd23f]" /> {COMPANY.emails.general}
              </a>
              <a
                href={whatsappLink("Hi Through Vacations! I have a question about the Creator Programme.")}
                target="_blank"
                rel="noopener noreferrer"
                className="flex cursor-pointer items-center gap-3 rounded-xl border border-white/10 bg-[#0d0f14] px-4 py-3 font-semibold text-zinc-100 transition hover:border-emerald-400/40 hover:text-emerald-300"
              >
                <MessageCircle className="size-4 text-emerald-400" /> WhatsApp / Call: {siteDefaults.phone}
              </a>
              <a
                href={IG}
                target="_blank"
                rel="noopener noreferrer"
                className="flex cursor-pointer items-center gap-3 rounded-xl border border-white/10 bg-[#0d0f14] px-4 py-3 font-semibold text-zinc-100 transition hover:border-pink-400/40 hover:text-pink-300"
              >
                <AtSign className="size-4 text-pink-400" /> Instagram: @throughvacations
              </a>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
