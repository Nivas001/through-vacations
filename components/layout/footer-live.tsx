"use client";
import { AtSign, Mail, MessageCircle, Phone } from "lucide-react";
import DynamicText from "@/components/kokonutui/dynamic-text";
import { useContactLinks, useLiveBranches } from "@/lib/data/live";

/** Hello in the languages our travellers greet us in: Tamil, French (Pondicherry), Hindi, English. */
const greetings = [
  { text: "Vanakkam", lang: "ta-Latn" },
  { text: "Bonjour", lang: "fr" },
  { text: "Namaste", lang: "hi-Latn" },
  { text: "Hello", lang: "en" },
];

export function FooterGreeting() {
  return (
    <p className="h-6 text-sm font-semibold tracking-wide text-sun">
      <DynamicText mode="morph" words={greetings} interval={2600} loop className="text-sm font-semibold text-sun" />
    </p>
  );
}

/** Round contact buttons, using the details saved in Site settings. */
export function FooterContact() {
  const { settings: s, tel, mail, whatsapp } = useContactLinks();
  const items = [
    { href: whatsapp(), label: "WhatsApp a planner", icon: MessageCircle, external: true, tone: "bg-[#25d366] text-[#04220f] shadow-[0_8px_20px_-8px_#25d366]" },
    { href: tel, label: `Call ${s.phone}`, icon: Phone },
    { href: mail, label: `Email ${s.email}`, icon: Mail },
    { href: s.instagram, label: "Instagram", icon: AtSign, external: true },
  ];
  return (
    <ul className="mt-5 flex items-center gap-2">
      {items.map(({ href, label, icon: Icon, external, tone }) => (
        <li key={label}>
          <a data-no-sync href={href} aria-label={label} title={label} {...(external && { target: "_blank", rel: "noopener noreferrer" })}
            className={`grid size-10 place-items-center rounded-full transition duration-300 ease-[cubic-bezier(.3,1.4,.5,1)] hover:-translate-y-0.5 hover:scale-105 active:scale-95 ${tone ?? "ft-tile text-white"}`}>
            <Icon className="size-[1.05rem]" />
          </a>
        </li>
      ))}
      <li className="ml-1 min-w-0 text-xs leading-tight text-white/55"><span className="block text-white/80">{s.phone}</span><span className="block truncate">{s.email}</span></li>
    </ul>
  );
}

export function FooterOffices() {
  const branches = useLiveBranches();
  return (
    <span>
      Offices in {branches.map((b, i) => <span key={b.id}>{i > 0 && (i === branches.length - 1 ? " and " : ", ")}{b.name}</span>)}. Prices and availability are confirmed in your quote.
    </span>
  );
}
