import type { Metadata, Viewport } from "next";
import { Archivo, Bricolage_Grotesque, JetBrains_Mono, Plus_Jakarta_Sans } from "next/font/google";
import Script from "next/script";
import { ThemeProvider } from "next-themes";
import { Toaster } from "@/components/ui/sonner";
import { COMPANY, siteUrl } from "@/lib/site";
import { paletteScript } from "@/components/layout/appearance";
import "./globals.css";

// Headings: Bricolage Grotesque. Body: Plus Jakarta Sans. Archivo italic is kept only for the wordmark, which echoes the slanted logo.
const display = Bricolage_Grotesque({ variable: "--font-bricolage", subsets: ["latin"], axes: ["opsz", "wdth"] });
const sans = Plus_Jakarta_Sans({ variable: "--font-jakarta", subsets: ["latin"], style: ["normal", "italic"] });
const mono = JetBrains_Mono({ variable: "--font-jetbrains", subsets: ["latin"] });
const logo = Archivo({ variable: "--font-archivo", subsets: ["latin"], axes: ["wdth"], style: ["italic"] });

export const metadata: Metadata = {
  title: {
    default: `${COMPANY.brand} | ${COMPANY.tagline} — Holidays, Flights & South India B2B DMC`,
    template: `%s | ${COMPANY.brand}`,
  },
  description:
    "Through Vacations Destinations LLP (Puducherry, Est. 19 April 2025): customised domestic & international tour packages, flight bookings, and South India B2B ground arrangements.",
  metadataBase: new URL(siteUrl),
  openGraph: {
    type: "website",
    siteName: COMPANY.brand,
    locale: "en_IN",
    images: [{ url: "/media/maldives.webp", width: 2400, height: 1348, alt: "Through Vacations — Travel Made Seamless" }],
  },
  twitter: { card: "summary_large_image" },
};
export const viewport: Viewport = { themeColor: "#1e4be6" };

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" suppressHydrationWarning className={`${display.variable} ${sans.variable} ${mono.variable} ${logo.variable} h-full antialiased`}>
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
