import Link from "next/link";
import { ChevronDown } from "lucide-react";
import { Logo } from "@/components/brand/logo";
import SlideTextButton from "@/components/kokonutui/slide-text-button";
import { footerLinks, legalLinks, nav } from "@/lib/site";
import { getDestinations } from "@/lib/data/packages";
import { Newsletter } from "./newsletter";
import { Appearance } from "./appearance";
import { FooterContact, FooterGreeting, FooterOffices } from "./footer-live";

/**
 * A compact, Apple-style close: one line of invitation with a call to action, then the brand,
 * contact and three quiet link columns, and a single fine-print bar. Rows rise in as they scroll on screen.
 */
export async function Footer() {
  const dests = (await getDestinations()).slice(0, 6);
  const columns = [
    { title: "Explore", links: nav.slice(0, 6).map((n) => ({ href: n.href, label: n.label })) },
    { title: "Where next", links: dests.map((d) => ({ href: `/destinations/${d.slug}`, label: d.name })) },
    { title: "Plan", links: footerLinks.slice(0, 6).map((n) => ({ href: n.href, label: n.label })) },
  ];

  return (
    <footer className="ft relative isolate mx-2 mt-24 mb-2 overflow-clip rounded-[1.75rem] text-white sm:mx-4 sm:mb-4 print:hidden">
      <div aria-hidden className="ft-glow -z-10" />
      <div aria-hidden className="grain pointer-events-none absolute inset-0 -z-10" />

      <div className="mx-auto max-w-7xl px-5 sm:px-10">
        {/* Invitation */}
        <div data-sr className="flex flex-col gap-6 border-b border-white/10 py-10 sm:py-12 lg:flex-row lg:items-end lg:justify-between">
          <div>
            <FooterGreeting />
            <h2 className="mt-2 font-display text-3xl leading-[1.02] font-extrabold tracking-[-0.03em] sm:text-[2.6rem]">
              Until your next <span className="hero-gradient-text">departure.</span>
            </h2>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <SlideTextButton href="/plan" text="Plan a trip" hoverText="Let's go →" animateIn={false} className="h-11 rounded-full bg-white px-7 text-[#030a2c] hover:bg-white/90 md:min-w-44" />
            <SlideTextButton href="/upcoming" text="Upcoming trips" hoverText="See the dates" variant="ghost" animateIn={false} className="h-11 rounded-full border-white/25 px-6 text-white hover:bg-white/10 md:min-w-44" />
          </div>
        </div>

        {/* Brand, contact and links */}
        <div className="grid gap-10 py-10 lg:grid-cols-[1.25fr_2fr] lg:gap-16">
          <div data-sr className="min-w-0">
            <Logo light />
            <p className="mt-4 max-w-sm text-sm leading-relaxed text-white/65">Curated holidays across India and beyond, planned by people who answer on WhatsApp.</p>
            <FooterContact />
            <div className="mt-6 max-w-sm"><Newsletter compact /></div>
          </div>

          <nav aria-label="Footer" data-sr className="hidden grid-cols-3 gap-8 sm:grid">
            {columns.map((c) => (
              <div key={c.title}>
                <h2 className="text-[0.7rem] font-semibold tracking-[0.18em] text-white/45 uppercase">{c.title}</h2>
                <ul className="mt-4 grid gap-2.5 text-sm">
                  {c.links.map((l) => <li key={l.href}><Link href={l.href} className="ft-link">{l.label}</Link></li>)}
                </ul>
              </div>
            ))}
          </nav>
          {/* Phone: Apple-style disclosure rows. */}
          <nav aria-label="Footer" className="-mt-2 border-t border-white/10 sm:hidden">
            {columns.map((c) => (
              <details key={c.title} className="ft-details group border-b border-white/10">
                <summary className="flex cursor-pointer list-none items-center justify-between py-3.5 text-sm font-semibold [&::-webkit-details-marker]:hidden">
                  {c.title}
                  <ChevronDown className="size-4 text-white/60 transition-transform duration-300 group-open:rotate-180" />
                </summary>
                <ul className="grid gap-3 pb-4 pl-1 text-sm">
                  {c.links.map((l) => <li key={l.href}><Link href={l.href} className="ft-link">{l.label}</Link></li>)}
                </ul>
              </details>
            ))}
          </nav>
        </div>

        {/* Fine print */}
        <div className="flex flex-col gap-4 border-t border-white/10 pt-5 pb-24 text-xs text-white/50 lg:flex-row lg:items-center lg:justify-between lg:pb-5">
          <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:gap-5">
            <span className="whitespace-nowrap">© Through Vacations</span>
            <FooterOffices />
          </div>
          <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
            {legalLinks.map((l) => <Link key={l.href} href={l.href} className="hover:text-white">{l.label}</Link>)}
            <Link href="/faq" className="hover:text-white">FAQs</Link>
            <Link href="/admin" className="hover:text-white">Staff login</Link>
            <Appearance compact />
          </div>
        </div>
      </div>
    </footer>
  );
}
