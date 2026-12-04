import { Suspense } from "react";
import { Header } from "@/components/layout/header";
import { Footer } from "@/components/layout/footer";
import { ContactFab } from "@/components/brand/whatsapp-fab";
import { BackToTop } from "@/components/fx/back-to-top";
import { ScrollFX } from "@/components/fx/scroll-fx";
import { SavedProvider } from "@/components/saved/saved-provider";
import { SavedSheet } from "@/components/saved/saved-sheet";
import { SiteSearch, type SearchItem } from "@/components/search/site-search";
import { CallbackDialog } from "@/components/contact/callback-dialog";
import { ContactSync } from "@/components/layout/contact-sync";
import { getDestinations, getPackages } from "@/lib/data/packages";
import { stories } from "@/lib/mock/stories";
import { footerLinks, legalLinks, nav } from "@/lib/site";

export default async function SiteLayout({ children }: LayoutProps<"/">) {
  const packages = await getPackages();
  const catalog = packages.map((p) => ({ slug: p.slug, title: p.title, destination: p.destination, image: p.image, nights: p.nights }));
  const pageLinks = new Map([...footerLinks, ...legalLinks, ...nav].map((item) => [item.href, item]));
  const searchItems: SearchItem[] = [
    ...packages.map((p) => ({ kind: "Holiday" as const, title: p.title, sub: `${p.durationLabel} · ${p.region === "India" ? "Domestic" : "International"}`, href: `/packages/${p.slug}`, image: p.image, keywords: `${p.destination} ${p.tagline} ${p.styles.join(" ")} ${p.highlights.join(" ")}` })),
    ...(await getDestinations()).map((d) => ({ kind: "Destination" as const, title: d.name, sub: `${d.packages.length} holiday${d.packages.length > 1 ? "s" : ""} · ${d.region}`, href: `/destinations/${d.slug}`, image: d.image })),
    ...stories.map((s) => ({ kind: "Story" as const, title: s.title, sub: `${s.kicker} · ${s.read}`, href: `/journal/${s.slug}`, image: s.image, keywords: s.category })),
    ...Array.from(pageLinks.values(), (n) => ({
      kind: "Page" as const,
      title: n.label,
      sub: "Page",
      href: n.href,
      keywords: ({
        "/domestic": "india domestic tours solo couples family",
        "/international": "abroad overseas international tours solo couples family",
        "/upcoming": "stranger trips group departures block seats",
        "/services": "b2b ground handling passport assistance flight bookings corporate groups",
        "/profile": "my trip booking status payment receipts itinerary vouchers login",
        "/faq": "questions visa payment cancel refund",
        "/contact": "office address phone whatsapp pondicherry puducherry",
        "/terms": "cancellation refund policy rules",
        "/offers": "deals discount price sale",
      } as Record<string, string>)[n.href] ?? "",
    })),
  ];
  return (
    <SavedProvider catalog={catalog}>
      <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-50 focus:rounded-md focus:bg-primary focus:px-3 focus:py-2 focus:text-primary-foreground">
        Skip to content
      </a>
      <Suspense fallback={<div className="h-[84px]" />}>
        <Header />
      </Suspense>
      <main id="main">
        <Suspense fallback={<div className="min-h-[60vh]" aria-busy="true" />}>{children}</Suspense>
      </main>
      <Footer />
      <Suspense fallback={null}><ScrollFX /></Suspense>
      <div className="scroll-progress" aria-hidden />
      <ContactFab />
      <BackToTop />
      <SavedSheet />
      <SiteSearch items={searchItems} />
      <CallbackDialog />
      <ContactSync />
    </SavedProvider>
  );
}
