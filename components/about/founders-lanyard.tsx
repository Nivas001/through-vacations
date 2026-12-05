"use client";

import Image from "next/image";
import dynamic from "next/dynamic";
import { Component, useCallback, useState, useSyncExternalStore, type ReactNode } from "react";
import { useAboutReady } from "./about-page-reveal";

const Lanyard = dynamic(() => import("@/components/fx/lanyard"), { ssr: false });
const motionQuery = "(prefers-reduced-motion: reduce)";
const touchQuery = "(pointer: coarse)";

function subscribe(listener: () => void) {
  const queries = [motionQuery, touchQuery].map((query) => window.matchMedia(query));
  queries.forEach((query) => query.addEventListener("change", listener));
  return () => queries.forEach((query) => query.removeEventListener("change", listener));
}
const snapshot = () => `${window.matchMedia(motionQuery).matches}:${window.matchMedia(touchQuery).matches}`;
const serverSnapshot = () => "pending";

class SceneBoundary extends Component<{ children: ReactNode; fallback: ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() { return { failed: true }; }
  render() { return this.state.failed ? this.props.fallback : this.props.children; }
}

function StaticCard({ onReady }: { onReady: () => void }) {
  return (
    <div className="founders-lanyard-static">
      <span className="founders-lanyard-static-strap" aria-hidden="true" />
      <Image src="/media/about/founders-card.webp" alt="Vijay and Pagalavan on their Through Vacations founders card" width={1024} height={1440} preload onLoad={onReady} onError={onReady} />
    </div>
  );
}

export function FoundersLanyard() {
  const preferences = useSyncExternalStore(subscribe, snapshot, serverSnapshot);
  const [reducedMotion, touch] = preferences.split(":").map((value) => value === "true");
  const revealPage = useAboutReady();
  const [unavailable, setUnavailable] = useState(false);
  const onReady = useCallback(() => revealPage?.(), [revealPage]);
  const onUnavailable = useCallback(() => setUnavailable(true), []);
  const fallback = <StaticCard onReady={onReady} />;

  return (
    <figure className="founders-lanyard" aria-label="Vijay and Pagalavan, co-founders of Through Vacations">
      <div className="founders-lanyard-stage">
        {preferences === "pending" ? null : unavailable || reducedMotion ? fallback : (
          <SceneBoundary fallback={fallback}>
          <Lanyard
            frontImage="/media/about/founders-card.webp"
            backImage="/media/about/founders-card.webp"
            size={0.64}
            strapLength={0.25}
            strapColor="#161923"
            strapWidth={0.55}
            metal="silver"
            finish="matte"
            cornerRadius={0.3}
            damping={0.7}
            elasticity={0.25}
            breeze={0}
            intro={false}
            interactive={!touch}
            onReady={onReady}
            onUnavailable={onUnavailable}
          />
          </SceneBoundary>
        )}
      </div>
      <figcaption className="founders-lanyard-caption">
        <span>Vijay &amp; Pagalavan <span className="founders-lanyard-role">Your holiday planners</span></span>
        {!unavailable && !reducedMotion && !touch && <span className="founders-lanyard-hint">Drag to swing · Click or press Enter to flip</span>}
      </figcaption>
    </figure>
  );
}
