"use client";
import Image from "next/image";
import { useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import { Lock, Sparkles } from "lucide-react";
import { toast } from "sonner";
import { ACHIEVEMENT_CATALOG } from "@/lib/travel/achievements";
import type { UserAchievement } from "@/lib/travel/types";
import { cn } from "@/lib/utils";
import { AchievementCard } from "./achievement-card";
import { ScratchAchievementCard } from "./scratch-achievement-card";
import { postTravel } from "@/lib/travel/client";
import { useTravelFeed } from "@/components/travel/use-travel-feed";

type GroupFilter = "all" | "milestones" | "destinations" | "specials";

export function AchievementsPanel({ earned }: { earned: UserAchievement[] }) {
  const { data: latest } = useTravelFeed<{ achievements: UserAchievement[] }>("achievements");
  const currentEarned = latest?.achievements ?? earned;
  const [group, setGroup] = useState<GroupFilter>("all");
  const [activeSlug, setActiveSlug] = useState<string | null>(currentEarned[0]?.slug ?? null);
  const [revealedNow, setRevealedNow] = useState<Set<string>>(() => new Set());
  const searchParams = useSearchParams();
  const focusSlug = searchParams.get("achievement");
  const earnedMap = new Map(currentEarned.map((a) => [a.slug, a]));

  useEffect(() => {
    if (!focusSlug || !currentEarned.some((item) => item.slug === focusSlug)) return;
    const timer = window.setTimeout(() => document.getElementById(`achievement-${focusSlug}`)?.scrollIntoView({ behavior: "smooth", block: "center" }), 180);
    return () => window.clearTimeout(timer);
  }, [focusSlug, currentEarned]);

  async function reveal(slug: string) {
    try {
      await postTravel("achievement-seen", { action: "reveal", slug });
      setRevealedNow((current) => new Set(current).add(slug));
      toast.success("Achievement revealed!");
    } catch (cause) {
      toast.error(cause instanceof Error ? cause.message : "Could not save your reveal. Try again.");
      throw cause;
    }
  }

  const visible = ACHIEVEMENT_CATALOG.filter((c) => group === "all" || c.group === group);
  const sorted = [...visible].sort((a, b) => Number(earnedMap.has(b.slug)) - Number(earnedMap.has(a.slug)));

  return (
    <section className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4 rounded-[1.5rem] border bg-card p-5 sm:p-6">
        <div>
          <p className="inline-flex items-center gap-1.5 font-mono text-xs font-extrabold tracking-[0.18em] text-brand uppercase">
            <Sparkles className="size-3.5" /> Collectible Holographic Cards
          </p>
          <h3 className="mt-1 font-display text-2xl font-extrabold sm:text-3xl">
            {currentEarned.length} of {ACHIEVEMENT_CATALOG.length} unlocked
          </h3>
          <p className="mt-1 text-sm text-muted-foreground">
            Scratch new cards to reveal them, then hover or tap to explore their holographic foil. Earn more by confirming trips, exploring new destinations, and checking in on special days.
          </p>
        </div>

        <div className="flex flex-wrap gap-1.5" role="group" aria-label="Filter achievements">
          {([
            ["all", "All"],
            ["milestones", "Milestones"],
            ["destinations", "Destinations"],
            ["specials", "Specials"],
          ] as const).map(([v, label]) => (
            <button
              key={v}
              type="button"
              onClick={() => setGroup(v)}
              className={cn(
                "h-9 rounded-full border px-4 text-xs font-bold transition",
                group === v ? "border-primary bg-primary text-primary-foreground" : "bg-background text-muted-foreground hover:text-foreground",
              )}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      <ul className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
        {sorted.map((card) => {
          const award = earnedMap.get(card.slug);
          const unlocked = Boolean(award);
          const isHoloActive = unlocked && (activeSlug === card.slug || (!activeSlug && currentEarned[0]?.slug === card.slug));

          return (
            <li
              key={card.slug}
              id={`achievement-${card.slug}`}
              onMouseEnter={() => unlocked && setActiveSlug(card.slug)}
              onClick={() => unlocked && setActiveSlug(card.slug)}
              className="flex flex-col"
            >
              {unlocked ? (
                <div className="relative">
                  {award!.revealedAt || revealedNow.has(card.slug) ? (
                    <AchievementCard card={card} active={isHoloActive} />
                  ) : (
                    <ScratchAchievementCard card={card} onReveal={() => reveal(card.slug)} />
                  )}
                  <div className="mt-2 flex items-center justify-between gap-2 px-1">
                    <span className="truncate text-xs font-extrabold text-foreground">{award!.revealedAt || revealedNow.has(card.slug) ? card.name : "New mystery card"}</span>
                    <span className="shrink-0 rounded-full bg-emerald-500/15 px-2 py-0.5 text-[0.62rem] font-bold text-emerald-700 dark:text-emerald-300">
                      {new Date(award!.awardedAt).toLocaleDateString("en-IN", { day: "numeric", month: "short" })}
                    </span>
                  </div>
                </div>
              ) : (
                <div className="group flex flex-col">
                  <div className="relative aspect-[63/88] w-full overflow-hidden rounded-2xl border border-dashed bg-muted">
                    <Image
                      src={`/media/achievements/cards/${card.slug}.webp`}
                      alt={card.name}
                      fill
                      sizes="(min-width:1024px) 22vw, (min-width:640px) 30vw, 46vw"
                      className="object-cover opacity-25 grayscale transition duration-500 group-hover:opacity-40"
                    />
                    <div className="absolute inset-0 flex flex-col items-center justify-center bg-background/55 p-4 text-center backdrop-blur-[2px]">
                      <span className="grid size-10 place-items-center rounded-full bg-card/90 text-muted-foreground shadow">
                        <Lock className="size-4" />
                      </span>
                      <p className="mt-3 font-display text-base leading-tight font-extrabold text-foreground">{card.name}</p>
                      <p className="mt-1.5 text-[0.7rem] leading-snug text-muted-foreground">{card.unlock}</p>
                      <span className="mt-3 rounded-full bg-secondary px-2.5 py-0.5 font-mono text-[0.58rem] font-bold tracking-wider uppercase">
                        {card.mark}
                      </span>
                    </div>
                  </div>
                </div>
              )}
            </li>
          );
        })}
      </ul>
    </section>
  );
}
