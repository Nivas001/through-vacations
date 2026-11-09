"use client";
import { useEffect, useRef } from "react";

const FLIGHT_SECONDS = 24;

/** Waves tile twice across a 200%-wide strip, so sliding it by half loops seamlessly. */
const waveTile = (h: number) => {
  let d = `M0 ${h}`;
  for (let x = 0; x < 1200; x += 100) d += ` q25 ${x % 200 ? 7 : -7} 50 0 t50 0`;
  return `${d} V40 H0 Z`;
};

const stars = Array.from({ length: 30 }, (_, i) => ({
  left: `${(i * 37 + 11) % 100}%`,
  top: `${(i * 23 + 4) % 34}%`,
  size: 1.5 + ((i * 7) % 3) * 0.75,
  delay: `${-((i * 13) % 50) / 10}s`,
}));

/** Puffs drawn in one gradient and one group opacity, so overlapping circles read as a single cloud. */
function Cloud({ tone, width, className, style }: { tone: "lit" | "deep" | "glow"; width: number; className?: string; style?: React.CSSProperties }) {
  return (
    <svg viewBox="0 0 320 120" width={width} className={className} style={style}>
      <g fill={`url(#hero-cloud-${tone})`}>
        <circle cx="74" cy="82" r="30" />
        <circle cx="122" cy="58" r="44" />
        <circle cx="182" cy="46" r="40" />
        <circle cx="232" cy="72" r="34" />
        <circle cx="270" cy="88" r="22" />
        <circle cx="42" cy="96" r="16" />
        <rect x="26" y="84" width="268" height="28" rx="14" />
        <rect x="84" y="60" width="170" height="40" />
      </g>
    </svg>
  );
}

/** Coconut palm, leaning, with fronds that sway from the crown. */
function Palm({ className, flip }: { className?: string; flip?: boolean }) {
  const fronds = [
    { a: -178, s: 0.82 }, { a: -148, s: 1 }, { a: -112, s: 0.8 }, { a: -62, s: 0.82 }, { a: -28, s: 1 }, { a: 6, s: 0.92 }, { a: 42, s: 0.74 }, { a: 138, s: 0.72 },
  ];
  return (
    <svg viewBox="0 0 220 320" className={className} style={flip ? { scale: "-1 1" } : undefined}>
      <path d="M0 320 C 24 276 150 268 220 320 Z" fill="var(--hero-land)" />
      <path d="M74 296 C 86 226 92 142 124 78 L 134 84 C 110 146 108 228 104 294 Z" fill="var(--hero-land)" />
      <g className="palm-sway" style={{ transformOrigin: "128px 78px" }}>
        {fronds.map((f, i) => (
          <path key={i} fill="var(--hero-land)" transform={`translate(128 78) rotate(${f.a}) scale(${f.s})`} d="M0 0 C 26 -20 66 -22 100 14 C 86 10 84 14 74 8 C 68 12 62 6 52 6 C 44 8 40 4 30 4 C 20 6 10 2 0 0 Z" />
        ))}
        <circle cx="122" cy="84" r="5" fill="var(--hero-land)" />
        <circle cx="132" cy="88" r="5" fill="var(--hero-land)" />
      </g>
    </svg>
  );
}

/** A plane drawn nose-first toward +x, wearing the brand: white fuselage lit warm from the sunset below, sun-yellow tail. */
function AirlinerDefs() {
  const windows = Array.from({ length: 19 }, (_, i) => -44 + i * 6.2);
  return (
    <g id="hero-airliner">
      {/* far wing, behind the body */}
      <path d="M26 -12 L4 -12 L-30 -33 Q-34 -35 -38 -33 L-30 -24 L-16 -12 Z" fill="url(#hero-wing-far)" />
      {/* tail plane */}
      <path d="M-76 -6 L-108 -17 Q-114 -18 -114 -14 L-92 1 Z" fill="url(#hero-wing)" />
      {/* fuselage */}
      <path d="M-104 -5 C-94 -11 -80 -14 -60 -14 L66 -14 C84 -14 98 -9 108 1 C102 7 88 11 68 11 L-52 11 C-74 11 -94 6 -104 -5 Z" fill="url(#hero-body)" />
      {/* cheatline */}
      <path d="M-98 0 C-80 3 -62 3 -50 3 L102 3 C100 5 96 6 92 7 L-52 7 C-70 7 -86 5 -98 0 Z" fill="var(--primary)" />
      {windows.map((x) => <rect key={x} x={x} y="-7.5" width="3.1" height="4.1" rx="1.2" fill="#22305f" />)}
      {/* cockpit and door */}
      <path d="M84 -9.4 C89 -8 94 -5.6 98 -2.6 L88 -3 C86 -3 83 -4 82 -5 Z" fill="#1a2550" />
      <rect x="72" y="-10" width="5" height="11" rx="1.6" fill="none" stroke="#9aa6cc" strokeWidth=".6" />
      {/* tail fin */}
      <path d="M-50 -14 L-88 -47 Q-92 -51 -98 -51 L-112 -51 Q-108 -32 -94 -11 Z" fill="url(#hero-fin)" />
      <path d="M-74 -19 L-96 -41 L-103 -41 L-89 -18 Z" fill="#fff" fillOpacity=".55" />
      {/* near wing, engine and winglet */}
      <rect x="-14" y="12" width="34" height="13" rx="6.5" fill="url(#hero-engine)" />
      <ellipse cx="20" cy="18.5" rx="2.6" ry="6.2" fill="#e8ecfa" />
      <path d="M32 2 L-16 2 L-64 33 Q-70 36 -74 34 L-66 26 L-28 12 Z" fill="url(#hero-wing)" />
      <path d="M-66 34 Q-72 36 -76 34 L-86 18 L-81 18 Z" fill="var(--sun)" />
      {/* strobes */}
      <circle className="plane-strobe" cx="-84" cy="18" r="2.4" fill="#fff" />
      <circle className="plane-strobe plane-strobe-2" cx="-6" cy="-15" r="1.8" fill="#ff5a5a" />
    </g>
  );
}

/** The sky band the jet crosses. It keeps a fixed height, so the plane stays the same size however tall the hero stacks. */
function Flight({ id, viewBox, route, size, className }: { id: string; viewBox: string; route: string; size: [number, number]; className: string }) {
  const trail = [
    { len: 0.42, w: 9, o: 0.07 },
    { len: 0.27, w: 6, o: 0.14 },
    { len: 0.14, w: 4, o: 0.26 },
    { len: 0.06, w: 2.6, o: 0.5 },
  ];
  return (
    <svg viewBox={viewBox} preserveAspectRatio="xMidYMin slice" className={className}>
      <path id={id} d={route} fill="none" />
      {trail.map((t) => (
        <path key={t.len} className="hero-trail" d={route} pathLength={1} fill="none" stroke="#fff" strokeOpacity={t.o} strokeWidth={t.w} strokeLinecap="round" strokeDasharray={`${t.len} 3`}>
          <animate attributeName="stroke-dashoffset" from={t.len + 0.03} to={t.len + 0.03 - 1} dur={`${FLIGHT_SECONDS}s`} repeatCount="indefinite" />
        </path>
      ))}
      <g className="hero-plane">
        <g>
          <g>
            <use href="#hero-airliner" />
            <animateTransform attributeName="transform" type="scale" values={`${size[0]};${size[1]}`} dur={`${FLIGHT_SECONDS}s`} repeatCount="indefinite" />
          </g>
          <animateMotion dur={`${FLIGHT_SECONDS}s`} repeatCount="indefinite" rotate="auto">
            <mpath href={`#${id}`} />
          </animateMotion>
        </g>
      </g>
      <use href="#hero-airliner" className="hero-plane-still" transform="translate(620 66) rotate(-4) scale(.8)" />
    </svg>
  );
}

/** Dusk over the sea behind the hero: deep sky, setting sun, lit clouds, a jet climbing out with a contrail, palms and moving water. */
export function HeroSky() {
  const root = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = root.current;
    const host = el?.parentElement;
    if (!el || !host) return;

    // Nothing behind the glass should be repainting once the hero has scrolled away.
    const seen = new IntersectionObserver(([e]) => {
      el.classList.toggle("is-paused", !e.isIntersecting);
      el.querySelectorAll("svg").forEach((s) => (e.isIntersecting ? s.unpauseAnimations() : s.pauseAnimations()));
    });
    seen.observe(host);

    let frame = 0;
    const lean = (e: PointerEvent) => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        const box = host.getBoundingClientRect();
        el.style.setProperty("--px", ((e.clientX - box.left) / box.width - 0.5).toFixed(3));
        el.style.setProperty("--py", ((e.clientY - box.top) / box.height - 0.5).toFixed(3));
      });
    };
    const fine = window.matchMedia("(hover: hover) and (prefers-reduced-motion: no-preference)").matches;
    if (fine) host.addEventListener("pointermove", lean, { passive: true });
    return () => {
      seen.disconnect();
      cancelAnimationFrame(frame);
      host.removeEventListener("pointermove", lean);
    };
  }, []);

  return (
    <div ref={root} aria-hidden className="hero-scene pointer-events-none absolute inset-0 overflow-hidden">
      <svg width="0" height="0" className="absolute">
        <defs>
          <linearGradient id="hero-cloud-lit" gradientUnits="userSpaceOnUse" x1="0" y1="6" x2="0" y2="112">
            <stop offset="0" stopColor="#fff" />
            <stop offset=".55" stopColor="#f7f1ff" />
            <stop offset="1" stopColor="#ffb9a0" />
          </linearGradient>
          <linearGradient id="hero-cloud-deep" gradientUnits="userSpaceOnUse" x1="0" y1="6" x2="0" y2="112">
            <stop offset="0" style={{ stopColor: "color-mix(in oklab, var(--primary) 62%, #fff)" }} />
            <stop offset=".6" style={{ stopColor: "color-mix(in oklab, var(--primary) 78%, #120a4a)" }} />
            <stop offset="1" style={{ stopColor: "color-mix(in oklab, var(--primary) 38%, #ff5d73)" }} />
          </linearGradient>
          <linearGradient id="hero-cloud-glow" gradientUnits="userSpaceOnUse" x1="0" y1="6" x2="0" y2="112">
            <stop offset="0" stopColor="#ffe7b0" />
            <stop offset=".6" stopColor="#ff9a76" />
            <stop offset="1" stopColor="#d9507f" />
          </linearGradient>
          <linearGradient id="hero-body" gradientUnits="userSpaceOnUse" x1="0" y1="-14" x2="0" y2="11">
            <stop offset="0" stopColor="#fff" />
            <stop offset=".62" stopColor="#f2f4fd" />
            <stop offset="1" stopColor="#ffc9a8" />
          </linearGradient>
          <linearGradient id="hero-wing" gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="-30" y2="36">
            <stop offset="0" stopColor="#f4f6ff" />
            <stop offset="1" stopColor="#b9c3e6" />
          </linearGradient>
          <linearGradient id="hero-wing-far" gradientUnits="userSpaceOnUse" x1="0" y1="-12" x2="0" y2="-34">
            <stop offset="0" stopColor="#aab4dc" />
            <stop offset="1" stopColor="#d7ddf5" />
          </linearGradient>
          <linearGradient id="hero-fin" gradientUnits="userSpaceOnUse" x1="-50" y1="-12" x2="-110" y2="-50">
            <stop offset="0" style={{ stopColor: "var(--sun)" }} />
            <stop offset="1" style={{ stopColor: "color-mix(in oklab, var(--sun) 70%, #ff6a3d)" }} />
          </linearGradient>
          <linearGradient id="hero-engine" gradientUnits="userSpaceOnUse" x1="0" y1="12" x2="0" y2="25">
            <stop offset="0" stopColor="#3a4679" />
            <stop offset="1" stopColor="#141a3e" />
          </linearGradient>
          <AirlinerDefs />
        </defs>
      </svg>

      {/* colour moving through the sky */}
      <div className="hero-aurora hero-aurora-a" />
      <div className="hero-aurora hero-aurora-b" />
      {stars.map((s, i) => (
        <span key={i} className="hero-star" style={{ left: s.left, top: s.top, width: s.size, height: s.size, animationDelay: s.delay }} />
      ))}

      {/* sun on the horizon */}
      <div className="hero-sun plx-far">
        <div className="hero-rays" />
        <div className="hero-halo" />
        <div className="hero-disc" />
      </div>

      {/* high cloud behind the jet */}
      <Cloud tone="deep" width={420} className="cloud-drift hero-cloud-soft absolute left-0 top-[24%] opacity-60" style={{ ["--dur" as string]: "140s", animationDelay: "-30s" }} />
      <Cloud tone="deep" width={300} className="cloud-drift hero-cloud-soft absolute left-0 top-[46%] opacity-45" style={{ ["--dur" as string]: "170s", animationDelay: "-110s" }} />
      <Cloud tone="lit" width={170} className="cloud-drift absolute left-0 top-[calc(2%+88px)] opacity-90 max-sm:w-24" style={{ ["--dur" as string]: "95s", animationDelay: "-62s" }} />

      <Flight id="hero-route-wide" viewBox="0 0 1600 420" route="M -260 176 C 120 100, 420 46, 800 48 S 1320 30, 1900 -130" size={[0.62, 1.05]} className="absolute inset-x-0 top-[76px] hidden h-[420px] w-full overflow-visible sm:block lg:top-[88px]" />
      <Flight id="hero-route-phone" viewBox="0 0 420 200" route="M -150 92 C 30 66, 150 48, 240 44 S 420 22, 600 -60" size={[0.32, 0.5]} className="absolute inset-x-0 top-[76px] h-[200px] w-full overflow-visible sm:hidden" />

      {/* near cloud the jet slips behind */}
      <Cloud tone="lit" width={260} className="cloud-drift absolute left-0 top-[72px] opacity-95 max-sm:w-36" style={{ ["--dur" as string]: "120s", animationDelay: "-18s" }} />

      {/* birds crossing the sun */}
      <div className="hero-birds">
        {[[0, 0, 1], [26, -10, 0.8], [50, 6, 0.7], [-22, -14, 0.65]].map(([x, y, s], i) => (
          <svg key={i} viewBox="0 0 30 14" width={26 * s} className="hero-bird absolute" style={{ left: x, top: y, animationDelay: `${-i * 0.27}s` }}>
            <path d="M1 8 Q8 0 15 7 Q22 0 29 8" fill="none" stroke="var(--hero-land)" strokeWidth="2.4" strokeLinecap="round" />
          </svg>
        ))}
      </div>

      {/* banked cloud lit from below, on the horizon */}
      <Cloud tone="glow" width={310} className="cloud-drift hero-bank opacity-95" style={{ ["--dur" as string]: "210s", animationDelay: "-70s" }} />
      <Cloud tone="glow" width={190} className="cloud-drift hero-bank hero-bank-2 opacity-80" style={{ ["--dur" as string]: "160s", animationDelay: "-125s" }} />

      {/* the sea */}
      <div className="hero-hills plx-mid">
        <svg viewBox="0 0 1600 80" preserveAspectRatio="none" className="size-full">
          <path fill="var(--hero-hill)" d="M0 80 V52 C 60 34 120 30 190 46 S 300 60 360 72 L 420 80 Z M1120 80 C 1190 62 1250 40 1320 42 S 1450 8 1520 28 S 1590 44 1600 40 V80 Z" />
        </svg>
      </div>
      <div className="hero-sea">
        <div className="hero-glitter">
          {Array.from({ length: 9 }, (_, i) => (
            <span key={i} style={{ width: `${90 - i * 6}%`, animationDelay: `${-i * 0.37}s` }} />
          ))}
        </div>
        {[
          { h: 20, cls: "hero-wave-a", dur: "26s" },
          { h: 22, cls: "hero-wave-b", dur: "17s" },
          { h: 24, cls: "hero-wave-c", dur: "11s" },
        ].map((w) => (
          <svg key={w.cls} viewBox="0 0 1200 40" preserveAspectRatio="none" className={`wave-slide hero-wave ${w.cls}`} style={{ ["--dur" as string]: w.dur }}>
            <path d={waveTile(w.h)} />
          </svg>
        ))}
      </div>

      <Palm className="hero-palm hero-palm-l plx-near" />
      <Palm className="hero-palm hero-palm-r plx-near" flip />
    </div>
  );
}
