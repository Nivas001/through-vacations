"use client";
import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { ArrowUpRight, BookOpen, Compass, Heart, Info, Map, Menu, Phone, Search, SlidersHorizontal, Tag, X } from "lucide-react";
import { LiquidGlass } from "@/components/fx/liquid-glass";
import { openSearch } from "@/components/search/site-search";
import { Sheet, SheetContent, SheetTitle, SheetTrigger, SheetClose } from "@/components/ui/sheet";
import { Button } from "@/components/ui/button";
import { Logo } from "@/components/brand/logo";
import { LinkButton } from "@/components/brand/link-button";
import { Appearance } from "./appearance";
import { DeparturesTicker } from "./announcement-bar";
import { useSaved } from "@/components/saved/saved-provider";
import { nav } from "@/lib/site";
import { useContactLinks } from "@/lib/data/live";
import { cn } from "@/lib/utils";

const icons: Record<string, React.ComponentType<{ className?: string }>> = {
  "/packages": Compass,
  "/offers": Tag,
  "/couples": Heart,
  "/destinations": Map,
  "/trip-shaper": SlidersHorizontal,
  "/journal": BookOpen,
  "/about": Info,
};

/** The five links that earn a place in the bar; the rest live in the footer and the phone menu. */
const primary = ["/packages", "/destinations", "/offers", "/couples", "/about"];

/** How far the home page scrolls before the headline nears the bar and clear glass stops being readable. */
const CLEAR_GLASS_PX = 96;

/** Ticket perforation: a dashed tear line. The notches top and bottom are cut out of the glass (.nav-glass). */
function Perf({ className, over }: { className?: string; over: boolean }) {
  return (
    <span aria-hidden className={cn("relative w-0 shrink-0", className)}>
      <span className={cn("absolute inset-y-3 -left-px border-l-2 border-dashed transition-colors duration-300", over ? "border-white/45" : "border-foreground/20")} />
    </span>
  );
}

export function Header() {
  const contact = useContactLinks();
  const path = usePathname();
  const [scrolled, setScrolled] = useState(false);
  const [pastHero, setPastHero] = useState(false);
  const { saved, setOpen } = useSaved();
  /** Clear glass with white text while the home hero is behind it; nearly solid everywhere else. */
  const over = path === "/" && !pastHero;

  useEffect(() => {
    const on = () => {
      setScrolled(window.scrollY > 24);
      setPastHero(window.scrollY > CLEAR_GLASS_PX);
    };
    on();
    window.addEventListener("scroll", on, { passive: true });
    return () => window.removeEventListener("scroll", on);
  }, []);

  return (
    <>
      <div className="h-[calc(76px+var(--banner-h,0px))] lg:h-[calc(88px+var(--banner-h,0px))]" aria-hidden />
      {/* Once you scroll, the departures ticker tucks away and the ticket stays. */}
      {/* The bar floats, so only the ticker and the ticket take clicks; the page stays clickable around them. */}
      <header className="pointer-events-none fixed inset-x-0 top-0 z-40 transition-transform duration-500 ease-out print:hidden" style={scrolled ? { transform: "translateY(calc(-1 * var(--banner-h, 0px)))" } : undefined}>
        <div className="pointer-events-auto">
          <DeparturesTicker />
        </div>
        <div className="py-2.5">
          <div className="mx-auto max-w-7xl px-3 sm:px-6">
            <LiquidGlass radius={18} bezel={14} strength={46} frost={7} refract={over} className={cn("nav-glass pointer-events-auto flex h-14 items-stretch lg:h-[68px]", !over && "lg-light")}>
              {/* stub: who we are */}
              <div className="flex w-[var(--notch-a)] shrink-0 items-center pr-3 pl-2.5 lg:pl-4">
                <Logo light={over} className="gap-2.5 [&_img]:size-9 [&_span:first-child_span:first-child]:text-[1.45rem] lg:[&_img]:size-10 lg:[&_span:first-child_span:first-child]:text-[1.6rem]" />
              </div>
              <Perf over={over} />

              {/* links, numbered like fields on a pass */}
              <nav aria-label="Main" className="hidden flex-1 items-center justify-center gap-1 lg:flex">
                {nav.filter((n) => primary.includes(n.href)).sort((a, b) => primary.indexOf(a.href) - primary.indexOf(b.href)).map((n, i) => {
                  const active = path.startsWith(n.href);
                  return (
                    <Link
                      key={n.href}
                      href={n.href}
                      aria-current={active ? "page" : undefined}
                      className={cn("flex flex-col items-center rounded-xl px-3.5 py-1.5 transition-colors xl:px-4", active ? "bg-secondary text-foreground" : over ? "text-white hover:bg-white/15" : "text-foreground/80 hover:bg-foreground/[.07] hover:text-foreground")}
                    >
                      <span className={cn("font-mono text-[0.58rem] font-extrabold tracking-[0.18em]", active ? "text-brand" : over ? "text-sun" : "text-foreground/60")}>{String(i + 1).padStart(2, "0")}</span>
                      <span className="text-[0.92rem] leading-tight font-bold">{n.label}</span>
                    </Link>
                  );
                })}
              </nav>

              {/* the two things people reach for */}
              <div className={cn("ml-auto flex items-center gap-0.5 pr-1.5 transition-colors duration-300 lg:ml-0 lg:border-l lg:px-2", over ? "lg:border-white/30" : "lg:border-foreground/15")}>
                <button type="button" onClick={openSearch} aria-label="Search (Ctrl K)" title="Search (Ctrl K)" className={cn("grid size-10 place-items-center rounded-full transition", over ? "text-white hover:bg-white/15" : "text-foreground/80 hover:bg-foreground/[.07] hover:text-foreground")}>
                  <Search className="size-[1.1rem]" />
                </button>
                <button
                  type="button"
                  onClick={() => setOpen(true)}
                  aria-label={`Saved trips${saved.length ? ` (${saved.length})` : ""}`}
                  className={cn("relative grid size-10 place-items-center rounded-full transition", over ? "text-white hover:bg-white/15" : "text-foreground/80 hover:bg-foreground/[.07] hover:text-foreground")}
                >
                  <Heart className={cn("size-[1.1rem]", saved.length && "fill-rose-500 stroke-rose-500")} />
                  {saved.length > 0 && <span className="absolute top-0.5 right-0.5 grid min-w-4 place-items-center rounded-full bg-primary px-1 text-[0.6rem] font-bold text-primary-foreground">{saved.length}</span>}
                </button>
              </div>

              {/* stub: boarding */}
              <Perf over={over} className="hidden lg:block" />
              <Link href="/plan" className="nav-stub hidden w-[188px] shrink-0 flex-col justify-center rounded-r-[18px] px-5 text-sun-foreground transition hover:brightness-105 lg:flex">
                <span className="font-mono text-[0.6rem] font-extrabold tracking-[0.2em]">BOARDING</span>
                <span className="flex items-center gap-1.5 font-display text-xl leading-tight font-extrabold">Plan a trip <ArrowUpRight className="size-5" /></span>
              </Link>

              {/* phone and tablet: the yellow stub opens the menu */}
              <Perf over={over} className="lg:hidden" />
              <Sheet>
                <SheetTrigger render={<button type="button" className="nav-stub grid w-14 shrink-0 place-items-center rounded-r-[18px] text-sun-foreground lg:hidden" aria-label="Open menu" />}>
                  <Menu className="size-5" />
                </SheetTrigger>
                <SheetContent side="top" showCloseButton={false} className="grain h-dvh overflow-y-auto border-0 bg-primary p-6 text-white">
                  <SheetTitle className="sr-only">Menu</SheetTitle>
                  <div className="flex items-center justify-between">
                    <Logo light />
                    <SheetClose render={<Button variant="ghost" size="icon" className="text-white hover:bg-white/10 hover:text-white" aria-label="Close menu" />}>
                      <X className="size-6" />
                    </SheetClose>
                  </div>
                  <nav aria-label="Mobile" className="mt-6 flex flex-col">
                    {[{ href: "/", label: "Home", sub: "Start here", img: "/media/thailand.webp" }, ...nav, { href: "/my-trip", label: "My trip", sub: "Check a booking", img: "/media/dubai-2.webp" }, { href: "/contact", label: "Contact", sub: "Pondicherry and Chennai", img: "/media/pondicherry-2.webp" }].map((n) => (
                      <SheetClose key={n.href} nativeButton={false} render={<Link href={n.href} />} className="group flex items-center gap-4 border-b border-white/20 py-2.5">
                        <Image src={n.img} alt="" width={64} height={64} className="size-12 rounded-xl object-cover" />
                        <span className="flex-1">
                          <span className="block font-display text-2xl leading-none font-extrabold group-hover:text-sun">{n.label}</span>
                          <span className="serif-i text-sm text-white/70">{n.sub}</span>
                        </span>
                        <ArrowUpRight className="size-5 text-sun" />
                      </SheetClose>
                    ))}
                  </nav>
                  <div className="mt-4 flex flex-wrap gap-3">
                    <LinkButton href="/plan" variant="sun" size="lg" className="h-12">Plan a trip <ArrowUpRight /></LinkButton>
                    <a href={contact.whatsapp()} className="inline-flex h-12 items-center rounded-full border-2 border-white px-5 text-sm font-bold">WhatsApp</a>
                    <a href={contact.tel} className="inline-flex h-12 items-center gap-2 px-2 text-sm text-white/80"><Phone className="size-4" />{contact.settings.phone}</a>
                  </div>
                  <Appearance className="mt-6 border-t border-white/20 pt-5" />
                </SheetContent>
              </Sheet>
            </LiquidGlass>
          </div>
        </div>
      </header>

      {/* phone: floating liquid tab bar */}
      <nav aria-label="Quick" className="pointer-events-none fixed inset-x-0 bottom-3 z-40 flex justify-center px-3 lg:hidden print:hidden">
        <ul className="liquid pointer-events-auto flex w-full max-w-sm items-center justify-between rounded-full p-1.5">
          {nav.filter((n) => ["/packages", "/couples", "/destinations", "/trip-shaper"].includes(n.href)).map((n) => {
            const Icon = icons[n.href];
            const active = path.startsWith(n.href);
            return (
              <li key={n.href} className="flex-1">
                <Link href={n.href} aria-current={active ? "page" : undefined} className={cn("flex h-12 flex-col items-center justify-center rounded-full text-[0.6rem] font-bold tracking-wide transition-colors", active ? "bg-primary text-primary-foreground" : "text-foreground/70")}>
                  {Icon && <Icon className="size-[1.15rem]" />}
                  {n.label.replace("Trip Shaper", "Shaper")}
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>
    </>
  );
}
