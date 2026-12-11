import { HeaderSkeleton } from "@/components/ui/loading-skeletons";
import { SitePageLoader } from "@/components/ui/site-page-loader";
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
import { FloatingEventBanner } from "@/components/layout/floating-event-banner";
import { FloatingAchievementBanner } from "@/components/layout/floating-achievement-banner";
import { PublicThemeProvider } from "@/components/layout/public-theme-provider";
import { ChristmasAtmosphere } from "@/components/christmas/christmas-atmosphere";
import { PostHogProvider } from "@/components/analytics/posthog-provider";
import { getSiteShellData } from "@/lib/data/packages";
import { stories } from "@/lib/mock/stories";
import { footerLinks, legalLinks, nav } from "@/lib/site";

const STATIC_PAGE_ITEMS: SearchItem[] = (() => {
  const pageLinks = new Map([...footerLinks, ...legalLinks, ...nav].map((item) => [item.href, item]));
  const keywordsMap: Record<string, string> = {
    "/domestic": "india domestic tours solo couples family",
    "/international": "abroad overseas international tours solo couples family",
    "/upcoming": "stranger trips group departures block seats",
    "/services": "b2b ground handling passport assistance flight bookings corporate groups",
    "/profile": "my trip booking status payment receipts itinerary vouchers login",
    "/faq": "questions visa payment cancel refund",
    "/contact": "office address phone whatsapp pondicherry puducherry",
    "/terms": "cancellation refund policy rules",
    "/offers": "deals discount price sale",
  };
  return Array.from(pageLinks.values(), (n) => ({
    kind: "Page" as const,
    title: n.label,
    sub: "Page",
    href: n.href,
    keywords: keywordsMap[n.href] ?? "",
  }));
})();

const STORY_ITEMS: SearchItem[] = stories.map((s) => ({
  kind: "Story" as const,
  title: s.title,
  sub: `${s.kicker} · ${s.read}`,
  href: `/journal/${s.slug}`,
  image: s.image,
  keywords: s.category,
}));

export default async function SiteLayout({ children }: LayoutProps<"/">) {
  const { catalog, packageSearchItems, destinationSearchItems } = await getSiteShellData();
  const searchItems: SearchItem[] = [
    ...packageSearchItems,
    ...destinationSearchItems,
    ...STORY_ITEMS,
    ...STATIC_PAGE_ITEMS,
  ];
  return (
    <PublicThemeProvider>
      <SavedProvider catalog={catalog}>
        <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-50 focus:rounded-md focus:bg-primary focus:px-3 focus:py-2 focus:text-primary-foreground">
          Skip to content
        </a>
        <ChristmasAtmosphere />
        <Suspense fallback={<HeaderSkeleton />}>
          <Header />
        </Suspense>
        <main id="main">
          <Suspense fallback={<SitePageLoader />}>{children}</Suspense>
        </main>
        <Footer />
        <Suspense fallback={null}><ScrollFX /></Suspense>
        <div className="scroll-progress print:hidden" aria-hidden />
        <ContactFab />
        <FloatingEventBanner />
        <FloatingAchievementBanner />
        <BackToTop />
        <SavedSheet />
        <SiteSearch items={searchItems} />
        <CallbackDialog />
        <ContactSync />
        <Suspense fallback={null}><PostHogProvider /></Suspense>
      </SavedProvider>
    </PublicThemeProvider>
  );
}
