import { MessageCircle, Phone } from "lucide-react";
import { tel, whatsappLink } from "@/lib/site";

export function ContactFab() {
  return (
    <div className="fixed right-3 bottom-[calc(4.25rem+env(safe-area-inset-bottom))] z-40 print:hidden lg:right-6 lg:bottom-6 max-lg:[body:has([data-hide-fab])_&]:hidden max-lg:[body:has([data-floating-banner])_&]:hidden">
      {/* Mobile: single compact horizontal pill so it stays clear of cards and bottom nav */}
      <div className="flex items-center gap-1 rounded-full border border-border/80 bg-card/95 p-1 shadow-lg backdrop-blur-md lg:hidden">
        <a
          href={tel()}
          aria-label="Call Through Vacations"
          className="grid size-8 place-items-center rounded-full bg-secondary text-brand transition hover:scale-105"
        >
          <Phone className="size-3.5" />
        </a>
        <a
          href={whatsappLink()}
          target="_blank"
          rel="noreferrer"
          aria-label="Chat on WhatsApp"
          className="grid size-8 place-items-center rounded-full bg-[#25D366] text-white transition hover:scale-105"
        >
          <MessageCircle className="size-3.5" />
        </a>
      </div>

      {/* Desktop: classic floating WhatsApp button */}
      <a
        href={whatsappLink()}
        target="_blank"
        rel="noreferrer"
        aria-label="Chat on WhatsApp"
        className="hidden size-12 place-items-center rounded-full bg-[#25D366] text-white shadow-lg transition hover:scale-105 lg:grid"
      >
        <MessageCircle className="size-6" />
      </a>
    </div>
  );
}
