import type { PackageDurationPlan, PackageMode, TravelPackage } from "../types";

const plural = (n: number, word: string) => `${n} ${word}${n === 1 ? "" : "s"}`;

export const durationText = (nights: number, days: number) =>
  nights ? `${plural(nights, "night")} / ${plural(days, "day")}` : plural(days, "day");

const clean = (lines: string[]) => lines.map((s) => s.trim()).filter(Boolean);
const optional = (text?: string) => text?.trim() || undefined;

export function blankPackage(stamp: number): TravelPackage {
  return {
    id: `pkg-${stamp}`, slug: "", title: "", tagline: "", destination: "", region: "India",
    nights: 3, days: 4, durationLabel: durationText(3, 4), summary: "", image: "", imageAlt: "", gallery: [],
    price: null, currency: "INR", priceNote: "Per person. Final price is confirmed for your travel dates.", validUntil: null,
    styles: [], bestMonths: [], highlights: [], inclusions: [], exclusions: [], itinerary: [],
    sourceUrl: "", isCombo: false, featured: false, published: true,
  };
}

export const blankPlan = (nights = 2): PackageDurationPlan => ({
  nights, days: nights + 1, durationLabel: durationText(nights, nights + 1), pricePerPerson: 0, minPax: 2,
  priceBasis: "Per person, twin sharing", summary: "", itinerary: [], inclusions: [], exclusions: [],
});

export const blankMode = (stamp: number): PackageMode => ({
  id: `option-${stamp}`, label: "", shortLabel: "", vehicleKind: "car", pickupDrop: "", subtitle: "", idealFor: "",
  plans: [blankPlan()], terms: [],
});

/** Tidies a package from the editor for saving, or says in plain words what is still missing. */
export function finishPackage(draft: TravelPackage, others: TravelPackage[], slugify: (s: string) => string): { pkg: TravelPackage } | { problem: string } {
  const title = draft.title.trim();
  if (!title) return { problem: "Add a title for this package." };
  const slug = slugify(draft.slug.trim() || title).slice(0, 100);
  if (!slug) return { problem: "Add a web address using letters or numbers." };
  if (others.some((p) => p.id !== draft.id && p.slug === slug)) return { problem: `Another package already uses the web address /packages/${slug}. Change it and save again.` };
  if (!draft.image) return { problem: "Add a cover photo. It shows on the homepage and in every list." };

  const modes = draft.modes?.map((mode): PackageMode => ({
    ...mode,
    label: mode.label.trim(),
    shortLabel: mode.shortLabel.trim() || mode.label.trim(),
    transportLabel: optional(mode.transportLabel),
    terms: clean(mode.terms),
    plans: mode.plans.map((plan) => ({
      ...plan,
      durationLabel: plan.durationLabel.trim() || durationText(plan.nights, plan.days),
      tabLabel: optional(plan.tabLabel),
      stayBreakdown: optional(plan.stayBreakdown),
      mealsSummary: optional(plan.mealsSummary),
      upgradeBadge: optional(plan.upgradeBadge),
      highlights: plan.highlights && clean(plan.highlights),
      inclusions: clean(plan.inclusions),
      exclusions: clean(plan.exclusions),
      itinerary: plan.itinerary.map((day, i) => ({
        ...day,
        day: i + 1,
        title: day.title.trim() || `Day ${i + 1}`,
        subtitle: optional(day.subtitle),
        badge: optional(day.badge),
        overnight: optional(day.overnight),
        bullets: clean(day.bullets),
        options: day.options?.length ? day.options.map((o) => ({ ...o, badge: optional(o.badge), bullets: clean(o.bullets) })) : undefined,
      })),
    })),
  }));
  for (const mode of modes ?? []) {
    if (!mode.label) return { problem: "Give every package option a name." };
    if (!mode.plans.length) return { problem: `Add at least one length and price to “${mode.label}”.` };
    if (mode.plans.some((plan) => !plan.pricePerPerson)) return { problem: `Add a price to every plan in “${mode.label}”.` };
  }

  const facts = draft.facts && {
    ...draft.facts,
    gateway: draft.facts.gateway.trim(),
    code: draft.facts.code.trim().toUpperCase(),
    fromChennai: draft.facts.fromChennai.trim(),
    paperwork: draft.facts.paperwork.trim(),
    international: draft.region === "International",
  };
  const factsFilled = facts && (facts.gateway || facts.code || facts.fromChennai || facts.paperwork || facts.bases.length);

  const story = draft.destinationSignature;
  if (story) {
    const { visual } = story;
    const items = visual.kind === "elevation" ? visual.stops : visual.kind === "coastal-zones" ? visual.zones : visual.kind === "twin-city" ? visual.hubs : visual.pillars;
    if (!items.length || items.some((x) => !x.name.trim())) return { problem: "Add at least one named place to the destination story, or switch the story off." };
  }

  const prices = modes?.flatMap((mode) => mode.plans.map((plan) => plan.pricePerPerson)) ?? [];
  return {
    pkg: {
      ...draft,
      title, slug,
      destination: draft.destination.trim() || title,
      tagline: draft.tagline.trim(),
      summary: draft.summary.trim(),
      durationLabel: draft.durationLabel.trim() || durationText(draft.nights, draft.days),
      imageAlt: draft.imageAlt.trim() || `${title} holiday`,
      gallery: draft.gallery.filter((src) => src !== draft.image),
      price: prices.length ? Math.min(...prices) : draft.price,
      priceNote: draft.priceNote.trim(),
      highlights: clean(draft.highlights),
      inclusions: clean(draft.inclusions),
      exclusions: clean(draft.exclusions),
      itinerary: draft.itinerary
        .filter((d) => d.title.trim() || d.description.trim())
        .map((d, i) => ({ ...d, title: d.title.trim() || `Day ${i + 1}`, tip: optional(d.tip), overnight: optional(d.overnight) })),
      modes: modes?.length ? modes : undefined,
      modeSelectorLabel: optional(draft.modeSelectorLabel),
      planSelectorLabel: optional(draft.planSelectorLabel),
      priceNotes: draft.priceNotes && clean(draft.priceNotes),
      optionalSightseeing: draft.optionalSightseeing?.filter((x) => x.title.trim()),
      extraDetailsTitle: optional(draft.extraDetailsTitle),
      extraDetailsBody: optional(draft.extraDetailsBody),
      sourceUrl: draft.sourceUrl.trim(),
      facts: factsFilled ? facts : undefined,
    },
  };
}
