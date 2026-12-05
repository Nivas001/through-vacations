"use client";
import { LoadingRegion } from "@/components/ui/loading-skeletons";
import { Skeleton } from "@/components/ui/skeleton";

import { useEffect, useMemo, useRef, useState } from "react";
import type { LayerGroup, Map as LeafletMap, Marker, Polyline } from "leaflet";
import { LocateFixed, Map as MapIcon } from "lucide-react";
import { type MotionValue, useMotionValueEvent, useReducedMotion } from "motion/react";
import type { PackageMode } from "@/lib/types";
import { Button } from "@/components/ui/button";
import { traceRoad, type TimedDay, type TimedStop } from "./route-data";
import "leaflet/dist/leaflet.css";

type Engine = typeof import("leaflet");
type LoadedMap = { engine: Engine; map: LeafletMap; routeLayer: LayerGroup; focusLine: Polyline; vehicleMarker: Marker };

const scooterArt = '<svg viewBox="0 0 36 50" aria-hidden="true"><path d="M14 1h8v11h-8zm0 36h8v12h-8z" fill="#1a2740"/><path d="M5 13h26" fill="none" stroke="#19243b" stroke-width="4" stroke-linecap="round"/><path d="M6 10l5 3m19-3-5 3" stroke="#fff" stroke-width="2" stroke-linecap="round"/><path d="M13 10q5-4 10 0l4 8-2 19a7 7 0 0 1-14 0L9 18Z" fill="#3c65fb" stroke="#172d75" stroke-width="2"/><ellipse cx="18" cy="15" rx="5" ry="4" fill="#dceaff"/><path d="M13 24q0-5 5-5t5 5l-1 11a4 4 0 0 1-8 0Z" fill="#1a2740"/><path d="M15 41h6" stroke="#ff8c7a" stroke-width="2" stroke-linecap="round"/></svg>';
const carArt = '<svg viewBox="0 0 36 50" aria-hidden="true"><path d="M6 10h24v7H6zm0 23h24v7H6z" fill="#1a2740"/><rect x="7" y="2" width="22" height="46" rx="8" fill="#3c65fb" stroke="#172d75" stroke-width="2"/><path d="M10 15q8-4 16 0l-2 8H12Zm2 18h12l2 7q-8 4-16 0Z" fill="#213755"/><path d="M10 7h4m8 0h4" stroke="#f3faff" stroke-width="2.5" stroke-linecap="round"/><path d="M10 43h4m8 0h4" stroke="#ff8c7a" stroke-width="2" stroke-linecap="round"/><rect x="12" y="23" width="12" height="10" rx="2" fill="#7899ff"/></svg>';
const walkArt = '<span class="immersive-walker"></span>';

function vehicleHTML(vehicle: PackageMode["vehicleKind"], walking?: boolean) {
  return `<div class="immersive-vehicle-body">${walking ? walkArt : vehicle === "scooter" ? scooterArt : carArt}</div>`;
}

export function RouteMap({ day, stop, progress, vehicle, onReady }: {
  day: TimedDay;
  stop: TimedStop;
  progress: MotionValue<number>;
  vehicle: PackageMode["vehicleKind"];
  onReady: (ready: boolean) => void;
}) {
  const container = useRef<HTMLDivElement>(null);
  const lastPan = useRef(0);
  const [loaded, setLoaded] = useState<LoadedMap>();
  const [follow, setFollow] = useState(true);
  const [failed, setFailed] = useState(false);
  const reduceMotion = useReducedMotion();
  const trace = useMemo(() => stop.leg && traceRoad(stop.leg.points), [stop.leg]);

  useEffect(() => {
    const element = container.current;
    if (!element) return;
    let disposed = false;
    let map: LeafletMap | undefined;
    let resize: ResizeObserver | undefined;

    import("leaflet").then((engine) => {
      if (disposed) return;
      map = engine.map(element, { zoomControl: false, scrollWheelZoom: false, zoomAnimation: false });
      const attribution = '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> · <a href="https://routing.openstreetmap.de/about.html">OSRM/FOSSGIS</a> · <a href="https://www.openstreetmap.org/fixthemap">Report a map issue</a>';
      map.attributionControl.setPrefix(false);
      engine.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
        attribution,
        maxZoom: 19,
        updateWhenIdle: true,
        keepBuffer: 1,
        className: "immersive-map-tiles",
      }).addTo(map);
      engine.control.zoom({ position: "topright" }).addTo(map);

      const routeLayer = engine.layerGroup().addTo(map);
      map.createPane("immersive-focus-line").style.zIndex = "450";
      const focusLine = engine.polyline([], {
        pane: "immersive-focus-line", color: "#224dea", weight: 5, interactive: false,
      }).addTo(map);
      const vehicleMarker = engine.marker([0, 0], {
        icon: engine.divIcon({ className: "immersive-map-vehicle", iconSize: [36, 50], iconAnchor: [18, 25] }),
        interactive: false,
        keyboard: false,
        zIndexOffset: 1000,
      }).addTo(map);
      resize = new ResizeObserver(() => map?.invalidateSize({ pan: false }));
      resize.observe(element);
      setLoaded({ engine, map, routeLayer, focusLine, vehicleMarker });
      onReady(true);
    }).catch(() => {
      if (disposed) return;
      setFailed(true);
      onReady(true);
    });

    return () => {
      disposed = true;
      resize?.disconnect();
      map?.remove();
    };
  }, [onReady]);

  const overviewBounds = useMemo(() => day.stops.flatMap((point) => point.leg?.points ?? [point.coordinate]), [day]);

  useEffect(() => {
    if (!loaded) return;
    const { engine, routeLayer } = loaded;
    routeLayer.clearLayers();
    const seen = new Set<string>();
    for (const [index, point] of day.stops.entries()) {
      if (point.leg) {
        engine.polyline(point.leg.points, { color: "#fff", weight: 7, opacity: .92, interactive: false }).addTo(routeLayer);
        engine.polyline(point.leg.points, {
          color: "#4c74ef", weight: 3, opacity: .68, dashArray: point.leg.walking ? "4 5" : undefined, interactive: false,
        }).addTo(routeLayer);
      }
      if (seen.has(point.id)) continue;
      seen.add(point.id);
      const marker = engine.marker(point.coordinate, {
        icon: engine.divIcon({ className: "immersive-map-stop", iconSize: [23, 23], iconAnchor: [11, 11], html: String(index + 1) }),
        keyboard: false,
      }).addTo(routeLayer);
      const label = document.createElement("span");
      label.textContent = point.label;
      marker.bindTooltip(label, { direction: "top", offset: [0, -8] });
    }
  }, [day, loaded]);

  useEffect(() => {
    if (!loaded) return;
    const { engine, map, vehicleMarker, focusLine } = loaded;
    focusLine.setLatLngs(stop.leg?.points ?? []);
    focusLine.setStyle({ dashArray: stop.leg?.walking ? "4 6" : undefined });
    vehicleMarker.setIcon(engine.divIcon({
      className: "immersive-map-vehicle",
      iconSize: [36, 50],
      iconAnchor: [18, 25],
      html: vehicleHTML(vehicle, stop.leg?.walking),
    }));
    const point = trace?.(Math.min(1, progress.get() * 1.18));
    vehicleMarker.setLatLng(point?.position ?? stop.coordinate);
    const art = vehicleMarker.getElement()?.firstElementChild;
    if (art instanceof HTMLElement) art.style.transform = `rotate(${point?.heading ?? 0}deg)`;

    if (follow && !reduceMotion) {
      const zoom = !stop.leg || stop.leg.meters < 2500 ? 16 : stop.leg.meters < 22000 ? 14 : 12;
      map.setView(point?.position ?? stop.coordinate, zoom, { animate: false });
    } else {
      map.fitBounds(overviewBounds, { padding: [36, 36], maxZoom: 16, animate: false });
    }
  }, [follow, loaded, overviewBounds, progress, reduceMotion, stop, trace, vehicle]);

  useMotionValueEvent(progress, "change", (value) => {
    if (!loaded || !trace) return;
    const point = trace(Math.min(1, value * 1.18));
    loaded.vehicleMarker.setLatLng(point.position);
    const art = loaded.vehicleMarker.getElement()?.firstElementChild;
    if (art instanceof HTMLElement) art.style.transform = `rotate(${point.heading}deg)`;

    const now = performance.now();
    if (follow && !reduceMotion && now - lastPan.current > 190) {
      loaded.map.panInside(point.position, { padding: [94, 80], animate: false });
      lastPan.current = now;
    }
  });

  return (
    <div className="immersive-map-shell relative min-w-0 overflow-hidden bg-[#e7eee8] text-[#101c33]">
      <div ref={container} role="region" aria-label={`Route map for day ${day.day}`} className="immersive-map absolute inset-0 z-0" />
      {failed ? (
        <div role="status" className="absolute inset-x-3 top-3 rounded-lg bg-white p-3 text-sm">Map unavailable. You can still use the itinerary timeline.</div>
      ) : (
        !loaded && <LoadingRegion label="Loading route map…" className="absolute inset-0 z-10"><Skeleton className="h-full min-h-72 w-full rounded-none" /></LoadingRegion>
      )}
      {loaded && !reduceMotion && (
        <Button
          variant="outline"
          className="absolute left-3 top-3 z-10 h-9 rounded-lg border-[#cbd6ea] bg-white text-[#14234b] shadow-sm hover:bg-[#ecf1ff]"
          aria-pressed={follow}
          onClick={() => setFollow(!follow)}
        >
          {follow ? <LocateFixed aria-hidden="true" /> : <MapIcon aria-hidden="true" />}
          {follow ? "Following vehicle" : "Route overview"}
        </Button>
      )}
    </div>
  );
}
