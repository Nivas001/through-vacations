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
const primary = ["/", "/domestic", "/international", "/upcoming", "/about", "/contact"];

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
  /** Frosted adaptive glass everywhere so the bright Tactile Pass home hero keeps crisp text contrast in Light & Dark modes. */
  const over = false;
  void pastHero;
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
      <div className={cn("h-[calc(62px+var(--banner-h,0px))] sm:h-[calc(68px+var(--banner-h,0px))] lg:h-[calc(88px+var(--banner-h,0px))] print:hidden", aboutHeader && "about-header-spacer")} aria-hidden />
      <header className={cn("pointer-events-none fixed inset-x-0 top-0 z-40 transition-transform duration-500 ease-out print:hidden", aboutHeader && "about-header")} style={scrolled ? { transform: "translateY(calc(-1 * var(--banner-h, 0px)))" } : undefined}>
        <div className="pointer-events-auto">
          <DeparturesTicker />
        </div>
        <div className="py-1.5 sm:py-2 lg:py-2.5">
          <div className="mx-auto max-w-7xl px-2.5 sm:px-6">
            <LiquidGlass radius={18} bezel={14} strength={46} frost={7} refract={over} className={cn("nav-glass pointer-events-auto flex h-[50px] items-stretch sm:h-[54px] lg:h-[68px]", !over && "lg-light")}>
              {/* stub: who we are (royal-blue split boarding-pass brand badge) */}
              <Link
                href="/"
                aria-label="Through Vacations home"
                className="nav-brand-stub group flex w-[var(--notch-a)] shrink-0 items-stretch overflow-hidden rounded-l-[18px] bg-brand text-white transition-[filter] duration-200 hover:brightness-105 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-white/80"
              >
                <span className="flex w-[32%] shrink-0 items-center justify-center pl-1.5 pr-1 min-[380px]:pl-2 min-[380px]:pr-1.5 lg:pl-2.5 lg:pr-2">
                  <Image
                    src="/media/logo-mark-white.png"
                    alt=""
                    width={128}
                    height={150}
                    priority
                    className="h-[26px] w-auto object-contain transition-transform duration-300 group-hover:scale-[1.04] min-[380px]:h-[29px] sm:h-[31px] lg:h-[38px]"
                  />
                </span>
                <span aria-hidden className="w-px shrink-0 self-stretch bg-white/80 lg:w-[1.5px]" />
                <span className="flex min-w-0 flex-1 flex-col justify-center pl-2 pr-2.5 min-[380px]:pl-2.5 min-[380px]:pr-3 lg:pl-3.5 lg:pr-4">
                  <span className="font-logo block text-[0.84rem] leading-[1.02] tracking-[-0.025em] whitespace-nowrap min-[380px]:text-[0.96rem] sm:text-[1.02rem] lg:text-[1.26rem]">
                    Through
                  </span>
                  <span className="font-logo block text-[0.84rem] leading-[1.02] tracking-[-0.025em] whitespace-nowrap min-[380px]:text-[0.96rem] sm:text-[1.02rem] lg:text-[1.26rem]">
                    Vacations
                  </span>
                </span>
              </Link>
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
              <div className={cn("ml-auto flex items-center gap-0.5 pr-1 transition-colors duration-300 lg:ml-0 lg:border-l lg:px-2.5", over ? "lg:border-white/30" : "lg:border-foreground/15")}>
                <button
                  type="button"
                  onClick={() => setOpen(true)}
                  aria-label={`Saved trips${saved.length ? ` (${saved.length})` : ""}`}
                  title="Favourites"
                  className={cn("relative grid size-9 place-items-center rounded-full transition lg:size-10", over ? "text-white hover:bg-white/15" : "text-foreground/80 hover:bg-foreground/[.07] hover:text-foreground")}
                >
                  <Heart className={cn("size-[1.05rem] lg:size-[1.1rem]", saved.length && "fill-rose-500 stroke-rose-500")} />
                  {saved.length > 0 && <span className="absolute top-0.5 right-0.5 grid min-w-4 place-items-center rounded-full bg-primary px-1 text-[0.58rem] font-bold text-primary-foreground">{saved.length}</span>}
                </button>
                <button
                  type="button"
                  onClick={openSearch}
                  aria-label="Search (Ctrl K)"
                  title="Search (Ctrl K)"
                  className={cn("grid size-9 place-items-center rounded-full transition lg:size-10", over ? "text-white hover:bg-white/15" : "text-foreground/80 hover:bg-foreground/[.07] hover:text-foreground")}
                >
                  <Search className="size-[1.05rem] lg:size-[1.1rem]" />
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
                <SheetTrigger render={<button type="button" className="nav-stub grid w-12 shrink-0 place-items-center rounded-r-[18px] text-sun-foreground sm:w-14 lg:hidden" aria-label="Open menu" />}>
                  <Menu className="size-5" />
                </SheetTrigger>
                <SheetContent side="top" showCloseButton={false} className="grain h-dvh overflow-y-auto border-0 bg-primary p-4 pb-8 text-white sm:p-6">
                  <SheetTitle className="sr-only">Menu</SheetTitle>
                  <div className="flex items-center justify-between">
                    <Logo light className="[&_img]:size-8 [&_span:first-of-type>span:first-child]:text-lg" />
                    <SheetClose render={<Button variant="ghost" size="icon" className="size-9 rounded-full bg-white/10 text-white hover:bg-white/20 hover:text-white" aria-label="Close menu" />}>
                      <X className="size-5" />
                    </SheetClose>
                  </div>

                  {/* Mobile Boarding Pass Login / Account Drawer CTA */}
                  <div className="mt-3.5">
                    {isSignedIn ? (
                      <button
                        type="button"
                        onClick={() => {
                          setMenuOpen(false);
                          setDrawerOpen(true);
                        }}
                        className="flex w-full items-center justify-between rounded-2xl bg-sun px-4 py-3 text-left text-sun-foreground"
                      >
                        <span className="flex items-center gap-2.5">
                          <UserAvatar
                            src={user?.image}
                            name={user?.name || user?.email}
                            className="size-8 rounded-full border border-sun-foreground/20 bg-sun-foreground text-sun"
                            textClassName="text-xs"
                          />
                          <span>
                            <span className="block font-mono text-[0.58rem] font-extrabold tracking-[0.2em] uppercase">
                              ACCOUNT
                            </span>
                            <span className="block font-display text-lg leading-tight font-extrabold">
                              Hi, {firstName}
                            </span>
                          </span>
                        </span>
                        <ArrowUpRight className="size-5" />
                      </button>
                    ) : (
                      <SheetClose
                        nativeButton={false}
                        render={<Link href={loginHref} />}
                        className="flex items-center justify-between rounded-2xl bg-sun px-4 py-3 text-sun-foreground"
                      >
                        <span>
                          <span className="block font-mono text-[0.58rem] font-extrabold tracking-[0.2em] uppercase">
                            NEXT TRIP
                          </span>
                          <span className="block font-display text-lg leading-tight font-extrabold">
                            Login / Sign up
                          </span>
                        </span>
                        <ArrowUpRight className="size-5" />
                      </SheetClose>
                    )}
                  </div>

                  <nav aria-label="Mobile" className="mt-3.5 grid grid-cols-2 gap-2 sm:grid-cols-3">
                    {nav.map((n) => {
                      const active = n.href === "/" ? path === "/" : path.startsWith(n.href);
                      return (
                        <SheetClose
                          key={n.href}
                          nativeButton={false}
                          render={<Link href={n.href} />}
                          className={cn(
                            "group flex items-center gap-2.5 rounded-xl border p-2 transition",
                            active
                              ? "border-sun/60 bg-white/15"
                              : "border-white/15 bg-white/[0.06] hover:bg-white/12",
                          )}
                        >
                          <Image src={n.img} alt="" width={44} height={44} className="size-10 shrink-0 rounded-lg object-cover" />
                          <span className="min-w-0 flex-1">
                            <span className="block truncate font-display text-sm leading-tight font-extrabold group-hover:text-sun">{n.label}</span>
                            <span className="block truncate text-[0.68rem] text-white/70">{n.sub}</span>
                          </span>
                        </SheetClose>
                      );
                    })}
                  </nav>

                  <div className="mt-3.5 rounded-2xl border border-white/15 bg-white/[0.06] p-2">
                    <p className="px-2.5 pt-1 pb-1 font-mono text-[0.6rem] font-extrabold tracking-[0.18em] text-sun uppercase">Upcoming events</p>
                    <UpcomingList dark limit={2} onNavigate={() => setMenuOpen(false)} />
                  </div>
                  <div className="mt-3.5 grid grid-cols-2 gap-2 sm:flex sm:flex-wrap sm:items-center">
                    <LinkButton href="/services" variant="sun" size="sm" className="h-10 w-full justify-center text-xs sm:w-auto sm:px-4">Services <ArrowUpRight className="size-3.5" /></LinkButton>
                    <a href={contact.whatsapp()} target="_blank" rel="noreferrer" className="inline-flex h-10 items-center justify-center rounded-full border border-white/40 bg-white/10 px-4 text-xs font-bold">WhatsApp</a>
                    <a href={contact.tel} className="col-span-2 inline-flex h-9 items-center justify-center gap-2 text-xs text-white/85 sm:col-span-1 sm:justify-start sm:px-2"><Phone className="size-3.5" />{contact.settings.phone}</a>
                  </div>
                  <Appearance className="mt-4 border-t border-white/15 pt-4" />
                </SheetContent>
              </Sheet>
            </LiquidGlass>
          </div>
        </div>
      </header>

      {/* phone & tablet: sleek floating liquid tab bar */}
      <nav aria-label="Quick" className="pointer-events-none fixed inset-x-0 bottom-[max(0.6rem,env(safe-area-inset-bottom))] z-40 flex justify-center px-3 lg:hidden print:hidden">
        <ul className="liquid pointer-events-auto flex w-full max-w-[356px] items-center justify-between gap-0.5 rounded-full p-1 shadow-[0_14px_34px_-10px_rgba(3,5,30,0.45)]">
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
                      "flex h-11 w-full flex-col items-center justify-center gap-0.5 rounded-full text-[0.58rem] font-bold tracking-wide transition-colors",
                      active || drawerOpen ? "bg-primary text-primary-foreground shadow-xs" : "text-foreground/75",
                    )}
                  >
                    <Icon className="size-[1.05rem]" />
                    <span className="max-w-[54px] truncate leading-none">{label}</span>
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
                    "flex h-11 flex-col items-center justify-center gap-0.5 rounded-full text-[0.58rem] font-bold tracking-wide transition-colors",
                    active ? "bg-primary text-primary-foreground shadow-xs" : "text-foreground/75",
                  )}
                >
                  <Icon className="size-[1.05rem]" />
                  <span className="max-w-[54px] truncate leading-none">{label}</span>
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
