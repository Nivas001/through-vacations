"use client";

import Image from "next/image";
import Link from "next/link";
import { useCallback, useEffect, useRef, useState, type PointerEvent, type WheelEvent } from "react";
import { Dialog as DialogPrimitive } from "@base-ui/react/dialog";
import {
  ArrowUpRight,
  ChevronLeft,
  ChevronRight,
  LayoutGrid,
  Maximize,
  Maximize2,
  Minimize,
  X,
  ZoomIn,
  ZoomOut,
} from "lucide-react";
import { cn } from "@/lib/utils";

export type LightboxPhoto = {
  src: string;
  alt?: string;
  caption?: string;
  subcaption?: string;
  href?: string;
  hrefLabel?: string;
};

/** Removes empty and duplicate photo URLs while preserving original order. */
export function dedupePhotoUrls(urls: (string | undefined | null)[]): string[] {
  const seen = new Set<string>();
  const out: string[] = [];
  for (const u of urls) {
    const trimmed = u?.trim();
    if (trimmed && !seen.has(trimmed)) {
      seen.add(trimmed);
      out.push(trimmed);
    }
  }
  return out;
}

export type PhotoLightboxProps = {
  photos: LightboxPhoto[];
  open: boolean;
  initialIndex?: number;
  title?: string;
  subtitle?: string;
  onOpenChange: (open: boolean) => void;
  /** Set true for external / user-uploaded images (also auto-enabled for non-local URLs). */
  unoptimized?: boolean;
};

const ZOOM_STEPS = [1, 1.75, 2.5, 3] as const;

const iconBtnClass =
  "grid size-9 shrink-0 cursor-pointer place-items-center rounded-full border border-white/15 bg-white/10 text-white backdrop-blur-md transition hover:bg-white/20 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sun disabled:cursor-not-allowed disabled:opacity-35 sm:size-10";

export function PhotoLightbox({
  photos,
  open,
  initialIndex = 0,
  title,
  subtitle,
  onOpenChange,
  unoptimized = false,
}: PhotoLightboxProps) {
  const safeInitial = photos.length > 0 ? Math.max(0, Math.min(initialIndex, photos.length - 1)) : 0;

  return (
    <DialogPrimitive.Root open={open && photos.length > 0} onOpenChange={onOpenChange}>
      {open && photos.length > 0 && (
        <PhotoLightboxStage
          key={`${safeInitial}-${photos.length}`}
          photos={photos}
          initialIndex={safeInitial}
          title={title}
          subtitle={subtitle}
          onClose={() => onOpenChange(false)}
          unoptimized={unoptimized}
        />
      )}
    </DialogPrimitive.Root>
  );
}

function PhotoLightboxStage({
  photos,
  initialIndex,
  title,
  subtitle,
  onClose,
  unoptimized,
}: {
  photos: LightboxPhoto[];
  initialIndex: number;
  title?: string;
  subtitle?: string;
  onClose: () => void;
  unoptimized: boolean;
}) {
  const [index, setIndex] = useState(initialIndex);
  const [zoom, setZoom] = useState(1);
  const [pan, setPan] = useState({ x: 0, y: 0 });
  const [dragging, setDragging] = useState(false);
  const [gridMode, setGridMode] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [failedSrcs, setFailedSrcs] = useState<Record<string, true>>({});

  const thumbRefs = useRef<(HTMLButtonElement | null)[]>([]);
  const dragRef = useRef<{
    id: number;
    startX: number;
    startY: number;
    originX: number;
    originY: number;
    moved: boolean;
  } | null>(null);
  const touchSwipeRef = useRef<{ x: number; y: number } | null>(null);

  const count = photos.length;
  const safeIndex = Math.max(0, Math.min(index, count - 1));
  const active = photos[safeIndex];
  const canUseFullscreen = typeof document !== "undefined" && Boolean(document.fullscreenEnabled);

  const resetView = useCallback(() => {
    setZoom(1);
    setPan({ x: 0, y: 0 });
  }, []);

  const goTo = useCallback(
    (next: number) => {
      if (count <= 0) return;
      setIndex(((next % count) + count) % count);
      setZoom(1);
      setPan({ x: 0, y: 0 });
    },
    [count],
  );

  const zoomIn = useCallback(() => {
    setZoom((z) => {
      const next = ZOOM_STEPS.find((step) => step > z + 0.05) ?? 3;
      return next;
    });
  }, []);

  const zoomOut = useCallback(() => {
    setZoom((z) => {
      const prev = [...ZOOM_STEPS].reverse().find((step) => step < z - 0.05) ?? 1;
      if (prev <= 1) setPan({ x: 0, y: 0 });
      return prev;
    });
  }, []);

  const toggleFullscreen = useCallback(async () => {
    if (typeof document === "undefined" || !document.fullscreenEnabled) return;
    try {
      if (document.fullscreenElement) {
        await document.exitFullscreen();
      } else {
        await document.documentElement.requestFullscreen();
      }
    } catch {
      // Browser rejected fullscreen request; stay in full-viewport modal gracefully.
    }
  }, []);

  // Keep native fullscreen icon in sync and exit fullscreen cleanly on unmount.
  useEffect(() => {
    if (typeof document === "undefined") return;
    const onFsChange = () => setIsFullscreen(Boolean(document.fullscreenElement));
    document.addEventListener("fullscreenchange", onFsChange);
    return () => {
      document.removeEventListener("fullscreenchange", onFsChange);
      if (document.fullscreenElement) {
        void document.exitFullscreen().catch(() => {});
      }
    };
  }, []);

  // Auto-center active thumbnail in the bottom filmstrip.
  useEffect(() => {
    if (gridMode) return;
    thumbRefs.current[safeIndex]?.scrollIntoView({
      behavior: "smooth",
      block: "nearest",
      inline: "center",
    });
  }, [safeIndex, gridMode]);

  function handleWheel(e: WheelEvent<HTMLDivElement>) {
    if (gridMode) return;
    e.preventDefault();
    const delta = e.deltaY < 0 ? 0.25 : -0.25;
    setZoom((prev) => {
      const next = Math.max(1, Math.min(3, Number((prev + delta).toFixed(2))));
      if (next <= 1) setPan({ x: 0, y: 0 });
      return next;
    });
  }

  function handlePointerDown(e: PointerEvent<HTMLDivElement>) {
    if (zoom <= 1) return;
    if (e.pointerType === "mouse" && e.button !== 0) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    setDragging(true);
    dragRef.current = {
      id: e.pointerId,
      startX: e.clientX,
      startY: e.clientY,
      originX: pan.x,
      originY: pan.y,
      moved: false,
    };
  }

  function handlePointerMove(e: PointerEvent<HTMLDivElement>) {
    const drag = dragRef.current;
    if (!drag || drag.id !== e.pointerId) return;
    const dx = e.clientX - drag.startX;
    const dy = e.clientY - drag.startY;
    if (Math.abs(dx) > 4 || Math.abs(dy) > 4) drag.moved = true;
    const maxOffset = (zoom - 1) * 320;
    setPan({
      x: Math.max(-maxOffset, Math.min(maxOffset, drag.originX + dx)),
      y: Math.max(-maxOffset, Math.min(maxOffset, drag.originY + dy)),
    });
  }

  function handlePointerUp(e: PointerEvent<HTMLDivElement>) {
    if (!dragRef.current || dragRef.current.id !== e.pointerId) return;
    if (e.currentTarget.hasPointerCapture(e.pointerId)) {
      e.currentTarget.releasePointerCapture(e.pointerId);
    }
    dragRef.current = null;
    setDragging(false);
  }

  const headerTitle = title || active.caption || "Photo viewer";
  const isUnoptimized = (src: string) => unoptimized || !src.startsWith("/");

  return (
    <DialogPrimitive.Portal>
      <DialogPrimitive.Backdrop className="fixed inset-0 z-[95] bg-slate-950/95 backdrop-blur-xl duration-150 data-open:animate-in data-open:fade-in-0 data-closed:animate-out data-closed:fade-out-0" />
      <DialogPrimitive.Popup
        data-lenis-prevent
        onKeyDown={(e) => {
          if (e.key === "ArrowLeft" && !gridMode && count > 1) {
            e.preventDefault();
            goTo(safeIndex - 1);
          } else if (e.key === "ArrowRight" && !gridMode && count > 1) {
            e.preventDefault();
            goTo(safeIndex + 1);
          } else if ((e.key === "+" || e.key === "=") && !gridMode) {
            e.preventDefault();
            zoomIn();
          } else if (e.key === "-" && !gridMode) {
            e.preventDefault();
            zoomOut();
          } else if (e.key === "0" && !gridMode) {
            e.preventDefault();
            resetView();
          } else if ((e.key === "g" || e.key === "G") && count > 1) {
            e.preventDefault();
            setGridMode((v) => !v);
            resetView();
          } else if ((e.key === "f" || e.key === "F") && canUseFullscreen) {
            e.preventDefault();
            void toggleFullscreen();
          }
        }}
        className="fixed inset-0 z-[100] flex h-dvh w-screen flex-col text-white outline-none select-none data-open:animate-in data-open:fade-in-0 data-closed:animate-out data-closed:fade-out-0"
      >
        {/* Top Control Bar */}
        <header className="relative z-20 flex shrink-0 items-center justify-between gap-3 border-b border-white/10 bg-slate-950/75 px-3 py-2.5 backdrop-blur-md sm:px-5 sm:py-3">
          <div className="flex min-w-0 items-center gap-2.5 sm:gap-3">
            <span
              aria-live="polite"
              className="shrink-0 rounded-full border border-white/15 bg-white/10 px-2.5 py-1 font-mono text-[0.68rem] font-bold tracking-wider text-white/95 tabular-nums sm:text-xs"
            >
              {safeIndex + 1} / {count}
            </span>
            <div className="min-w-0">
              <DialogPrimitive.Title className="truncate font-display text-sm leading-tight font-extrabold text-white sm:text-lg">
                {headerTitle}
              </DialogPrimitive.Title>
              {subtitle && <p className="hidden truncate text-xs text-white/65 sm:block">{subtitle}</p>}
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
            {!gridMode && (
              <div className="hidden items-center gap-1 rounded-full border border-white/15 bg-white/8 p-0.5 sm:flex">
                <button
                  type="button"
                  onClick={zoomOut}
                  disabled={zoom <= 1}
                  aria-label="Zoom out"
                  title="Zoom out (-)"
                  className="grid size-8 cursor-pointer place-items-center rounded-full text-white transition hover:bg-white/15 disabled:cursor-not-allowed disabled:opacity-35"
                >
                  <ZoomOut className="size-4" />
                </button>
                <button
                  type="button"
                  onClick={resetView}
                  aria-label="Reset zoom to 100%"
                  title="Reset zoom (0)"
                  className="min-w-[3.2rem] cursor-pointer rounded-full px-2 py-1 font-mono text-[0.7rem] font-bold text-white/90 tabular-nums transition hover:bg-white/15"
                >
                  {Math.round(zoom * 100)}%
                </button>
                <button
                  type="button"
                  onClick={zoomIn}
                  disabled={zoom >= 3}
                  aria-label="Zoom in"
                  title="Zoom in (+)"
                  className="grid size-8 cursor-pointer place-items-center rounded-full text-white transition hover:bg-white/15 disabled:cursor-not-allowed disabled:opacity-35"
                >
                  <ZoomIn className="size-4" />
                </button>
              </div>
            )}

            {count > 1 && (
              <button
                type="button"
                onClick={() => {
                  setGridMode((v) => !v);
                  resetView();
                }}
                aria-label={gridMode ? "Back to fullscreen photo view" : "View all photos as grid"}
                title={gridMode ? "Fullscreen view (G)" : "All photos grid (G)"}
                className={cn(iconBtnClass, gridMode && "border-sun bg-sun text-sun-foreground hover:bg-sun/90")}
              >
                {gridMode ? <Maximize2 className="size-4" /> : <LayoutGrid className="size-4" />}
              </button>
            )}

            {canUseFullscreen && (
              <button
                type="button"
                onClick={() => void toggleFullscreen()}
                aria-label={isFullscreen ? "Exit browser fullscreen" : "Enter browser fullscreen"}
                title={isFullscreen ? "Exit fullscreen (F)" : "Fullscreen (F)"}
                className={cn(iconBtnClass, "hidden sm:grid")}
              >
                {isFullscreen ? <Minimize className="size-4" /> : <Maximize className="size-4" />}
              </button>
            )}

            <DialogPrimitive.Close
              aria-label="Close photo viewer"
              title="Close (Esc)"
              className={iconBtnClass}
            >
              <X className="size-4 sm:size-5" />
            </DialogPrimitive.Close>
          </div>
        </header>

        {/* Main Content: All-Photos Grid OR Fullscreen Cinema Stage */}
        {gridMode ? (
          <div
            data-lenis-prevent
            className="min-h-0 flex-1 overflow-y-auto px-4 py-6 sm:px-8 sm:py-8"
          >
            <div className="mx-auto grid max-w-6xl grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4 lg:grid-cols-4">
              {photos.map((photo, idx) => {
                const isCurrent = idx === safeIndex;
                return (
                  <button
                    key={`${photo.src}-${idx}`}
                    type="button"
                    onClick={() => {
                      goTo(idx);
                      setGridMode(false);
                    }}
                    aria-label={`Open photo ${idx + 1} of ${count} fullscreen`}
                    className={cn(
                      "group relative aspect-[16/10] cursor-pointer overflow-hidden rounded-2xl border bg-slate-900 text-left transition duration-200 hover:-translate-y-0.5",
                      isCurrent
                        ? "border-sun ring-2 ring-sun/80"
                        : "border-white/12 hover:border-white/40",
                    )}
                  >
                    <Image
                      src={photo.src}
                      alt={photo.alt || `${headerTitle} photo ${idx + 1}`}
                      fill
                      sizes="(min-width: 1024px) 24vw, (min-width: 640px) 32vw, 48vw"
                      unoptimized={isUnoptimized(photo.src)}
                      className="object-cover transition duration-500 group-hover:scale-105"
                    />
                    <span className="absolute top-2 left-2 rounded-full bg-slate-950/75 px-2 py-0.5 font-mono text-[0.65rem] font-bold text-white backdrop-blur-sm">
                      {idx + 1}
                    </span>
                    {photo.caption && (
                      <span className="absolute inset-x-0 bottom-0 truncate bg-gradient-to-t from-slate-950/90 via-slate-950/50 to-transparent px-2.5 pt-5 pb-2 text-xs font-semibold text-white">
                        {photo.caption}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          </div>
        ) : (
          <div
            className="relative flex min-h-0 flex-1 items-center justify-center overflow-hidden px-2 py-3 sm:px-16 sm:py-4"
            onWheel={handleWheel}
            onClick={(e) => {
              if (e.target === e.currentTarget && zoom <= 1) onClose();
            }}
            onTouchStart={(e) => {
              if (zoom > 1 || e.touches.length !== 1) {
                touchSwipeRef.current = null;
                return;
              }
              touchSwipeRef.current = { x: e.touches[0].clientX, y: e.touches[0].clientY };
            }}
            onTouchCancel={() => {
              touchSwipeRef.current = null;
            }}
            onTouchEnd={(e) => {
              const start = touchSwipeRef.current;
              touchSwipeRef.current = null;
              if (!start || zoom > 1 || count <= 1) return;
              const end = e.changedTouches[0];
              if (!end) return;
              const dx = end.clientX - start.x;
              const dy = end.clientY - start.y;
              if (Math.abs(dx) >= 42 && Math.abs(dx) > Math.abs(dy)) {
                goTo(safeIndex + (dx < 0 ? 1 : -1));
              }
            }}
          >
            {/* Interactive Photo Frame */}
            <div
              onPointerDown={handlePointerDown}
              onPointerMove={handlePointerMove}
              onPointerUp={handlePointerUp}
              onPointerCancel={handlePointerUp}
              onDoubleClick={() => {
                if (zoom > 1) {
                  resetView();
                } else {
                  setZoom(2);
                }
              }}
              className={cn(
                "relative h-full w-full max-w-[1600px] touch-none",
                zoom > 1 ? "cursor-grab active:cursor-grabbing" : "cursor-zoom-in",
              )}
              style={{
                transform: `translate3d(${pan.x}px, ${pan.y}px, 0) scale(${zoom})`,
                transition: dragging ? "none" : "transform 180ms cubic-bezier(0.22, 1, 0.36, 1)",
              }}
            >
              {failedSrcs[active.src] ? (
                <div className="flex h-full w-full items-center justify-center text-sm font-medium text-white/70">
                  Photo unavailable
                </div>
              ) : (
                <Image
                  key={active.src}
                  src={active.src}
                  alt={active.alt || `${headerTitle} photo ${safeIndex + 1}`}
                  fill
                  priority
                  sizes="100vw"
                  quality={92}
                  unoptimized={isUnoptimized(active.src)}
                  draggable={false}
                  onError={() => setFailedSrcs((prev) => ({ ...prev, [active.src]: true }))}
                  className="pointer-events-none object-contain select-none"
                />
              )}
            </div>

            {/* Side Prev / Next Navigation Buttons */}
            {count > 1 && (
              <>
                <button
                  type="button"
                  onClick={() => goTo(safeIndex - 1)}
                  aria-label="Previous photo"
                  className="absolute top-1/2 left-2.5 z-20 grid size-10 -translate-y-1/2 cursor-pointer place-items-center rounded-full border border-white/20 bg-slate-950/75 text-white shadow-lg backdrop-blur-md transition hover:scale-105 hover:bg-slate-900 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sun sm:left-4 sm:size-12"
                >
                  <ChevronLeft className="size-5 sm:size-6" />
                </button>
                <button
                  type="button"
                  onClick={() => goTo(safeIndex + 1)}
                  aria-label="Next photo"
                  className="absolute top-1/2 right-2.5 z-20 grid size-10 -translate-y-1/2 cursor-pointer place-items-center rounded-full border border-white/20 bg-slate-950/75 text-white shadow-lg backdrop-blur-md transition hover:scale-105 hover:bg-slate-900 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sun sm:right-4 sm:size-12"
                >
                  <ChevronRight className="size-5 sm:size-6" />
                </button>
              </>
            )}

            {/* Subtle mobile zoom pill */}
            <div className="absolute right-3 bottom-3 z-20 flex items-center gap-1 rounded-full border border-white/15 bg-slate-950/75 p-0.5 backdrop-blur-md sm:hidden">
              <button
                type="button"
                onClick={zoomOut}
                disabled={zoom <= 1}
                aria-label="Zoom out"
                className="grid size-8 place-items-center rounded-full text-white disabled:opacity-35"
              >
                <ZoomOut className="size-3.5" />
              </button>
              <button
                type="button"
                onClick={zoom > 1 ? resetView : zoomIn}
                aria-label={zoom > 1 ? "Reset zoom" : "Zoom in"}
                className="px-1.5 font-mono text-[0.65rem] font-bold text-white/90 tabular-nums"
              >
                {Math.round(zoom * 100)}%
              </button>
              <button
                type="button"
                onClick={zoomIn}
                disabled={zoom >= 3}
                aria-label="Zoom in"
                className="grid size-8 place-items-center rounded-full text-white disabled:opacity-35"
              >
                <ZoomIn className="size-3.5" />
              </button>
            </div>
          </div>
        )}

        {/* Bottom Caption & Filmstrip Dock */}
        <footer className="relative z-20 shrink-0 border-t border-white/10 bg-slate-950/80 px-3 py-2.5 backdrop-blur-md sm:px-5 sm:py-3">
          {(active.caption || active.subcaption || active.href) && !gridMode && (
            <div className="mx-auto mb-2.5 flex max-w-5xl flex-wrap items-center justify-between gap-2">
              <div className="min-w-0 flex-1">
                {active.caption && (
                  <p className="truncate text-xs font-bold text-white sm:text-sm">{active.caption}</p>
                )}
                {active.subcaption && (
                  <p className="truncate text-[0.7rem] text-white/65 sm:text-xs">{active.subcaption}</p>
                )}
              </div>
              {active.href && (
                <Link
                  href={active.href}
                  onClick={onClose}
                  className="inline-flex h-8 shrink-0 items-center gap-1.5 rounded-full bg-sun px-3.5 text-xs font-extrabold text-sun-foreground transition hover:bg-sun/90"
                >
                  <span>{active.hrefLabel || "Explore trip"}</span>
                  <ArrowUpRight className="size-3.5" />
                </Link>
              )}
            </div>
          )}

          {count > 1 && !gridMode && (
            <div
              data-lenis-prevent
              className="no-scrollbar mx-auto flex max-w-5xl items-center justify-start gap-2 overflow-x-auto px-1 py-0.5 sm:justify-center"
              role="tablist"
              aria-label="Select photo"
            >
              {photos.map((photo, idx) => {
                const isCurrent = idx === safeIndex;
                return (
                  <button
                    key={`${photo.src}-${idx}`}
                    ref={(el) => {
                      thumbRefs.current[idx] = el;
                    }}
                    type="button"
                    role="tab"
                    aria-selected={isCurrent}
                    aria-label={`View photo ${idx + 1} of ${count}`}
                    onClick={() => goTo(idx)}
                    className={cn(
                      "relative h-11 w-16 shrink-0 cursor-pointer overflow-hidden rounded-lg bg-slate-900 transition duration-200 sm:h-13 sm:w-20",
                      isCurrent
                        ? "scale-105 opacity-100 ring-2 ring-sun ring-offset-2 ring-offset-slate-950"
                        : "opacity-50 hover:opacity-90",
                    )}
                  >
                    <Image
                      src={photo.src}
                      alt=""
                      fill
                      sizes="80px"
                      unoptimized={isUnoptimized(photo.src)}
                      className="object-cover"
                    />
                  </button>
                );
              })}
            </div>
          )}
        </footer>
      </DialogPrimitive.Popup>
    </DialogPrimitive.Portal>
  );
}
