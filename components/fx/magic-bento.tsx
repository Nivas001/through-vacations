"use client";

import Link from "next/link";
import { useRef, useState, type ReactNode } from "react";
import { ArrowUpRight, ChevronDown, Briefcase, GraduationCap, Plane, Stamp } from "lucide-react";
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
      className={cn("rb-folder relative h-14 w-20 shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-primary", className)}
    >
      <span className="absolute -top-2 left-0 h-2.5 w-8 rounded-t-md bg-brand-ink dark:bg-primary" />
      <span className="absolute inset-0 rounded-lg bg-brand-ink dark:bg-primary" />
      <span className="rb-folder-slip rb-folder-slip-1 absolute inset-x-3 bottom-2 grid h-8 place-items-center rounded border border-border bg-white text-[0.52rem] font-extrabold tracking-wider text-ink shadow-sm">
        FRESH
      </span>
      <span className="rb-folder-slip rb-folder-slip-2 absolute inset-x-3 bottom-2 grid h-8 place-items-center rounded border border-border bg-white text-[0.52rem] font-extrabold tracking-wider text-ink shadow-sm">
        RENEW
      </span>
      <span className="rb-folder-slip rb-folder-slip-3 absolute inset-x-3 bottom-2 grid h-8 place-items-center rounded border border-border bg-white text-[0.52rem] font-extrabold tracking-wider text-ink shadow-sm">
        PSK
      </span>
      <span className="rb-folder-front absolute inset-x-0 top-2.5 bottom-0 z-10 grid place-items-center rounded-lg bg-gradient-to-br from-primary to-brand-ink text-[0.62rem] font-extrabold tracking-[0.14em] text-sun shadow-inner">
        DOCS
      </span>
    </button>
  );
}

/** Homepage 4-card Services Magic Bento with interactive mini stages & magnetic pills. */
export function ServicesBento({ className }: { className?: string }) {
  return (
    <>
    <div className="mt-4 grid grid-cols-2 items-start gap-3 lg:hidden">
      {[
        { id: "b2b", title: "B2B travel", icon: Briefcase, detail: "Hotels and transport for South India tours." },
        { id: "passport", title: "Passports", icon: Stamp, detail: "Get help with documents and applications." },
        { id: "flights", title: "Flights", icon: Plane, detail: "Compare domestic and international fares." },
        { id: "groups", title: "Group travel", icon: GraduationCap, detail: "Plan trips for teams, schools and colleges." },
      ].map(({ id, title, icon: Icon, detail }) => (
        <details key={id} className="group rounded-2xl border bg-card p-3 sm:p-5">
          <summary className="cursor-pointer list-none text-sm font-bold sm:text-lg [&::-webkit-details-marker]:hidden">
            <span className="mb-3 flex items-center justify-between text-brand">
              <Icon className="size-6" /><ChevronDown className="size-4 group-open:rotate-180" />
            </span>
            {title}
          </summary>
          <p className="mt-2 text-sm text-muted-foreground">{detail}</p>
          <Link href={`/services#${id}`} className="inline-flex min-h-11 items-center gap-1 text-sm font-bold text-brand">
            Details <ArrowUpRight className="size-4" />
          </Link>
        </details>
      ))}
    </div>
    <MagicBentoGrid className={cn("max-lg:hidden mt-6 grid grid-cols-2 gap-2.5 sm:mt-8 sm:gap-3.5 lg:grid-cols-4", className)}>
      {/* 1. B2B Ground Handling */}
      <MagicBentoCard>
        <div className="group flex h-full flex-col p-3 sm:p-5">
          <div className="flex items-center justify-between gap-2">
            <span className="grid size-8 place-items-center rounded-xl bg-secondary text-brand sm:size-10">
              <Briefcase className="size-4 sm:size-5" />
            </span>
            <span className="hidden font-mono text-[0.62rem] font-bold tracking-[0.16em] text-brand uppercase sm:inline">South India DMC</span>
          </div>
          <h3 className="mt-2.5 font-display text-sm leading-tight font-extrabold sm:mt-3.5 sm:text-lg">B2B ground handling</h3>
          <p className="mt-1 line-clamp-2 text-[0.7rem] leading-snug text-muted-foreground sm:line-clamp-none sm:text-sm sm:leading-relaxed">
            Dedicated DMC partner fleet &amp; hotel contracting across Puducherry, TN &amp; Kerala.
          </p>
          <div className="mt-2.5 hidden flex-wrap gap-1.5 rounded-xl border bg-secondary/50 p-3 sm:mt-4 sm:flex">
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
          <div className="mt-auto pt-3 sm:pt-4">
            <Magnet>
              <Link
                href="/services#b2b"
                className="inline-flex items-center gap-1 rounded-full border bg-background px-2.5 py-1 text-[0.68rem] font-extrabold text-brand transition hover:border-primary hover:bg-primary hover:text-primary-foreground sm:gap-1.5 sm:px-3.5 sm:py-1.5 sm:text-xs"
              >
                Partner rates <ArrowUpRight className="size-3 sm:size-3.5" />
              </Link>
            </Magnet>
          </div>
        </div>
      </MagicBentoCard>

      {/* 2. Passport Assistance with React Bits Folder */}
      <MagicBentoCard>
        <div className="group flex h-full flex-col p-3 sm:p-5">
          <div className="flex items-center justify-between gap-2">
            <span className="grid size-8 place-items-center rounded-xl bg-secondary text-brand sm:size-10">
              <Stamp className="size-4 sm:size-5" />
            </span>
            <span className="hidden font-mono text-[0.62rem] font-bold tracking-[0.16em] text-brand uppercase sm:inline">Document Desk</span>
          </div>
          <h3 className="mt-2.5 font-display text-sm leading-tight font-extrabold sm:mt-3.5 sm:text-lg">Passport assistance</h3>
          <p className="mt-1 line-clamp-2 text-[0.7rem] leading-snug text-muted-foreground sm:line-clamp-none sm:text-sm sm:leading-relaxed">
            Fresh, renewal, reissue &amp; PSK appointment guidance handled end-to-end.
          </p>
          <div className="mt-4 hidden h-24 place-items-center rounded-xl border bg-secondary/50 pt-3 sm:grid">
            <PassportFolder />
          </div>
          <div className="mt-auto pt-3 sm:pt-4">
            <Magnet>
              <Link
                href="/services#passport"
                className="inline-flex items-center gap-1 rounded-full border bg-background px-2.5 py-1 text-[0.68rem] font-extrabold text-brand transition hover:border-primary hover:bg-primary hover:text-primary-foreground sm:gap-1.5 sm:px-3.5 sm:py-1.5 sm:text-xs"
              >
                Start application <ArrowUpRight className="size-3 sm:size-3.5" />
              </Link>
            </Magnet>
          </div>
        </div>
      </MagicBentoCard>

      {/* 3. Flight Bookings with animated flight arc */}
      <MagicBentoCard>
        <div className="group flex h-full flex-col p-3 sm:p-5">
          <div className="flex items-center justify-between gap-2">
            <span className="grid size-8 place-items-center rounded-xl bg-secondary text-brand sm:size-10">
              <Plane className="size-4 sm:size-5" />
            </span>
            <span className="hidden font-mono text-[0.62rem] font-bold tracking-[0.16em] text-brand uppercase sm:inline">Airfares</span>
          </div>
          <h3 className="mt-2.5 font-display text-sm leading-tight font-extrabold sm:mt-3.5 sm:text-lg">Flight bookings</h3>
          <p className="mt-1 line-clamp-2 text-[0.7rem] leading-snug text-muted-foreground sm:line-clamp-none sm:text-sm sm:leading-relaxed">
            Domestic, international, multi-city &amp; group airfares with clear fare breakdowns.
          </p>
          <div className="mt-4 hidden h-24 place-items-center rounded-xl border bg-secondary/50 px-3 sm:grid">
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
          <div className="mt-auto pt-3 sm:pt-4">
            <Magnet>
              <Link
                href="/services#flights"
                className="inline-flex items-center gap-1 rounded-full border bg-background px-2.5 py-1 text-[0.68rem] font-extrabold text-brand transition hover:border-primary hover:bg-primary hover:text-primary-foreground sm:gap-1.5 sm:px-3.5 sm:py-1.5 sm:text-xs"
              >
                Request airfare <ArrowUpRight className="size-3 sm:size-3.5" />
              </Link>
            </Magnet>
          </div>
        </div>
      </MagicBentoCard>

      {/* 4. Corporate & Student Groups */}
      <MagicBentoCard>
        <div className="group flex h-full flex-col p-3 sm:p-5">
          <div className="flex items-center justify-between gap-2">
            <span className="grid size-8 place-items-center rounded-xl bg-secondary text-brand sm:size-10">
              <GraduationCap className="size-4 sm:size-5" />
            </span>
            <span className="hidden font-mono text-[0.62rem] font-bold tracking-[0.16em] text-brand uppercase sm:inline">Large Groups</span>
          </div>
          <h3 className="mt-2.5 font-display text-sm leading-tight font-extrabold sm:mt-3.5 sm:text-lg">Corporate &amp; student groups</h3>
          <p className="mt-1 line-clamp-2 text-[0.7rem] leading-snug text-muted-foreground sm:line-clamp-none sm:text-sm sm:leading-relaxed">
            Offsites, college industrial visits &amp; custom multi-coach group logistics.
          </p>
          <div className="mt-4 hidden flex-wrap gap-1.5 rounded-xl border bg-secondary/50 p-3 sm:flex">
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
          <div className="mt-auto pt-3 sm:pt-4">
            <Magnet>
              <Link
                href="/services#groups"
                className="inline-flex items-center gap-1 rounded-full border bg-background px-2.5 py-1 text-[0.68rem] font-extrabold text-brand transition hover:border-primary hover:bg-primary hover:text-primary-foreground sm:gap-1.5 sm:px-3.5 sm:py-1.5 sm:text-xs"
              >
                Plan group trip <ArrowUpRight className="size-3 sm:size-3.5" />
              </Link>
            </Magnet>
          </div>
        </div>
      </MagicBentoCard>
    </MagicBentoGrid>
    </>
  );
}
