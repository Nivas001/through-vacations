"use client";
import { useEffect } from "react";
import { usePathname } from "next/navigation";

/**
 * Site-wide scroll reveals. Section headings, cards (.card-lift), illustrations and anything marked
 * [data-sr] animate in the first time they scroll on screen. Content is fully visible without
 * JavaScript; only elements still below the fold are hidden, so nothing flashes on load.
 * State lives in data attributes React does not own (data-srw waiting, data-sra animating,
 * data-srin shown), so marking server-rendered HTML never upsets hydration.
 * Opt a subtree out with [data-sr-skip].
 */
const TARGETS = "main h2, main [data-sr], main .card-lift, main .ill, footer [data-sr]";

export function ScrollFX() {
  const pathname = usePathname();
  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    document.documentElement.classList.add("sr-on");
    const seen = new WeakSet<Element>();

    const show = (el: HTMLElement, delay = 0) => {
      el.style.setProperty("--sr-delay", `${delay}ms`);
      el.setAttribute("data-sra", "");
      el.setAttribute("data-srin", "");
      el.removeAttribute("data-srw");
      window.setTimeout(() => el.removeAttribute("data-sra"), 1600 + delay);
    };

    const io = new IntersectionObserver(
      (entries) => {
        for (const e of entries) {
          if (!e.isIntersecting) continue;
          const el = e.target as HTMLElement;
          io.unobserve(el);
          // Siblings that arrive together cascade instead of landing at once.
          const i = el.parentElement ? [...el.parentElement.children].filter((c) => c.hasAttribute("data-srw")).indexOf(el) : 0;
          show(el, Math.min(Math.max(i, 0), 6) * 80);
        }
      },
      { threshold: 0.12, rootMargin: "0px 0px -6% 0px" },
    );

    const scan = () => {
      document.querySelectorAll<HTMLElement>(TARGETS).forEach((el) => {
        if (seen.has(el) || el.closest("[data-sr-skip]")) return;
        seen.add(el);
        if (el.getBoundingClientRect().top < window.innerHeight * 0.92) {
          // Already on screen when we arrive: text shows as it is, illustrations still draw themselves.
          if (el.classList.contains("ill")) window.setTimeout(() => show(el), 80);
          else el.setAttribute("data-srin", "");
        } else {
          el.setAttribute("data-srw", "");
          io.observe(el);
        }
      });
    };
    scan();
    let rafId = 0;
    const scheduleScan = () => {
      if (rafId) return;
      rafId = window.requestAnimationFrame(() => {
        rafId = 0;
        scan();
      });
    };
    const mo = new MutationObserver(scheduleScan);
    mo.observe(document.body, { childList: true, subtree: true });
    return () => {
      if (rafId) window.cancelAnimationFrame(rafId);
      io.disconnect();
      mo.disconnect();
    };
  }, [pathname]);
  return null;
}
