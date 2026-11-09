import Image from "next/image";
import Link from "next/link";
import { ArrowUpRight, AtSign, ChevronDown, Clock, Mail, MapPin, MessageCircle, Phone } from "lucide-react";
import { Logo } from "@/components/brand/logo";
import { branches, footerLinks, legalLinks, nav, siteDefaults, tel, whatsappLink } from "@/lib/site";
import { getDestinations } from "@/lib/data/packages";
import { Newsletter } from "./newsletter";
import { Appearance } from "./appearance";
import { FooterClocks } from "./footer-clocks";
import { FooterWordmark } from "./footer-wordmark";

/**
 * Night-flight footer: the page closes on an aerial atoll graded to the brand blue, fading into
 * deep navy. Statement and newsletter, ways to reach us, live local times, links, then the wordmark.
 */
export async function Footer() {
  const dests = (await getDestinations()).slice(0, 8);
  const columns = [
    { title: "Explore", links: nav.map((n) => ({ href: n.href, label: n.label })) },
    { title: "Where next?", links: dests.map((d) => ({ href: `/destinations/${d.slug}`, label: d.name })) },
    { title: "Plan", links: footerLinks.map((n) => ({ href: n.href, label: n.label })) },
  ];
  const reach = [
    { href: whatsappLink(), icon: MessageCircle, k: "WhatsApp", v: "Chat with a planner", external: true, tone: "bg-[#25d366] text-[#04220f]" },
    { href: tel(), icon: Phone, k: "Call", v: siteDefaults.phone, tone: "bg-white text-[#030a2c]" },
    { href: `mailto:${siteDefaults.email}`, icon: Mail, k: "Email", v: siteDefaults.email, tone: "bg-white text-[#030a2c]" },
    { href: siteDefaults.instagram, icon: AtSign, k: "Instagram", v: "@throughvacations", external: true, tone: "bg-gradient-to-br from-[#f9ce34] via-[#ee2a7b] to-[#6228d7] text-white" },
  ];

  return (
    <footer className="ft relative isolate mx-2 mt-28 mb-2 overflow-hidden rounded-[1.75rem] text-white sm:mx-4 sm:mb-4 print:hidden">
      {/* Backdrop: the photo sits in the top band and melts into the navy below. */}
      <div aria-hidden className="absolute inset-x-0 top-0 -z-10 h-[46rem]">
        <Image src="/media/maldives-4.webp" alt="" fill sizes="100vw" quality={80} className="object-cover" />
        <div className="absolute inset-0 bg-[var(--primary)] mix-blend-color opacity-25" />
        <div className="ft-fade absolute inset-0" />
      </div>
      <div aria-hidden className="hero-glow hero-glow-a -z-10" />
      <div aria-hidden className="ft-glow -z-10" />
      <div aria-hidden className="grain pointer-events-none absolute inset-0 -z-10" />

      <div className="mx-auto max-w-7xl px-5 sm:px-10">
        {/* Statement and newsletter */}
        <div className="grid items-end gap-10 pt-24 pb-14 sm:pt-32 lg:grid-cols-[1.2fr_0.8fr]">
          <div>
            <p className="text-xs font-semibold tracking-[0.2em] text-white/70 uppercase">Through Vacations · Pondicherry and Chennai</p>
            <h2 className="mt-5 font-display text-5xl leading-[0.95] font-extrabold tracking-[-0.04em] sm:text-7xl lg:text-[5.6rem]">
              Until your next <span className="hero-gradient-text">departure.</span>
            </h2>
          </div>
          <div className="ft-panel rounded-[1.6rem] p-5 sm:p-6">
            <Newsletter />
          </div>
        </div>

        {/* Ways to reach us */}
        <ul className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-4">
          {reach.map(({ href, icon: Icon, k, v, external, tone }) => (
            <li key={k}>
              <a href={href} {...(external && { target: "_blank", rel: "noopener noreferrer" })} className="ft-tile group flex items-center gap-3.5 rounded-2xl p-3.5 pr-4">
                <span className={`grid size-11 shrink-0 place-items-center rounded-xl ${tone}`}><Icon className="size-5" /></span>
                <span className="min-w-0 flex-1">
                  <span className="block text-sm font-semibold">{k}</span>
                  <span className="block truncate text-sm text-white/65">{v}</span>
                </span>
                <ArrowUpRight className="size-4 shrink-0 text-white/50 transition group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-white" />
              </a>
            </li>
          ))}
        </ul>

        <div className="mt-12">
          <FooterClocks />
        </div>

        {/* Brand, offices and links */}
        <div className="mt-16 grid gap-12 border-t border-white/12 pt-14 lg:grid-cols-[1fr_1.6fr]">
          <div>
            <Logo light />
            <p className="mt-5 max-w-xs text-sm leading-relaxed text-white/70">Curated holidays across India and beyond, planned by people who answer on WhatsApp.</p>
            <ul className="mt-7 grid gap-2.5 sm:grid-cols-2 lg:max-w-md">
              {branches.map((b, k) => (
                <li key={b.id}>
                  <Link href="/contact" className="ft-tile block rounded-2xl px-4 py-3.5">
                    <span className="flex items-center gap-1.5 text-sm font-semibold"><MapPin className="size-3.5 text-[#9db4ff]" />{b.name}{k === 0 && <span className="ml-auto rounded-full bg-white/12 px-2 py-0.5 text-[0.62rem] font-semibold tracking-wide text-white/80">Head office</span>}</span>
                    <span className="mt-1 block text-xs text-white/60">{b.address || "Visits by appointment"}</span>
                    <span className="mt-0.5 flex items-center gap-1 text-xs text-white/60"><Clock className="size-3" />{b.hours}</span>
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Desktop: open columns. Phone: Apple-style disclosure rows. */}
          <nav aria-label="Footer" className="hidden gap-8 sm:grid sm:grid-cols-3">
            {columns.map((c) => (
              <div key={c.title}>
                <h2 className="text-xs font-semibold tracking-[0.2em] text-white/50 uppercase">{c.title}</h2>
                <ul className="mt-4 grid gap-2.5 text-sm">
                  {c.links.map((l) => <li key={l.href}><Link href={l.href} className="ft-link">{l.label}</Link></li>)}
                </ul>
              </div>
            ))}
          </nav>
          <nav aria-label="Footer" className="-mt-4 sm:hidden">
            {columns.map((c) => (
              <details key={c.title} className="ft-details group border-b border-white/12">
                <summary className="flex cursor-pointer list-none items-center justify-between py-4 text-sm font-semibold [&::-webkit-details-marker]:hidden">
                  {c.title}
                  <ChevronDown className="size-4 text-white/60 transition-transform duration-300 group-open:rotate-180" />
                </summary>
                <ul className="grid gap-3 pb-5 pl-1 text-sm">
                  {c.links.map((l) => <li key={l.href}><Link href={l.href} className="ft-link">{l.label}</Link></li>)}
                </ul>
              </details>
            ))}
          </nav>
        </div>

        {/* Bottom bar */}
        <div className="mt-14 flex flex-col gap-5 border-t border-white/12 py-6 lg:flex-row lg:items-center lg:justify-between">
          <Appearance />
          <div className="flex flex-col gap-3 text-xs text-white/55 sm:flex-row sm:items-center sm:gap-6">
            <span>© Through Vacations. Final prices and availability are confirmed in your quote.</span>
            <span className="flex flex-wrap gap-x-4 gap-y-2">
              {legalLinks.map((l) => <Link key={l.href} href={l.href} className="hover:text-white">{l.label}</Link>)}
              <Link href="/admin" className="hover:text-white">Staff login</Link>
            </span>
          </div>
        </div>
      </div>

      <div className="pb-20 lg:pb-0">
        <FooterWordmark />
      </div>
    </footer>
  );
}
