"use client";

import Image from "@/components/ui/loading-image";
import { useRef, useState } from "react";
import { ChevronLeft, ChevronRight, Maximize2 } from "lucide-react";
import { Dialog, DialogContent, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { isSafeTestimonialPhoto } from "@/lib/url-safety";
import { cn } from "@/lib/utils";

const arrowClass = "grid size-10 shrink-0 place-items-center rounded-full border border-white/20 bg-slate-950/85 text-white shadow-sm hover:bg-slate-950 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary disabled:opacity-45 motion-safe:transition motion-safe:active:scale-95";

function Photo({ src, alt }: { src: string; alt: string }) {
  const [failedSrc, setFailedSrc] = useState<string>();
  if (failedSrc === src) return <span className="m-auto text-sm font-medium text-muted-foreground">Photo unavailable</span>;

  return (
    <Image src={src} alt={alt} fill unoptimized draggable={false} onError={() => setFailedSrc(src)} className="select-none object-scale-down" />
  );
}

export function TestimonialPhotos({ photos, caption, className }: { photos: string[]; caption: string; className?: string }) {
  const track = useRef<HTMLDivElement>(null);
  const swipeStart = useRef<{ x: number; y: number } | null>(null);
  const [selected, setSelected] = useState(0);
  const [open, setOpen] = useState(false);
  const images = photos.filter((src) => isSafeTestimonialPhoto(src));
  if (!images.length) return null;

  const index = Math.max(0, Math.min(selected, images.length - 1));
  const last = images.length - 1;

  function move(by: number) {
    const viewport = track.current;
    const next = Math.min(Math.max(index + by, 0), last);
    if (!viewport || next === index) return;
    if (open) setSelected(next);
    viewport.scrollTo({ left: next * viewport.clientWidth, behavior: open ? "instant" : "auto" });
  }

  return (
    <div className={cn("min-w-0", className)} role="group" aria-roledescription="carousel" aria-label={`Trip photos for ${caption}`}>
      <div className="relative">
        <div
          ref={track}
          tabIndex={last > 0 ? 0 : undefined}
          role="group"
          aria-label={last > 0 ? "Swipe or use the arrow keys to browse photos" : "Trip photo"}
          onTouchStart={(event) => {
            const point = event.touches[0];
            swipeStart.current = event.touches.length === 1 ? { x: point.clientX, y: point.clientY } : null;
          }}
          onTouchCancel={() => { swipeStart.current = null; }}
          onTouchEnd={(event) => {
            const start = swipeStart.current;
            const end = event.changedTouches[0];
            swipeStart.current = null;
            if (!start || !end) return;

            const x = end.clientX - start.x;
            const y = end.clientY - start.y;
            if (Math.abs(x) >= 35 && Math.abs(x) > Math.abs(y)) move(x > 0 ? -1 : 1);
          }}
          onScroll={(event) => {
            const viewport = event.currentTarget;
            setSelected(Math.round(viewport.scrollLeft / Math.max(viewport.clientWidth, 1)));
          }}
          onKeyDown={(event) => {
            if (event.key !== "ArrowLeft" && event.key !== "ArrowRight") return;
            event.preventDefault();
            move(event.key === "ArrowLeft" ? -1 : 1);
          }}
          className="no-scrollbar flex h-48 snap-x snap-mandatory touch-pan-y overflow-x-auto overscroll-x-contain bg-[radial-gradient(ellipse_at_center,var(--background),var(--muted))] focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-primary motion-safe:scroll-smooth sm:h-64"
        >
          {images.map((src, position) => (
            <div key={position} aria-hidden={index !== position} className="relative flex min-w-full shrink-0 snap-center px-8 py-2 sm:px-12">
              <div className={cn("relative mx-auto flex h-full w-full max-w-[25rem] motion-safe:transition-transform motion-safe:duration-300", position !== index && "motion-safe:scale-[.97]")}>
                <Photo src={src} alt={`${caption}, photo ${position + 1}`} />
              </div>
            </div>
          ))}
        </div>
        {last > 0 && (
          <>
            <button type="button" aria-label="Previous photo" onClick={() => move(-1)} disabled={index === 0} className={cn(arrowClass, "absolute top-1/2 left-2 -translate-y-1/2")}>
              <ChevronLeft aria-hidden="true" className="size-5" />
            </button>
            <button type="button" aria-label="Next photo" onClick={() => move(1)} disabled={index === last} className={cn(arrowClass, "absolute top-1/2 right-2 -translate-y-1/2")}>
              <ChevronRight aria-hidden="true" className="size-5" />
            </button>
          </>
        )}
      </div>
      <div className="flex flex-wrap items-center justify-between gap-x-2 border-t bg-card px-4 py-1.5 text-xs font-semibold text-muted-foreground">
        <span aria-live="polite">Photo {index + 1} of {images.length}</span>
        <Dialog open={open} onOpenChange={setOpen}>
          <DialogTrigger className="inline-flex min-h-9 items-center gap-1.5 rounded text-brand underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary">
            <Maximize2 aria-hidden="true" className="size-3.5" /> Full photo
          </DialogTrigger>
          <DialogContent
            className="max-h-[90dvh] max-w-[calc(100%-2rem)] sm:max-w-3xl"
            onKeyDown={(event) => {
              if (event.key !== "ArrowLeft" && event.key !== "ArrowRight") return;
              event.preventDefault();
              move(event.key === "ArrowLeft" ? -1 : 1);
            }}
          >
            <DialogTitle className="pr-10">{caption}</DialogTitle>
            <div className="relative flex h-[60dvh] max-h-[32rem] overflow-hidden rounded-lg bg-muted">
              <Photo key={index} src={images[index]} alt={`${caption}, photo ${index + 1}`} />
            </div>
            <div className="flex flex-wrap items-center justify-center gap-3" aria-label="Photo viewer controls">
              {last > 0 && <button type="button" aria-label="Previous full photo" onClick={() => move(-1)} disabled={index === 0} className={arrowClass}><ChevronLeft aria-hidden="true" className="size-5" /></button>}
              <p aria-live="polite" className="text-xs font-bold text-muted-foreground">Photo {index + 1} of {images.length}</p>
              {last > 0 && <button type="button" aria-label="Next full photo" onClick={() => move(1)} disabled={index === last} className={arrowClass}><ChevronRight aria-hidden="true" className="size-5" /></button>}
            </div>
          </DialogContent>
        </Dialog>
      </div>
    </div>
  );
}
