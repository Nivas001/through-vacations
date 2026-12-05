# About page: parked scroll story

The scroll-driven journey is intentionally not mounted on the About page. Keep the existing implementation for a future revision:

- `journey-scroll.tsx`: the eleven-stage story and scroll timing.
- `journey-3d.tsx`: the scene loaded by the story.
- `../fx/smooth-scroll.tsx`: the previous Lenis integration; also unmounted.

The live page uses native scrolling and `about-hero.tsx`. Do not restore the story by only hiding it with CSS: that leaves its scroll space and animation work active.

For a future revision, supply `JourneyScroll` with published package objects containing `slug`, `title`, `image`, and `durationLabel`. The previous order was Munnar & Alleppey, Andaman, Kashmir, Bali, Goa, and Maldives (slugs: `munnar-alleppey`, `andaman`, `kashmir`, `bali`, `goa`, `maldives`).

Before bringing it back, simplify the timing and verify normal page scrolling, sticky positioning, transitions between stages, mobile and touch behavior, reduced motion, and the fallback when WebGL is unavailable. Keep all page content reachable without waiting through the story.
