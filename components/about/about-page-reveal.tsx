"use client";

import { createContext, useCallback, useContext, useState, type ReactNode } from "react";

const AboutReadyContext = createContext<(() => void) | null>(null);

export function useAboutReady() {
  return useContext(AboutReadyContext);
}

/** Keep the scene measurable while holding the page's first visible frame. */
export function AboutPageReveal({ children }: { children: ReactNode }) {
  const [ready, setReady] = useState(false);
  const onReady = useCallback(() => setReady(true), []);

  return (
    <AboutReadyContext.Provider value={onReady}>
      <div className={`about-page-reveal${ready ? " is-ready" : ""}`} aria-busy={!ready}>
        {!ready && <div className="about-page-preparing" role="status"><span aria-hidden="true" />Loading About Through Vacations…</div>}
        <div className="about-page-body" inert={!ready}>{children}</div>
      </div>
    </AboutReadyContext.Provider>
  );
}
