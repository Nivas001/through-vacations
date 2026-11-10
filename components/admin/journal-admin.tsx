"use client";
import Image from "next/image";
import Link from "next/link";
import { useState } from "react";
import { ArrowDown, ArrowUp, BookOpen, ExternalLink, Pencil, Plus } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { saveStories, useDb, useHydrated } from "@/lib/data/store";
import { useAllPackages } from "@/lib/data/live";
import { slugify } from "@/lib/data/packages";
import { stories as published, type Story, type StoryCategory } from "@/lib/mock/stories";
import { IG } from "@/lib/site";
import { DeleteButton } from "./bookings-table";
import { Empty, PageHeader, SearchBox } from "./ui";
import { Block, F, ImagePicker, move, nativeSelect } from "./form";

const categories: StoryCategory[] = ["Islands & beaches", "Mountains & hills", "Cities & culture"];

/** Reading time in the journal's house style (about 65 words a minute, allowing for the photos). */
const readTime = (body: string[]) => `${Math.max(1, Math.round(body.join(" ").split(/\s+/).filter(Boolean).length / 65))} min read`;

export function JournalAdmin() {
  const db = useDb();
  const hydrated = useHydrated();
  const pkgs = useAllPackages();
  const list = db.stories ?? published;
  const [edit, setEdit] = useState<{ s: Story; isNew: boolean } | null>(null);
  const [q, setQ] = useState("");
  const rows = list.map((s, i) => ({ s, i })).filter(({ s }) => !q || `${s.title} ${s.kicker}`.toLowerCase().includes(q.toLowerCase()));

  function save(s: Story, original: string | null) {
    const slug = slugify(s.slug || s.title);
    if (list.some((x) => x.slug === slug && x.slug !== original)) return toast.error(`Another story already uses /journal/${slug}`, { description: "Change the web address and save again." });
    const body = s.body.map((x) => x.trimEnd()).filter((x) => x.trim());
    const before = list.find((x) => x.slug === original);
    const unchanged = before && before.body.join("\n") === body.join("\n");
    const tidy: Story = { ...s, slug, title: s.title.trim(), body, read: unchanged ? before.read : readTime(body) };
    saveStories(original ? list.map((x) => (x.slug === original ? tidy : x)) : [tidy, ...list]);
    setEdit(null);
    toast.success(`"${tidy.title}" saved`);
  }

  function blank(): Story {
    const p = pkgs.find((x) => x.published) ?? pkgs[0];
    return { slug: "", title: "", kicker: p?.destination ?? "", category: categories[0], packageSlug: p?.slug ?? "", image: p?.image ?? "/media/maldives.webp", read: "", body: [], sourceUrl: IG };
  }

  return (
    <div>
      <PageHeader title="Journal" sub={`${list.length} stories · the first three also appear on the homepage`}>
        <a href="/journal" target="_blank" rel="noreferrer" className="inline-flex h-9 items-center gap-1.5 rounded-lg border px-3 text-sm font-medium hover:bg-muted"><ExternalLink className="size-4" /> View page</a>
        <Button className="h-9" onClick={() => setEdit({ s: blank(), isNew: true })}><Plus /> New story</Button>
      </PageHeader>
      <div className="mb-4"><SearchBox value={q} onChange={setQ} placeholder="Search stories…" /></div>

      {hydrated && !rows.length ? <Empty icon={BookOpen} title="No stories" sub="Write one to share a route or a destination guide." /> : (
        <ul className="grid gap-2">
          {rows.map(({ s, i }) => (
            <li key={s.slug} className="flex min-w-0 items-center gap-3 rounded-2xl border bg-card p-2.5">
              <span className="w-6 shrink-0 text-center text-xs font-bold text-muted-foreground tabular-nums">{i + 1}</span>
              <span className="relative size-14 shrink-0 overflow-hidden rounded-xl bg-muted"><Image src={s.image} alt="" fill sizes="56px" className="object-cover" /></span>
              <span className="min-w-0 flex-1">
                <span className="block truncate font-semibold">{s.title}</span>
                <span className="block truncate text-xs text-muted-foreground">{s.kicker} · {s.category} · {s.read}{i < 3 ? " · on homepage" : ""}</span>
              </span>
              <span className="flex shrink-0 items-center">
                <Button variant="ghost" size="icon-sm" aria-label="Move up" disabled={i === 0 || !!q} onClick={() => saveStories(move(list, i, i - 1))}><ArrowUp /></Button>
                <Button variant="ghost" size="icon-sm" aria-label="Move down" disabled={i === list.length - 1 || !!q} onClick={() => saveStories(move(list, i, i + 1))}><ArrowDown /></Button>
                <Button variant="ghost" size="icon-sm" aria-label={`Edit ${s.title}`} onClick={() => setEdit({ s, isNew: false })}><Pencil /></Button>
              </span>
            </li>
          ))}
        </ul>
      )}

      <Sheet open={!!edit} onOpenChange={(o) => !o && setEdit(null)}>
        <SheetContent className="w-full overflow-y-auto sm:max-w-2xl">
          {edit && (
            <Editor key={edit.s.slug || "new"} s={edit.s} isNew={edit.isNew} pkgs={pkgs.map((p) => ({ slug: p.slug, title: p.title }))}
              onSave={(s) => save(s, edit.isNew ? null : edit.s.slug)}
              onDelete={() => { saveStories(list.filter((x) => x.slug !== edit.s.slug)); setEdit(null); toast.success("Story deleted"); }} />
          )}
        </SheetContent>
      </Sheet>
    </div>
  );
}

function Editor({ s, isNew, pkgs, onSave, onDelete }: { s: Story; isNew: boolean; pkgs: { slug: string; title: string }[]; onSave: (s: Story) => void; onDelete: () => void }) {
  const [v, setV] = useState(s);
  const [text, setText] = useState(s.body.join("\n\n"));
  const set = <K extends keyof Story>(k: K, val: Story[K]) => setV((x) => ({ ...x, [k]: val }));
  const body = text.split(/\n\s*\n/).map((x) => x.trim()).filter(Boolean);
  const valid = v.title.trim().length > 3 && body.length > 0;
  return (
    <>
      <SheetHeader>
        <SheetTitle className="font-display text-3xl font-extrabold">{isNew ? "New story" : "Edit story"}</SheetTitle>
        <SheetDescription>{isNew ? "Published to the Journal when you save." : <Link href={`/journal/${s.slug}`} target="_blank" className="inline-flex items-center gap-1 text-brand hover:underline">View on the website <ExternalLink className="size-3" /></Link>}</SheetDescription>
      </SheetHeader>
      <form className="grid gap-5 px-4 pb-8" onSubmit={(e) => { e.preventDefault(); if (valid) onSave({ ...v, body }); }}>
        <Block title="Story">
          <F label="Title"><Input required value={v.title} onChange={(e) => set("title", e.target.value)} placeholder="Five slow days on the Kerala backwaters" /></F>
          <div className="grid gap-4 sm:grid-cols-2">
            <F label="Kicker" hint="small line above the title"><Input value={v.kicker} onChange={(e) => set("kicker", e.target.value)} placeholder="Munnar & Alleppey" /></F>
            <F label="Category"><select className={nativeSelect} value={v.category} onChange={(e) => set("category", e.target.value as StoryCategory)}>{categories.map((c) => <option key={c}>{c}</option>)}</select></F>
            <F label="Linked holiday"><select className={nativeSelect} value={v.packageSlug} onChange={(e) => set("packageSlug", e.target.value)}>{pkgs.map((p) => <option key={p.slug} value={p.slug}>{p.title}</option>)}</select></F>
            <F label="Web address" hint="/journal/…"><Input value={v.slug} placeholder={slugify(v.title || "new story")} onChange={(e) => set("slug", e.target.value)} /></F>
          </div>
          <ImagePicker label="Cover photo" value={[v.image]} onChange={(x) => set("image", x[0] ?? v.image)} />
        </Block>
        <F label="Story text" hint={`${body.length} paragraphs · ${readTime(body)}`}>
          <Textarea rows={16} value={text} onChange={(e) => setText(e.target.value)} className="font-mono text-sm leading-relaxed"
            placeholder={"Leave a blank line between paragraphs.\n\n## A line starting with ## becomes a sub-heading\n\n> A line starting with > becomes a pull quote"} />
        </F>
        <F label="Instagram post link" hint="optional"><Input type="url" value={v.sourceUrl} onChange={(e) => set("sourceUrl", e.target.value)} /></F>
        <div className="sticky bottom-0 -mx-4 border-t bg-background/95 px-4 py-3 backdrop-blur"><Button type="submit" disabled={!valid}>Save story</Button></div>
        {!isNew && <DeleteButton noun="story" onConfirm={onDelete} />}
      </form>
    </>
  );
}
