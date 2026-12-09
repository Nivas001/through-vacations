"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useState } from "react";
import { Sparkles, X } from "lucide-react";
import { travelApi } from "@/lib/travel/client";
import type { FloatingBannerConfig } from "@/lib/travel/types";
import { cn } from "@/lib/utils";

const STORAGE_KEY = "tv-dismissed-banners-v1";

function readDismissed(): string[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.filter((x): x is string => typeof x === "string") : [];
  } catch {
    return [];
  }
}

function saveDismissed(id: string) {
  try {
    const prev = readDismissed();
    if (!prev.includes(id)) {
      localStorage.setItem(STORAGE_KEY, JSON.stringify([...prev.slice(-24), id]));
    }
  } catch {
    // Ignore private-mode storage restrictions
  }
}

/**
 * Floating bottom-right notification card (Screenshot 1 design) pushed from Admin.
 * Stacks cleanly above the WhatsApp FAB; persists dismissal per banner ID in localStorage.
 */
export function FloatingEventBanner() {
  const [banner, setBanner] = useState<FloatingBannerConfig | null>(null);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const controller = new AbortController();
    let timer: ReturnType<typeof setTimeout> | null = null;

    travelApi<{ key: string; data: FloatingBannerConfig | null }>("cms?key=floating_banner", {
      signal: controller.signal,
    })
      .then((res) => {
        const cfg = res?.data;
        if (!cfg || !cfg.enabled || !cfg.title?.trim() || !cfg.id) return;
        if (readDismissed().includes(cfg.id)) return;
        setBanner(cfg);
        timer = setTimeout(() => setVisible(true), 2000);
      })
      .catch(() => {});

    return () => {
      controller.abort();
      if (timer) clearTimeout(timer);
    };
  }, []);

  function dismiss() {
    if (banner?.id) saveDismissed(banner.id);
    setVisible(false);
    setTimeout(() => setBanner(null), 260);
  }

  if (!banner) return null;

  return (
    <aside
      aria-label="Upcoming trip notification"
      data-floating-banner={visible ? "true" : undefined}
      className={cn(
        "fixed right-3 bottom-[calc(4.25rem+env(safe-area-inset-bottom))] z-40 w-[calc(100vw-1.5rem)] max-w-[430px] transition-all duration-300 ease-out sm:right-6 lg:bottom-[5.25rem] print:hidden",
        "max-lg:[body:has([data-hide-fab])_&]:hidden [body:has([data-achievement-banner])_&]:hidden",
        visible ? "translate-y-0 opacity-100" : "pointer-events-none translate-y-4 opacity-0",
      )}
    >
      <div className="relative flex overflow-hidden rounded-2xl border border-border/80 bg-card text-card-foreground shadow-[0_18px_48px_-12px_rgba(15,23,42,0.22)] ring-1 ring-black/5 dark:ring-white/10">
        {/* Left photo strip matching reference screenshot */}
        <Link
          href={banner.href || "/upcoming"}
          className="relative hidden w-[124px] shrink-0 overflow-hidden bg-secondary min-[390px]:block sm:w-[138px]"
        >
          <Image
            src={banner.image || "/media/manali.webp"}
            alt={banner.title}
            fill
            sizes="140px"
            className="object-cover transition duration-500 hover:scale-105"
          />
          {banner.badge && (
            <span className="absolute top-2 left-2 inline-flex items-center gap-1 rounded-full bg-ink/85 px-2 py-0.5 font-mono text-[0.58rem] font-extrabold tracking-wider text-sun uppercase backdrop-blur-sm">
              <Sparkles className="size-2.5" />
              {banner.badge}
            </span>
          )}
        </Link>

        {/* Right content block */}
        <div className="flex min-w-0 flex-1 flex-col justify-between p-3.5 sm:p-4">
          <div className="pr-5">
            {banner.badge && (
              <p className="mb-1 inline-flex items-center gap-1 font-mono text-[0.6rem] font-extrabold tracking-[0.14em] text-brand uppercase min-[390px]:hidden">
                <Sparkles className="size-2.5" /> {banner.badge}
              </p>
            )}
            <p className="text-[0.94rem] leading-snug font-bold tracking-tight text-foreground">
              {banner.title}
            </p>
            <p className="mt-1 line-clamp-2 text-xs leading-relaxed text-muted-foreground">
              {banner.description}
            </p>
          </div>

          <button
            type="button"
            onClick={dismiss}
            aria-label="Dismiss notification"
            className="absolute top-2.5 right-2.5 grid size-6 place-items-center rounded-full text-muted-foreground transition hover:bg-secondary hover:text-foreground"
          >
            <X className="size-3.5" />
          </button>

          <div className="mt-3 flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={dismiss}
              className="inline-flex h-8 items-center justify-center rounded-lg border border-input bg-background px-3 text-xs font-semibold text-foreground transition hover:bg-secondary"
            >
              Dismiss
            </button>
            <Link
              href={banner.href || "/upcoming"}
              onClick={() => {
                if (banner.id) saveDismissed(banner.id);
                setVisible(false);
              }}
              className="inline-flex h-8 items-center justify-center rounded-lg bg-primary px-3.5 text-xs font-bold text-primary-foreground shadow-xs transition hover:bg-primary/90"
            >
              {banner.ctaLabel || "View trip"}
            </Link>
          </div>
        </div>
      </div>
    </aside>
  );
}
