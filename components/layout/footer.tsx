import Link from "next/link";
import { ChevronDown } from "lucide-react";
import { Logo } from "@/components/brand/logo";
import { ElectricBrandMark } from "@/components/brand/electric-brand-mark";
import SlideTextButton from "@/components/kokonutui/slide-text-button";
import { legalLinks } from "@/lib/site";
import { Newsletter } from "./newsletter";
import { Appearance } from "./appearance";
import { FooterContact, FooterGreeting, FooterOffices } from "./footer-live";
import { FooterSnowCanvas, FooterWinterNote } from "@/components/christmas/footer-snow";

export async function Footer() {
  const columns = [
    {
      title: "Tours & Trips",
      links: [
        { href: "/pondicherry-tours", label: "Pondicherry tours" },
        { href: "/domestic", label: "Domestic tours" },
        { href: "/international", label: "International tours" },
        { href: "/combos", label: "Combo packages" },
        { href: "/upcoming", label: "Upcoming stranger trips" },
        { href: "/couples", label: "Couples & honeymoons" },
        { href: "/destinations", label: "Destinations" },
        { href: "/offers", label: "Seasonal offers" },
      ],
    },
    {
      title: "Services & Account",
      links: [
        { href: "/services", label: "Services we provide" },
        { href: "/services#b2b", label: "B2B ground handling" },
        { href: "/services#passport", label: "Passport assistance" },
        { href: "/services#flights", label: "Flight bookings" },
        { href: "/plan", label: "Custom trip quote" },
        { href: "/profile", label: "My profile & trips" },
      ],
    },
    {
      title: "Creator Programme",
      links: [
        { href: "/creator-opportunities", label: "Become a Creator" },
        { href: "/creator-opportunities/apply", label: "Apply Now" },
        { href: "/creator-opportunities/track", label: "Track Application" },
        { href: "/creator-opportunities#rules", label: "Rules & Regulations" },
        { href: "/privacy#creator-programme", label: "Privacy Policy" },
      ],
    },
    {
      title: "Company",
      links: [
        { href: "/about", label: "About us" },
        { href: "/testimonials", label: "Reviews" },
        { href: "/gallery", label: "Gallery" },
        { href: "/journal", label: "Journal" },
        { href: "/how-it-works", label: "How it works" },
        { href: "/travel-information", label: "Travel info" },
        { href: "/time-zones", label: "World clock" },
        { href: "/faq", label: "FAQs" },
        { href: "/contact", label: "Contact us" },
      ],
    },
  ];

  return (
    <footer data-sr-skip="" className="ft relative isolate mx-2 mt-10 mb-2 overflow-clip rounded-[1.45rem] text-white sm:mx-4 sm:mt-16 sm:mb-4 sm:rounded-[1.75rem] lg:mt-24 print:hidden">
      <div aria-hidden className="ft-glow -z-10" />
      <div aria-hidden className="grain pointer-events-none absolute inset-0 -z-10" />
      <FooterSnowCanvas />

      <div className="relative z-10 mx-auto max-w-7xl px-4 sm:px-8 lg:px-10">
        {/* Invitation */}
        <div data-sr className="flex flex-col gap-4 border-b border-white/10 py-6 sm:gap-5 sm:py-9 lg:flex-row lg:items-end lg:justify-between lg:gap-6 lg:py-12 xl:items-center">
          <div>
            <FooterGreeting />
            <h2 className="mt-1.5 font-display text-2xl leading-[1.04] font-extrabold tracking-[-0.03em] sm:text-3xl lg:mt-2 lg:text-[2.6rem] lg:leading-[1.02]">
              Until your next <span className="hero-gradient-text">departure.</span>
            </h2>
          </div>
          <ElectricBrandMark className="hidden size-32 opacity-65 xl:block" />
          <div className="flex flex-wrap items-center gap-2 sm:gap-3">
            <SlideTextButton href="/upcoming" text="Upcoming events" hoverText="Block seats →" animateIn={false} className="h-9 rounded-full bg-white px-5 text-xs text-[#030a2c] hover:bg-white/90 sm:h-10 sm:px-6 sm:text-sm lg:h-11 lg:px-7 md:min-w-44" />
            <SlideTextButton href="/services" text="Our services" hoverText="See what we do" variant="ghost" animateIn={false} className="h-9 rounded-full border-white/25 px-4 text-xs text-white hover:bg-white/10 sm:h-10 sm:px-5 sm:text-sm lg:h-11 lg:px-6 md:min-w-44" />
          </div>
        </div>

        {/* Brand, contact and links */}
        <div className="grid gap-6 py-6 sm:gap-8 sm:py-8 lg:grid-cols-[1.25fr_2fr] lg:gap-16 lg:py-10">
          <div data-sr className="min-w-0">
            <Logo light className="[&_img]:size-8 [&_span:first-of-type>span:first-child]:text-lg lg:[&_img]:size-10 lg:[&_span:first-of-type>span:first-child]:text-[1.6rem]" />
            <p className="max-lg:hidden mt-2.5 max-w-sm text-xs leading-relaxed text-white/65 sm:mt-3.5 sm:text-sm lg:mt-4">
              Travel Made Seamless. Domestic &amp; international tours for Solo, Couples, Family &amp; Groups, upcoming stranger trips, and travel services from Puducherry.
            </p>
            <FooterContact />
            <div className="mt-4 max-w-sm lg:mt-6"><Newsletter compact /></div>
          </div>

          <nav aria-label="Footer" data-sr className="hidden grid-cols-2 gap-8 lg:grid lg:grid-cols-4">
            {columns.map((c) => (
              <div key={c.title}>
                <h2 className="text-[0.7rem] font-semibold tracking-[0.18em] text-white/45 uppercase">{c.title}</h2>
                <ul className="mt-4 grid gap-2.5 text-sm">
                  {c.links.map((l) => <li key={l.href}><Link href={l.href} className="ft-link">{l.label}</Link></li>)}
                </ul>
              </div>
            ))}
          </nav>

          {/* Phone: compact disclosure rows */}
          <nav aria-label="Footer" className="-mt-1 border-t border-white/10 lg:hidden">
            {columns.map((c) => (
              <details key={c.title} className="ft-details group border-b border-white/10">
                <summary className="flex cursor-pointer list-none items-center justify-between py-2.5 text-xs font-semibold [&::-webkit-details-marker]:hidden">
                  {c.title}
                  <ChevronDown className="size-3.5 text-white/60 transition-transform duration-300 group-open:rotate-180" />
                </summary>
                <ul className="grid grid-cols-2 gap-x-3 gap-y-2 pb-3 pl-0.5 text-xs">
                  {c.links.map((l) => <li key={l.href}><Link href={l.href} className="ft-link">{l.label}</Link></li>)}
                </ul>
              </details>
            ))}
          </nav>
        </div>

        {/* Fine print */}
        <div className="border-t border-white/10 pt-4 pb-24 text-[0.7rem] text-white/55 sm:text-xs lg:pt-5 lg:pb-5 lg:text-white/50">
          <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between lg:gap-4">
            <div className="flex flex-col gap-1.5 sm:flex-row sm:items-center sm:gap-5">
              <span className="whitespace-nowrap">© Through Vacations Destinations LLP</span>
              <FooterOffices />
            </div>
            <div className="flex flex-wrap items-center gap-x-3.5 gap-y-1.5 lg:gap-x-4 lg:gap-y-2">
              {legalLinks.map((l) => <Link key={l.href} href={l.href} className="hover:text-white">{l.label}</Link>)}
              <Link href="/faq" className="hover:text-white">FAQs</Link>
              <Link href="/admin/website" className="hover:text-white">Staff login</Link>
              <Appearance compact />
            </div>
          </div>
          <FooterWinterNote />
        </div>
      </div>
    </footer>
  );
}
