"use client";
import Image from "@/components/ui/loading-image";
import { useState } from "react";
import { ArrowDown, ArrowUp, ExternalLink, Pencil, Plus } from "lucide-react";
import { toast } from "sonner";
import { DeleteButton } from "@/components/admin/bookings-table";
import { F, ImagePicker, Lines, clean, move, nativeSelect } from "@/components/admin/form";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { Textarea } from "@/components/ui/textarea";
import { slugify } from "@/lib/data/packages";
import { stories as published, type Story, type StoryCategory } from "@/lib/mock/stories";
import type { TravelPackage } from "@/lib/types";
import { CmsLoading } from "./cms-loading";
import { useCms } from "./use-cms";

const CATEGORIES: StoryCategory[] = ["Islands & beaches", "Mountains & hills", "Cities & culture"];

/** Reading time in the journal's house style (about 65 words a minute, allowing for the photos). */
const readTime = (body: string[]) => `${Math.max(1, Math.round(body.join(" ").split(/\s+/).filter(Boolean).length / 65))} min read`;

export function JournalCms({ packages }: { packages: TravelPackage[] }) {
  const cms = useCms<Story[]>("stories", published);
  /** `original` is the saved web address, or null for a new story. */
  const [edit, setEdit] = useState<{ story: Story; original: string | null } | null>(null);
  if (!cms.loaded) return <CmsLoading error={cms.error} retry={cms.refresh} />;
  const list = cms.value;

  async function save(story: Story, original: string | null) {
    const slug = original ?? slugify(story.slug || story.title).slice(0, 100);
    if (!slug || !story.title.trim()) return toast.error("Add a title for this story.");
    if (!original && list.some((x) => x.slug === slug)) return toast.error(`Another story already uses /journal/${slug}. Change the web address and save again.`);
    if (!story.image) return toast.error("Add a cover photo.");
    if (!story.body.length) return toast.error("Write the story text.");
    const before = list.find((x) => x.slug === original);
    const sameText = before?.body.join("\n") === story.body.join("\n");
    const captions = clean(story.captions ?? []);
    const tidy: Story = { ...story, slug, title: story.title.trim(), read: sameText && before ? before.read : readTime(story.body), captions: captions.length ? captions : undefined };
    if (await cms.save(`“${tidy.title}” is published`, original ? list.map((x) => (x.slug === original ? tidy : x)) : [tidy, ...list])) setEdit(null);
  }

  const blank = (): Story => ({ slug: "", title: "", kicker: "", category: CATEGORIES[0], packageSlug: packages[0]?.slug ?? "kashmir", image: "", read: "", body: [], sourceUrl: "" });

  return (
    <section className="space-y-4 rounded-2xl border bg-card p-4 sm:p-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h3 className="font-display text-2xl font-extrabold">Journal ({list.length})</h3>
          <p className="mt-1 text-sm text-muted-foreground">Changes go live as soon as you save. The first stories also lead the homepage.</p>
        </div>
        <Button type="button" onClick={() => setEdit({ story: blank(), original: null })}><Plus /> New story</Button>
      </div>
      <ul className="grid gap-2">
        {list.map((s, i) => (
          <li key={s.slug} className="flex min-w-0 items-center gap-3 rounded-xl border bg-background p-2.5">
            <span className="relative size-14 shrink-0 overflow-hidden rounded-lg bg-muted"><Image src={s.image} alt="" fill sizes="56px" className="object-cover" /></span>
            <span className="min-w-0 flex-1">
              <span className="block truncate font-semibold">{s.title}</span>
              <span className="block truncate text-[13px] text-muted-foreground">{[s.kicker, s.category, s.read].filter(Boolean).join(" · ")}</span>
            </span>
            <span className="flex shrink-0 items-center">
              <Button type="button" variant="ghost" size="icon-sm" aria-label={`Move ${s.title} up`} disabled={!i || cms.saving} onClick={() => void cms.save("Order saved", move(list, i, i - 1))}><ArrowUp /></Button>
              <Button type="button" variant="ghost" size="icon-sm" aria-label={`Move ${s.title} down`} disabled={i === list.length - 1 || cms.saving} onClick={() => void cms.save("Order saved", move(list, i, i + 1))}><ArrowDown /></Button>
              <Button type="button" variant="ghost" size="icon-sm" aria-label={`Edit ${s.title}`} onClick={() => setEdit({ story: s, original: s.slug })}><Pencil /></Button>
            </span>
          </li>
        ))}
      </ul>
      <Sheet open={Boolean(edit)} onOpenChange={(open) => !open && !cms.saving && setEdit(null)}>
        <SheetContent className="overflow-y-auto data-[side=right]:w-full data-[side=right]:sm:max-w-2xl">
          {edit && (
            <StoryForm key={edit.original ?? "new"} story={edit.story} original={edit.original} packages={packages} saving={cms.saving}
              onSave={(s) => void save(s, edit.original)}
              onDelete={async () => { if (await cms.save("Story deleted", list.filter((x) => x.slug !== edit.original))) setEdit(null); }}
              canDelete={list.length > 1} />
          )}
        </SheetContent>
      </Sheet>
    </section>
  );
}

function StoryForm({ story, original, packages, saving, canDelete, onSave, onDelete }: {
  story: Story; original: string | null; packages: TravelPackage[]; saving: boolean; canDelete: boolean; onSave: (s: Story) => void; onDelete: () => void;
}) {
  const [v, setV] = useState(story);
  const [text, setText] = useState(story.body.join("\n\n"));
  const set = <K extends keyof Story>(key: K, value: Story[K]) => setV((x) => ({ ...x, [key]: value }));
  const body = text.split(/\n\s*\n/).map((x) => x.trim()).filter(Boolean);
  return (
    <form noValidate className="grid gap-5 px-4 pb-8 sm:px-6" onSubmit={(e) => { e.preventDefault(); onSave({ ...v, body }); }}>
      <SheetHeader className="px-0 pb-0">
        <SheetTitle className="font-display text-2xl font-extrabold">{original ? "Edit story" : "New story"}</SheetTitle>
        <SheetDescription>
          {original ? <a href={`/journal/${original}`} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-brand hover:underline">View on the website <ExternalLink className="size-3" /></a> : "Appears in the Journal when you save."}
        </SheetDescription>
      </SheetHeader>
      <F label="Title *"><Input value={v.title} maxLength={200} onChange={(e) => set("title", e.target.value)} placeholder="Five slow days on the Kerala backwaters" /></F>
      <ImagePicker required label="Cover photo" value={[v.image]} onChange={(x) => set("image", x[0] ?? "")} />
      <div className="grid gap-4 sm:grid-cols-2">
        <F label="Place" hint="small line above the title"><Input value={v.kicker} maxLength={200} onChange={(e) => set("kicker", e.target.value)} placeholder="Munnar & Alleppey" /></F>
        <F label="Category"><select className={nativeSelect} value={v.category} onChange={(e) => set("category", e.target.value as StoryCategory)}>{CATEGORIES.map((c) => <option key={c}>{c}</option>)}</select></F>
        <F label="Linked package"><select className={nativeSelect} value={v.packageSlug} onChange={(e) => set("packageSlug", e.target.value)}>{packages.map((p) => <option key={p.slug} value={p.slug}>{p.title}</option>)}</select></F>
        <F label="Web address" hint={original ? "fixed, so links keep working" : "/journal/…"}><Input value={v.slug} readOnly={Boolean(original)} maxLength={100} onChange={(e) => set("slug", e.target.value)} placeholder={slugify(v.title) || "kerala-backwaters"} className="read-only:bg-muted read-only:text-muted-foreground" /></F>
      </div>
      <F label="Story *" hint={body.length ? readTime(body) : undefined}>
        <Textarea rows={16} value={text} onChange={(e) => setText(e.target.value)} className="text-sm leading-relaxed" placeholder={"Leave a blank line between paragraphs.\n\n## Start a line with ## for a heading\n\n> Start a line with > for a quote"} />
      </F>
      <Lines rows={3} label="Photo captions" hint="one per line, cover first" value={v.captions ?? []} onChange={(x) => set("captions", x)} />
      <F label="Instagram link" hint="optional"><Input type="url" value={v.sourceUrl} onChange={(e) => set("sourceUrl", e.target.value)} placeholder="https://www.instagram.com/p/…" /></F>
      <div className="sticky bottom-0 z-10 -mx-4 border-t bg-popover px-4 py-3 sm:-mx-6 sm:px-6"><Button type="submit" disabled={saving}>{saving ? "Saving…" : "Save story"}</Button></div>
      {original && canDelete && <DeleteButton noun="story" onConfirm={onDelete} />}
    </form>
  );
}
