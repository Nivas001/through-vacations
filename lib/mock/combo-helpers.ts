import type { PackageDurationDay, PackageDurationPlan, PackageMode } from "../types";

export type TierPrices = {
  solo: number;
  couple: number;
  family: number;
  group: number;
};

export type ComboDurationSpec = {
  nights: number;
  days: number;
  durationLabel: string;
  stayBreakdown: string;
  mealsSummary: string;
  summary: string;
  upgradeBadge?: string;
  highlights: string[];
  prices: TierPrices;
  itinerary: PackageDurationDay[];
  inclusions: string[];
  exclusions: string[];
};

export type ComboModeConfig = {
  idPrefix: string;
  pickupDrop: string;
  transportLabel: string;
  terms: string[];
  durations: ComboDurationSpec[];
};

const TIER_META = [
  {
    key: "couple" as const,
    id: "couple",
    label: "Couple (2 Adults)",
    shortLabel: "Couple · 2A",
    vehicleKind: "couple" as const,
    minPax: 2,
    priceBasis: "per person · 2 Adults sharing 1 room",
    subtitle: "Private couple holiday with twin/double room sharing and dedicated transfers.",
    idealFor: "Couples & honeymooners",
    travellerPreset: { type: "Couples" as const, adults: 2, children: 0 },
  },
  {
    key: "family" as const,
    id: "family",
    label: "Family (4 Adults)",
    shortLabel: "Family · 4A",
    vehicleKind: "family" as const,
    minPax: 4,
    priceBasis: "per person · 4 Adults",
    subtitle: "Comfortable family pace with shared private transport and twin/family stays.",
    idealFor: "Families & 4-traveller groups",
    travellerPreset: { type: "Family" as const, adults: 4, children: 0 },
  },
  {
    key: "group" as const,
    id: "group",
    label: "Group (6+ Adults)",
    shortLabel: "Group · 6+A",
    vehicleKind: "group" as const,
    minPax: 6,
    priceBasis: "per person · Minimum 6 Adults",
    subtitle: "Best per-person value for friends, colleges, corporate retreats, and extended families.",
    idealFor: "Friends & groups of 6+",
    travellerPreset: { type: "Group" as const, adults: 6, children: 0 },
  },
  {
    key: "solo" as const,
    id: "solo",
    label: "Solo Traveller",
    shortLabel: "Solo · 1A",
    vehicleKind: "solo" as const,
    minPax: 1,
    priceBasis: "per person · Single occupancy",
    subtitle: "Independent customised tour with private room and dedicated transfer support.",
    idealFor: "Solo explorers",
    travellerPreset: { type: "Solo" as const, adults: 1, children: 0 },
  },
];

export function buildFourTierModes(cfg: ComboModeConfig): PackageMode[] {
  return TIER_META.map((tier) => ({
    id: `${cfg.idPrefix}-${tier.id}`,
    label: tier.label,
    shortLabel: tier.shortLabel,
    vehicleKind: tier.vehicleKind,
    transportLabel: cfg.transportLabel,
    pickupDrop: cfg.pickupDrop,
    subtitle: tier.subtitle,
    idealFor: tier.idealFor,
    travellerPreset: tier.travellerPreset,
    plans: cfg.durations.map<PackageDurationPlan>((d) => ({
      nights: d.nights,
      days: d.days,
      durationLabel: d.durationLabel,
      pricePerPerson: d.prices[tier.key],
      minPax: tier.minPax,
      priceBasis: tier.priceBasis,
      summary: d.summary,
      stayBreakdown: d.stayBreakdown,
      mealsSummary: d.mealsSummary,
      upgradeBadge: d.upgradeBadge,
      highlights: d.highlights,
      travellerPreset: tier.travellerPreset,
      itinerary: d.itinerary,
      inclusions: d.inclusions,
      exclusions: d.exclusions,
    })),
    terms: cfg.terms,
  }));
}
