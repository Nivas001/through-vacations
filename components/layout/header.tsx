"use client";
import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import {
  ArrowUpRight, CalendarRange, Compass, Globe2, Heart, Home, Menu, Phone, Search, User, X,
} from "lucide-react";
import { useSession } from "@/lib/auth/client";
import { AccountDrawer } from "@/components/auth/account-drawer";
import { UserAvatar } from "@/components/profile/avatar-picker";
import { LiquidGlass } from "@/components/fx/liquid-glass";
import { openSearch } from "@/components/search/site-search";
import { Sheet, SheetContent, SheetTitle, SheetTrigger, SheetClose } from "@/components/ui/sheet";
import { Button } from "@/components/ui/button";
import { Logo } from "@/components/brand/logo";
import { UpcomingList, UpcomingMenu } from "./upcoming-menu";
import { LinkButton } from "@/components/brand/link-button";
import { Appearance } from "./appearance";
import { DeparturesTicker } from "./announcement-bar";
import { useSaved } from "@/components/saved/saved-provider";
import { nav } from "@/lib/site";
import { useContactLinks } from "@/lib/data/live";
import { cn } from "@/lib/utils";
import "./about-navigation.css";

/** The primary navbar links, in display order. */
const primary = ["/", "/domestic", "/international", "/upcoming", "/about"];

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
  const { data: authSession } = useSession();
  const user = authSession?.user;
  const isSignedIn = Boolean(user);
  const firstName = (user?.name?.trim().split(/\s+/)[0] || user?.email?.split("@")[0] || "Profile").slice(0, 14);
  const [scrolled, setScrolled] = useState(false);
  const [pastHero, setPastHero] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const { saved, setOpen } = useSaved();

  const aboutHeader = path === "/about";
  /** Clear glass with white text while the home hero is behind it. */
  const over = path === "/" && !pastHero;
  const loginHref = path && path !== "/" && !path.startsWith("/sign-")
    ? `/sign-in?redirect_url=${encodeURIComponent(path)}`
    : "/sign-in?redirect_url=%2Fprofile";

  useEffect(() => {
    const on = () => {
      setScrolled(window.scrollY > 24);
      setPastHero(window.scrollY > CLEAR_GLASS_PX);
    };
    on();
    window.addEventListener("scroll", on, { passive: true });
    return () => window.removeEventListener("scroll", on);
  }, []);

  const primaryItems = primary
    .map((href) => nav.find((n) => n.href === href))
    .filter((x): x is (typeof nav)[number] => Boolean(x));

  const mobileQuick = [
    { href: "/", label: "Home", icon: Home },
    { href: "/domestic", label: "Domestic", icon: Compass },
    { href: "/international", label: "Intl", icon: Globe2 },
    { href: "/upcoming", label: "Upcoming", icon: CalendarRange },
    { href: isSignedIn ? "/profile" : loginHref, label: isSignedIn ? firstName : "Login", icon: User },
  ];

  return (
    <>
      <div className={cn("h-[calc(76px+var(--banner-h,0px))] lg:h-[calc(88px+var(--banner-h,0px))]", aboutHeader && "about-header-spacer")} aria-hidden />
      <header className={cn("pointer-events-none fixed inset-x-0 top-0 z-40 transition-transform duration-500 ease-out print:hidden", aboutHeader && "about-header")} style={scrolled ? { transform: "translateY(calc(-1 * var(--banner-h, 0px)))" } : undefined}>
        <div className="pointer-events-auto">
          <DeparturesTicker />
        </div>
        <div className="py-2.5">
          <div className="mx-auto max-w-7xl px-3 sm:px-6">
            <LiquidGlass radius={18} bezel={14} strength={46} frost={7} refract={over} className={cn("nav-glass pointer-events-auto flex h-14 items-stretch lg:h-[68px]", !over && "lg-light")}>
              {/* stub: who we are */}
              <div className="flex w-[var(--notch-a)] shrink-0 items-center overflow-hidden pr-1.5 pl-2 min-[380px]:pr-3 min-[380px]:pl-2.5 lg:pl-4">
                <Logo light={over} className="gap-1.5 [&_img]:size-7 [&_span:first-of-type>span:first-child]:text-[1.08rem] [&_span:first-of-type>span:last-child]:text-[0.46rem] [&_span:first-of-type>span:last-child]:tracking-[0.22em] min-[380px]:gap-2.5 min-[380px]:[&_img]:size-9 min-[380px]:[&_span:first-of-type>span:first-child]:text-[1.4rem] min-[380px]:[&_span:first-of-type>span:last-child]:text-[0.62rem] min-[380px]:[&_span:first-of-type>span:last-child]:tracking-[0.3em] lg:[&_img]:size-10 lg:[&_span:first-of-type>span:first-child]:text-[1.6rem] lg:[&_span:first-of-type>span:last-child]:text-[0.65rem] lg:[&_span:first-of-type>span:last-child]:tracking-[0.32em]" />
              </div>
              <Perf over={over} />

              {/* links: Home, Domestic, International, Upcoming, About, Contact */}
              <nav aria-label="Main" className="hidden flex-1 items-center justify-center gap-1 lg:flex">
                {primaryItems.map((n, i) => {
                  const active = n.href === "/" ? path === "/" : path.startsWith(n.href);
                  if (n.href === "/upcoming") return <UpcomingMenu key={n.href} index={i + 1} over={over} active={active} />;
                  return (
                    <Link
                      key={n.href}
                      href={n.href}
                      aria-current={active ? "page" : undefined}
                      className={cn(
                        "flex flex-col items-center rounded-xl px-3 py-1.5 transition-colors xl:px-4",
                        active
                          ? "bg-secondary text-foreground"
                          : over
                            ? "text-white hover:bg-white/15"
                            : "text-foreground/80 hover:bg-foreground/[.07] hover:text-foreground",
                      )}
                    >
                      <span className={cn("font-mono text-[0.58rem] font-bold tracking-[0.18em]", active ? "text-brand" : over ? "text-sun" : "text-foreground/60")}>
                        {String(i + 1).padStart(2, "0")}
                      </span>
                      <span className="text-[0.9rem] leading-tight font-semibold tracking-[-0.01em] whitespace-nowrap">{n.label}</span>
                    </Link>
                  );
                })}
              </nav>

              {/* right utility icons: Favourite icon & Search icon */}
              <div className={cn("ml-auto flex items-center gap-0.5 pr-1.5 transition-colors duration-300 lg:ml-0 lg:border-l lg:px-2.5", over ? "lg:border-white/30" : "lg:border-foreground/15")}>
                <button
                  type="button"
                  onClick={() => setOpen(true)}
                  aria-label={`Saved trips${saved.length ? ` (${saved.length})` : ""}`}
                  title="Favourites"
                  className={cn("relative grid size-10 place-items-center rounded-full transition", over ? "text-white hover:bg-white/15" : "text-foreground/80 hover:bg-foreground/[.07] hover:text-foreground")}
                >
                  <Heart className={cn("size-[1.1rem]", saved.length && "fill-rose-500 stroke-rose-500")} />
                  {saved.length > 0 && <span className="absolute top-0.5 right-0.5 grid min-w-4 place-items-center rounded-full bg-primary px-1 text-[0.6rem] font-bold text-primary-foreground">{saved.length}</span>}
                </button>
                <button
                  type="button"
                  onClick={openSearch}
                  aria-label="Search (Ctrl K)"
                  title="Search (Ctrl K)"
                  className={cn("grid size-10 place-items-center rounded-full transition", over ? "text-white hover:bg-white/15" : "text-foreground/80 hover:bg-foreground/[.07] hover:text-foreground")}
                >
                  <Search className="size-[1.1rem]" />
                </button>
              </div>

              {/* yellow boarding pass stub: Next Trip Login / Profile Drawer with User Name */}
              <Perf over={over} className="hidden lg:block" />
              {isSignedIn ? (
                <button
                  type="button"
                  onClick={() => setDrawerOpen(true)}
                  aria-label="Open account drawer"
                  aria-expanded={drawerOpen}
                  className="nav-stub hidden w-[196px] shrink-0 items-center gap-2.5 rounded-r-[18px] px-4 text-left text-sun-foreground transition hover:brightness-105 lg:flex"
                >
                  <UserAvatar
                    src={user?.image}
                    name={user?.name || user?.email}
                    className="size-9 rounded-full border border-sun-foreground/20 bg-sun-foreground text-sun"
                    textClassName="text-sm"
                  />
                  <span className="min-w-0 flex-1">
                    <span className="block font-mono text-[0.6rem] font-extrabold tracking-[0.2em]">ACCOUNT</span>
                    <span className="flex items-center gap-1 font-display text-lg leading-tight font-extrabold">
                      <span className="truncate">{firstName}</span>
                      <ArrowUpRight className="size-4 shrink-0" />
                    </span>
                  </span>
                </button>
              ) : (
                <Link
                  href={loginHref}
                  className="nav-stub hidden w-[196px] shrink-0 flex-col justify-center rounded-r-[18px] px-5 text-sun-foreground transition hover:brightness-105 lg:flex"
                >
                  <span className="font-mono text-[0.6rem] font-extrabold tracking-[0.2em]">NEXT TRIP</span>
                  <span className="flex items-center gap-1.5 font-display text-xl leading-tight font-extrabold">
                    Login <ArrowUpRight className="size-5 shrink-0" />
                  </span>
                </Link>
              )}

              {/* phone and tablet: the yellow stub opens the menu */}
              <Perf over={over} className="lg:hidden" />
              <Sheet open={menuOpen} onOpenChange={setMenuOpen}>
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

                  {/* Mobile Boarding Pass Login / Account Drawer CTA */}
                  <div className="mt-5">
                    {isSignedIn ? (
                      <button
                        type="button"
                        onClick={() => {
                          setMenuOpen(false);
                          setDrawerOpen(true);
                        }}
                        className="flex w-full items-center justify-between rounded-2xl bg-sun px-5 py-4 text-left text-sun-foreground"
                      >
                        <span>
                          <span className="block font-mono text-[0.65rem] font-extrabold tracking-[0.2em] uppercase">
                            ACCOUNT
                          </span>
                          <span className="block font-display text-2xl leading-tight font-extrabold">
                            Hi, {firstName}
                          </span>
                        </span>
                        <ArrowUpRight className="size-6" />
                      </button>
                    ) : (
                      <SheetClose
                        nativeButton={false}
                        render={<Link href={loginHref} />}
                        className="flex items-center justify-between rounded-2xl bg-sun px-5 py-4 text-sun-foreground"
                      >
                        <span>
                          <span className="block font-mono text-[0.65rem] font-extrabold tracking-[0.2em] uppercase">
                            NEXT TRIP
                          </span>
                          <span className="block font-display text-2xl leading-tight font-extrabold">
                            Login / Sign up
                          </span>
                        </span>
                        <ArrowUpRight className="size-6" />
                      </SheetClose>
                    )}
                  </div>

                  <nav aria-label="Mobile" className="mt-5 flex flex-col">
                    {[...nav, { href: "/contact", label: "Contact", sub: "Puducherry head office", img: "/media/pondicherry-2.webp" }].map((n) => (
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

                  <div className="mt-5 rounded-2xl border border-white/20 bg-white/5 p-2">
                    <p className="px-3 pt-2 pb-1 text-[0.65rem] font-extrabold tracking-[0.18em] text-sun uppercase">Upcoming events</p>
                    <UpcomingList dark limit={4} onNavigate={() => setMenuOpen(false)} />
                  </div>
                  <div className="mt-4 flex flex-wrap gap-3">
                    <LinkButton href="/services" variant="sun" size="lg" className="h-12">Services we provide <ArrowUpRight /></LinkButton>
                    <a href={contact.whatsapp()} target="_blank" rel="noreferrer" className="inline-flex h-12 items-center rounded-full border-2 border-white px-5 text-sm font-bold">WhatsApp</a>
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
          {mobileQuick.map(({ href, label, icon: Icon }) => {
            const active = href === "/" ? path === "/" : path.startsWith(href.split("?")[0]);
            if (isSignedIn && href === "/profile") {
              return (
                <li key="account-drawer" className="flex-1">
                  <button
                    type="button"
                    onClick={() => setDrawerOpen(true)}
                    aria-expanded={drawerOpen}
                    className={cn(
                      "flex h-12 w-full flex-col items-center justify-center rounded-full text-[0.6rem] font-bold tracking-wide transition-colors",
                      active || drawerOpen ? "bg-primary text-primary-foreground" : "text-foreground/70",
                    )}
                  >
                    <Icon className="size-[1.15rem]" />
                    <span className="max-w-[56px] truncate">{label}</span>
                  </button>
                </li>
              );
            }
            return (
              <li key={href} className="flex-1">
                <Link
                  href={href}
                  aria-current={active ? "page" : undefined}
                  className={cn(
                    "flex h-12 flex-col items-center justify-center rounded-full text-[0.6rem] font-bold tracking-wide transition-colors",
                    active ? "bg-primary text-primary-foreground" : "text-foreground/70",
                  )}
                >
                  <Icon className="size-[1.15rem]" />
                  <span className="max-w-[56px] truncate">{label}</span>
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>
      <AccountDrawer open={drawerOpen} onOpenChange={setDrawerOpen} />
    </>
  );
}
