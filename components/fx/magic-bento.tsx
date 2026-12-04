"use client";

import Link from "next/link";
import { useRef, useState, type ReactNode } from "react";
import { ArrowUpRight, Briefcase, GraduationCap, Plane, Stamp } from "lucide-react";
import { Magnet } from "@/components/fx/magnet";
import { cn } from "@/lib/utils";

/** Shared cursor-proximity container: updates --mx/--my on every `.rb-bento-card` child so borders glow across adjacent cards. */
export function MagicBentoGrid({ children, className }: { children: ReactNode; className?: string }) {
  const ref = useRef<HTMLDivElement>(null);

  function onPointerMove(e: React.PointerEvent<HTMLDivElement>) {
    if (e.pointerType !== "mouse") return;
    const grid = ref.current;
    if (!grid) return;
    const cards = grid.querySelectorAll<HTMLElement>(".rb-bento-card");
    cards.forEach((card) => {
      const r = card.getBoundingClientRect();
      card.style.setProperty("--mx", `${(e.clientX - r.left).toFixed(1)}px`);
      card.style.setProperty("--my", `${(e.clientY - r.top).toFixed(1)}px`);
    });
  }

  return (
    <div ref={ref} onPointerMove={onPointerMove} className={cn("rb-bento-grid", className)}>
      {children}
    </div>
  );
}

export function MagicBentoCard({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <div className={cn("rb-bento-card", className)}>
      <div className="relative z-10 flex h-full flex-col rounded-[calc(1.35rem-1.5px)] bg-card">
        {children}
      </div>
    </div>
  );
}

/** React Bits Folder micro-interaction for Passport Assistance. */
export function PassportFolder({ className }: { className?: string }) {
  const [open, setOpen] = useState(false);

  return (
    <button
      type="button"
      onClick={(e) => {
        e.preventDefault();
        e.stopPropagation();
        setOpen((v) => !v);
      }}
      data-open={open ? "true" : "false"}
      aria-label="Toggle passport document folder preview"
      className={cn("rb-folder relative h-14 w-20 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-primary", className)}
    >
      <span className="absolute -top-2 left-0 h-2.5 w-8 rounded-t-md bg-brand-ink dark:bg-primary" />
      <span className="absolute inset-0 rounded-lg bg-brand-ink dark:bg-primary" />
      <span className="rb-folder-slip rb-folder-slip-1 absolute inset-x-2 bottom-2 grid h-9 place-items-center rounded border border-border bg-white text-[0.56rem] font-extrabold tracking-wider text-ink shadow-sm">
        FRESH
      </span>
      <span className="rb-folder-slip rb-folder-slip-2 absolute inset-x-2 bottom-2 grid h-9 place-items-center rounded border border-border bg-white text-[0.56rem] font-extrabold tracking-wider text-ink shadow-sm">
        RENEW
      </span>
      <span className="rb-folder-slip rb-folder-slip-3 absolute inset-x-2 bottom-2 grid h-9 place-items-center rounded border border-border bg-white text-[0.56rem] font-extrabold tracking-wider text-ink shadow-sm">
        PSK
      </span>
      <span className="rb-folder-front absolute inset-x-0 top-2.5 bottom-0 grid place-items-center rounded-lg bg-gradient-to-br from-primary to-brand-ink text-[0.62rem] font-extrabold tracking-[0.14em] text-sun shadow-inner">
        DOCS
      </span>
    </button>
  );
}

/** Homepage 4-card Services Magic Bento with interactive mini stages & magnetic pills. */
export function ServicesBento({ className }: { className?: string }) {
  return (
    <MagicBentoGrid className={cn("mt-6 grid grid-cols-1 gap-3.5 sm:mt-8 sm:grid-cols-2 lg:grid-cols-4", className)}>
      {/* 1. B2B Ground Handling */}
      <MagicBentoCard>
        <div className="group flex h-full flex-col p-4 sm:p-5">
          <div className="flex items-center justify-between gap-2">
            <span className="grid size-10 place-items-center rounded-xl bg-secondary text-brand">
              <Briefcase className="size-5" />
            </span>
            <span className="font-mono text-[0.62rem] font-bold tracking-[0.16em] text-brand uppercase">South India DMC</span>
          </div>
          <h3 className="mt-3.5 font-display text-lg leading-tight font-extrabold">B2B ground handling</h3>
          <p className="mt-1 text-xs leading-relaxed text-muted-foreground sm:text-sm">
            Dedicated DMC partner fleet &amp; hotel contracting across Puducherry, TN &amp; Kerala.
          </p>
          <div className="mt-4 flex flex-wrap gap-1.5 rounded-xl border bg-secondary/50 p-3">
            {["Puducherry", "Munnar", "Ooty", "Kodaikanal", "Coorg"].map((city, idx) => (
              <span
                key={city}
                className={cn(
                  "rounded-full border bg-card px-2.5 py-0.5 text-[0.65rem] font-bold text-foreground transition duration-300",
                  idx % 2 === 0
                    ? "group-hover:-translate-y-0.5 group-hover:border-primary group-hover:bg-primary group-hover:text-primary-foreground"
                    : "group-hover:translate-y-0.5 group-hover:border-sun group-hover:bg-sun group-hover:text-sun-foreground",
                )}
              >
                {city}
              </span>
            ))}
          </div>
          <div className="mt-auto pt-4">
            <Magnet>
              <Link
                href="/services#b2b"
                className="inline-flex items-center gap-1.5 rounded-full border bg-background px-3.5 py-1.5 text-xs font-extrabold text-brand transition hover:border-primary hover:bg-primary hover:text-primary-foreground"
              >
                Partner rates <ArrowUpRight className="size-3.5" />
              </Link>
            </Magnet>
          </div>
        </div>
      </MagicBentoCard>

      {/* 2. Passport Assistance with React Bits Folder */}
      <MagicBentoCard>
        <div className="group flex h-full flex-col p-4 sm:p-5">
          <div className="flex items-center justify-between gap-2">
            <span className="grid size-10 place-items-center rounded-xl bg-secondary text-brand">
              <Stamp className="size-5" />
            </span>
            <span className="font-mono text-[0.62rem] font-bold tracking-[0.16em] text-brand uppercase">Document Desk</span>
          </div>
          <h3 className="mt-3.5 font-display text-lg leading-tight font-extrabold">Passport assistance</h3>
          <p className="mt-1 text-xs leading-relaxed text-muted-foreground sm:text-sm">
            Fresh, renewal, reissue &amp; PSK appointment guidance handled end-to-end.
          </p>
          <div className="mt-4 grid h-24 place-items-center rounded-xl border bg-secondary/50 pt-3">
            <PassportFolder />
          </div>
          <div className="mt-auto pt-4">
            <Magnet>
              <Link
                href="/services#passport"
                className="inline-flex items-center gap-1.5 rounded-full border bg-background px-3.5 py-1.5 text-xs font-extrabold text-brand transition hover:border-primary hover:bg-primary hover:text-primary-foreground"
              >
                Start application <ArrowUpRight className="size-3.5" />
              </Link>
            </Magnet>
          </div>
        </div>
      </MagicBentoCard>

      {/* 3. Flight Bookings with animated flight arc */}
      <MagicBentoCard>
        <div className="group flex h-full flex-col p-4 sm:p-5">
          <div className="flex items-center justify-between gap-2">
            <span className="grid size-10 place-items-center rounded-xl bg-secondary text-brand">
              <Plane className="size-5" />
            </span>
            <span className="font-mono text-[0.62rem] font-bold tracking-[0.16em] text-brand uppercase">Airfares</span>
          </div>
          <h3 className="mt-3.5 font-display text-lg leading-tight font-extrabold">Flight bookings</h3>
          <p className="mt-1 text-xs leading-relaxed text-muted-foreground sm:text-sm">
            Domestic, international, multi-city &amp; group airfares with clear fare breakdowns.
          </p>
          <div className="mt-4 grid h-24 place-items-center rounded-xl border bg-secondary/50 px-3">
            <svg viewBox="0 0 220 74" fill="none" className="h-full w-full" aria-hidden="true">
              <path d="M22 54 Q 110 4 198 54" stroke="currentColor" strokeWidth="2" strokeDasharray="5 5" className="text-brand/50" />
              <circle cx="22" cy="54" r="4.5" className="fill-brand" />
              <circle cx="198" cy="54" r="4.5" className="fill-sun stroke-ink" strokeWidth="1.5" />
              <g className="transition-transform duration-700 ease-[cubic-bezier(0.34,1.56,0.64,1)] group-hover:translate-x-9 group-hover:-translate-y-2.5 group-hover:rotate-6">
                <circle cx="92" cy="29" r="11" className="fill-primary" />
                <path d="M87 29 L97 25 L94 30 L97 34 Z" className="fill-sun" />
              </g>
            </svg>
          </div>
          <div className="mt-auto pt-4">
            <Magnet>
              <Link
                href="/services#flights"
                className="inline-flex items-center gap-1.5 rounded-full border bg-background px-3.5 py-1.5 text-xs font-extrabold text-brand transition hover:border-primary hover:bg-primary hover:text-primary-foreground"
              >
                Request airfare <ArrowUpRight className="size-3.5" />
              </Link>
            </Magnet>
          </div>
        </div>
      </MagicBentoCard>

      {/* 4. Corporate & Student Groups */}
      <MagicBentoCard>
        <div className="group flex h-full flex-col p-4 sm:p-5">
          <div className="flex items-center justify-between gap-2">
            <span className="grid size-10 place-items-center rounded-xl bg-secondary text-brand">
              <GraduationCap className="size-5" />
            </span>
            <span className="font-mono text-[0.62rem] font-bold tracking-[0.16em] text-brand uppercase">Large Groups</span>
          </div>
          <h3 className="mt-3.5 font-display text-lg leading-tight font-extrabold">Corporate &amp; student groups</h3>
          <p className="mt-1 text-xs leading-relaxed text-muted-foreground sm:text-sm">
            Offsites, college industrial visits &amp; custom multi-coach group logistics.
          </p>
          <div className="mt-4 flex flex-wrap gap-1.5 rounded-xl border bg-secondary/50 p-3">
            {["30–200 Pax", "AC Coaches", "Gala & DJ", "Coordinator"].map((tag, idx) => (
              <span
                key={tag}
                className={cn(
                  "rounded-full border bg-card px-2.5 py-0.5 text-[0.65rem] font-bold text-foreground transition duration-300",
                  idx % 2 === 0
                    ? "group-hover:-translate-y-0.5 group-hover:border-primary group-hover:bg-primary group-hover:text-primary-foreground"
                    : "group-hover:translate-y-0.5 group-hover:border-sun group-hover:bg-sun group-hover:text-sun-foreground",
                )}
              >
                {tag}
              </span>
            ))}
          </div>
          <div className="mt-auto pt-4">
            <Magnet>
              <Link
                href="/services#groups"
                className="inline-flex items-center gap-1.5 rounded-full border bg-background px-3.5 py-1.5 text-xs font-extrabold text-brand transition hover:border-primary hover:bg-primary hover:text-primary-foreground"
              >
                Plan group trip <ArrowUpRight className="size-3.5" />
              </Link>
            </Magnet>
          </div>
        </div>
      </MagicBentoCard>
    </MagicBentoGrid>
  );
}
