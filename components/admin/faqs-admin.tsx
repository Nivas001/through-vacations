"use client";
import { useState } from "react";
import { ExternalLink, HelpCircle, Pencil, Plus } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { saveFaqs, useDb, useHydrated } from "@/lib/data/store";
import { defaultFaqs, faqTopics } from "@/lib/mock/faqs";
import type { FaqItem } from "@/lib/types";
import { cn } from "@/lib/utils";
import { DeleteButton } from "./bookings-table";
import { Empty, PageHeader, SearchBox } from "./ui";
import { F, move, RowTools } from "./form";

export function FaqsAdmin() {
  const db = useDb();
  const hydrated = useHydrated();
  const list = db.faqs ?? defaultFaqs;
  const topics = [...new Set([...faqTopics, ...list.map((f) => f.topic)])];
  const [edit, setEdit] = useState<FaqItem | null>(null);
  const [q, setQ] = useState("");
  const [topic, setTopic] = useState("All");
  const filtered = !!q || topic !== "All";
  const rows = list.map((f, i) => ({ f, i })).filter(({ f }) => (topic === "All" || f.topic === topic) && (!q || `${f.q} ${f.a}`.toLowerCase().includes(q.toLowerCase())));

  function save(f: FaqItem) {
    const tidy = { ...f, q: f.q.trim(), a: f.a.trim(), topic: f.topic.trim() || "General" };
    saveFaqs(list.some((x) => x.id === f.id) ? list.map((x) => (x.id === f.id ? tidy : x)) : [...list, tidy]);
    setEdit(null);
    toast.success("Question saved");
  }

  return (
    <div>
      <PageHeader title="FAQs" sub={`${list.filter((f) => f.published).length} questions on the FAQ page · grouped by topic`}>
        <a href="/faq" target="_blank" rel="noreferrer" className="inline-flex h-9 items-center gap-1.5 rounded-lg border px-3 text-sm font-medium hover:bg-muted"><ExternalLink className="size-4" /> View page</a>
        <Button className="h-9" onClick={() => setEdit({ id: `faq-${Date.now()}`, topic: topic === "All" ? topics[0] : topic, q: "", a: "", published: true })}><Plus /> New question</Button>
      </PageHeader>

      <div className="mb-4 flex flex-wrap items-center gap-2">
        <SearchBox value={q} onChange={setQ} placeholder="Search questions…" />
        <div className="no-scrollbar flex gap-1.5 overflow-x-auto" role="group" aria-label="Topic">
          {["All", ...topics].map((t) => (
            <button key={t} type="button" aria-pressed={topic === t} onClick={() => setTopic(t)} className={cn("h-8 shrink-0 rounded-full border px-3 text-xs font-bold transition", topic === t ? "border-primary bg-primary text-primary-foreground" : "bg-card hover:border-primary/50")}>{t}</button>
          ))}
        </div>
      </div>

      {hydrated && !rows.length ? <Empty icon={HelpCircle} title="No questions match" /> : (
        <ul className="grid gap-2">
          {rows.map(({ f, i }) => (
            <li key={f.id} className={cn("flex min-w-0 items-start gap-3 rounded-2xl border bg-card p-3", !f.published && "border-dashed opacity-70")}>
              <span className="min-w-0 flex-1">
                <span className="text-[0.65rem] font-bold tracking-[0.16em] text-brand uppercase">{f.topic}</span>
                <span className="block font-semibold">{f.q}</span>
                <span className="line-clamp-2 text-sm text-muted-foreground">{f.a}</span>
              </span>
              <span className="flex shrink-0 items-center gap-1">
                <Switch size="sm" checked={f.published} aria-label="Show on website" onCheckedChange={(x) => saveFaqs(list.map((y) => (y.id === f.id ? { ...y, published: x } : y)))} />
                {!filtered && <RowTools i={i} n={list.length} onMove={(a, b) => saveFaqs(move(list, a, b))} onRemove={() => { saveFaqs(list.filter((y) => y.id !== f.id)); toast.success("Question deleted"); }} />}
                <Button variant="ghost" size="icon-sm" aria-label="Edit question" onClick={() => setEdit(f)}><Pencil /></Button>
              </span>
            </li>
          ))}
        </ul>
      )}
      {filtered && <p className="mt-3 text-xs text-muted-foreground">Clear the search and topic filter to reorder questions.</p>}

      <Sheet open={!!edit} onOpenChange={(o) => !o && setEdit(null)}>
        <SheetContent className="w-full overflow-y-auto sm:max-w-lg">
          {edit && <Editor key={edit.id} f={edit} topics={topics} isNew={!list.some((x) => x.id === edit.id)} onSave={save} onDelete={() => { saveFaqs(list.filter((x) => x.id !== edit.id)); setEdit(null); toast.success("Question deleted"); }} />}
        </SheetContent>
      </Sheet>
    </div>
  );
}

function Editor({ f, topics, isNew, onSave, onDelete }: { f: FaqItem; topics: string[]; isNew: boolean; onSave: (f: FaqItem) => void; onDelete: () => void }) {
  const [v, setV] = useState(f);
  const valid = v.q.trim().length > 4 && v.a.trim().length > 4;
  return (
    <>
      <SheetHeader>
        <SheetTitle className="font-display text-3xl font-extrabold">{isNew ? "New question" : "Edit question"}</SheetTitle>
        <SheetDescription>Shown on the FAQ page and in search results for the site.</SheetDescription>
      </SheetHeader>
      <form className="grid gap-4 px-4 pb-8" onSubmit={(e) => { e.preventDefault(); if (valid) onSave(v); }}>
        <label className="flex items-center justify-between gap-3 rounded-xl bg-muted px-3 py-2.5 text-sm font-medium">Show on the website <Switch checked={v.published} onCheckedChange={(x) => setV({ ...v, published: x })} /></label>
        <F label="Topic" hint="pick or type a new one">
          <Input list="tv-faq-topics" value={v.topic} onChange={(e) => setV({ ...v, topic: e.target.value })} />
          <datalist id="tv-faq-topics">{topics.map((t) => <option key={t} value={t} />)}</datalist>
        </F>
        <F label="Question"><Input required value={v.q} onChange={(e) => setV({ ...v, q: e.target.value })} placeholder="Do you arrange visas?" /></F>
        <F label="Answer"><Textarea required rows={6} value={v.a} onChange={(e) => setV({ ...v, a: e.target.value })} /></F>
        <Button type="submit" disabled={!valid}>Save question</Button>
        {!isNew && <DeleteButton noun="question" onConfirm={onDelete} />}
      </form>
    </>
  );
}
