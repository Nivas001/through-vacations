"use client";

import Image from "next/image";
import Link from "next/link";
import { useCallback, useEffect, useRef, useState, type PointerEvent, type WheelEvent } from "react";
import { Dialog as DialogPrimitive } from "@base-ui/react/dialog";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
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
  "grid size-9 shrink-0 cursor-pointer place-items-center rounded-full border border-white/15 bg-white/10 text-white backdrop-blur-md transition duration-200 hover:bg-white/20 active:scale-95 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sun disabled:cursor-not-allowed disabled:opacity-35 sm:size-10";

const EASE_EDITORIAL = [0.22, 1, 0.36, 1] as const;

const slideVariants = {
  enter: (dir: number) => ({
    x: dir * 96,
    opacity: 0,
    scale: 0.96,
    filter: "blur(6px)",
  }),
  center: {
    x: 0,
    opacity: 1,
    scale: 1,
    filter: "blur(0px)",
  },
  exit: (dir: number) => ({
    x: dir * -96,
    opacity: 0,
    scale: 0.96,
    filter: "blur(6px)",
  }),
};

const reducedSlideVariants = {
  enter: { opacity: 0 },
  center: { opacity: 1 },
  exit: { opacity: 0 },
};

export function PhotoLightbox({
  photos,
  open,
  initialIndex = 0,
  title,
  subtitle,
  onOpenChange,
  unoptimized = false,
}: PhotoLightboxProps) {
  const [wasOpen, setWasOpen] = useState(open);
  const [session, setSession] = useState(0);

  if (open !== wasOpen) {
    setWasOpen(open);
    if (open) setSession((s) => s + 1);
  }

  if (photos.length === 0) return null;

  const safeInitial = Math.max(0, Math.min(initialIndex, photos.length - 1));

  return (
    <DialogPrimitive.Root open={open} onOpenChange={onOpenChange}>
      <PhotoLightboxStage
        key={session}
        open={open}
        photos={photos}
        initialIndex={safeInitial}
        title={title}
        subtitle={subtitle}
        onClose={() => onOpenChange(false)}
        unoptimized={unoptimized}
      />
    </DialogPrimitive.Root>
  );
}

function PhotoLightboxStage({
  open,
  photos,
  initialIndex,
  title,
  subtitle,
  onClose,
  unoptimized,
}: {
  open: boolean;
  photos: LightboxPhoto[];
  initialIndex: number;
  title?: string;
  subtitle?: string;
  onClose: () => void;
  unoptimized: boolean;
}) {
  const reducedMotion = Boolean(useReducedMotion());
  const [index, setIndex] = useState(initialIndex);
  const [direction, setDirection] = useState<1 | -1>(1);
  const [zoom, setZoom] = useState(1);
  const [pan, setPan] = useState({ x: 0, y: 0 });
  const [dragging, setDragging] = useState(false);
  const [swipeX, setSwipeX] = useState(0);
  const [swiping, setSwiping] = useState(false);
  const [gridMode, setGridMode] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [failedSrcs, setFailedSrcs] = useState<Record<string, true>>({});

  const thumbRefs = useRef<(HTMLButtonElement | null)[]>([]);
  const dragRef = useRef<{
    id: number;
    mode: "pan" | "swipe";
    startX: number;
    startY: number;
    originX: number;
    originY: number;
    locked: boolean;
  } | null>(null);

  const count = photos.length;
  const safeIndex = Math.max(0, Math.min(index, count - 1));
  const active = photos[safeIndex];
  const canUseFullscreen = typeof document !== "undefined" && Boolean(document.fullscreenEnabled);

  const resetView = useCallback(() => {
    setZoom(1);
    setPan({ x: 0, y: 0 });
    setSwipeX(0);
    setSwiping(false);
    setDragging(false);
  }, []);

  const goTo = useCallback(
    (next: number, explicitDir?: 1 | -1) => {
      if (count <= 0) return;
      const target = ((next % count) + count) % count;
      if (target === safeIndex && !explicitDir) return;
      const computedDir: 1 | -1 =
        explicitDir ??
        (safeIndex === count - 1 && target === 0
          ? 1
          : safeIndex === 0 && target === count - 1
            ? -1
            : target >= safeIndex
              ? 1
              : -1);
      setDirection(computedDir);
      setIndex(target);
      setZoom(1);
      setPan({ x: 0, y: 0 });
      setSwipeX(0);
      setSwiping(false);
      setDragging(false);
    },
    [count, safeIndex],
  );

  const zoomIn = useCallback(() => {
    setZoom((z) => ZOOM_STEPS.find((step) => step > z + 0.05) ?? 3);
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

  // Keep native fullscreen icon in sync and exit fullscreen cleanly when closed or unmounted.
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

  useEffect(() => {
    if (!open && typeof document !== "undefined" && document.fullscreenElement) {
      void document.exitFullscreen().catch(() => {});
    }
  }, [open]);

  // Auto-center active thumbnail in the bottom filmstrip.
  useEffect(() => {
    if (!open || gridMode) return;
    thumbRefs.current[safeIndex]?.scrollIntoView({
      behavior: reducedMotion ? "auto" : "smooth",
      block: "nearest",
      inline: "center",
    });
  }, [safeIndex, gridMode, open, reducedMotion]);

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
    if (e.pointerType === "mouse" && e.button !== 0) return;
    if (zoom > 1) {
      e.currentTarget.setPointerCapture(e.pointerId);
      setDragging(true);
      dragRef.current = {
        id: e.pointerId,
        mode: "pan",
        startX: e.clientX,
        startY: e.clientY,
        originX: pan.x,
        originY: pan.y,
        locked: true,
      };
    } else if (count > 1 && !gridMode) {
      dragRef.current = {
        id: e.pointerId,
        mode: "swipe",
        startX: e.clientX,
        startY: e.clientY,
        originX: 0,
        originY: 0,
        locked: false,
      };
    }
  }

  function handlePointerMove(e: PointerEvent<HTMLDivElement>) {
    const drag = dragRef.current;
    if (!drag || drag.id !== e.pointerId) return;
    const dx = e.clientX - drag.startX;
    const dy = e.clientY - drag.startY;

    if (drag.mode === "pan") {
      const maxOffset = (zoom - 1) * 320;
      setPan({
        x: Math.max(-maxOffset, Math.min(maxOffset, drag.originX + dx)),
        y: Math.max(-maxOffset, Math.min(maxOffset, drag.originY + dy)),
      });
      return;
    }

    if (!drag.locked) {
      if (Math.abs(dx) > 8 && Math.abs(dx) > Math.abs(dy)) {
        drag.locked = true;
        if (!e.currentTarget.hasPointerCapture(e.pointerId)) {
          e.currentTarget.setPointerCapture(e.pointerId);
        }
        setSwiping(true);
      } else if (Math.abs(dy) > 14 && Math.abs(dy) > Math.abs(dx)) {
        dragRef.current = null;
        return;
      }
    }

    if (drag.locked) {
      setSwipeX(Math.max(-220, Math.min(220, dx * 0.85)));
    }
  }

  function handlePointerUp(e: PointerEvent<HTMLDivElement>) {
    const drag = dragRef.current;
    if (!drag || drag.id !== e.pointerId) return;
    if (e.currentTarget.hasPointerCapture(e.pointerId)) {
      e.currentTarget.releasePointerCapture(e.pointerId);
    }
    const dx = e.clientX - drag.startX;
    dragRef.current = null;

    if (drag.mode === "pan") {
      setDragging(false);
      return;
    }

    setSwiping(false);
    if (drag.locked && Math.abs(dx) >= 52) {
      const stepDir: 1 | -1 = dx < 0 ? 1 : -1;
      goTo(safeIndex + stepDir, stepDir);
    } else {
      setSwipeX(0);
    }
  }

  const headerTitle = title || active.caption || "Photo viewer";
  const isUnoptimized = (src: string) => unoptimized || !src.startsWith("/");

  const preloadSrcs =
    open && count > 1
      ? dedupePhotoUrls([
          photos[(safeIndex + 1) % count]?.src,
          photos[(safeIndex - 1 + count) % count]?.src,
        ]).filter((src) => src !== active.src)
      : [];

  const swipeProgress = Math.min(1, Math.abs(swipeX) / 220);

  return (
    <DialogPrimitive.Portal>
      <DialogPrimitive.Backdrop className="fixed inset-0 z-[95] bg-slate-950/92 backdrop-blur-xl duration-250 ease-out data-open:animate-in data-open:fade-in-0 data-closed:animate-out data-closed:fade-out-0" />
      <DialogPrimitive.Popup
        data-lenis-prevent
        onKeyDown={(e) => {
          if (e.key === "ArrowLeft" && !gridMode && count > 1) {
            e.preventDefault();
            goTo(safeIndex - 1, -1);
          } else if (e.key === "ArrowRight" && !gridMode && count > 1) {
            e.preventDefault();
            goTo(safeIndex + 1, 1);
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
        className="fixed inset-0 z-[100] flex h-dvh w-screen flex-col overflow-hidden text-white outline-none select-none duration-250 ease-[cubic-bezier(0.22,1,0.36,1)] data-open:animate-in data-open:fade-in-0 data-open:zoom-in-95 data-closed:animate-out data-closed:fade-out-0 data-closed:zoom-out-95"
      >
        {/* Ambient Color-Matched Theater Glow */}
        <div aria-hidden="true" className="pointer-events-none absolute inset-0 -z-10 overflow-hidden bg-slate-950">
          <AnimatePresence initial={false}>
            {!failedSrcs[active.src] && (
              <motion.div
                key={`ambient-${active.src}`}
                initial={{ opacity: 0 }}
                animate={{ opacity: 0.28 }}
                exit={{ opacity: 0 }}
                transition={{ duration: reducedMotion ? 0.12 : 0.55, ease: "easeOut" }}
                className="absolute inset-0"
              >
                <Image
                  src={active.src}
                  alt=""
                  fill
                  sizes="160px"
                  quality={40}
                  unoptimized={isUnoptimized(active.src)}
                  className="scale-125 object-cover blur-3xl saturate-150"
                />
              </motion.div>
            )}
          </AnimatePresence>
          <div className="absolute inset-0 bg-[radial-gradient(circle_at_center,rgba(2,6,23,0.35)_12%,rgba(2,6,23,0.9)_88%)]" />
        </div>

        {/* Silent Adjacent-Photo Preloader */}
        {preloadSrcs.map((src) => (
          <div
            key={`preload-${src}`}
            aria-hidden="true"
            className="pointer-events-none invisible fixed top-0 left-0 size-1 overflow-hidden opacity-0"
          >
            <Image
              src={src}
              alt=""
              fill
              sizes="100vw"
              quality={92}
              unoptimized={isUnoptimized(src)}
            />
          </div>
        ))}

        {/* Top Control Bar */}
        <motion.header
          initial={reducedMotion ? false : { y: -14, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          transition={{ duration: 0.26, ease: EASE_EDITORIAL }}
          className="relative z-20 flex shrink-0 items-center justify-between gap-3 border-b border-white/10 bg-slate-950/65 px-3 py-2.5 backdrop-blur-xl sm:px-5 sm:py-3"
        >
          <div className="flex min-w-0 items-center gap-2.5 sm:gap-3">
            <span
              aria-live="polite"
              className="inline-flex shrink-0 items-center gap-1 rounded-full border border-white/15 bg-white/10 px-2.5 py-1 font-mono text-[0.68rem] font-bold tracking-wider text-white/95 tabular-nums sm:text-xs"
            >
              <AnimatePresence mode="wait" initial={false}>
                <motion.span
                  key={safeIndex}
                  initial={reducedMotion ? false : { y: direction * 6, opacity: 0 }}
                  animate={{ y: 0, opacity: 1 }}
                  exit={reducedMotion ? { opacity: 0 } : { y: direction * -6, opacity: 0 }}
                  transition={{ duration: 0.16, ease: EASE_EDITORIAL }}
                  className="inline-block min-w-[1ch] text-center"
                >
                  {safeIndex + 1}
                </motion.span>
              </AnimatePresence>
              <span className="text-white/50">/</span>
              <span>{count}</span>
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
              <div className="hidden items-center gap-1 rounded-full border border-white/15 bg-white/8 p-0.5 backdrop-blur-md sm:flex">
                <button
                  type="button"
                  onClick={zoomOut}
                  disabled={zoom <= 1}
                  aria-label="Zoom out"
                  title="Zoom out (-)"
                  className="grid size-8 cursor-pointer place-items-center rounded-full text-white transition hover:bg-white/15 active:scale-95 disabled:cursor-not-allowed disabled:opacity-35"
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
                  className="grid size-8 cursor-pointer place-items-center rounded-full text-white transition hover:bg-white/15 active:scale-95 disabled:cursor-not-allowed disabled:opacity-35"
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
        </motion.header>

        {/* Main Content: Animated Cinema ↔ All-Photos Contact-Sheet Switch */}
        <div className="relative flex min-h-0 flex-1 overflow-hidden">
          <AnimatePresence mode="wait" initial={false}>
            {gridMode ? (
              <motion.div
                key="grid"
                data-lenis-prevent
                initial={reducedMotion ? { opacity: 0 } : { opacity: 0, scale: 0.97 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={reducedMotion ? { opacity: 0 } : { opacity: 0, scale: 0.97 }}
                transition={{ duration: 0.2, ease: EASE_EDITORIAL }}
                className="h-full w-full overflow-y-auto px-4 py-6 sm:px-8 sm:py-8"
              >
                <div className="mx-auto grid max-w-6xl grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4 lg:grid-cols-4">
                  {photos.map((photo, idx) => {
                    const isCurrent = idx === safeIndex;
                    return (
                      <motion.button
                        key={`${photo.src}-${idx}`}
                        type="button"
                        initial={reducedMotion ? false : { opacity: 0, y: 12 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{
                          duration: 0.24,
                          delay: reducedMotion ? 0 : Math.min(idx * 0.025, 0.24),
                          ease: EASE_EDITORIAL,
                        }}
                        whileHover={reducedMotion ? undefined : { y: -3, scale: 1.015 }}
                        whileTap={reducedMotion ? undefined : { scale: 0.98 }}
                        onClick={() => {
                          goTo(idx);
                          setGridMode(false);
                        }}
                        aria-label={`Open photo ${idx + 1} of ${count} fullscreen`}
                        className={cn(
                          "group relative aspect-[16/10] cursor-pointer overflow-hidden rounded-2xl border bg-slate-900 text-left shadow-lg transition-colors duration-200",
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
                      </motion.button>
                    );
                  })}
                </div>
              </motion.div>
            ) : (
              <motion.div
                key="cinema"
                initial={reducedMotion ? { opacity: 0 } : { opacity: 0, scale: 0.985 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={reducedMotion ? { opacity: 0 } : { opacity: 0, scale: 0.985 }}
                transition={{ duration: 0.2, ease: EASE_EDITORIAL }}
                className="relative flex h-full w-full items-center justify-center overflow-hidden px-2 py-3 sm:px-16 sm:py-4"
                onWheel={handleWheel}
                onClick={(e) => {
                  if (e.target === e.currentTarget && zoom <= 1 && !swiping) onClose();
                }}
              >
                {/* Directional Animated Photo Stage */}
                <div className="relative h-full w-full max-w-[1600px]">
                  <AnimatePresence initial={false} custom={direction} mode="popLayout">
                    <motion.div
                      key={`${safeIndex}-${active.src}`}
                      custom={direction}
                      variants={reducedMotion ? reducedSlideVariants : slideVariants}
                      initial="enter"
                      animate="center"
                      exit="exit"
                      transition={
                        reducedMotion
                          ? { duration: 0.14 }
                          : {
                              x: { type: "spring", stiffness: 360, damping: 34, mass: 0.85 },
                              opacity: { duration: 0.22, ease: "easeOut" },
                              scale: { duration: 0.28, ease: EASE_EDITORIAL },
                              filter: { duration: 0.22, ease: "easeOut" },
                            }
                      }
                      className="absolute inset-0 flex items-center justify-center"
                    >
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
                          "relative h-full w-full touch-none",
                          zoom > 1
                            ? "cursor-grab active:cursor-grabbing"
                            : count > 1
                              ? "cursor-grab active:cursor-grabbing"
                              : "cursor-zoom-in",
                        )}
                        style={{
                          transform:
                            zoom > 1
                              ? `translate3d(${pan.x}px, ${pan.y}px, 0) scale(${zoom})`
                              : `translate3d(${swipeX}px, 0, 0) scale(${1 - swipeProgress * 0.04})`,
                          opacity: zoom > 1 ? 1 : 1 - swipeProgress * 0.25,
                          transition:
                            dragging || swiping
                              ? "none"
                              : "transform 220ms cubic-bezier(0.22, 1, 0.36, 1), opacity 180ms ease",
                        }}
                      >
                        {failedSrcs[active.src] ? (
                          <div className="flex h-full w-full items-center justify-center text-sm font-medium text-white/70">
                            Photo unavailable
                          </div>
                        ) : (
                          <Image
                            src={active.src}
                            alt={active.alt || `${headerTitle} photo ${safeIndex + 1}`}
                            fill
                            priority
                            sizes="100vw"
                            quality={92}
                            unoptimized={isUnoptimized(active.src)}
                            draggable={false}
                            onError={() => setFailedSrcs((prev) => ({ ...prev, [active.src]: true }))}
                            className="pointer-events-none object-contain drop-shadow-[0_24px_60px_rgba(0,0,0,0.65)] select-none"
                          />
                        )}
                      </div>
                    </motion.div>
                  </AnimatePresence>
                </div>

                {/* Side Prev / Next Navigation Buttons */}
                {count > 1 && (
                  <>
                    <motion.button
                      type="button"
                      whileHover={reducedMotion ? undefined : { scale: 1.08 }}
                      whileTap={reducedMotion ? undefined : { scale: 0.92 }}
                      transition={{ type: "spring", stiffness: 450, damping: 28 }}
                      onClick={() => goTo(safeIndex - 1, -1)}
                      aria-label="Previous photo"
                      className="absolute top-1/2 left-2.5 z-20 grid size-10 -translate-y-1/2 cursor-pointer place-items-center rounded-full border border-white/20 bg-slate-950/75 text-white shadow-lg backdrop-blur-md transition-colors hover:bg-slate-900 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sun sm:left-4 sm:size-12"
                    >
                      <ChevronLeft className="size-5 sm:size-6" />
                    </motion.button>
                    <motion.button
                      type="button"
                      whileHover={reducedMotion ? undefined : { scale: 1.08 }}
                      whileTap={reducedMotion ? undefined : { scale: 0.92 }}
                      transition={{ type: "spring", stiffness: 450, damping: 28 }}
                      onClick={() => goTo(safeIndex + 1, 1)}
                      aria-label="Next photo"
                      className="absolute top-1/2 right-2.5 z-20 grid size-10 -translate-y-1/2 cursor-pointer place-items-center rounded-full border border-white/20 bg-slate-950/75 text-white shadow-lg backdrop-blur-md transition-colors hover:bg-slate-900 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sun sm:right-4 sm:size-12"
                    >
                      <ChevronRight className="size-5 sm:size-6" />
                    </motion.button>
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
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        {/* Bottom Caption & Filmstrip Dock */}
        <motion.footer
          initial={reducedMotion ? false : { y: 16, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          transition={{ duration: 0.28, ease: EASE_EDITORIAL }}
          className="relative z-20 shrink-0 border-t border-white/10 bg-slate-950/70 px-3 py-2.5 backdrop-blur-xl sm:px-5 sm:py-3"
        >
          {(active.caption || active.subcaption || active.href) && !gridMode && (
            <div className="mx-auto mb-2.5 flex max-w-5xl flex-wrap items-center justify-between gap-2">
              <div className="min-w-0 flex-1 overflow-hidden">
                <AnimatePresence mode="wait" initial={false}>
                  <motion.div
                    key={`caption-${safeIndex}`}
                    initial={reducedMotion ? false : { y: 5, opacity: 0 }}
                    animate={{ y: 0, opacity: 1 }}
                    exit={reducedMotion ? { opacity: 0 } : { y: -5, opacity: 0 }}
                    transition={{ duration: 0.16, ease: EASE_EDITORIAL }}
                  >
                    {active.caption && (
                      <p className="truncate text-xs font-bold text-white sm:text-sm">{active.caption}</p>
                    )}
                    {active.subcaption && (
                      <p className="truncate text-[0.7rem] text-white/65 sm:text-xs">{active.subcaption}</p>
                    )}
                  </motion.div>
                </AnimatePresence>
              </div>
              {active.href && (
                <Link
                  href={active.href}
                  onClick={onClose}
                  className="inline-flex h-8 shrink-0 items-center gap-1.5 rounded-full bg-sun px-3.5 text-xs font-extrabold text-sun-foreground transition hover:bg-sun/90 active:scale-95"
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
              className="no-scrollbar mx-auto flex max-w-5xl items-center justify-start gap-2 overflow-x-auto px-1 py-1 sm:justify-center"
              role="tablist"
              aria-label="Select photo"
            >
              {photos.map((photo, idx) => {
                const isCurrent = idx === safeIndex;
                return (
                  <motion.button
                    key={`${photo.src}-${idx}`}
                    ref={(el) => {
                      thumbRefs.current[idx] = el;
                    }}
                    type="button"
                    role="tab"
                    aria-selected={isCurrent}
                    aria-label={`View photo ${idx + 1} of ${count}`}
                    whileHover={reducedMotion ? undefined : { y: -2 }}
                    whileTap={reducedMotion ? undefined : { scale: 0.94 }}
                    onClick={() => goTo(idx)}
                    className={cn(
                      "relative h-11 w-16 shrink-0 cursor-pointer overflow-hidden rounded-lg bg-slate-900 transition-opacity duration-200 sm:h-13 sm:w-20",
                      isCurrent ? "opacity-100" : "opacity-50 hover:opacity-90",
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
                    {isCurrent && (
                      <motion.span
                        layoutId="lightbox-filmstrip-active"
                        transition={
                          reducedMotion
                            ? { duration: 0.1 }
                            : { type: "spring", stiffness: 460, damping: 34 }
                        }
                        className="pointer-events-none absolute inset-0 rounded-lg ring-2 ring-sun ring-inset shadow-[0_0_18px_rgba(255,209,88,0.5)]"
                      />
                    )}
                  </motion.button>
                );
              })}
            </div>
          )}
        </motion.footer>
      </DialogPrimitive.Popup>
    </DialogPrimitive.Portal>
  );
}
