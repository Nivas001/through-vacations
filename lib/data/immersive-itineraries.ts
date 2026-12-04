import type { PackageDurationPlan, PackageMode } from "@/lib/types";
import { pondicherryPreviewLegs } from "./pondicherry-preview-network";

const puducherryModes = new Set([
  "pondicherry-scooter",
  "pondicherry-private-car",
  "chennai-to-pondicherry",
]);

const stops = new Map<string, { id: string; visitMinutes: number }>([
  ["Arjuna's Penance", { id: "penance", visitMinutes: 20 }],
  ["Auroville", { id: "visitors-centre", visitMinutes: 25 }],
  ["Auroville & Matrimandir", { id: "matrimandir", visitMinutes: 25 }],
  ["Bharathi Park", { id: "bharathi", visitMinutes: 20 }],
  ["Botanical Garden", { id: "botanical", visitMinutes: 30 }],
  ["Chennai Drop", { id: "chennai", visitMinutes: 0 }],
  ["Chennai Pickup", { id: "chennai", visitMinutes: 0 }],
  ["Chunnambar Boat House", { id: "boat-house", visitMinutes: 25 }],
  ["French Colony", { id: "french-quarter", visitMinutes: 20 }],
  ["Krishna's Butter Ball", { id: "butter-ball", visitMinutes: 15 }],
  ["Local Cafés", { id: "cafe", visitMinutes: 25 }],
  ["Local Shopping", { id: "market", visitMinutes: 25 }],
  ["Mahabalipuram (Optional)", { id: "mahabalipuram", visitMinutes: 25 }],
  ["Mahabalipuram Beach", { id: "mahab-beach", visitMinutes: 25 }],
  ["Manakula Vinayagar Temple", { id: "vinayagar", visitMinutes: 20 }],
  ["Matrimandir Viewing Point", { id: "matrimandir", visitMinutes: 25 }],
  ["Matrimandir Viewpoint", { id: "matrimandir", visitMinutes: 25 }],
  ["Pancha Rathas", { id: "rathas", visitMinutes: 25 }],
  ["Paradise Beach", { id: "paradise", visitMinutes: 35 }],
  ["Pichavaram Mangrove Forest", { id: "pichavaram", visitMinutes: 45 }],
  ["Promenade Beach", { id: "promenade", visitMinutes: 25 }],
  ["Rock Beach", { id: "rock-beach", visitMinutes: 25 }],
  ["Scooter Handover", { id: "puducherry", visitMinutes: 0 }],
  ["Serenity Beach", { id: "serenity", visitMinutes: 25 }],
  ["Shore Temple", { id: "shore-temple", visitMinutes: 35 }],
  ["Sri Aurobindo Ashram", { id: "ashram", visitMinutes: 25 }],
  ["Thillai Nataraja Temple", { id: "nataraja", visitMinutes: 40 }],
  ["Visitors Centre", { id: "visitors-centre", visitMinutes: 20 }],
  ["White Town", { id: "white-town", visitMinutes: 30 }],
]);

export type RouteStop = { id: string; label: string; visitMinutes: number };
export type ImmersiveDay = { day: number; title: string; startMinute: number; stops: RouteStop[] };
export type ImmersiveRoute = {
  title: string;
  vehicle: PackageMode["vehicleKind"];
  summary: string;
  days: ImmersiveDay[];
};

export function getImmersiveRoute(
  packageSlug: string,
  mode: PackageMode,
  plan: PackageDurationPlan,
  selectedOptionId: string,
): ImmersiveRoute | undefined {
  if (packageSlug !== "pondicherry" || !puducherryModes.has(mode.id) || ![1, 2, 3].includes(plan.nights)) return;
  if (!plan.itinerary.length || plan.itinerary.length !== plan.days) return;

  const days: ImmersiveDay[] = [];
  for (const day of plan.itinerary) {
    const option = day.options?.find(({ id }) => id === selectedOptionId) ?? day.options?.[0];
    const labels = option?.stops ?? day.stops;
    if (!labels?.length) return;

    const dayStops: RouteStop[] = [];
    for (const label of labels) {
      const stop = stops.get(label);
      if (!stop) return;
      if (dayStops.at(-1)?.id === "matrimandir" && stop.id !== "visitors-centre") {
        dayStops.push({ id: "visitors-centre", label: "Return to Auroville Visitors Centre", visitMinutes: 0 });
      }
      if (stop.id === "matrimandir" && dayStops.at(-1)?.id !== "visitors-centre") {
        dayStops.push({ id: "visitors-centre", label: "Auroville Visitors Centre", visitMinutes: 10 });
      }
      dayStops.push({ ...stop, label });
    }

    if (dayStops[0].id !== "chennai" && dayStops[0].id !== "puducherry") {
      dayStops.unshift({
        id: "puducherry",
        label: day.day === 1 ? "Puducherry Railway Station" : "Start in Puducherry",
        visitMinutes: 0,
      });
    }
    if (option && dayStops.at(-1)?.id !== "puducherry") {
      dayStops.push({ id: "puducherry", label: "Return to Puducherry", visitMinutes: 0 });
    }

    const hasMissingRoad = dayStops.some(({ id }, index) => {
      const previous = dayStops[index - 1];
      return previous && previous.id !== id && !pondicherryPreviewLegs.has(`${previous.id}>${id}`);
    });
    if (hasMissingRoad) return;

    days.push({
      day: day.day,
      title: day.title,
      startMinute: mode.vehicleKind === "scooter" && day.day === 1 ? 12 * 60 : 9 * 60,
      stops: dayStops,
    });
  }

  return {
    title: "Puducherry route preview",
    vehicle: mode.vehicleKind,
    summary: `${mode.shortLabel} · ${plan.durationLabel}`,
    days,
  };
}
