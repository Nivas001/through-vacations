"use client";

import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import { ArrowUpRight, MessageCircle, Plane, RefreshCw } from "lucide-react";
import { whatsappLink } from "@/lib/site";
import { CallbackButton } from "@/components/contact/callback-dialog";
import { Magnet } from "@/components/fx/magnet";

const FLAP_ROUTES = [
  { code: "MLE", label: "Maldives Water Villas · 4 Nights" },
  { code: "HKT", label: "Phuket & Krabi · 5 Nights Direct" },
  { code: "SXR", label: "Kashmir & Gulmarg · Snow & Shikara" },
  { code: "IXZ", label: "Andaman & Havelock · Scuba & Beaches" },
  { code: "DPS", label: "Bali & Ubud · Private Pool Villas" },
  { code: "COK", label: "Munnar & Alleppey · Kerala Backwaters" },
];

const ALPHABET = "ABCDEFGHIJKLMNOPQRSTUVWXYZ";

/** Closing call to action, styled as a boarding pass with a live Split-Flap airport destination board and tear-off stub. */
export function BoardingPassCta() {
  const bars = Array.from({ length: 42 }, (_, i) => [1, 3, 2, 1, 4, 2, 1, 3][i % 8]);
  const [routeIdx, setRouteIdx] = useState(0);
  const [displayCode, setDisplayCode] = useState(FLAP_ROUTES[0].code);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const spinTo = useCallback((nextIdx: number) => {
    const wrapped = nextIdx % FLAP_ROUTES.length;
    const target = FLAP_ROUTES[wrapped].code;
    setRouteIdx(wrapped);

    if (timerRef.current) clearInterval(timerRef.current);

    if (typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      setDisplayCode(target);
      return;
    }

    let frame = 0;
    timerRef.current = setInterval(() => {
      frame += 1;
      const next = target
        .split("")
        .map((ch, idx) => (frame > 5 + idx * 3 ? ch : ALPHABET[Math.floor(Math.random() * ALPHABET.length)]))
        .join("");
      setDisplayCode(next);
      if (frame > 14 && timerRef.current) {
        clearInterval(timerRef.current);
        timerRef.current = null;
        setDisplayCode(target);
      }
    }, 36);
  }, []);

  useEffect(() => {
    const auto = setInterval(() => {
      setRouteIdx((curr) => {
        const next = (curr + 1) % FLAP_ROUTES.length;
        spinTo(next);
        return next;
      });
    }, 4800);
    return () => {
      clearInterval(auto);
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, [spinTo]);

  const activeRoute = FLAP_ROUTES[routeIdx];

  return (
    <section className="mx-auto mt-8 max-w-6xl px-3.5 sm:mt-16 sm:px-6 lg:mt-28" aria-labelledby="pass-title">
      <div className="relative">
        <div className="pointer-events-none absolute -inset-y-6 inset-x-0 -z-10 rounded-[3rem] bg-[radial-gradient(circle_at_30%_20%,rgb(255_210_63/.35),transparent_60%)] blur-2xl sm:-inset-6" />
        <div className="ticket grid grid-cols-1 overflow-hidden rounded-[1.45rem] bg-primary text-white shadow-[0_30px_60px_-30px_rgb(10_26_122/.7)] sm:rounded-[1.75rem] md:grid-cols-[1fr_auto]">
          <div className="grain relative p-4 sm:p-7 lg:p-10">
            <div className="flex items-center justify-between gap-3 text-[0.62rem] font-bold tracking-[0.22em] uppercase lg:text-xs lg:tracking-[0.25em]">
              <span>Through Vacations</span>
              <span className="text-sun">Boarding pass</span>
            </div>

            <div className="mt-4 flex items-center gap-3 sm:mt-6 sm:gap-4 lg:mt-8">
              <div>
                <p className="text-[0.65rem] text-white/60 lg:text-xs">From</p>
                <p className="font-display text-3xl leading-none font-extrabold sm:text-5xl lg:text-6xl">YOU</p>
              </div>
              <div className="relative flex-1 border-t-2 border-dashed border-white/40">
                <Plane className="absolute -top-2.5 left-1/2 size-5 -translate-x-1/2 rotate-45 text-sun lg:-top-3 lg:size-6" />
              </div>
              <div className="text-right">
                <p className="text-[0.65rem] text-white/60 lg:text-xs">Tap to spin</p>
                <button
                  type="button"
                  onClick={() => spinTo(routeIdx + 1)}
                  aria-label={`Destination code ${activeRoute.code}. Click to cycle destination.`}
                  className="mt-0.5 inline-flex items-center gap-1 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-sun lg:mt-1"
                >
                  {displayCode.split("").map((ch, i) => (
                    <span
                      key={i}
                      className="relative grid h-9 w-8 place-items-center rounded-lg border border-white/25 bg-ink/45 font-display text-2xl leading-none font-extrabold text-sun tabular-nums shadow-inner sm:h-12 sm:w-10 sm:text-3xl lg:h-14 lg:w-12 lg:text-4xl"
                    >
                      {ch}
                      <span aria-hidden className="pointer-events-none absolute inset-x-0 top-1/2 h-px bg-ink/60" />
                    </span>
                  ))}
                </button>
              </div>
            </div>

            <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2 text-[0.72rem] text-blue-100/90 lg:mt-3 lg:text-xs">
              <span className="font-semibold">{activeRoute.label}</span>
              <button
                type="button"
                onClick={() => spinTo(routeIdx + 1)}
                className="inline-flex items-center gap-1 font-bold text-sun underline-offset-4 hover:underline"
              >
                <RefreshCw className="size-3" /> Next stop
              </button>
            </div>

            <h2 id="pass-title" className="mt-3.5 max-w-xl text-2xl leading-[1.06] font-extrabold sm:mt-5 sm:text-4xl lg:mt-6 lg:text-5xl lg:leading-[1.05]">
              Tell us where you want to go.
            </h2>

            <dl className="mt-3.5 hidden grid-cols-3 gap-4 border-t border-white/20 pt-4 text-sm sm:grid sm:max-w-md lg:mt-6 lg:pt-5">
              <div>
                <dt className="text-[0.65rem] tracking-widest text-white/60 uppercase">Gate</dt>
                <dd className="font-bold">WhatsApp</dd>
              </div>
              <div>
                <dt className="text-[0.65rem] tracking-widest text-white/60 uppercase">Seat</dt>
                <dd className="font-bold">Window</dd>
              </div>
              <div>
                <dt className="text-[0.65rem] tracking-widest text-white/60 uppercase">Boarding</dt>
                <dd className="font-bold">Now</dd>
              </div>
            </dl>

            <div className="mt-4 flex flex-wrap items-center gap-2 sm:mt-6 sm:gap-3 lg:mt-8">
              <Magnet>
                <Link
                  href="/upcoming"
                  className="inline-flex h-10 items-center gap-1.5 rounded-full bg-sun px-4 text-xs font-extrabold text-sun-foreground transition hover:bg-white sm:h-11 sm:px-6 sm:text-sm lg:h-12 lg:gap-2 lg:px-7 lg:text-base lg:font-bold"
                >
                  Upcoming events <ArrowUpRight className="size-4 lg:size-5" />
                </Link>
              </Magnet>
              <Magnet>
                <a
                  href={whatsappLink(`Hi Through Vacations! I saw ${activeRoute.label} on your boarding pass and would love to plan a trip.`)}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex h-10 items-center gap-1.5 rounded-full border-2 border-white px-4 text-xs font-bold transition hover:bg-white hover:text-primary sm:h-11 sm:px-5 sm:text-sm lg:h-12 lg:gap-2 lg:px-6 lg:text-base"
                >
                  <MessageCircle className="size-4 lg:size-5" /> WhatsApp
                </a>
              </Magnet>
              <CallbackButton className="text-xs font-bold underline decoration-2 underline-offset-4 hover:text-sun lg:text-sm">
                Or ask for a call back
              </CallbackButton>
            </div>
          </div>

          <div className="ticket-divider hidden flex-row items-center justify-between gap-4 p-6 md:flex md:w-52 md:flex-col md:justify-center md:p-8">
            <div className="text-center">
              <p className="text-[0.65rem] font-bold tracking-widest uppercase opacity-70">Flight</p>
              <p className="font-display text-3xl font-extrabold">TV 001</p>
            </div>
            <div className="flex h-16 items-end gap-[2px] md:h-24" aria-hidden>
              {bars.slice(0, 30).map((w, i) => (
                <span key={i} className="h-full bg-sun-foreground" style={{ width: w }} />
              ))}
            </div>
            <p className="hidden text-center text-xs font-bold md:block">Keep this side for your trip</p>
          </div>
        </div>
      </div>
    </section>
  );
}
