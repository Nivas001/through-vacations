"use client";
import { useEffect } from "react";
import { useLiveSettings } from "@/lib/data/live";
import { siteDefaults } from "@/lib/site";
import { isSafeHttpUrl } from "@/lib/url-safety";

const digits = (s: string) => s.replace(/\D/g, "");

/**
 * Pages are rendered with the published contact details. When the travel desk saves a different phone,
 * WhatsApp number or email in Site settings, this rewrites those links in place (including ones that
 * appear later, e.g. in dialogs). Once the database is connected the server renders the saved details
 * directly and this has nothing to change. Links marked data-no-sync (office-specific numbers) are left alone.
 */
export function ContactSync() {
  const s = useLiveSettings();
  useEffect(() => {
    const wa = digits(s.whatsapp);
    const tel = `tel:${s.phone.replace(/\s/g, "")}`;
    const changed = wa !== siteDefaults.whatsapp || s.phone !== siteDefaults.phone || s.email !== siteDefaults.email || s.instagram !== siteDefaults.instagram;
    if (!changed) return;
    const defTel = `tel:${siteDefaults.phone.replace(/\s/g, "")}`;
    const fix = (root: ParentNode) => {
      root.querySelectorAll<HTMLAnchorElement>("a[href]:not([data-no-sync])").forEach((a) => {
        const h = a.getAttribute("href")!;
        if (h.startsWith(`https://wa.me/${siteDefaults.whatsapp}`)) a.setAttribute("href", h.replace(`https://wa.me/${siteDefaults.whatsapp}`, `https://wa.me/${wa}`));
        else if (h === defTel) a.setAttribute("href", tel);
        else if (h.startsWith(`mailto:${siteDefaults.email}`)) a.setAttribute("href", h.replace(`mailto:${siteDefaults.email}`, `mailto:${s.email}`));
        else if (h === siteDefaults.instagram && isSafeHttpUrl(s.instagram)) a.setAttribute("href", s.instagram);
      });
    };
    fix(document);
    const mo = new MutationObserver((records) => records.forEach((r) => r.addedNodes.forEach((n) => n instanceof Element && fix(n.parentNode ?? n))));
    mo.observe(document.body, { childList: true, subtree: true });
    return () => mo.disconnect();
  }, [s.whatsapp, s.phone, s.email, s.instagram]);
  return null;
}
