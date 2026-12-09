"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useCallback, useEffect, useMemo, useState } from "react";
import { Award, Sparkles, X } from "lucide-react";
import { useSession } from "@/lib/auth/client";
import { postTravel, travelApi } from "@/lib/travel/client";
import type { UserAchievement } from "@/lib/travel/types";
import { cn } from "@/lib/utils";

export function FloatingAchievementBanner() {
  const { data: session } = useSession();
  const pathname = usePathname();
  const userId = session?.user?.id;
  const [notice, setNotice] = useState<{ userId: string; items: UserAchievement[] } | null>(null);
  const [visible, setVisible] = useState(false);
  const pending = useMemo(() => notice && notice.userId === userId ? notice.items : [], [notice, userId]);

  const check = useCallback(async (signal?: AbortSignal) => {
    if (!userId) return;
    try {
      const result = await travelApi<{ achievements: UserAchievement[] }>("achievements", { signal });
      if (signal?.aborted) return;
      const newCards = result.achievements.filter((item) => !item.notifiedAt && !item.revealedAt);
      if (newCards.length) setNotice({ userId, items: newCards });
    } catch {
      // A signed-in page remains usable if this notification request fails.
    }
  }, [userId]);

  useEffect(() => {
    if (!userId) return;
    const controller = new AbortController();
    const initial = window.setTimeout(() => void check(controller.signal), 0);
    const timer = window.setInterval(() => {
      if (document.visibilityState === "visible") void check(controller.signal);
    }, 30_000);
    const onVisible = () => { if (document.visibilityState === "visible") void check(controller.signal); };
    document.addEventListener("visibilitychange", onVisible);
    return () => {
      controller.abort();
      window.clearTimeout(initial);
      window.clearInterval(timer);
      document.removeEventListener("visibilitychange", onVisible);
    };
  }, [pathname, userId, check]);

  useEffect(() => {
    if (!pending.length) return;
    const timer = window.setTimeout(() => {
      setVisible(true);
      void Promise.allSettled(pending.map((item) => postTravel("achievement-seen", { action: "notify", slug: item.slug })));
    }, 900);
    return () => window.clearTimeout(timer);
  }, [pending]);

  function dismiss() {
    setVisible(false);
    window.setTimeout(() => setNotice(null), 260);
  }

  if (!userId || !pending.length) return null;
  const count = pending.length;
  const href = `/profile?tab=achievements&achievement=${encodeURIComponent(pending[0].slug)}`;

  return (
    <aside
      aria-label="New achievement notification"
      aria-live="polite"
      data-achievement-banner={visible ? "true" : undefined}
      className={cn(
        "fixed right-3 bottom-[calc(4.25rem+env(safe-area-inset-bottom))] z-50 w-[calc(100vw-1.5rem)] max-w-[430px] transition-all duration-300 ease-out sm:right-6 lg:bottom-[5.25rem] print:hidden",
        visible ? "translate-y-0 opacity-100" : "pointer-events-none translate-y-4 opacity-0",
      )}
    >
      <div className="relative flex overflow-hidden rounded-2xl border border-amber-300/60 bg-card text-card-foreground shadow-[0_18px_48px_-12px_rgba(15,23,42,0.28)] ring-1 ring-black/5 dark:ring-white/10">
        <div className="hidden w-[124px] shrink-0 place-items-center bg-gradient-to-br from-amber-100 via-slate-200 to-indigo-200 min-[390px]:grid sm:w-[138px] dark:from-amber-900 dark:via-slate-700 dark:to-indigo-900">
          <div className="grid size-20 rotate-[-10deg] place-items-center rounded-xl border border-white/60 bg-white/35 shadow-lg">
            <Award className="size-9 text-amber-700 dark:text-amber-200" aria-hidden="true" />
          </div>
        </div>
        <div className="min-w-0 flex-1 p-3.5 sm:p-4">
          <p className="inline-flex items-center gap-1 font-mono text-[0.6rem] font-extrabold tracking-[0.14em] text-brand uppercase">
            <Sparkles className="size-3" aria-hidden="true" /> Achievement unlocked
          </p>
          <p className="mt-1 pr-5 text-[0.94rem] leading-snug font-bold tracking-tight text-foreground">
            {count === 1 ? "A new card is waiting for you" : `${count} new cards are waiting for you`}
          </p>
          <p className="mt-1 text-xs leading-relaxed text-muted-foreground">Scratch to reveal {count === 1 ? "your collectible card" : "your collectible cards"}.</p>
          <div className="mt-3 flex flex-wrap items-center gap-2">
            <button type="button" onClick={dismiss} className="inline-flex min-h-9 items-center justify-center rounded-lg border border-input bg-background px-3 text-xs font-semibold text-foreground transition hover:bg-secondary">Later</button>
            <Link href={href} onClick={dismiss} className="inline-flex min-h-9 items-center justify-center rounded-lg bg-primary px-3.5 text-xs font-bold text-primary-foreground shadow-xs transition hover:bg-primary/90">Reveal card</Link>
          </div>
        </div>
        <button type="button" onClick={dismiss} aria-label="Dismiss achievement notification" className="absolute top-2.5 right-2.5 grid size-8 place-items-center rounded-full text-muted-foreground transition hover:bg-secondary hover:text-foreground">
          <X className="size-4" />
        </button>
      </div>
    </aside>
  );
}
