"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { ArrowLeft, ArrowRight, Clock, Footprints, Pause, Play, RotateCcw } from "lucide-react";
import { motion, useMotionValue, useReducedMotion } from "motion/react";
import { Button } from "@/components/ui/button";
import type { ImmersiveRoute } from "@/lib/data/immersive-itineraries";
import { cn } from "@/lib/utils";
import { createTimedRoute, formatStopTime, formatTravelTime, travelMinutes, type TimedDay } from "./route-data";
import { RouteMap } from "./route-map";

export default function RoutePlayer({ route }: { route: ImmersiveRoute }) {
  const days = useMemo(() => createTimedRoute(route), [route]);
  if (!days?.length) {
    return <p className="px-6 pb-6 text-sm text-muted-foreground">This route preview is temporarily unavailable. You can see the full schedule on the package page.</p>;
  }

  return <Playback route={route} days={days} />;
}

function Playback({ route, days }: { route: ImmersiveRoute; days: TimedDay[] }) {
  const frames = useMemo(() => days.flatMap((day) => day.stops.map((stop, index) => ({ day, stop, index }))), [days]);
  const starts = useMemo(() => days.map((day) => frames.findIndex((frame) => frame.day === day)), [days, frames]);
  const [frameIndex, setFrameIndex] = useState(0);
  const [ready, setReady] = useState(false);
  const [playing, setPlaying] = useState(true);
  const [finished, setFinished] = useState(false);
  const timeline = useRef<HTMLOListElement>(null);
  const reduceMotion = useReducedMotion();
  const progress = useMotionValue(0);
  const { day, stop, index } = frames[frameIndex];
  const last = frameIndex === frames.length - 1;
  const isPlaying = ready && playing && !reduceMotion;

  useEffect(() => {
    const list = timeline.current;
    const active = list?.querySelector('[aria-current="step"]');
    if (!list || !active) return;
    const bounds = list.getBoundingClientRect();
    const item = active.getBoundingClientRect();
    if (item.bottom > bounds.bottom) list.scrollTop += item.bottom - bounds.bottom + 8;
    if (item.top < bounds.top) list.scrollTop -= bounds.top - item.top + 8;
  }, [frameIndex]);

  useEffect(() => {
    if (!isPlaying) return;

    const duration = stop.leg ? 2900 + Math.min(4700, Math.sqrt(stop.leg.seconds) * 55) : 1250;
    const started = performance.now() - progress.get() * duration;
    let frameRequest: number;
    const update = (now: number) => {
      const fraction = Math.min(1, (now - started) / duration);
      progress.set(fraction);
      if (fraction < 1) {
        frameRequest = requestAnimationFrame(update);
      } else if (last) {
        setPlaying(false);
        setFinished(true);
      } else {
        progress.set(0);
        setFrameIndex((index) => index + 1);
      }
    };
    frameRequest = requestAnimationFrame(update);
    return () => cancelAnimationFrame(frameRequest);
  }, [frameIndex, isPlaying, last, progress, stop.leg]);

  function seek(index: number) {
    setPlaying(false);
    setFinished(false);
    progress.set(1);
    setFrameIndex(index);
  }

  function togglePlayback() {
    if (finished || (last && progress.get() === 1)) {
      progress.set(0);
      setFrameIndex(0);
      setFinished(false);
    }
    setPlaying(!playing);
  }

  const first = starts[days.indexOf(day)];

  return (
    <div className="px-3 pb-3 sm:px-6 sm:pb-5">
      <div className="grid min-w-0 overflow-hidden rounded-2xl border bg-card md:grid-cols-[minmax(0,1fr)_310px]">
        <div className="relative min-w-0">
          <RouteMap day={day} stop={stop} progress={progress} vehicle={route.vehicle} onReady={setReady} />
          {!reduceMotion && (
            <div aria-hidden="true" className="absolute inset-x-0 bottom-0 z-10 h-1 bg-primary/15">
              <motion.div className="h-full origin-left bg-primary" style={{ scaleX: progress }} />
            </div>
          )}
        </div>

        <section aria-labelledby="immersive-day-title" className="flex min-w-0 flex-col border-t md:max-h-[min(52dvh,470px)] md:border-t-0 md:border-l">
          <div className="border-b px-4 py-3">
            <p className="text-xs font-semibold text-brand">Day {day.day} · Suggested schedule</p>
            <h3 id="immersive-day-title" className="mt-1 font-display text-lg font-extrabold leading-snug">{day.title}</h3>
          </div>
          <ol ref={timeline} className="immersive-stop-list space-y-1 overflow-y-auto px-2 py-2.5" role="list" aria-label={`Stops on day ${day.day}`}>
            {day.stops.map((point, stopIndex) => {
              const active = stopIndex === index;
              return (
                <li key={`${point.id}-${stopIndex}`} className="relative min-w-0">
                  <button
                    type="button"
                    aria-current={active ? "step" : undefined}
                    onClick={() => seek(first + stopIndex)}
                    className={cn(
                      "flex min-h-12 w-full items-start gap-2.5 rounded-xl px-2 py-2 text-left focus-visible:outline-2 focus-visible:outline-ring",
                      active ? "bg-secondary text-secondary-foreground" : "hover:bg-background",
                    )}
                  >
                    <span aria-hidden="true" className={cn("grid size-6 shrink-0 place-items-center rounded-full border text-xs font-bold", active ? "border-primary bg-primary text-primary-foreground" : "bg-card text-brand")}>
                      {stopIndex + 1}
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block text-sm font-semibold leading-snug">{point.label}</span>
                      {point.leg && (
                        <span className="mt-0.5 flex items-center gap-1 text-xs text-muted-foreground">
                          {point.leg.walking ? <Footprints aria-hidden="true" className="size-3" /> : <Clock aria-hidden="true" className="size-3" />}
                          ~{formatTravelTime(travelMinutes(point.leg))} {point.leg.walking ? "walk" : "ride"}
                        </span>
                      )}
                    </span>
                    <span className="shrink-0 pt-0.5 text-xs font-semibold tabular-nums text-muted-foreground">{formatStopTime(point.arrival)}</span>
                  </button>
                </li>
              );
            })}
          </ol>
        </section>
      </div>

      <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap gap-1.5" role="group" aria-label="Jump to a day">
          {days.map(({ day: number }, dayIndex) => (
            <Button
              key={number}
              variant="outline"
              aria-current={day.day === number ? "step" : undefined}
              onClick={() => seek(starts[dayIndex])}
              className={cn("h-10 rounded-lg px-2.5 text-xs font-semibold sm:text-sm", day.day === number && "border-primary/60 bg-secondary text-secondary-foreground")}
            >
              Day {number}
            </Button>
          ))}
        </div>

        <div className="flex flex-wrap gap-1.5" role="group" aria-label="Route playback">
          <Button variant="outline" size="icon" className="size-10" aria-label="Previous stop" disabled={frameIndex === 0} onClick={() => seek(frameIndex - 1)}><ArrowLeft aria-hidden="true" /></Button>
          {!reduceMotion && (
            <Button className="h-10 min-w-20 rounded-lg" disabled={!ready} onClick={togglePlayback}>
              {finished ? <RotateCcw aria-hidden="true" /> : isPlaying ? <Pause aria-hidden="true" /> : <Play aria-hidden="true" />}
              {finished ? "Replay" : isPlaying ? "Pause" : "Play"}
            </Button>
          )}
          <Button variant="outline" size="icon" className="size-10" aria-label="Next stop" disabled={last} onClick={() => seek(frameIndex + 1)}><ArrowRight aria-hidden="true" /></Button>
        </div>
      </div>
      <p className="mt-2 text-xs leading-relaxed text-muted-foreground">
        Illustrative pickup points and visit lengths. Travel times are estimates and can vary with traffic.
      </p>
    </div>
  );
}
