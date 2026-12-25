import type { ItineraryDay, TravelPackage } from "@/lib/types";

/** The day plan and inclusions a fixed-date trip takes from its package: the package's own, or its option that matches the trip's length. */
export function packageTripPlan(pkg: TravelPackage, startDate: string, endDate?: string): Pick<TravelPackage, "itinerary" | "inclusions" | "exclusions"> {
  if (pkg.itinerary.length) return pkg;
  const plans = pkg.modes?.flatMap((mode) => mode.plans) ?? [];
  const nights = endDate ? Math.round((Date.parse(endDate) - Date.parse(startDate)) / 86_400_000) : pkg.nights;
  const plan = plans.find((x) => x.nights === nights);
  if (!plan) return pkg;
  const itinerary: ItineraryDay[] = plan.itinerary.map(({ title, bullets, stops, overnight }) => ({ title, description: bullets.join(" "), stops, overnight }));
  return { itinerary, inclusions: plan.inclusions, exclusions: plan.exclusions };
}
