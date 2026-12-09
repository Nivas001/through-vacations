import type { Metadata } from "next";
import { getPackage, getPackages, shownPrice } from "@/lib/data/packages";
import { monthName } from "@/lib/site";
import { HeroPreviewLab } from "@/components/home/hero-variants/hero-preview-lab";
import type { HeroVariantSlide } from "@/components/home/hero-variants/types";

export const metadata: Metadata = {
  title: "Hero Section Preview — 5 Versions",
  description: "Interactive comparison lab of 5 SEO-ready homepage hero section designs for Through Vacations.",
  robots: { index: false, follow: false },
};

const HERO_GATE: { slug: string; place: string; image: string; alt: string }[] = [
  { slug: "phuket-krabi", place: "Phi Phi Islands", image: "/media/thailand-2.webp", alt: "Turquoise water between limestone cliffs at Maya Bay, Phi Phi" },
  { slug: "kashmir", place: "Dal Lake, Kashmir", image: "/media/kashmir.webp", alt: "Fishermen in boats on Dal Lake below snow-capped mountains in Kashmir" },
  { slug: "maldives", place: "Maldives", image: "/media/maldives.webp", alt: "Overwater villas along a turquoise lagoon jetty in the Maldives" },
  { slug: "andaman", place: "Havelock Island", image: "/media/andaman.webp", alt: "White sands and clear water at Radhanagar Beach on Havelock Island" },
  { slug: "ladakh", place: "Nubra Valley", image: "/media/ladakh.webp", alt: "Camels crossing the Nubra Valley sand dunes beneath Himalayan peaks in Ladakh" },
  { slug: "munnar-alleppey", place: "Alleppey Backwaters", image: "/media/munnar-alleppey-2.webp", alt: "Traditional Kerala houseboat gliding along the palm-lined Alleppey backwaters" },
  { slug: "udaipur-jaipur", place: "Udaipur", image: "/media/udaipur-jaipur.webp", alt: "City Palace overlooking Lake Pichola at golden hour in Udaipur" },
];

export default async function HeroPreviewPage() {
  const all = await getPackages();
  const destinationPackages = new Map<string, string>();
  for (const pkg of all) {
    if (!destinationPackages.has(pkg.destination)) {
      destinationPackages.set(pkg.destination, pkg.slug);
    }
  }
  const destinations = [...destinationPackages.keys()];
  const marqueeItems = Array.from(destinationPackages, ([name, slug]) => ({ name, slug }));
  const totalCountries =
    new Set(
      all
        .filter((p) => p.region === "International")
        .map((p) => (p.slug === "phuket-krabi" || p.slug === "bangkok-pattaya" ? "Thailand" : p.destination)),
    ).size + 1;

  const rawSlides: (HeroVariantSlide | null)[] = await Promise.all(
    HERO_GATE.map(async (g): Promise<HeroVariantSlide | null> => {
      const p = await getPackage(g.slug);
      if (!p || !p.facts) return null;
      return {
        slug: g.slug,
        place: g.place,
        title: p.title,
        image: g.image,
        alt: g.alt,
        code: p.facts.code,
        nights: p.nights,
        durationLabel: p.durationLabel,
        flight: p.facts.fromChennai,
        months: p.bestMonths.slice(0, 3).map((m) => monthName(m).slice(0, 3)).join(", "),
        region: p.region,
        price: shownPrice(p) ?? null,
        tagline: p.tagline,
      };
    }),
  );
  const slides: HeroVariantSlide[] = rawSlides.filter((x): x is HeroVariantSlide => x !== null);

  return (
    <HeroPreviewLab
      slides={slides}
      destinations={destinations}
      marqueeItems={marqueeItems}
      totalPackages={all.length}
      totalCountries={totalCountries}
    />
  );
}
