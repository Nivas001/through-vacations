"use client";
import { useRouter, useSearchParams } from "next/navigation";
import { Plus } from "lucide-react";
import { F, ImagePicker, move, nativeSelect, RowTools, toNumber } from "@/components/admin/form";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import { defaultAnnouncement, defaultOffers } from "@/lib/data/store";
import { defaultFaqs } from "@/lib/mock/faqs";
import { siteDefaults } from "@/lib/site";
import type { GalleryPhoto } from "@/lib/travel/types";
import type { Announcement, FaqItem, Offer, SiteSettings, TravelPackage } from "@/lib/types";
import { Land, RiseTitle, Segmented } from "./corbel/primitives";
import { CmsLoading } from "./cms-loading";
import { FloatingBannerCms } from "./floating-banner-cms";
import { JournalCms } from "./journal-cms";
import { ThemeControlDesk } from "./theme-control-desk";
import { useCms } from "./use-cms";

const TABS = [
  { id: "banner", label: "Floating banner" },
  { id: "announcement", label: "Top ticker" },
  { id: "offers", label: "Offers" },
  { id: "journal", label: "Journal" },
  { id: "gallery", label: "Gallery" },
  { id: "faqs", label: "FAQs" },
  { id: "settings", label: "Contact details" },
  { id: "theme", label: "Theme" },
] as const;
type SubTab = (typeof TABS)[number]["id"];

export function SiteCmsDesk({ packages }: { packages: TravelPackage[] }) {
  const router = useRouter();
  const wanted = useSearchParams().get("sub");
  const sub: SubTab = TABS.find((tab) => tab.id === wanted)?.id ?? "banner";

  return (
    <section className="space-y-6">
      <RiseTitle title="Website content" subtitle="The banner, ticker, offers, journal, gallery, FAQs and contact details visitors see." />
      <Land delay={0.05}>
        <Segmented layoutId="cb-cms-subtab" value={sub} onChange={(next: SubTab) => router.replace(`/admin/website/cms?sub=${next}`, { scroll: false })} items={[...TABS]} />
      </Land>
      {sub === "banner" && <FloatingBannerCms packages={packages} />}
      {sub === "theme" && <ThemeControlDesk embedded />}
      {sub === "settings" && <SettingsCms />}
      {sub === "announcement" && <AnnouncementCms />}
      {sub === "offers" && <OffersCms packages={packages} />}
      {sub === "journal" && <JournalCms packages={packages} />}
      {sub === "faqs" && <FaqsCms />}
      {sub === "gallery" && <GalleryCms />}
    </section>
  );
}

/** The frame every collection shares: title, add button, content, and one save bar. */
function Panel({ title, note, action, cms, message, children }: {
  title: string; note?: string; action?: React.ReactNode; message: string; children: React.ReactNode;
  cms: { save: (message: string) => Promise<boolean>; saving: boolean; changed: boolean };
}) {
  return (
    <form onSubmit={(e) => { e.preventDefault(); void cms.save(message); }} className="space-y-5 rounded-2xl border bg-card p-4 sm:p-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <h3 className="font-display text-2xl font-extrabold">{title}</h3>
          {note && <p className="mt-1 max-w-[65ch] text-sm text-muted-foreground">{note}</p>}
        </div>
        {action}
      </div>
      {children}
      <div className="sticky bottom-0 z-10 -mx-4 flex items-center gap-3 border-t bg-background px-4 pt-3 pb-3 sm:-mx-6 sm:px-6">
        <Button type="submit" disabled={cms.saving || !cms.changed}>{cms.saving ? "Saving…" : "Save changes"}</Button>
        {cms.changed && <p className="text-sm text-muted-foreground">Not saved yet</p>}
      </div>
    </form>
  );
}

/** Editing helpers for a list of records. */
function rows<T>(list: T[], set: (next: T[]) => void) {
  return {
    patch: (i: number, change: Partial<T>) => set(list.map((x, k) => (k === i ? { ...x, ...change } : x))),
    remove: (i: number) => set(list.filter((_, k) => k !== i)),
    move: (from: number, to: number) => set(move(list, from, to)),
  };
}

const rowCard = "grid gap-4 rounded-xl border bg-background p-4";
const empty = "rounded-xl border border-dashed p-6 text-center text-sm text-muted-foreground";

function SettingsCms() {
  const cms = useCms<SiteSettings>("settings", siteDefaults);
  if (!cms.loaded) return <CmsLoading error={cms.error} retry={cms.refresh} />;
  const v = cms.value;
  const set = (change: Partial<SiteSettings>) => cms.setDraft({ ...v, ...change });
  return (
    <Panel title="Contact details" note="Used by every call, WhatsApp, email and Instagram button on the website." cms={cms} message="Contact details saved">
      <div className="grid gap-4 sm:grid-cols-2">
        <F label="Phone number"><Input type="tel" value={v.phone} maxLength={40} onChange={(e) => set({ phone: e.target.value })} /></F>
        <F label="WhatsApp number" hint="with 91, digits only"><Input inputMode="numeric" value={v.whatsapp} maxLength={20} onChange={(e) => set({ whatsapp: e.target.value.replace(/\D/g, "") })} /></F>
        <F label="Email"><Input type="email" value={v.email} maxLength={254} onChange={(e) => set({ email: e.target.value })} /></F>
        <F label="Instagram link"><Input type="url" value={v.instagram} onChange={(e) => set({ instagram: e.target.value })} /></F>
      </div>
    </Panel>
  );
}

function AnnouncementCms() {
  const cms = useCms<Announcement>("announcement", defaultAnnouncement);
  if (!cms.loaded) return <CmsLoading error={cms.error} retry={cms.refresh} />;
  const v = cms.value;
  const row = rows(v.notices, (notices) => cms.setDraft({ ...v, notices }));
  return (
    <Panel
      title="Top ticker"
      note="The thin bar above the menu. Published group trips take its place automatically; these messages show when there are none."
      cms={cms}
      message="Top ticker saved"
      action={<label className="flex items-center gap-2 text-sm font-medium">Show ticker <Switch checked={v.enabled} onCheckedChange={(enabled) => cms.setDraft({ ...v, enabled })} /></label>}
    >
      {v.notices.map((n, i) => (
        <div key={n.id} className={rowCard}>
          <div className="flex items-center justify-between gap-2">
            <label className="flex items-center gap-2 text-sm font-medium"><Switch checked={n.active} onCheckedChange={(active) => row.patch(i, { active })} /> Active</label>
            <RowTools i={i} n={v.notices.length} onMove={row.move} onRemove={() => row.remove(i)} />
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <F label="Message"><Input value={n.title} maxLength={200} onChange={(e) => row.patch(i, { title: e.target.value })} placeholder="Pongal weekend trips are open" /></F>
            <F label="Short detail"><Input value={n.detail} maxLength={200} onChange={(e) => row.patch(i, { detail: e.target.value })} placeholder="6 seats left" /></F>
            <F label="Button text"><Input value={n.cta} maxLength={200} onChange={(e) => row.patch(i, { cta: e.target.value })} placeholder="See trips" /></F>
            <F label="Opens" hint="a page such as /upcoming"><Input value={n.href} onChange={(e) => row.patch(i, { href: e.target.value })} placeholder="/upcoming" /></F>
            <F label="Event date" hint="optional; hides after it"><Input type="date" value={n.date} onChange={(e) => row.patch(i, { date: e.target.value })} /></F>
          </div>
        </div>
      ))}
      <Button type="button" variant="outline" onClick={() => cms.setDraft({ ...v, notices: [...v.notices, { id: `n-${Date.now()}`, active: true, date: "", title: "", detail: "", cta: "View", href: "/upcoming" }] })}><Plus /> Add message</Button>
    </Panel>
  );
}

function OffersCms({ packages }: { packages: TravelPackage[] }) {
  const cms = useCms<Offer[]>("offers", defaultOffers);
  if (!cms.loaded) return <CmsLoading error={cms.error} retry={cms.refresh} />;
  const list = cms.value;
  const row = rows(list, cms.setDraft);
  return (
    <Panel
      title={`Offers (${list.length})`}
      note="Shown on the Offers page and the homepage, in this order. The photo comes from the package."
      cms={cms}
      message="Offers saved"
      action={<Button type="button" variant="outline" onClick={() => cms.setDraft([{ id: `off-${Date.now()}`, title: "", packageSlug: packages[0]?.slug ?? "kashmir", price: null, was: null, badge: "", description: "", validUntil: null, active: true }, ...list])}><Plus /> Add offer</Button>}
    >
      {!list.length && <p className={empty}>No offers yet. Add one to fill the Offers page.</p>}
      <div className="grid gap-3 lg:grid-cols-2">
        {list.map((o, i) => (
          <div key={o.id} className={rowCard}>
            <div className="flex items-center justify-between gap-2">
              <label className="flex items-center gap-2 text-sm font-medium"><Switch checked={o.active} onCheckedChange={(active) => row.patch(i, { active })} /> Active</label>
              <RowTools i={i} n={list.length} onMove={row.move} onRemove={() => row.remove(i)} />
            </div>
            <F label="Title"><Input required value={o.title} maxLength={200} onChange={(e) => row.patch(i, { title: e.target.value })} /></F>
            <F label="Package">
              <select className={nativeSelect} value={o.packageSlug} onChange={(e) => row.patch(i, { packageSlug: e.target.value })}>
                {packages.map((p) => <option key={p.slug} value={p.slug}>{p.title}{p.published ? "" : " (hidden)"}</option>)}
              </select>
            </F>
            <div className="grid grid-cols-2 gap-4">
              <F label="Offer price (₹)"><Input inputMode="numeric" placeholder="On request" value={o.price ?? ""} onChange={(e) => row.patch(i, { price: toNumber(e.target.value) })} /></F>
              <F label="Usual price (₹)"><Input inputMode="numeric" placeholder="Optional" value={o.was ?? ""} onChange={(e) => row.patch(i, { was: toNumber(e.target.value) })} /></F>
              <F label="Badge"><Input value={o.badge} maxLength={200} onChange={(e) => row.patch(i, { badge: e.target.value })} placeholder="All meals included" /></F>
              <F label="Valid until"><Input type="date" value={o.validUntil ?? ""} onChange={(e) => row.patch(i, { validUntil: e.target.value || null })} /></F>
            </div>
            <F label="Description"><Textarea rows={2} maxLength={4000} value={o.description} onChange={(e) => row.patch(i, { description: e.target.value })} /></F>
          </div>
        ))}
      </div>
    </Panel>
  );
}

function FaqsCms() {
  const cms = useCms<FaqItem[]>("faqs", defaultFaqs);
  if (!cms.loaded) return <CmsLoading error={cms.error} retry={cms.refresh} />;
  const list = cms.value;
  const row = rows(list, cms.setDraft);
  return (
    <Panel title={`FAQs (${list.length})`} note="Grouped by topic on the FAQ page." cms={cms} message="FAQs saved"
      action={<Button type="button" variant="outline" onClick={() => cms.setDraft([{ id: `faq-${Date.now()}`, topic: list[0]?.topic ?? "Booking", q: "", a: "", published: true }, ...list])}><Plus /> Add question</Button>}>
      <datalist id="tv-faq-topics">{[...new Set(list.map((f) => f.topic))].map((t) => <option key={t} value={t} />)}</datalist>
      <div className="space-y-3">
        {list.map((f, i) => (
          <div key={f.id} className={rowCard}>
            <div className="flex items-center justify-between gap-2">
              <label className="flex items-center gap-2 text-sm font-medium"><Switch checked={f.published} onCheckedChange={(published) => row.patch(i, { published })} /> On website</label>
              <RowTools i={i} n={list.length} onMove={row.move} onRemove={() => row.remove(i)} />
            </div>
            <div className="grid gap-4 sm:grid-cols-[180px_1fr]">
              <F label="Topic"><Input list="tv-faq-topics" value={f.topic} maxLength={200} onChange={(e) => row.patch(i, { topic: e.target.value })} /></F>
              <F label="Question"><Input value={f.q} maxLength={200} onChange={(e) => row.patch(i, { q: e.target.value })} /></F>
            </div>
            <F label="Answer"><Textarea rows={3} maxLength={4000} value={f.a} onChange={(e) => row.patch(i, { a: e.target.value })} /></F>
          </div>
        ))}
      </div>
    </Panel>
  );
}

function GalleryCms() {
  const cms = useCms<GalleryPhoto[]>("gallery", []);
  if (!cms.loaded) return <CmsLoading error={cms.error} retry={cms.refresh} />;
  const list = cms.value;
  const row = rows(list, cms.setDraft);

  /** Photos arrive in the picker all at once; each one becomes its own gallery entry to caption. */
  const addPhotos = (photos: string[]) => {
    const known = new Set(list.map((g) => g.src));
    const fresh = photos.filter((src) => !known.has(src));
    if (fresh.length) cms.setDraft([...fresh.map((src, i): GalleryPhoto => ({ id: `gal-${Date.now()}-${i}`, src, title: "", location: "", category: "Moments" })), ...list]);
  };

  return (
    <Panel title={`Gallery photos (${list.length})`} note="These lead the Gallery page, ahead of the package photos." cms={cms} message="Gallery saved">
      <ImagePicker multiple label="Add photos" hint="then add captions below" value={[]} onChange={addPhotos} />
      <div className="grid gap-3 sm:grid-cols-2">
        {list.map((g, i) => (
          <div key={g.id} className={rowCard}>
            <div className="flex justify-end"><RowTools i={i} n={list.length} onMove={row.move} onRemove={() => row.remove(i)} /></div>
            <ImagePicker label="Photo" value={[g.src]} onChange={(x) => (x[0] ? row.patch(i, { src: x[0] }) : row.remove(i))} />
            <F label="Caption"><Input value={g.title} maxLength={200} onChange={(e) => row.patch(i, { title: e.target.value })} placeholder="Sunrise at Dal Lake" /></F>
            <div className="grid grid-cols-2 gap-4">
              <F label="Place"><Input value={g.location} maxLength={200} onChange={(e) => row.patch(i, { location: e.target.value })} placeholder="Srinagar" /></F>
              <F label="Group">
                <select className={nativeSelect} value={g.category} onChange={(e) => row.patch(i, { category: e.target.value as GalleryPhoto["category"] })}>
                  {(["Moments", "Domestic", "International", "Upcoming"] as const).map((x) => <option key={x}>{x}</option>)}
                </select>
              </F>
            </div>
          </div>
        ))}
      </div>
    </Panel>
  );
}
