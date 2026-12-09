"use client";
import Image from "@/components/ui/loading-image";
import Link from "next/link";
import { useSyncExternalStore } from "react";
import { ArrowUpRight, Clock, History, MapPin, X } from "lucide-react";
import { useSaved } from "@/components/saved/saved-provider";
import { cn } from "@/lib/utils";

const KEY = "tv-recent";
const listeners = new Set<() => void>();
let cache: string | null = null;

function read(): string {
  try { cache = localStorage.getItem(KEY) ?? "[]"; } catch { cache = "[]"; }
  return cache;
}
const subscribe = (cb: () => void) => { listeners.add(cb); return () => listeners.delete(cb); };

export function recordView(slug: string) {
  try {
    const list = (JSON.parse(localStorage.getItem(KEY) ?? "[]") as string[]).filter((s) => s !== slug);
    localStorage.setItem(KEY, JSON.stringify([slug, ...list].slice(0, 8)));
    cache = null;
    listeners.forEach((l) => l());
  } catch {}
}

function removeOne(slug: string) {
  try {
    const list = (JSON.parse(localStorage.getItem(KEY) ?? "[]") as string[]).filter((s) => s !== slug);
    if (list.length) localStorage.setItem(KEY, JSON.stringify(list));
    else localStorage.removeItem(KEY);
    cache = null;
    listeners.forEach((l) => l());
  } catch {}
}

function clear() {
  try { localStorage.removeItem(KEY); cache = null; listeners.forEach((l) => l()); } catch {}
}

/** Holidays this visitor opened recently, kept in their browser. Renders nothing until there are some. */
export function RecentlyViewed({ exclude, className }: { exclude?: string; className?: string }) {
  const raw = useSyncExternalStore(subscribe, () => cache ?? read(), () => "[]");
  const { catalog } = useSaved();
  let slugs: string[] = [];
  try { slugs = JSON.parse(raw); } catch {}
  const items = slugs
    .filter((s) => s !== exclude)
    .map((s) => catalog.find((c) => c.slug === s))
    .filter((c): c is NonNullable<typeof c> => !!c)
    .slice(0, 6);
  if (!items.length) return null;

  return (
    <section className={cn("print:hidden", className)} aria-label="Recently viewed">
      <div className="mb-3.5 flex items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <span className="grid size-7 place-items-center rounded-lg bg-primary/10 text-primary">
            <History className="size-3.5" />
          </span>
          <h2 className="font-display text-sm font-bold tracking-tight text-foreground sm:text-base">
            Recently viewed
          </h2>
          <span className="rounded-full bg-muted px-2 py-0.5 text-[0.68rem] font-semibold text-muted-foreground tabular-nums">
            {items.length}
          </span>
        </div>
        <button
          type="button"
          onClick={clear}
          className="inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-medium text-muted-foreground transition hover:bg-muted hover:text-foreground"
        >
          <X className="size-3.5" />
          Clear history
        </button>
      </div>

      <div className="relative">
        <ul className="no-scrollbar -mx-4 flex snap-x snap-mandatory gap-3 overflow-x-auto px-4 pb-2 sm:mx-0 sm:px-0 sm:pr-8">
          {items.map((c) => (
            <li key={c.slug} className="group/card relative w-[258px] shrink-0 snap-start sm:w-[276px]">
              <Link
                href={`/packages/${c.slug}`}
                className="flex h-full items-center gap-3.5 rounded-2xl border border-border/80 bg-card p-2 pr-3.5 shadow-[0_2px_10px_-4px_rgba(7,11,36,0.08)] transition duration-200 hover:-translate-y-0.5 hover:border-primary/45 hover:shadow-[0_12px_26px_-12px_rgba(30,75,230,0.22)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
              >
                <div className="relative h-[68px] w-[76px] shrink-0 overflow-hidden rounded-xl bg-secondary ring-1 ring-black/5 dark:ring-white/10">
                  <Image
                    src={c.image}
                    alt={c.title}
                    fill
                    sizes="96px"
                    className="object-cover transition duration-500 group-hover/card:scale-105"
                  />
                  <span className="absolute right-1 bottom-1 rounded-md bg-black/65 px-1.5 py-0.5 font-mono text-[0.58rem] font-bold tracking-wide text-white backdrop-blur-xs">
                    {c.nights}N
                  </span>
                </div>

                <div className="min-w-0 flex-1 py-0.5">
                  {c.destination && (
                    <p className="flex items-center gap-1 truncate font-mono text-[0.6rem] font-bold tracking-[0.08em] text-brand uppercase">
                      <MapPin className="size-2.5 shrink-0" />
                      <span className="truncate">{c.destination}</span>
                    </p>
                  )}
                  <p className="mt-0.5 truncate font-display text-[0.94rem] leading-snug font-bold text-foreground transition-colors group-hover/card:text-primary">
                    {c.title}
                  </p>
                  <div className="mt-1.5 flex items-center justify-between gap-2 text-xs text-muted-foreground">
                    <span className="inline-flex items-center gap-1 font-medium">
                      <Clock className="size-3 opacity-70" />
                      {c.nights} night{c.nights > 1 ? "s" : ""}
                    </span>
                    <span className="inline-flex items-center gap-0.5 text-[0.7rem] font-semibold text-primary opacity-0 transition-opacity duration-200 group-hover/card:opacity-100">
                      View
                      <ArrowUpRight className="size-3" />
                    </span>
                  </div>
                </div>
              </Link>

              <button
                type="button"
                onClick={(e) => {
                  e.preventDefault();
                  e.stopPropagation();
                  removeOne(c.slug);
                }}
                aria-label={`Remove ${c.title} from recently viewed`}
                className="absolute top-1.5 right-1.5 grid size-5 place-items-center rounded-full bg-background/85 text-muted-foreground opacity-0 shadow-xs ring-1 ring-border/70 backdrop-blur-xs transition hover:bg-destructive/10 hover:text-destructive focus-visible:opacity-100 group-hover/card:opacity-100"
              >
                <X className="size-3" />
              </button>
            </li>
          ))}
        </ul>
        {items.length > 3 && (
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-y-0 right-0 hidden w-12 bg-gradient-to-l from-background via-background/70 to-transparent sm:block"
          />
        )}
      </div>
    </section>
  );
}
