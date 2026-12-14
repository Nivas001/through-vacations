import type { Metadata, Viewport } from "next";
import { Archivo, Barlow_Condensed, Bricolage_Grotesque, DM_Serif_Display, Inter, JetBrains_Mono } from "next/font/google";
import Script from "next/script";
import { ThemeProvider } from "next-themes";
import { Toaster } from "@/components/ui/sonner";
import { COMPANY, siteUrl } from "@/lib/site";
import { paletteScript } from "@/components/layout/appearance";
import "./globals.css";

// Brand Display: Bricolage Grotesque. Body & UI everywhere: Inter. Editorial/Romance Serif: DM Serif Display (Regular + Italic). Boarding-pass codes: JetBrains Mono. Wordmark: Archivo italic.
const display = Bricolage_Grotesque({ variable: "--font-bricolage", subsets: ["latin"], axes: ["opsz", "wdth"], display: "swap" });
const sans = Inter({ variable: "--font-inter", subsets: ["latin"], display: "swap" });
const editorial = DM_Serif_Display({ variable: "--font-editorial", subsets: ["latin"], weight: "400", style: ["normal", "italic"], display: "swap", preload: false });
const mono = JetBrains_Mono({ variable: "--font-jetbrains", subsets: ["latin"], display: "swap", preload: false });
const logo = Archivo({ variable: "--font-archivo", subsets: ["latin"], axes: ["wdth"], style: ["italic"], display: "swap", preload: false });
const condensed = Barlow_Condensed({ variable: "--font-barlow-condensed", subsets: ["latin"], weight: ["700", "800"], display: "swap", preload: false });

const defaultTitle = `${COMPANY.brand} | Book Tours in Pondicherry — Holidays, Stranger Trips & Flights`;
const defaultDescription =
  "Official website of Through Vacations (Through Vacation) in Pondicherry (Puducherry). Book Pondicherry tours, domestic & international holiday packages, stranger trips, flights & South India B2B DMC.";
const googleVerification = process.env.NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION?.trim();

export const metadata: Metadata = {
  title: {
    default: defaultTitle,
    template: `%s | ${COMPANY.brand}`,
  },
  description: defaultDescription,
  applicationName: COMPANY.brand,
  metadataBase: new URL(siteUrl),
  keywords: [
    "Through Vacation",
    "Through Vacations",
    "ThroughVacations",
    "website to book tours in Pondicherry",
    "book tours in Pondicherry",
    "Pondicherry tour packages",
    "Puducherry tour packages",
    "best travel agency in Pondicherry",
    "tour operator in Pondicherry",
    "Puducherry travel agency",
    "Through Vacations Pondicherry",
    "Through Vacations Destinations LLP",
    "domestic tour packages India",
    "international tour packages from Pondicherry",
    "stranger trips India",
    "group trips Pondicherry",
    "South India B2B DMC",
    "honeymoon packages India",
    "custom holiday packages",
  ],
  authors: [{ name: COMPANY.brand, url: siteUrl }],
  creator: COMPANY.brand,
  publisher: COMPANY.legalName,
  category: "travel",
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      "max-image-preview": "large",
      "max-snippet": -1,
      "max-video-preview": -1,
    },
  },
  ...(googleVerification ? { verification: { google: googleVerification } } : {}),
  openGraph: {
    type: "website",
    url: siteUrl,
    siteName: COMPANY.brand,
    locale: "en_IN",
    title: defaultTitle,
    description: defaultDescription,
    images: [{ url: "/media/maldives.webp", width: 2400, height: 1348, alt: "Through Vacations (Through Vacation) — Travel Made Seamless" }],
  },
  twitter: {
    card: "summary_large_image",
    site: "@ThroughVacation",
    creator: "@ThroughVacation",
    title: defaultTitle,
    description: defaultDescription,
    images: ["/media/maldives.webp"],
  },
};
export const viewport: Viewport = { themeColor: "#1e4be6" };

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" suppressHydrationWarning className={`${display.variable} ${sans.variable} ${editorial.variable} ${mono.variable} ${logo.variable} ${condensed.variable} h-full antialiased`}>
      <body className="min-h-full">
        <Script id="palette" strategy="beforeInteractive">{paletteScript}</Script>
        <ThemeProvider attribute="class" defaultTheme="light" enableSystem>
          {children}
          <Toaster richColors position="top-center" />
        </ThemeProvider>
      </body>
    </html>
  );
}
