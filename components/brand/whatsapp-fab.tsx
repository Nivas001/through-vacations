import { MessageCircle } from "lucide-react";
import { whatsappLink } from "@/lib/site";

export function ContactFab() {
  return (
    <div className="fixed right-6 bottom-6 z-40 hidden lg:block print:hidden">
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
