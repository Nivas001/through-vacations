"use client";
import { FormSkeleton } from "@/components/ui/loading-skeletons";

import { useRouter, useSearchParams } from "next/navigation";
import { useState } from "react";
import { Plus, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import { defaultFaqs } from "@/lib/mock/faqs";
import { siteDefaults } from "@/lib/site";
import { postTravel } from "@/lib/travel/client";
import type { CmsKey, GalleryPhoto } from "@/lib/travel/types";
import type { Announcement, FaqItem, Offer, SiteSettings, TravelPackage } from "@/lib/types";
import { Land, RiseTitle, Segmented } from "./corbel/primitives";
import { FloatingBannerCms } from "./floating-banner-cms";
import { ThemeControlDesk } from "./theme-control-desk";
import { useTravelFeed } from "./use-travel-feed";

type SubTab = "banner" | "theme" | "settings" | "announcement" | "offers" | "faqs" | "gallery";
const SUB_TABS: SubTab[] = ["banner", "theme", "settings", "announcement", "offers", "faqs", "gallery"];

export function SiteCmsDesk({ packages }: { packages: TravelPackage[] }) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const rawSub = searchParams.get("sub");
  const sub: SubTab = rawSub && SUB_TABS.includes(rawSub as SubTab) ? (rawSub as SubTab) : "banner";
  const setSub = (next: SubTab) => {
    router.replace(`/admin/website/cms?sub=${next}`, { scroll: false });
  };
  const tabs: { id: SubTab; label: string }[] = [
    { id: "banner", label: "Floating Banner" },
    { id: "theme", label: "Website Theme" },
    { id: "settings", label: "Contact & Settings" },
    { id: "announcement", label: "Top Ticker" },
    { id: "offers", label: "Seasonal Offers" },
    { id: "faqs", label: "FAQs" },
    { id: "gallery", label: "Gallery Photos" },
  ];

  return (
    <section className="space-y-6">
      <RiseTitle
        title="Site CMS & Settings"
        subtitle="Manage floating banners, contact details, top announcement ticker, seasonal offers, FAQs, and gallery."
      />

      <Land delay={0.05}>
        <Segmented
          layoutId="cb-cms-subtab"
          value={sub}
          onChange={setSub}
          items={tabs}
        />
      </Land>

      {sub === "banner" && <FloatingBannerCms packages={packages} />}
      {sub === "theme" && <ThemeControlDesk embedded />}
      {sub === "settings" && <SettingsCms />}
      {sub === "announcement" && <AnnouncementCms />}
      {sub === "offers" && <OffersCms packages={packages} />}
      {sub === "faqs" && <FaqsCms />}
      {sub === "gallery" && <GalleryCms />}
    </section>
  );
}

async function saveCms(key: CmsKey, data: unknown, label: string) {
  await postTravel("cms", { key, data });
  toast.success(`${label} saved to Cloudflare D1`);
}

function SettingsCms() {
  const { data, error, refresh } = useTravelFeed<{ key: string; data: SiteSettings | null }>("cms?key=settings");
  const [draft, setDraft] = useState<SiteSettings | null>(null);
  const [saving, setSaving] = useState(false);
  const v = draft ?? data?.data ?? siteDefaults;

  async function onSave(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    try { await saveCms("settings", v, "Site settings"); }
    catch { toast.error("Failed to save settings."); }
    finally { setSaving(false); }
  }

  if (!data) return error ? <CmsLoadError error={error} retry={refresh} /> : <FormSkeleton label="Loading website settings…" />;

  return (
    <form onSubmit={onSave} className="max-w-2xl space-y-4 rounded-2xl border bg-card p-6">
      <h3 className="font-display text-2xl font-extrabold">Global Contact &amp; Site Settings</h3>
      <div className="grid gap-4 sm:grid-cols-2">
        <label className="space-y-1"><span className="text-xs font-bold">Phone display</span><Input value={v.phone} onChange={(e) => setDraft({ ...v, phone: e.target.value })} /></label>
        <label className="space-y-1"><span className="text-xs font-bold">WhatsApp digits (e.g. 918015950987)</span><Input value={v.whatsapp} onChange={(e) => setDraft({ ...v, whatsapp: e.target.value })} /></label>
        <label className="space-y-1"><span className="text-xs font-bold">Primary Email</span><Input value={v.email} onChange={(e) => setDraft({ ...v, email: e.target.value })} /></label>
        <label className="space-y-1"><span className="text-xs font-bold">Location</span><Input value={v.location} onChange={(e) => setDraft({ ...v, location: e.target.value })} /></label>
        <label className="space-y-1 sm:col-span-2"><span className="text-xs font-bold">Instagram URL</span><Input value={v.instagram} onChange={(e) => setDraft({ ...v, instagram: e.target.value })} /></label>
        <label className="space-y-1 sm:col-span-2"><span className="text-xs font-bold">Tagline / Intro</span><Textarea rows={2} value={v.intro} onChange={(e) => setDraft({ ...v, intro: e.target.value })} /></label>
      </div>
      <Button type="submit" disabled={saving}>{saving ? "Saving…" : "Save settings to D1"}</Button>
    </form>
  );
}

const DEFAULT_ANN: Announcement = {
  enabled: true,
  notices: [{ id: "n-default", active: true, date: "", title: "Upcoming stranger & group trips — seats open", detail: "Block seats online", cta: "View events", href: "/upcoming" }],
};

function AnnouncementCms() {
  const { data, error, refresh } = useTravelFeed<{ key: string; data: Announcement | null }>("cms?key=announcement");
  const [draft, setDraft] = useState<Announcement | null>(null);
  const [saving, setSaving] = useState(false);
  const v = draft ?? data?.data ?? DEFAULT_ANN;

  async function onSave(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    try { await saveCms("announcement", v, "Top ticker"); }
    catch { toast.error("Failed to save ticker."); }
    finally { setSaving(false); }
  }

  if (!data) return error ? <CmsLoadError error={error} retry={refresh} /> : <FormSkeleton label="Loading website settings…" />;

  return (
    <form onSubmit={onSave} className="max-w-3xl space-y-4 rounded-2xl border bg-card p-6">
      <div className="flex items-center justify-between">
        <h3 className="font-display text-2xl font-extrabold">Top Announcement Ticker</h3>
        <label className="flex items-center gap-2 text-sm font-bold">Enabled <Switch checked={v.enabled} onCheckedChange={(x) => setDraft({ ...v, enabled: x })} /></label>
      </div>
      <p className="text-xs text-muted-foreground">Note: When upcoming stranger trips are published, the ticker automatically prioritizes live departures; these notices show as fallback or promotions.</p>
      <div className="space-y-3">
        {v.notices.map((n, i) => (
          <div key={n.id} className="grid gap-2 rounded-xl border bg-background p-3 sm:grid-cols-2">
            <Input placeholder="Title" value={n.title} onChange={(e) => setDraft({ ...v, notices: v.notices.map((x, idx) => idx === i ? { ...x, title: e.target.value } : x) })} />
            <Input placeholder="Detail badge (e.g. 6 seats left)" value={n.detail} onChange={(e) => setDraft({ ...v, notices: v.notices.map((x, idx) => idx === i ? { ...x, detail: e.target.value } : x) })} />
            <Input placeholder="CTA text (e.g. Explore)" value={n.cta} onChange={(e) => setDraft({ ...v, notices: v.notices.map((x, idx) => idx === i ? { ...x, cta: e.target.value } : x) })} />
            <Input placeholder="Link (/upcoming, /domestic…)" value={n.href} onChange={(e) => setDraft({ ...v, notices: v.notices.map((x, idx) => idx === i ? { ...x, href: e.target.value } : x) })} />
            <div className="flex items-center justify-between sm:col-span-2">
              <label className="flex items-center gap-2 text-xs font-bold"><Switch checked={n.active} onCheckedChange={(x) => setDraft({ ...v, notices: v.notices.map((row, idx) => idx === i ? { ...row, active: x } : row) })} /> Active</label>
              <button type="button" onClick={() => setDraft({ ...v, notices: v.notices.filter((_, idx) => idx !== i) })} className="text-xs font-bold text-destructive hover:underline">Remove</button>
            </div>
          </div>
        ))}
      </div>
      <div className="flex flex-wrap gap-2">
        <Button type="button" variant="outline" onClick={() => setDraft({ ...v, notices: [...v.notices, { id: `n-${Date.now()}`, active: true, date: "", title: "", detail: "", cta: "View", href: "/upcoming" }] })}>
          <Plus className="size-4" /> Add notice
        </Button>
        <Button type="submit" disabled={saving}>{saving ? "Saving…" : "Save ticker to D1"}</Button>
      </div>
    </form>
  );
}

function OffersCms({ packages }: { packages: TravelPackage[] }) {
  const { data, error, refresh } = useTravelFeed<{ key: string; data: Offer[] | null }>("cms?key=offers");
  const [draft, setDraft] = useState<Offer[] | null>(null);
  const [saving, setSaving] = useState(false);
  const list = draft ?? data?.data ?? [];

  async function onSave(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    try { await saveCms("offers", list, "Seasonal offers"); }
    catch { toast.error("Failed to save offers."); }
    finally { setSaving(false); }
  }

  if (!data) return error ? <CmsLoadError error={error} retry={refresh} /> : <FormSkeleton label="Loading website settings…" />;

  return (
    <form onSubmit={onSave} className="space-y-4 rounded-2xl border bg-card p-6">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 className="font-display text-2xl font-extrabold">Seasonal Offers ({list.length})</h3>
        <Button type="button" variant="outline" onClick={() => setDraft([...list, { id: `off-${Date.now()}`, title: "", packageSlug: packages[0]?.slug ?? "kashmir", price: null, was: null, badge: "Limited offer", description: "", validUntil: null, active: true }])}>
          <Plus className="size-4" /> Add offer
        </Button>
      </div>
      <div className="grid gap-3 md:grid-cols-2">
        {list.map((o, i) => (
          <div key={o.id} className="grid gap-2 rounded-xl border bg-background p-4">
            <Input placeholder="Offer title" value={o.title} onChange={(e) => setDraft(list.map((x, idx) => idx === i ? { ...x, title: e.target.value } : x))} />
            <select value={o.packageSlug} onChange={(e) => setDraft(list.map((x, idx) => idx === i ? { ...x, packageSlug: e.target.value } : x))} className="h-9 rounded-lg border bg-background px-2.5 text-sm">
              {packages.map((p) => <option key={p.slug} value={p.slug}>{p.title}</option>)}
            </select>
            <div className="grid grid-cols-2 gap-2">
              <Input inputMode="numeric" placeholder="Offer price (₹)" value={o.price ?? ""} onChange={(e) => setDraft(list.map((x, idx) => idx === i ? { ...x, price: e.target.value ? Number(e.target.value) || null : null } : x))} />
              <Input placeholder="Badge text" value={o.badge} onChange={(e) => setDraft(list.map((x, idx) => idx === i ? { ...x, badge: e.target.value } : x))} />
            </div>
            <Textarea rows={2} placeholder="Short description" value={o.description} onChange={(e) => setDraft(list.map((x, idx) => idx === i ? { ...x, description: e.target.value } : x))} />
            <div className="flex items-center justify-between pt-1">
              <label className="flex items-center gap-2 text-xs font-bold"><Switch checked={o.active} onCheckedChange={(x) => setDraft(list.map((row, idx) => idx === i ? { ...row, active: x } : row))} /> Active</label>
              <button type="button" onClick={() => setDraft(list.filter((_, idx) => idx !== i))} className="text-xs font-bold text-destructive hover:underline">Delete</button>
            </div>
          </div>
        ))}
      </div>
      <Button type="submit" disabled={saving}>{saving ? "Saving…" : "Save offers to D1"}</Button>
    </form>
  );
}

function FaqsCms() {
  const { data, error, refresh } = useTravelFeed<{ key: string; data: FaqItem[] | null }>("cms?key=faqs");
  const [draft, setDraft] = useState<FaqItem[] | null>(null);
  const [saving, setSaving] = useState(false);
  const list = draft ?? data?.data ?? defaultFaqs;

  async function onSave(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    try { await saveCms("faqs", list, "FAQs"); }
    catch { toast.error("Failed to save FAQs."); }
    finally { setSaving(false); }
  }

  if (!data) return error ? <CmsLoadError error={error} retry={refresh} /> : <FormSkeleton label="Loading website settings…" />;

  return (
    <form onSubmit={onSave} className="space-y-4 rounded-2xl border bg-card p-6">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 className="font-display text-2xl font-extrabold">FAQs ({list.length})</h3>
        <Button type="button" variant="outline" onClick={() => setDraft([{ id: `faq-${Date.now()}`, topic: "Booking", q: "", a: "", published: true }, ...list])}>
          <Plus className="size-4" /> Add FAQ
        </Button>
      </div>
      <div className="space-y-3">
        {list.map((f, i) => (
          <div key={f.id} className="grid gap-2 rounded-xl border bg-background p-4">
            <div className="grid gap-2 sm:grid-cols-[160px_1fr]">
              <Input placeholder="Topic" value={f.topic} onChange={(e) => setDraft(list.map((x, idx) => idx === i ? { ...x, topic: e.target.value } : x))} />
              <Input placeholder="Question" value={f.q} onChange={(e) => setDraft(list.map((x, idx) => idx === i ? { ...x, q: e.target.value } : x))} />
            </div>
            <Textarea rows={2} placeholder="Answer" value={f.a} onChange={(e) => setDraft(list.map((x, idx) => idx === i ? { ...x, a: e.target.value } : x))} />
            <div className="flex items-center justify-between">
              <label className="flex items-center gap-2 text-xs font-bold"><Switch checked={f.published} onCheckedChange={(x) => setDraft(list.map((row, idx) => idx === i ? { ...row, published: x } : row))} /> Published</label>
              <button type="button" onClick={() => setDraft(list.filter((_, idx) => idx !== i))} className="text-xs font-bold text-destructive hover:underline">Remove</button>
            </div>
          </div>
        ))}
      </div>
      <Button type="submit" disabled={saving}>{saving ? "Saving…" : "Save FAQs to D1"}</Button>
    </form>
  );
}

function GalleryCms() {
  const { data, error, refresh } = useTravelFeed<{ key: string; data: GalleryPhoto[] | null }>("cms?key=gallery");
  const [draft, setDraft] = useState<GalleryPhoto[] | null>(null);
  const [saving, setSaving] = useState(false);
  const list = draft ?? data?.data ?? [];

  async function onSave(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    try { await saveCms("gallery", list, "Gallery photos"); }
    catch { toast.error("Failed to save gallery."); }
    finally { setSaving(false); }
  }

  if (!data) return error ? <CmsLoadError error={error} retry={refresh} /> : <FormSkeleton label="Loading website settings…" />;

  return (
    <form onSubmit={onSave} className="space-y-4 rounded-2xl border bg-card p-6">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h3 className="font-display text-2xl font-extrabold">Gallery Photos ({list.length})</h3>
          <p className="text-xs text-muted-foreground">Add extra curated trip photos to display at the top of /gallery.</p>
        </div>
        <Button type="button" variant="outline" onClick={() => setDraft([{ id: `gal-${Date.now()}`, src: "/media/kashmir.webp", title: "", location: "", category: "Moments" }, ...list])}>
          <Plus className="size-4" /> Add photo
        </Button>
      </div>
      <div className="grid gap-3 sm:grid-cols-2">
        {list.map((g, i) => (
          <div key={g.id} className="grid gap-2 rounded-xl border bg-background p-4">
            <Input placeholder="Image path or URL (/media/...)" value={g.src} onChange={(e) => setDraft(list.map((x, idx) => idx === i ? { ...x, src: e.target.value } : x))} />
            <Input placeholder="Title / caption" value={g.title} onChange={(e) => setDraft(list.map((x, idx) => idx === i ? { ...x, title: e.target.value } : x))} />
            <div className="grid grid-cols-2 gap-2">
              <Input placeholder="Location" value={g.location} onChange={(e) => setDraft(list.map((x, idx) => idx === i ? { ...x, location: e.target.value } : x))} />
              <select value={g.category} onChange={(e) => setDraft(list.map((x, idx) => idx === i ? { ...x, category: e.target.value as GalleryPhoto["category"] } : x))} className="h-9 rounded-lg border bg-background px-2.5 text-sm">
                <option value="Moments">Moments</option>
                <option value="Domestic">Domestic</option>
                <option value="International">International</option>
                <option value="Upcoming">Upcoming</option>
              </select>
            </div>
            <button type="button" onClick={() => setDraft(list.filter((_, idx) => idx !== i))} className="inline-flex items-center gap-1 text-xs font-bold text-destructive hover:underline">
              <Trash2 className="size-3.5" /> Remove
            </button>
          </div>
        ))}
      </div>
      <Button type="submit" disabled={saving}>{saving ? "Saving…" : "Save gallery to D1"}</Button>
    </form>
  );
}

function CmsLoadError({ error, retry }: { error: string; retry: () => void }) {
  return <div role="alert" className="rounded-2xl border border-destructive/30 p-6 text-sm"><p>{error}</p><Button variant="outline" onClick={retry} className="mt-3">Try again</Button></div>;
}
