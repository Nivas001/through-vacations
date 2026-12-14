"use client";

import { useState } from "react";
import { ArrowUpRight, Compass, Globe2, Layers } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { SectionHeading } from "@/components/brand/section-heading";
import { LinkButton } from "@/components/brand/link-button";
import { LiquidGlass } from "@/components/fx/liquid-glass";
import { ComboTeaser, RegionTeaser } from "@/components/home/live-sections";
import { cn } from "@/lib/utils";

type ShowcaseTab = "India" | "International" | "Combos";

const TAB_META: Record<
  ShowcaseTab,
  {
    eyebrow: string;
    title: string;
    description: string;
    href: string;
    cta: string;
  }
> = {
  India: {
    eyebrow: "Domestic tours · India",
    title: "Across India, *done right*",
    description:
      "Ooty, Pondicherry, Coorg, Chikkamagaluru, Kodaikanal, Kashmir, Meghalaya & more — tailored for Solo, Couples, Family & Groups.",
    href: "/domestic",
    cta: "View all Domestic",
  },
  International: {
    eyebrow: "International tours · Overseas",
    title: "Abroad, *without the stress*",
    description:
      "Thailand, Malaysia, Bali, Maldives, Dubai, Singapore, Sri Lanka & Vietnam — complete itineraries & WhatsApp support.",
    href: "/international",
    cta: "View all International",
  },
  Combos: {
    eyebrow: "Multi-city combos · India & Abroad",
    title: "Two worlds, *one smooth route*",
    description:
      "Singapore & Malaysia, Bangkok–Pattaya–Phuket, Dubai & Abu Dhabi, Vietnam combos, Munnar & Alleppey, Mysore & Coorg, Shillong & Dawki.",
    href: "/combos",
    cta: "View all Combos",
  },
};

const OPTIONS: { key: ShowcaseTab; label: string; icon: typeof Compass }[] = [
  { key: "India", label: "Domestic", icon: Compass },
  { key: "International", label: "International", icon: Globe2 },
  { key: "Combos", label: "Combos", icon: Layers },
];

/**
 * Combined Domestic, International & Combo showcase with a Liquid Glass pill toggle on the right.
 */
export function ToursShowcase() {
  const [tab, setTab] = useState<ShowcaseTab>("India");
  const meta = TAB_META[tab];

  return (
    <section
      className="mx-auto max-w-7xl px-4 pt-9 sm:px-6 sm:pt-14 lg:pt-24"
      aria-label="Domestic and International tours"
    >
      <div className="flex flex-wrap items-end justify-between gap-3 lg:gap-4">
        <SectionHeading compactTitle="Explore trips" eyebrow={meta.eyebrow} title={meta.title}>
          {meta.description}
        </SectionHeading>

        <div className="flex flex-wrap items-center gap-2 sm:gap-3">
          {/* Glass-themed Domestic / International toggle */}
          <LiquidGlass
            radius={999}
            bezel={12}
            strength={36}
            frost={7}
            className="lg-light inline-flex items-center p-1"
            role="tablist"
            aria-label="Switch between Domestic and International tours"
          >
            {OPTIONS.map(({ key, label, icon: Icon }) => {
              const active = tab === key;
              return (
                <button
                  key={key}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setTab(key)}
                  className={cn(
                    "relative inline-flex max-sm:px-2 max-sm:h-10 h-8 cursor-pointer items-center gap-1.5 rounded-full px-3 text-[0.74rem] font-bold tracking-tight transition-colors duration-200 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary sm:h-9 sm:px-4 sm:text-xs lg:h-10 lg:px-4.5 lg:text-[0.82rem]",
                    active
                      ? "text-primary-foreground"
                      : "text-foreground/75 hover:text-foreground",
                  )}
                >
                  {active && (
                    <motion.span
                      layoutId="home-region-glass-pill"
                      transition={{ type: "spring", stiffness: 420, damping: 32 }}
                      className="absolute inset-0 -z-10 rounded-full bg-primary shadow-[inset_0_1px_0_rgb(255_255_255/.35),0_6px_16px_-6px_color-mix(in_oklab,var(--primary)_75%,transparent)]"
                    />
                  )}
                  <Icon className="max-[390px]:hidden size-3.5 shrink-0 sm:size-4" />
                  <span>{label}</span>
                </button>
              );
            })}
          </LiquidGlass>

          <LinkButton
            href={meta.href}
            variant="outline"
            className="h-8 border-2 border-foreground px-3.5 text-[0.72rem] sm:h-10 sm:px-5 sm:text-xs lg:h-11 lg:px-6 lg:text-sm"
          >
            <span className="lg:hidden">View all</span><span className="hidden lg:inline">{meta.cta}</span> <ArrowUpRight />
          </LinkButton>
        </div>
      </div>

      <AnimatePresence mode="wait" initial={false}>
        <motion.div
          key={tab}
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -6 }}
          transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
        >
          {tab === "Combos" ? <ComboTeaser /> : <RegionTeaser region={tab} />}
        </motion.div>
      </AnimatePresence>
    </section>
  );
}
