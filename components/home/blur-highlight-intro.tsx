"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { BedDouble, CarFront, Check, Plane } from "lucide-react";
import "./blur-highlight-intro.css";

function JourneyMap() {
  return (
    <div className="bh-visual" role="img" aria-label="Illustrated route map from Puducherry, with flights, stays and transfers thoughtfully planned">
      <div className="bh-visual-orbit bh-visual-orbit-one" aria-hidden="true" />
      <div className="bh-visual-orbit bh-visual-orbit-two" aria-hidden="true" />
      <div className="bh-visual-topline" aria-hidden="true"><span>Through Vacations / travel desk</span><span>TV-001</span></div>

      <div className="bh-map-sheet" aria-hidden="true">
        <svg viewBox="0 0 450 520" preserveAspectRatio="none">
          <rect width="450" height="520" fill="#f7f3e7" />
          <path d="M0 0h150v520H0z" fill="#eff3df" />
          <path d="M150 0h150v520H150z" fill="#e1eddc" />
          <path d="M300 0h150v520H300z" fill="#f5f1dc" />
          <path d="M255 0c-35 52-55 103-49 160 7 71 75 89 72 152-4 78-83 129-73 208h245V0z" fill="#a9d5d8" />
          <path d="M0 330c51-40 91-49 135-30 43 19 77 8 118-24 26-21 68-23 97-10-46 32-67 58-63 111 4 55-30 102-54 143H0z" fill="#b9d3a7" />
          <path d="M0 412c50-27 92-28 139 6 35 26 76 21 115 3-31 45-40 70-48 99H0z" fill="#96b78e" />
          <g fill="none" stroke="#fff" strokeOpacity=".48" strokeWidth="2">
            <path d="M336 1c-27 48-44 82-36 130 10 59 54 86 54 135s-49 71-43 130c3 39 26 74 44 124" />
            <path d="M370 1c-27 48-44 82-36 130 10 59 54 86 54 135s-49 71-43 130c3 39 26 74 44 124" />
            <path d="M404 1c-27 48-44 82-36 130 10 59 54 86 54 135s-49 71-43 130c3 39 26 74 44 124" />
          </g>
          <path d="M150 0v520M300 0v520" fill="none" stroke="#23345d" strokeOpacity=".13" strokeWidth="3" />
          <path d="M63 410C130 326 158 374 210 285s118-110 174-185" fill="none" stroke="#fff" strokeLinecap="round" strokeWidth="13" />
          <path className="bh-map-route" d="M63 410C130 326 158 374 210 285s118-110 174-185" pathLength="1" fill="none" stroke="#1747cf" strokeLinecap="round" strokeWidth="5" />
          <circle cx="63" cy="410" r="15" fill="#ffd23f" stroke="#fff" strokeWidth="5" />
          <circle cx="384" cy="100" r="12" fill="#1747cf" stroke="#fff" strokeWidth="5" />
          <text x="28" y="45" fill="#344a79" fontSize="15" fontWeight="800" letterSpacing="3">THE JOURNEY FILE</text>
          <text x="28" y="461" fill="#102865" fontSize="16" fontWeight="800" letterSpacing="1.5">PUDUCHERRY</text>
          <text x="310" y="70" fill="#102865" fontSize="14" fontWeight="800" letterSpacing="1.5">OUT THERE</text>
        </svg>
      </div>

      <div className="bh-details-card" aria-hidden="true">
        <div className="bh-details-heading"><span>The little details</span><span className="bh-details-star">✳</span></div>
        <div className="bh-details-row"><Plane size={17} /><span>Flights & routes</span><Check size={16} /></div>
        <div className="bh-details-row"><BedDouble size={17} /><span>The right stay</span><Check size={16} /></div>
        <div className="bh-details-row"><CarFront size={17} /><span>Getting there</span><Check size={16} /></div>
      </div>
      <div className="bh-visual-bottomline" aria-hidden="true">Made for the journey ahead <span>↗</span></div>
    </div>
  );
}

/** The homepage's editorial promise, revealed once it enters the viewport. */
export function BlurHighlightIntro({ preview = false }: { preview?: boolean }) {
  const sectionRef = useRef<HTMLElement>(null);
  const [visible, setVisible] = useState(false);
  const Heading = preview ? "h1" : "h2";

  useEffect(() => {
    const section = sectionRef.current;
    if (!section || typeof IntersectionObserver === "undefined") {
      setVisible(true);
      return;
    }

    const observer = new IntersectionObserver(([entry]) => {
      if (entry?.isIntersecting) {
        setVisible(true);
        observer.disconnect();
      }
    }, { threshold: 0.25, rootMargin: "0px 0px -10% 0px" });
    observer.observe(section);
    return () => observer.disconnect();
  }, []);

  return (
    <section ref={sectionRef} className="bh-scene" data-visible={visible} aria-labelledby="bh-title">
      <div className="bh-copy">
        <div className="bh-kicker"><span className="bh-kicker-dot" /> A note from our travel desk</div>
        <Heading id="bh-title" className="bh-statement">
          <span className="bh-reveal bh-reveal-1">The best part of a trip </span>
          <span className="bh-reveal bh-reveal-2">is being there. </span>
          <span className="bh-reveal bh-reveal-3">We take care of </span>
          <span className="bh-reveal bh-reveal-4 bh-highlight bh-highlight-1">the little details</span>
          <span className="bh-reveal bh-reveal-5"> so you can hold on to </span>
          <span className="bh-reveal bh-reveal-6 bh-highlight bh-highlight-2">what matters.</span>
        </Heading>
        <p className="bh-description">Flights, stays, transfers and the in-between, arranged by real people in Puducherry.</p>
        <Link href="/plan" className="bh-cta">Tell us where you want to go <span aria-hidden="true">↗</span></Link>
      </div>
      <JourneyMap />
    </section>
  );
}
