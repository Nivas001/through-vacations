"use client";

import Image from "next/image";
import Link from "next/link";
import { useMemo, useState } from "react";
import { motion, useReducedMotion } from "motion/react";
import {
  ArrowLeft,
  ArrowRight,
  AtSign,
  BadgeCheck,
  Camera,
  CheckCircle2,
  Clock,
  MapPin,
  Play,
  Radio,
  ShieldCheck,
  Sparkles,
  Ticket,
} from "lucide-react";
import { DEFAULT_PONDICHERRY_BATCH, type CreatorBatch } from "@/lib/creators/types";
import { CreatorApplicationForm } from "./creator-application-form";

const PERKS = [
  { icon: Clock, label: "~3 min form", sub: "5 quick guided steps" },
  { icon: Ticket, label: "Instant token", sub: "TV-CR-2026-XXXX on submit" },
  { icon: BadgeCheck, label: "Verified badge", sub: "Unlocked on selection" },
  { icon: ShieldCheck, label: "Creator-first", sub: "Transparent dates & fees" },
];

const PLATFORM_CHIPS = [
  { icon: Play, label: "YouTube", tone: "text-red-600 bg-red-50 border-red-200/80" },
  { icon: AtSign, label: "Instagram Reels", tone: "text-pink-600 bg-pink-50 border-pink-200/80" },
  { icon: Radio, label: "Twitch & Live", tone: "text-purple-600 bg-purple-50 border-purple-200/80" },
  { icon: Camera, label: "Photo & Film", tone: "text-amber-700 bg-amber-50 border-amber-200/80" },
];

export function CreatorApplyPageClient({
  batches,
  initialBatchId,
  initialDestination,
}: {
  batches: CreatorBatch[];
  initialBatchId?: string;
  initialDestination?: string;
}) {
  const reducedMotion = useReducedMotion();
  const activeBatches = useMemo(
    () => (batches.length ? batches : [DEFAULT_PONDICHERRY_BATCH]),
    [batches],
  );

  const defaultBatch = useMemo(() => {
    if (initialBatchId) {
      const match = activeBatches.find((b) => b.id === initialBatchId);
      if (match) return match;
    }
    if (initialDestination) {
      const lower = initialDestination.toLowerCase();
      const match = activeBatches.find((b) => b.destination.toLowerCase().includes(lower));
      if (match) return match;
    }
    return activeBatches.find((b) => b.featured) ?? activeBatches[0];
  }, [activeBatches, initialBatchId, initialDestination]);

  const [selectedBatch, setSelectedBatch] = useState<CreatorBatch>(defaultBatch);

  return (
    <div className="relative min-h-screen overflow-x-clip bg-[#f6f8fc] pb-24 text-slate-900 selection:bg-[#ffd23f] selection:text-slate-950">
      {/* Ambient Animated Studio Orbs & Dot Grid */}
      <div aria-hidden className="pointer-events-none absolute inset-0 overflow-hidden">
        <div
          className="absolute inset-0 opacity-[0.35]"
          style={{
            backgroundImage: "radial-gradient(rgba(30, 75, 230, 0.16) 1px, transparent 1px)",
            backgroundSize: "26px 26px",
          }}
        />
        <motion.div
          animate={reducedMotion ? undefined : { x: [0, 32, -16, 0], y: [0, -24, 18, 0], scale: [1, 1.08, 0.96, 1] }}
          transition={{ duration: 16, repeat: Infinity, ease: "easeInOut" }}
          className="absolute -top-32 -right-24 h-[460px] w-[460px] rounded-full bg-[radial-gradient(circle,rgba(30,75,230,0.16),transparent_68%)] blur-2xl"
        />
        <motion.div
          animate={reducedMotion ? undefined : { x: [0, -28, 20, 0], y: [0, 26, -16, 0], scale: [1, 0.95, 1.07, 1] }}
          transition={{ duration: 19, repeat: Infinity, ease: "easeInOut" }}
          className="absolute top-[22%] -left-28 h-[420px] w-[420px] rounded-full bg-[radial-gradient(circle,rgba(255,210,63,0.24),transparent_70%)] blur-2xl"
        />
      </div>

      <div className="relative mx-auto max-w-7xl px-4 pt-8 sm:px-6 lg:px-8 lg:pt-12">
        {/* Top Navigation Row */}
        <motion.div
          initial={reducedMotion ? false : { opacity: 0, y: -10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4, ease: "easeOut" }}
          className="flex flex-wrap items-center justify-between gap-3"
        >
          <Link
            href="/creator-opportunities"
            className="inline-flex items-center gap-2 rounded-full border border-slate-200/90 bg-white/90 px-4 py-2 text-xs font-bold text-slate-700 shadow-xs backdrop-blur-sm transition hover:border-[#1e4be6]/40 hover:text-[#1e4be6]"
          >
            <ArrowLeft className="size-3.5" /> Back to Creator Programme
          </Link>

          <Link
            href="/creator-opportunities/track"
            className="inline-flex items-center gap-1.5 rounded-full border border-[#1e4be6]/20 bg-[#1e4be6]/6 px-4 py-2 text-xs font-bold text-[#1e4be6] transition hover:bg-[#1e4be6]/12"
          >
            Already applied? Track Status <ArrowRight className="size-3.5" />
          </Link>
        </motion.div>

        {/* Kinetic Hero Header */}
        <div className="mt-8 grid gap-8 lg:grid-cols-[1.15fr_0.85fr] lg:items-end">
          <motion.div
            initial={reducedMotion ? false : { opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
          >
            <motion.div
              initial={reducedMotion ? false : { opacity: 0, scale: 0.92 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ delay: 0.08, duration: 0.4 }}
              className="inline-flex items-center gap-2 rounded-full border border-[#1e4be6]/25 bg-white px-4 py-1.5 text-[11px] font-extrabold tracking-[0.18em] text-[#1e4be6] uppercase shadow-xs"
            >
              <Sparkles className="size-3.5" /> Creator Studio Sign-Up
            </motion.div>

            <h1 className="mt-4 font-display text-4xl leading-[1.03] font-extrabold tracking-[-0.03em] text-slate-950 sm:text-5xl lg:text-[3.35rem]">
              Sign Up for{" "}
              <span className="bg-gradient-to-r from-[#1e4be6] via-[#2b62ff] to-[#0f34b8] bg-clip-text text-transparent">
                Content Creation.
              </span>
            </h1>

            <p className="mt-4 max-w-xl text-sm leading-relaxed text-slate-600 sm:text-base">
              Tell us about your storytelling style, drop your best links, and pick your preferred batch. You&apos;ll unlock your instant <strong className="text-slate-900">Application Token</strong> right after step 5.
            </p>

            {/* Animated Platform Chips */}
            <div className="mt-5 flex flex-wrap gap-2">
              {PLATFORM_CHIPS.map(({ icon: Icon, label, tone }, idx) => (
                <motion.span
                  key={label}
                  initial={reducedMotion ? false : { opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.14 + idx * 0.06, duration: 0.35 }}
                  whileHover={reducedMotion ? undefined : { y: -2, scale: 1.03 }}
                  className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-[11px] font-bold ${tone}`}
                >
                  <Icon className="size-3.5" /> {label}
                </motion.span>
              ))}
            </div>
          </motion.div>

          {/* Animated Perk Tiles */}
          <div className="grid grid-cols-2 gap-3">
            {PERKS.map(({ icon: Icon, label, sub }, idx) => (
              <motion.div
                key={label}
                initial={reducedMotion ? false : { opacity: 0, y: 16 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.18 + idx * 0.07, duration: 0.4 }}
                whileHover={reducedMotion ? undefined : { y: -3 }}
                className="rounded-2xl border border-slate-200/90 bg-white/95 p-3.5 shadow-[0_6px_22px_rgba(15,23,42,0.04)] backdrop-blur-sm"
              >
                <span className="inline-flex size-8 items-center justify-center rounded-xl bg-[#1e4be6]/10 text-[#1e4be6]">
                  <Icon className="size-4" />
                </span>
                <p className="mt-2 text-xs font-extrabold text-slate-900">{label}</p>
                <p className="text-[11px] text-slate-500">{sub}</p>
              </motion.div>
            ))}
          </div>
        </div>

        {/* Interactive Spring Batch Switcher (when 1+ batches exist) */}
        {activeBatches.length > 0 && (
          <motion.div
            initial={reducedMotion ? false : { opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.25, duration: 0.45 }}
            className="mt-8 rounded-2xl border border-slate-200/90 bg-white/90 p-3 shadow-xs backdrop-blur-sm sm:p-4"
          >
            <div className="flex flex-wrap items-center justify-between gap-2 px-1 pb-2.5">
              <span className="font-mono text-[10px] font-bold tracking-[0.16em] text-slate-500 uppercase">
                Selected Creator Batch
              </span>
              <span className="text-[11px] font-semibold text-[#1e4be6]">
                {selectedBatch.destination} · {selectedBatch.durationLabel}
              </span>
            </div>
            <div className="flex flex-wrap gap-2">
              {activeBatches.map((batch) => {
                const isSelected = batch.id === selectedBatch.id;
                return (
                  <button
                    key={batch.id}
                    type="button"
                    onClick={() => setSelectedBatch(batch)}
                    className={`relative cursor-pointer rounded-xl px-4 py-2.5 text-left text-xs font-bold transition ${
                      isSelected ? "text-white" : "border border-slate-200 bg-slate-50/70 text-slate-700 hover:border-[#1e4be6]/40"
                    }`}
                  >
                    {isSelected && (
                      <motion.span
                        layoutId="creator-apply-batch-pill"
                        transition={{ type: "spring", stiffness: 380, damping: 30 }}
                        className="absolute inset-0 rounded-xl bg-[#1e4be6] shadow-sm shadow-[#1e4be6]/25"
                      />
                    )}
                    <span className="relative z-10 flex items-center gap-2">
                      <MapPin className="size-3.5" />
                      <span>{batch.destination}</span>
                      <span className={`rounded-full px-2 py-0.5 text-[10px] ${isSelected ? "bg-white/20 text-white" : "bg-white text-slate-500"}`}>
                        {batch.durationLabel}
                      </span>
                    </span>
                  </button>
                );
              })}
            </div>
          </motion.div>
        )}

        {/* Main 2-Column Studio Stage: Animated Form + Sticky Floating Creator Pass */}
        <div className="mt-8 grid gap-8 lg:grid-cols-[1.28fr_0.72fr] lg:items-start">
          <motion.div
            initial={reducedMotion ? false : { opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.3, duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
          >
            <CreatorApplicationForm
              batches={activeBatches}
              selectedBatchId={selectedBatch.id}
              selectedDestination={selectedBatch.destination}
            />
          </motion.div>

          {/* Sticky Interactive Creator Partner Pass Preview */}
          <motion.aside
            initial={reducedMotion ? false : { opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: 0.36, duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
            className="space-y-5 lg:sticky lg:top-28"
          >
            {/* Floating Holographic-style Creator Pass Card */}
            <motion.div
              whileHover={reducedMotion ? undefined : { y: -5, rotate: -0.6 }}
              transition={{ type: "spring", stiffness: 260, damping: 20 }}
              className="relative overflow-hidden rounded-[2rem] border border-[#1e4be6]/25 bg-gradient-to-br from-[#0d1b4a] via-[#17369c] to-[#1e4be6] p-6 text-white shadow-[0_24px_60px_-16px_rgba(30,75,230,0.45)]"
            >
              {/* Subtle animated shimmer sweep */}
              {!reducedMotion && (
                <motion.div
                  aria-hidden
                  animate={{ x: ["-120%", "220%"] }}
                  transition={{ duration: 4.5, repeat: Infinity, repeatDelay: 3.5, ease: "easeInOut" }}
                  className="pointer-events-none absolute inset-y-0 w-1/2 -skew-x-12 bg-gradient-to-r from-transparent via-white/15 to-transparent"
                />
              )}

              <div className="relative flex items-center justify-between gap-3">
                <span className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-1 font-mono text-[10px] font-bold tracking-[0.16em] text-[#ffd23f] uppercase backdrop-blur-sm">
                  <Sparkles className="size-3" /> Partnered Creator Pass
                </span>
                <span className="font-mono text-[11px] font-bold text-white/75">
                  TV-CR-2026
                </span>
              </div>

              <div className="relative mt-5 overflow-hidden rounded-2xl border border-white/15 bg-white/10">
                <div className="relative aspect-[16/9] w-full">
                  <Image
                    src="/media/creators/hero-creator.webp"
                    alt={`${selectedBatch.destination} Creator Batch`}
                    fill
                    sizes="(max-width: 1024px) 100vw, 420px"
                    className="object-cover"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-[#081236]/85 via-transparent to-transparent" />
                  <div className="absolute right-3 bottom-3 left-3 flex items-end justify-between gap-2">
                    <div>
                      <p className="font-mono text-[10px] font-bold tracking-wider text-[#ffd23f] uppercase">
                        Active Batch
                      </p>
                      <p className="font-display text-lg leading-tight font-extrabold text-white">
                        {selectedBatch.title}
                      </p>
                    </div>
                    <span className="shrink-0 rounded-full bg-white/20 px-2.5 py-1 text-[10px] font-bold text-white backdrop-blur-sm">
                      {selectedBatch.durationLabel}
                    </span>
                  </div>
                </div>
              </div>

              <dl className="relative mt-5 grid grid-cols-2 gap-3 text-xs">
                <div className="rounded-xl bg-white/10 p-3 backdrop-blur-xs">
                  <dt className="font-mono text-[10px] tracking-wider text-blue-100/75 uppercase">Destination</dt>
                  <dd className="mt-1 font-bold text-white">{selectedBatch.destination}</dd>
                </div>
                <div className="rounded-xl bg-white/10 p-3 backdrop-blur-xs">
                  <dt className="font-mono text-[10px] tracking-wider text-blue-100/75 uppercase">Fee / Terms</dt>
                  <dd className="mt-1 font-bold text-white">{selectedBatch.feeDisplayText}</dd>
                </div>
              </dl>

              <div className="relative mt-4 flex items-center justify-between border-t border-white/15 pt-4 text-[11px] text-blue-100/90">
                <span>Instant Token on Submit</span>
                <span className="rounded-md bg-[#ffd23f] px-2 py-0.5 font-mono text-[10px] font-extrabold text-slate-950">
                  TV-CR-2026-XXXX
                </span>
              </div>
            </motion.div>

            {/* What Happens Next Checklist */}
            <div className="rounded-[1.75rem] border border-slate-200/90 bg-white p-5 shadow-xs">
              <p className="font-mono text-[10px] font-bold tracking-[0.18em] text-[#1e4be6] uppercase">
                After You Submit
              </p>
              <ul className="mt-3.5 space-y-3 text-xs text-slate-600">
                {[
                  "Receive your unique Application Token & WhatsApp receipt immediately.",
                  "Our editorial team reviews your channels, reels, and storytelling fit.",
                  "Selected creators receive official invite, batch dates & Partnered Creator badge.",
                ].map((item) => (
                  <li key={item} className="flex items-start gap-2.5">
                    <CheckCircle2 className="mt-0.5 size-4 shrink-0 text-[#1e4be6]" />
                    <span className="leading-relaxed">{item}</span>
                  </li>
                ))}
              </ul>
            </div>
          </motion.aside>
        </div>
      </div>
    </div>
  );
}
