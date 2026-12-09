"use client";
import { useEffect, useState } from "react";
import { ArrowUp } from "lucide-react";
import { cn } from "@/lib/utils";

export function BackToTop() {
  const [show, setShow] = useState(false);
  useEffect(() => {
    const on = () => setShow(window.scrollY > 1200);
    on();
    window.addEventListener("scroll", on, { passive: true });
    return () => window.removeEventListener("scroll", on);
  }, []);
  return (
    <button type="button" aria-label="Back to top" onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })}
      className={cn("fixed bottom-[calc(4.25rem+env(safe-area-inset-bottom))] left-3 z-40 print:hidden grid size-9 place-items-center rounded-full bg-card/95 text-foreground shadow-lg ring-1 ring-border backdrop-blur-md transition duration-300 hover:-translate-y-0.5 hover:text-brand lg:bottom-6 lg:left-6 lg:size-11",
        show ? "translate-y-0 opacity-100" : "pointer-events-none translate-y-3 opacity-0")}
      tabIndex={show ? 0 : -1}>
      <ArrowUp className="size-4 lg:size-5" />
    </button>
  );
}
