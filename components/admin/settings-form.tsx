"use client";
import { useState } from "react";
import { ArrowDown, ArrowRight, ArrowUp, CircleDashed, Database, Download, ExternalLink, Mail, Megaphone, Plus, RotateCcw, ShieldCheck, Trash2, Wallet } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import { useSession } from "@/lib/admin-auth";
import { COMPANY } from "@/lib/site";
import { exportBackup, liveNotices, resetDemo, saveAnnouncement, saveSettings, useDb, useHydrated } from "@/lib/data/store";
import { flapDate } from "@/components/layout/announcement-bar";
import type { Announcement, Notice, SiteSettings } from "@/lib/types";
import { PageHeader } from "./ui";

const labels: Record<keyof SiteSettings, string> = { headline: "Homepage headline (the last two words are coloured)", intro: "Homepage intro", email: "Public email", phone: "Phone", whatsapp: "WhatsApp number (digits, with country code)", instagram: "Instagram URL", location: "Head office location" };

export function SettingsForm() {
  const { settings, announcement } = useDb();
  const hydrated = useHydrated();
  const session = useSession();
  return (
    <div>
      <PageHeader title="Site settings" sub="Homepage text, contact details, the departures ticker, data and the team." />
      <div className="grid grid-cols-1 gap-6 xl:grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)]">
        <div className="min-w-0 space-y-6">
        <section className="rounded-2xl border bg-card p-5">
          <h2 className="flex items-center gap-2 font-sans text-sm font-extrabold"><Megaphone className="size-4 text-brand" /> Departures ticker</h2>
          <p className="mb-5 text-xs text-muted-foreground">The strip above the navbar on every page: trips leaving soon, offers and news. Visitors can hide it.</p>
          {hydrated ? <BannerEditor key={JSON.stringify(announcement)} initial={announcement} /> : <Skeleton className="h-48" />}
        </section>
        <section className="rounded-2xl border bg-card p-5">
          <h2 className="font-sans text-sm font-extrabold">Business details</h2>
          <p className="mb-5 text-xs text-muted-foreground">Shown across the website: homepage hero, header, footer, contact page and WhatsApp buttons.</p>
          {hydrated ? <Details key={JSON.stringify(settings)} initial={settings} /> : <Skeleton className="h-96" />}
        </section>
        </div>
        <div className="space-y-6">
          <section className="rounded-2xl border bg-card p-5">
            <h2 className="font-sans text-sm font-extrabold">Data</h2>
            <p className="mt-1 text-xs text-muted-foreground">Demo records live in this browser. Download a copy any time.</p>
            <div className="mt-4 grid gap-2">
              <Button variant="outline" className="justify-start" onClick={() => {
                const url = URL.createObjectURL(new Blob([exportBackup()], { type: "application/json" }));
                Object.assign(document.createElement("a"), { href: url, download: `through-vacations-backup-${new Date().toISOString().slice(0, 10)}.json` }).click();
                URL.revokeObjectURL(url);
              }}><Download /> Download backup</Button>
              {session?.role === "owner" && <ResetButton />}
            </div>
          </section>
          <section className="rounded-2xl border bg-card p-5">
            <h2 className="font-sans text-sm font-extrabold">Team &amp; Authentication</h2>
            <p className="mt-1 text-xs text-muted-foreground">Protected by Better Auth on Cloudflare D1. Team access is controlled by role and <code>TRAVEL_TEAM_EMAILS</code>.</p>
            <ul className="mt-3 divide-y text-sm">
              {COMPANY.founders.map((f) => (
                <li key={f.name} className="flex items-center gap-3 py-2.5">
                  <span className="grid size-8 shrink-0 place-items-center rounded-full bg-secondary text-xs font-bold text-secondary-foreground">{f.name.slice(0, 1)}</span>
                  <span className="min-w-0 flex-1"><span className="block font-medium">{f.name}</span><span className="block truncate text-xs text-muted-foreground">{f.role} · {f.education}</span></span>
                </li>
              ))}
              {session && (
                <li className="flex items-center gap-3 py-2.5">
                  <span className="grid size-8 shrink-0 place-items-center rounded-full bg-primary text-xs font-bold text-primary-foreground">{session.name.slice(0, 1)}</span>
                  <span className="min-w-0 flex-1"><span className="block font-medium">{session.name}</span><span className="block truncate text-xs text-muted-foreground">{session.email}</span></span>
                  <span className="rounded-full bg-primary/10 px-2 py-0.5 text-xs font-bold text-brand">Signed in</span>
                </li>
              )}
            </ul>
          </section>
          <section className="rounded-2xl border bg-card p-5">
            <h2 className="font-sans text-sm font-extrabold">Live Stack Status</h2>
            <ul className="mt-3 space-y-3 text-sm">
              {[
                { icon: Database, t: "Cloudflare D1 database", d: "Bookings, quotes, service enquiries, chats, departures and CMS settings persist in TRAVEL_DB." },
                { icon: ShieldCheck, t: "Better Auth (No Clerk)", d: "Email + password and optional Google OAuth sessions stored natively in D1." },
                { icon: Mail, t: "Workspace Mail", d: "Official directory led by hello@throughvacations.com (+ info@, sales@, booking@, b2b@ aliases)." },
                { icon: Wallet, t: "Payments & GST", d: "Direct confirmation now; GST invoicing planned for January 2027." },
              ].map(({ icon: Icon, t, d }) => (
                <li key={t} className="flex gap-3">
                  <span className="grid size-8 shrink-0 place-items-center rounded-lg bg-muted text-muted-foreground"><Icon className="size-4" /></span>
                  <span><span className="flex items-center gap-2 font-medium">{t}<CircleDashed className="size-3.5 text-emerald-600" /></span><span className="text-xs text-muted-foreground">{d}</span></span>
                </li>
              ))}
            </ul>
          </section>
        </div>
      </div>
    </div>
  );
}

function Details({ initial }: { initial: SiteSettings }) {
  const [s, setS] = useState(initial);
  const dirty = JSON.stringify(s) !== JSON.stringify(initial);
  return (
    <form className="grid gap-4" onSubmit={(e) => { e.preventDefault(); saveSettings(s); toast.success("Settings saved"); }}>
      {(Object.keys(labels) as (keyof SiteSettings)[]).map((k) => (
        <div key={k} className="space-y-1.5"><Label htmlFor={k}>{labels[k]}</Label>
          {k === "intro" ? <Textarea id={k} rows={3} value={s[k]} onChange={(e) => setS({ ...s, [k]: e.target.value })} /> : <Input id={k} value={s[k]} onChange={(e) => setS({ ...s, [k]: e.target.value })} />}
        </div>
      ))}
      <div className="flex gap-2"><Button type="submit" disabled={!dirty}>Save settings</Button>{dirty && <Button type="button" variant="ghost" onClick={() => setS(initial)}>Discard</Button>}</div>
    </form>
  );
}

const blankNotice = (): Notice => ({ id: `n-${Date.now().toString(36)}`, active: true, date: "", title: "", detail: "", cta: "Book now", href: "/plan" });

/** Notices for the departures ticker above the navbar: trips leaving soon, offers, reminders. */
function BannerEditor({ initial }: { initial: Announcement }) {
  const [a, setA] = useState(initial);
  const dirty = JSON.stringify(a) !== JSON.stringify(initial);
  const setNotice = (i: number, patch: Partial<Notice>) => setA((x) => ({ ...x, notices: x.notices.map((n, j) => (j === i ? { ...n, ...patch } : n)) }));
  const move = (i: number, d: -1 | 1) => setA((x) => {
    const list = [...x.notices];
    const j = i + d;
    if (j < 0 || j >= list.length) return x;
    [list[i], list[j]] = [list[j], list[i]];
    return { ...x, notices: list };
  });
  const live = liveNotices(a);
  return (
    <form className="grid gap-4" onSubmit={(e) => { e.preventDefault(); saveAnnouncement(a); toast.success(a.enabled && live.length ? `Ticker is live with ${live.length} notice${live.length > 1 ? "s" : ""}` : "Ticker saved (hidden)"); }}>
      <label className="flex items-center justify-between gap-3 rounded-xl bg-muted px-3 py-2.5 text-sm font-medium">Show the ticker on the website <Switch checked={a.enabled} onCheckedChange={(v) => setA((x) => ({ ...x, enabled: v }))} /></label>
      <ol className="grid gap-3">
        {a.notices.map((n, i) => (
          <li key={n.id} className="grid gap-3 rounded-xl border p-3">
            <div className="flex items-center gap-2">
              <span className="font-mono text-xs font-bold text-muted-foreground">{String(i + 1).padStart(2, "0")}</span>
              <label className="flex items-center gap-2 text-sm font-medium"><Switch checked={n.active} onCheckedChange={(v) => setNotice(i, { active: v })} /> Show</label>
              <span className="ml-auto flex gap-1">
                <Button type="button" size="icon-sm" variant="ghost" aria-label="Move up" disabled={i === 0} onClick={() => move(i, -1)}><ArrowUp /></Button>
                <Button type="button" size="icon-sm" variant="ghost" aria-label="Move down" disabled={i === a.notices.length - 1} onClick={() => move(i, 1)}><ArrowDown /></Button>
                <Button type="button" size="icon-sm" variant="ghost" aria-label="Remove notice" className="text-destructive hover:bg-destructive/10 hover:text-destructive" onClick={() => setA((x) => ({ ...x, notices: x.notices.filter((_, j) => j !== i) }))}><Trash2 /></Button>
              </span>
            </div>
            <div className="grid gap-3 sm:grid-cols-[minmax(0,1fr)_10rem]">
              <label className="block space-y-1.5"><span className="text-sm font-medium">Headline</span><Input maxLength={70} value={n.title} onChange={(e) => setNotice(i, { title: e.target.value })} placeholder="Yelagiri weekend with fellow travellers" /></label>
              <label className="block space-y-1.5"><span className="text-sm font-medium">Trip date</span><Input type="date" value={n.date} onChange={(e) => setNotice(i, { date: e.target.value })} /></label>
            </div>
            <div className="grid gap-3 sm:grid-cols-3">
              <label className="block space-y-1.5"><span className="text-sm font-medium">Status</span><Input maxLength={30} value={n.detail} onChange={(e) => setNotice(i, { detail: e.target.value })} placeholder="6 seats left" /></label>
              <label className="block space-y-1.5"><span className="text-sm font-medium">Button text</span><Input maxLength={20} value={n.cta} onChange={(e) => setNotice(i, { cta: e.target.value })} placeholder="Book now" /></label>
              <label className="block space-y-1.5"><span className="text-sm font-medium">Button link</span><Input value={n.href} onChange={(e) => setNotice(i, { href: e.target.value })} placeholder="/plan or a WhatsApp link" /></label>
            </div>
            {n.date && !live.some((l) => l.id === n.id) && n.active && n.title && <p className="text-xs text-muted-foreground">This date has passed, so the notice is hidden.</p>}
          </li>
        ))}
      </ol>
      <Button type="button" variant="outline" className="justify-self-start" onClick={() => setA((x) => ({ ...x, notices: [...x.notices, blankNotice()] }))}><Plus /> Add notice</Button>
      <p className="text-xs text-muted-foreground">Notices flip every few seconds in this order. A notice with a trip date hides itself after that day.</p>
      <div>
        <p className="mb-1.5 text-xs font-semibold tracking-[0.16em] text-muted-foreground uppercase">Preview</p>
        <div className={"flex items-center gap-3 rounded-xl bg-[#0b0f22] px-4 py-2.5 font-mono text-xs font-extrabold tracking-[0.06em] text-sun uppercase " + (a.enabled && live.length ? "" : "opacity-50")}>
          {live[0]?.date && <span className="rounded bg-[#1a2042] px-1.5 py-0.5">{flapDate(live[0].date)?.join(" ")}</span>}
          <span className="min-w-0 flex-1 truncate text-white">{live[0]?.title || "Your headline"}</span>
          {live[0]?.detail && <span className="rounded bg-[#1a2042] px-1.5 py-0.5 text-[#7ee2a8]">{live[0].detail}</span>}
          {live[0]?.href && <span className="inline-flex shrink-0 items-center gap-1 rounded-md bg-sun px-2.5 py-1 text-sun-foreground">{live[0].cta || "Book now"} <ArrowRight className="size-3.5" /></span>}
        </div>
      </div>
      <div className="flex flex-wrap items-center gap-2">
        <Button type="submit" disabled={!dirty}>Save ticker</Button>
        <a href="/" target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-sm font-semibold text-brand hover:underline">View website <ExternalLink className="size-3.5" /></a>
      </div>
    </form>
  );
}

function ResetButton() {
  const [armed, setArmed] = useState(false);
  return armed ? (
    <div className="rounded-xl border border-destructive/40 bg-destructive/5 p-3 text-sm">
      <p>Replace everything in this browser with fresh demo data?</p>
      <div className="mt-2 flex gap-2"><Button size="sm" variant="destructive" onClick={() => { resetDemo(); setArmed(false); toast.success("Demo data restored"); }}>Reset</Button><Button size="sm" variant="ghost" onClick={() => setArmed(false)}>Cancel</Button></div>
    </div>
  ) : (
    <Button variant="ghost" className="justify-start text-destructive hover:bg-destructive/10 hover:text-destructive" onClick={() => setArmed(true)}><RotateCcw /> Reset demo data</Button>
  );
}
