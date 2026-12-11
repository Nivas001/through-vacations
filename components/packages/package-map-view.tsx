"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import type { LayerGroup, Map as LeafletMap, Marker } from "leaflet";
import Image from "@/components/ui/loading-image";
import Link from "next/link";
import { ArrowUpRight, Clock, Layers, LocateFixed, MapPin, Navigation } from "lucide-react";
import { formatINR } from "@/lib/site";
import { shownPrice } from "@/lib/data/packages";
import { getPackageCoordinates } from "@/lib/data/package-coordinates";
import type { TravelPackage } from "@/lib/types";
import { cn } from "@/lib/utils";
import { HeartButton } from "@/components/saved/heart-button";
import { Skeleton } from "@/components/ui/skeleton";
import "leaflet/dist/leaflet.css";

type Engine = typeof import("leaflet");
type LoadedMap = {
  engine: Engine;
  map: LeafletMap;
  markerLayer: LayerGroup;
};

function escapeHtml(text: string): string {
  return text
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}

function pinLabel(pkg: TravelPackage): string {
  const price = shownPrice(pkg);
  if (price) return formatINR(price);
  return pkg.destination.split(",")[0].trim().slice(0, 14);
}

export function PackageMapView({ packages }: { packages: TravelPackage[] }) {
  const containerRef = useRef<HTMLDivElement>(null);
  const markersRef = useRef<Map<string, Marker>>(new Map());
  const [loaded, setLoaded] = useState<LoadedMap | null>(null);
  const [failed, setFailed] = useState(false);
  const [selectedSlug, setSelectedSlug] = useState<string>(() => packages[0]?.slug ?? "");

  const mapped = useMemo(
    () =>
      packages.map((pkg) => ({
        pkg,
        coords: getPackageCoordinates(pkg),
      })),
    [packages],
  );

  // Keep selection valid whenever filters change
  const activeSlug = useMemo(() => {
    if (mapped.some((m) => m.pkg.slug === selectedSlug)) return selectedSlug;
    return mapped[0]?.pkg.slug ?? "";
  }, [mapped, selectedSlug]);

  const activeEntry = useMemo(
    () => mapped.find((m) => m.pkg.slug === activeSlug) ?? mapped[0] ?? null,
    [mapped, activeSlug],
  );

  // Initialize Leaflet map once
  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    let disposed = false;
    let map: LeafletMap | undefined;
    let resize: ResizeObserver | undefined;

    import("leaflet")
      .then((engine) => {
        if (disposed) return;
        map = engine.map(el, {
          zoomControl: false,
          scrollWheelZoom: false,
          minZoom: 2,
          maxZoom: 16,
        });
        map.attributionControl.setPrefix(false);
        engine
          .tileLayer("https://{s}.basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}{r}.png", {
            attribution:
              '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> · &copy; <a href="https://carto.com/attributions">CARTO</a>',
            subdomains: "abcd",
            maxZoom: 19,
            updateWhenIdle: true,
          })
          .addTo(map);
        engine.control.zoom({ position: "topright" }).addTo(map);

        const markerLayer = engine.layerGroup().addTo(map);
        resize = new ResizeObserver(() => map?.invalidateSize({ pan: false }));
        resize.observe(el);
        setLoaded({ engine, map, markerLayer });
      })
      .catch(() => {
        if (!disposed) setFailed(true);
      });

    return () => {
      disposed = true;
      resize?.disconnect();
      map?.remove();
    };
  }, []);

  // Render markers and fit bounds whenever filtered packages change
  useEffect(() => {
    if (!loaded) return;
    const { engine, map, markerLayer } = loaded;
    markerLayer.clearLayers();
    markersRef.current.clear();

    if (mapped.length === 0) return;

    const bounds: [number, number][] = [];
    for (const { pkg, coords } of mapped) {
      const [lat, lng] = coords;
      bounds.push([lat, lng]);
      const isSelected = pkg.slug === activeSlug;
      const label = escapeHtml(pinLabel(pkg));
      const title = escapeHtml(pkg.title);

      const marker = engine
        .marker([lat, lng], {
          icon: engine.divIcon({
            className: "pkg-map-pin-wrapper",
            iconSize: [0, 0],
            iconAnchor: [0, 0],
            html: `<button type="button" class="pkg-map-pin${isSelected ? " is-active" : ""}" aria-label="${title} — ${label}"><span>${label}</span></button>`,
          }),
          zIndexOffset: isSelected ? 900 : 100,
        })
        .addTo(markerLayer);

      marker.on("click", () => {
        setSelectedSlug(pkg.slug);
      });
      markersRef.current.set(pkg.slug, marker);
    }

    if (bounds.length === 1) {
      map.setView(bounds[0], 8, { animate: true });
    } else {
      map.fitBounds(bounds, { padding: [52, 52], maxZoom: 9, animate: true });
    }
    // We intentionally only refit bounds when `mapped` or `loaded` changes, not on every pin click
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [loaded, mapped]);

  // Update active pin highlight & pan gently when selection changes
  useEffect(() => {
    if (!loaded || !activeEntry) return;
    const { engine } = loaded;
    for (const { pkg } of mapped) {
      const marker = markersRef.current.get(pkg.slug);
      if (!marker) continue;
      const isSelected = pkg.slug === activeEntry.pkg.slug;
      const label = escapeHtml(pinLabel(pkg));
      const title = escapeHtml(pkg.title);
      marker.setZIndexOffset(isSelected ? 900 : 100);
      marker.setIcon(
        engine.divIcon({
          className: "pkg-map-pin-wrapper",
          iconSize: [0, 0],
          iconAnchor: [0, 0],
          html: `<button type="button" class="pkg-map-pin${isSelected ? " is-active" : ""}" aria-label="${title} — ${label}"><span>${label}</span></button>`,
        }),
      );
    }
  }, [loaded, mapped, activeEntry]);

  const focusPackage = (slug: string, coords: readonly [number, number]) => {
    setSelectedSlug(slug);
    if (loaded) {
      const targetZoom = Math.max(loaded.map.getZoom(), 6);
      loaded.map.flyTo([coords[0], coords[1]], Math.min(targetZoom, 9), { duration: 0.55 });
    }
  };

  const fitAll = () => {
    if (!loaded || mapped.length === 0) return;
    const bounds = mapped.map((m) => [m.coords[0], m.coords[1]] as [number, number]);
    if (bounds.length === 1) {
      loaded.map.setView(bounds[0], 8, { animate: true });
    } else {
      loaded.map.fitBounds(bounds, { padding: [52, 52], maxZoom: 9, animate: true });
    }
  };

  return (
    <div className="mt-5 grid grid-cols-1 gap-4 lg:grid-cols-[minmax(320px,380px)_1fr]">
      {/* Map canvas (top on mobile, right on desktop) */}
      <div className="relative order-1 min-h-[430px] overflow-hidden rounded-[1.5rem] border border-border/80 bg-[#e9eff6] shadow-[0_18px_44px_-24px_rgba(7,11,36,0.3)] lg:order-2 lg:h-[640px] dark:bg-[#0f162c]">
        <div
          ref={containerRef}
          role="region"
          aria-label="Interactive map of tour packages"
          className="pkg-catalog-map absolute inset-0 z-0"
        />

        {failed ? (
          <div className="absolute inset-x-4 top-4 z-10 rounded-2xl border border-border bg-card/95 p-4 text-sm text-foreground shadow-lg">
            Interactive map could not load right now. Select any destination from the list to explore its package.
          </div>
        ) : (
          !loaded && (
            <div className="absolute inset-0 z-10 flex items-center justify-center bg-muted/60 backdrop-blur-xs">
              <Skeleton className="h-full w-full rounded-none" />
            </div>
          )
        )}

        {/* Top-left liquid glass controls */}
        <div className="pointer-events-none absolute top-3.5 left-3.5 right-14 z-10 flex flex-wrap items-center gap-2">
          <span className="lg-filter-pill pointer-events-auto inline-flex h-8.5 items-center gap-1.5 rounded-full px-3 text-xs font-semibold text-foreground">
            <Navigation className="size-3.5 text-primary" />
            <span>
              <strong className="tabular-nums">{mapped.length}</strong>{" "}
              {mapped.length === 1 ? "destination" : "destinations"} pinned
            </span>
          </span>
          {loaded && mapped.length > 1 && (
            <button
              type="button"
              onClick={fitAll}
              className="lg-filter-pill pointer-events-auto inline-flex h-8.5 cursor-pointer items-center gap-1.5 rounded-full px-3 text-xs font-semibold text-foreground transition hover:text-primary"
            >
              <LocateFixed className="size-3.5" />
              <span>Fit all</span>
            </button>
          )}
        </div>

        {/* Floating Liquid Glass Selected Package Card */}
        {activeEntry && (
          <div className="pointer-events-none absolute inset-x-3 bottom-3 z-10 sm:inset-x-4 sm:bottom-4">
            <div className="lg-map-preview pointer-events-auto mx-auto flex max-w-xl items-center gap-3 rounded-2xl p-2.5 sm:gap-3.5 sm:p-3">
              <Link
                href={`/packages/${activeEntry.pkg.slug}`}
                className="relative h-20 w-24 shrink-0 overflow-hidden rounded-xl bg-secondary sm:h-24 sm:w-32"
              >
                <Image
                  src={activeEntry.pkg.image}
                  alt={activeEntry.pkg.imageAlt}
                  fill
                  sizes="128px"
                  quality={82}
                  className="object-cover"
                />
                {activeEntry.pkg.isCombo && (
                  <span className="absolute top-1.5 left-1.5 inline-flex items-center gap-0.5 rounded-full bg-brand px-1.5 py-0.5 font-mono text-[0.52rem] font-extrabold text-white uppercase">
                    <Layers className="size-2.5" />
                    Combo
                  </span>
                )}
              </Link>

              <div className="min-w-0 flex-1">
                <p className="flex items-center gap-1 font-mono text-[0.6rem] font-bold tracking-[0.12em] text-primary uppercase">
                  <MapPin className="size-3 shrink-0" />
                  <span className="truncate">{activeEntry.pkg.destination}</span>
                </p>
                <Link
                  href={`/packages/${activeEntry.pkg.slug}`}
                  className="mt-0.5 block truncate font-display text-base font-bold text-foreground hover:text-primary sm:text-lg"
                >
                  {activeEntry.pkg.title}
                </Link>
                <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-0.5 text-xs text-muted-foreground">
                  <span className="inline-flex items-center gap-1">
                    <Clock className="size-3" />
                    {activeEntry.pkg.durationLabel}
                  </span>
                  {(() => {
                    const price = shownPrice(activeEntry.pkg);
                    return price ? (
                      <span className="font-display font-extrabold text-foreground tabular-nums">
                        From {formatINR(price)}
                      </span>
                    ) : (
                      <span className="font-semibold text-primary">Quote on request</span>
                    );
                  })()}
                </div>
              </div>

              <div className="flex shrink-0 flex-col items-end gap-1.5">
                <HeartButton slug={activeEntry.pkg.slug} className="size-8 [&_svg]:size-3.5" />
                <Link
                  href={`/packages/${activeEntry.pkg.slug}`}
                  className="inline-flex h-8.5 items-center gap-1 rounded-full bg-primary px-3 text-xs font-bold text-primary-foreground shadow-sm transition hover:bg-primary/90"
                >
                  <span className="hidden sm:inline">Explore</span>
                  <ArrowUpRight className="size-3.5" />
                </Link>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Interactive destination list (bottom on mobile, left scrollable rail on desktop) */}
      <div className="order-2 flex flex-col gap-2 lg:order-1 lg:h-[640px] lg:overflow-y-auto lg:pr-1">
        {mapped.map(({ pkg, coords }) => {
          const selected = pkg.slug === activeSlug;
          const price = shownPrice(pkg);
          return (
            <button
              key={pkg.id}
              type="button"
              onClick={() => focusPackage(pkg.slug, coords)}
              className={cn(
                "group flex w-full cursor-pointer items-center gap-3 rounded-2xl border p-2.5 text-left transition",
                selected
                  ? "border-primary/65 bg-primary/[0.07] shadow-[0_10px_24px_-16px_rgba(30,75,230,0.55)] ring-1 ring-primary/25"
                  : "border-border/75 bg-card/90 hover:border-primary/40 hover:bg-card",
              )}
            >
              <div className="relative h-16 w-20 shrink-0 overflow-hidden rounded-xl bg-secondary">
                <Image
                  src={pkg.image}
                  alt={pkg.imageAlt}
                  fill
                  sizes="80px"
                  quality={75}
                  className="object-cover transition duration-500 group-hover:scale-105"
                />
              </div>

              <div className="min-w-0 flex-1">
                <div className="flex items-center justify-between gap-2">
                  <p className="truncate font-mono text-[0.58rem] font-bold tracking-[0.12em] text-brand uppercase">
                    {pkg.destination}
                  </p>
                  {pkg.isCombo && (
                    <span className="shrink-0 rounded-full bg-brand/12 px-1.5 py-0.5 font-mono text-[0.52rem] font-bold text-brand uppercase">
                      Combo
                    </span>
                  )}
                </div>
                <p className="mt-0.5 truncate font-display text-sm font-bold text-foreground group-hover:text-primary">
                  {pkg.title}
                </p>
                <div className="mt-1 flex items-center justify-between gap-2 text-[0.72rem]">
                  <span className="truncate text-muted-foreground">{pkg.durationLabel}</span>
                  <span className="shrink-0 font-display font-extrabold text-foreground tabular-nums">
                    {price ? formatINR(price) : "On request"}
                  </span>
                </div>
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
}
