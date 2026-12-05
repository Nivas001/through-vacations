"use client";

import Link from "next/link";
import { Compass, MapPin, Pause, Plane, Play, Stamp } from "lucide-react";
import { useState } from "react";

const marks = [Compass, Plane, Stamp, MapPin];

export function Marquee({ items }: { items: { name: string; slug: string }[] }) {
  const [paused, setPaused] = useState(false);
  if (!items.length) return null;

  return (
    <section aria-label="Tour destinations" className="destination-loop flex items-center gap-3 border-y bg-card px-4 py-4 sm:px-8">
      <div className="min-w-0 flex-1 overflow-hidden [mask-image:linear-gradient(to_right,transparent,black_4%,black_96%,transparent)]">
        <div className="destination-track flex w-max" data-paused={paused}>
          {[false, true].map((duplicate) => (
            <ul key={String(duplicate)} aria-hidden={duplicate} className="flex shrink-0 items-center">
              {items.map((item, i) => {
                const Mark = marks[i % marks.length];
                return (
                  <li key={item.slug} className="pr-8">
                    <Link
                      href={`/packages/${item.slug}`}
                      prefetch={false}
                      tabIndex={duplicate ? -1 : undefined}
                      className="flex min-h-11 items-center gap-2.5 rounded-lg px-2 font-display text-xl font-extrabold whitespace-nowrap hover:text-brand hover:underline focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-brand sm:text-2xl"
                    >
                      <Mark aria-hidden className="size-6 text-brand" strokeWidth={1.6} />{item.name}
                    </Link>
                  </li>
                );
              })}
            </ul>
          ))}
        </div>
      </div>
      <button type="button" onClick={() => setPaused(!paused)} aria-label={paused ? "Play destination marquee" : "Pause destination marquee"} className="grid size-11 shrink-0 place-items-center rounded-full border text-brand motion-reduce:hidden">
        {paused ? <Play className="size-4" /> : <Pause className="size-4" />}
      </button>
    </section>
  );
}
