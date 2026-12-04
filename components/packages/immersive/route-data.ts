import roadData from "@/lib/data/pondicherry-preview-roads.json";
import { pondicherryPreviewPoints } from "@/lib/data/pondicherry-preview-network";
import type { ImmersiveRoute } from "@/lib/data/immersive-itineraries";

export type Coordinate = [latitude: number, longitude: number];
export type RoadLeg = {
  meters: number;
  seconds: number;
  walking: boolean;
  points: Coordinate[];
};

type RawLeg = Omit<RoadLeg, "points"> & { points: number[][] };
const roads: Readonly<Partial<Record<string, RawLeg>>> = roadData.legs;

export type TimedStop = {
  id: string;
  label: string;
  arrival: number;
  coordinate: Coordinate;
  leg?: RoadLeg;
};

export type TimedDay = { day: number; title: string; stops: TimedStop[] };

function coordinate(values: number[]): Coordinate {
  return [values[0], values[1]];
}

export function createTimedRoute(route: ImmersiveRoute): TimedDay[] | undefined {
  const days: TimedDay[] = [];

  for (const day of route.days) {
    const stops: TimedStop[] = [];
    let arrival = day.startMinute;
    for (let index = 0; index < day.stops.length; index++) {
      const stop = day.stops[index];
      const point = pondicherryPreviewPoints[stop.id];
      if (!point) return;

      const previous = day.stops[index - 1];
      let leg: RoadLeg | undefined;
      if (previous) {
        arrival += previous.visitMinutes;
        if (previous.id !== stop.id) {
          const road = roads[`${previous.id}>${stop.id}`];
          if (!road) return;
          leg = { ...road, points: road.points.map(coordinate) };
          arrival += travelMinutes(leg);
        }
      }

      stops.push({ id: stop.id, label: stop.label, arrival, coordinate: point, leg });
    }
    days.push({ day: day.day, title: day.title, stops });
  }
  return days;
}

export function travelMinutes(leg: RoadLeg) {
  return Math.max(1, Math.round(leg.seconds / 60));
}

export function formatStopTime(minutes: number) {
  const hour = Math.floor(minutes / 60) % 24;
  return `${hour % 12 || 12}:${String(minutes % 60).padStart(2, "0")} ${hour < 12 ? "AM" : "PM"}`;
}

export function formatTravelTime(minutes: number) {
  const hours = Math.floor(minutes / 60);
  const rest = minutes % 60;
  return [hours && `${hours} hr`, rest && `${rest} min`].filter(Boolean).join(" ");
}

// Use local ground distance so dense bends do not slow the marker relative to straight sections.
export function traceRoad(points: Coordinate[]) {
  const cumulative = [0];
  const longitudeScale = Math.cos(points[0][0] * Math.PI / 180);
  for (let index = 1; index < points.length; index++) {
    const [lat, lng] = points[index];
    const [lastLat, lastLng] = points[index - 1];
    cumulative.push(cumulative[index - 1] + Math.hypot(lat - lastLat, (lng - lastLng) * longitudeScale));
  }
  const distance = cumulative[cumulative.length - 1];

  return (progress: number): { position: Coordinate; heading: number } => {
    const target = Math.min(1, Math.max(0, progress)) * distance;
    let start = 0;
    let end = points.length - 1;
    while (end - start > 1) {
      const middle = Math.floor((start + end) / 2);
      if (cumulative[middle] < target) start = middle;
      else end = middle;
    }
    const [latitude, longitude] = points[start];
    const dLat = points[end][0] - latitude;
    const dLng = points[end][1] - longitude;
    const segment = cumulative[end] - cumulative[start];
    const fraction = segment ? (target - cumulative[start]) / segment : 0;
    return {
      position: [latitude + dLat * fraction, longitude + dLng * fraction],
      heading: Math.atan2(dLng * longitudeScale, dLat) * 180 / Math.PI,
    };
  };
}
