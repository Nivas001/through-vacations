"use client";

import { useMemo, useState } from "react";
import { Download, Mail, Search, Trash2, Upload, UserPlus } from "lucide-react";
import { toast } from "sonner";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { downloadCsv } from "@/lib/travel/csv-export";
import { formatDay } from "@/lib/travel/dates";
import { indiaDate } from "@/lib/travel/types";
import { cn } from "@/lib/utils";
import { postEmail } from "./api";
import { emailKey, people } from "./draft";
import { ImportDialog } from "./import-dialog";
import type { ListCount } from "./people-step";
import type { BroadcastRecipient } from "./types";

const PAGE = 50;
const NO_LIST = "\u0000none";

export function ContactsView({ contacts, lists, onEmailPeople, onEmailList, reload }: {
  contacts: BroadcastRecipient[];
  lists: ListCount[];
  onEmailPeople: (list: BroadcastRecipient[]) => void;
  onEmailList: (names: string[]) => void;
  reload: () => void;
}) {
  const [list, setList] = useState("");
  const [query, setQuery] = useState("");
  const [shown, setShown] = useState(PAGE);
  const [ticked, setTicked] = useState<string[]>([]);
  const [target, setTarget] = useState("");
  const [busy, setBusy] = useState(false);
  const [importing, setImporting] = useState(false);
  const [adding, setAdding] = useState(false);
  const [person, setPerson] = useState({ email: "", name: "", list: "" });
  const [removing, setRemoving] = useState<BroadcastRecipient[] | null>(null);

  const visible = useMemo(() => {
    const q = query.trim().toLowerCase();
    return contacts.filter((r) => {
      const name = (r.groupName || "").trim().toLowerCase();
      if (list === NO_LIST ? name : list && name !== list.toLowerCase()) return false;
      return !q || `${r.email} ${r.name} ${r.groupName ?? ""}`.toLowerCase().includes(q);
    });
  }, [contacts, list, query]);
  const tickedSet = useMemo(() => new Set(ticked), [ticked]);
  const picked = visible.filter((r) => tickedSet.has(emailKey(r.email)));
  const noList = contacts.filter((r) => !(r.groupName || "").trim()).length;
  const filled = lists.filter((l) => l.count > 0);

  const show = (next: string) => { setList(next); setShown(PAGE); setTicked([]); };

  async function run(payload: object, done: string) {
    setBusy(true);
    try {
      await postEmail(JSON.stringify(payload));
      toast.success(done);
      setTicked([]);
      reload();
      return true;
    } catch (cause) {
      toast.error(cause instanceof Error ? cause.message : "That could not be saved.");
      return false;
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="grid gap-4">
      <div className="flex flex-wrap items-center gap-2">
        <label className="relative min-w-0 flex-1 basis-60 sm:max-w-sm">
          <Search className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-muted-foreground" />
          <input value={query} onChange={(e) => { setQuery(e.target.value); setShown(PAGE); }} placeholder="Search name or email" aria-label="Search contacts" className="h-10 w-full border pr-3 pl-10 text-sm" />
        </label>
        <button type="button" onClick={() => setAdding(true)} className="cb-btn"><UserPlus className="size-4" /> Add person</button>
        <button type="button" onClick={() => setImporting(true)} className="cb-btn"><Upload className="size-4" /> Import a list</button>
        <button type="button" disabled={!visible.length} onClick={() => downloadCsv(`through-vacations-contacts-${indiaDate()}.csv`, ["Email", "Name", "List", "Added"], visible.map((r) => [r.email, r.name || "", r.groupName || "", r.createdAt || ""]))} className="cb-btn disabled:opacity-50"><Download className="size-4" /> Download</button>
      </div>

      <div className="flex flex-wrap gap-2" role="group" aria-label="Show a list">
        {[{ name: "", label: "All contacts", count: contacts.length }, ...filled.map((l) => ({ ...l, label: l.name })), ...(noList && filled.length ? [{ name: NO_LIST, label: "Not in a list", count: noList }] : [])].map((l) => (
          <button key={l.name} type="button" aria-pressed={list === l.name} onClick={() => show(l.name)} className={cn("min-h-10 rounded-full border px-4 text-sm font-medium transition", list === l.name ? "border-transparent bg-[var(--cb-pill)] text-[var(--cb-on-pill)]" : "bg-[var(--cb-float)] hover:bg-muted")}>{l.label} <span className="tabular-nums opacity-75">{l.count}</span></button>
        ))}
      </div>

      <div className="cb-pane overflow-hidden">
        <div className="flex min-h-[60px] flex-wrap items-center justify-between gap-2 border-b border-[var(--cb-line)] px-4 py-2.5">
          <label className="flex min-h-10 cursor-pointer items-center gap-3 text-sm font-medium">
            <input type="checkbox" disabled={!visible.length} checked={visible.length > 0 && picked.length === visible.length} onChange={(e) => setTicked(e.target.checked ? visible.map((r) => emailKey(r.email)) : [])} className="size-[18px] accent-[var(--cb-pill)]" />
            {picked.length ? `${people(picked.length)} selected` : people(visible.length)}
          </label>
          {picked.length > 0 ? (
            <div className="flex flex-wrap items-center gap-2">
              <button type="button" onClick={() => onEmailPeople(picked)} className="cb-btn cb-btn-ink cb-btn-sm"><Mail className="size-4" /> Email them</button>
              <select value={target} disabled={busy} aria-label="Move to a list" onChange={(e) => { const name = e.target.value; setTarget(""); if (name) void run({ action: "update_subscriber_group", emails: picked.map((r) => r.email), groupName: name === NO_LIST ? "" : name }, name === NO_LIST ? "Taken off their list" : `Moved to ${name}`); }} className="h-9 border px-2.5 text-[13px]">
                <option value="">Move to…</option>
                {lists.map((l) => <option key={l.name} value={l.name}>{l.name}</option>)}
                <option value={NO_LIST}>No list</option>
              </select>
              <button type="button" disabled={busy} onClick={() => setRemoving(picked)} className="cb-btn cb-btn-sm"><Trash2 className="size-4" /> Remove</button>
            </div>
          ) : visible.length > 0 && !query && list !== NO_LIST && (
            <button type="button" onClick={() => onEmailList(list ? [list] : [])} className="cb-btn cb-btn-sm"><Mail className="size-4" /> Email this list</button>
          )}
        </div>
        {visible.length === 0 ? (
          <p className="px-6 py-10 text-center text-sm text-muted-foreground">{contacts.length ? "No one matches." : "No contacts yet. People who join your newsletter appear here, and you can import a list."}</p>
        ) : (
          <ul className="divide-y divide-[var(--cb-line)]">
            {visible.slice(0, shown).map((r) => (
              <li key={r.email} className="cb-row flex items-center gap-3 pr-2 pl-4">
                <label className="flex min-h-[60px] min-w-0 flex-1 cursor-pointer items-center gap-3 py-2">
                  <input type="checkbox" checked={tickedSet.has(emailKey(r.email))} onChange={() => setTicked((prev) => (prev.includes(emailKey(r.email)) ? prev.filter((e) => e !== emailKey(r.email)) : [...prev, emailKey(r.email)]))} className="size-[18px] shrink-0 accent-[var(--cb-pill)]" />
                  <span className="min-w-0"><span className="block truncate text-sm font-semibold">{r.name || r.email}</span><span className="block truncate text-[13px] text-muted-foreground">{[r.name ? r.email : "", r.groupName].filter(Boolean).join(" · ")}</span></span>
                </label>
                <span className="hidden text-[13px] text-muted-foreground tabular-nums sm:block">{formatDay(r.createdAt)}</span>
                <button type="button" aria-label={`Email ${r.name || r.email}`} onClick={() => onEmailPeople([r])} className="grid size-10 place-items-center rounded-full text-muted-foreground hover:bg-[var(--cb-well)] hover:text-foreground"><Mail className="size-[18px]" /></button>
              </li>
            ))}
          </ul>
        )}
        {visible.length > shown && <div className="border-t border-[var(--cb-line)] p-3 text-center"><button type="button" onClick={() => setShown(shown + 100)} className="cb-btn cb-btn-sm">Show more ({visible.length - shown} left)</button></div>}
      </div>

      <Dialog open={adding} onOpenChange={setAdding}>
        <DialogContent className="sm:max-w-md">
          <DialogTitle className="font-display text-xl font-bold">Add a person</DialogTitle>
          <DialogDescription className="text-sm">They will get emails you send to their list.</DialogDescription>
          <form className="grid gap-4" onSubmit={async (e) => { e.preventDefault(); if (await run({ action: "add_subscriber", email: person.email, name: person.name, groupName: person.list }, `${person.name || person.email} added`)) { setPerson({ email: "", name: "", list: person.list }); setAdding(false); } }}>
            <label className="text-sm font-medium">Email<Input required type="email" autoComplete="off" value={person.email} onChange={(e) => setPerson({ ...person, email: e.target.value })} className="mt-1.5 h-11 text-base" /></label>
            <label className="text-sm font-medium">Name (optional)<Input autoComplete="off" value={person.name} maxLength={120} onChange={(e) => setPerson({ ...person, name: e.target.value })} className="mt-1.5 h-11 text-base" /></label>
            <label className="text-sm font-medium">List (optional)
              <select value={person.list} onChange={(e) => setPerson({ ...person, list: e.target.value })} className="mt-1.5 block h-11 w-full border px-3 text-sm"><option value="">No list</option>{lists.map((l) => <option key={l.name}>{l.name}</option>)}</select>
            </label>
            <div className="flex justify-end"><button type="submit" disabled={busy} className="cb-btn cb-btn-ink disabled:opacity-60">{busy ? "Adding…" : "Add person"}</button></div>
          </form>
        </DialogContent>
      </Dialog>

      <Dialog open={Boolean(removing)} onOpenChange={(open) => !open && !busy && setRemoving(null)}>
        <DialogContent showCloseButton={false} className="sm:max-w-md">
          <DialogTitle className="font-display text-xl font-bold">Remove {people(removing?.length ?? 0)}?</DialogTitle>
          <DialogDescription className="text-sm">They will no longer be in your contacts. Their bookings and accounts are not affected.</DialogDescription>
          <div className="mt-2 flex justify-end gap-2">
            <button type="button" disabled={busy} onClick={() => setRemoving(null)} className="cb-btn">Keep them</button>
            <button type="button" disabled={busy} onClick={async () => { if (removing && (await run({ action: "bulk_remove_subscribers", emails: removing.map((r) => r.email) }, `${people(removing.length)} removed`))) setRemoving(null); }} className="cb-btn cb-btn-ink disabled:opacity-60">Remove</button>
          </div>
        </DialogContent>
      </Dialog>

      <ImportDialog
        open={importing}
        mode="directory"
        lists={lists}
        listName={list === NO_LIST ? "" : list}
        onClose={() => setImporting(false)}
        onAdded={(added, _saved, name, writeNow) => {
          setImporting(false);
          reload();
          if (!writeNow) show(name);
          else onEmailPeople(added.map((c) => ({ email: c.email, name: c.name, meta: c.groupName || name || "Imported" })));
        }}
      />
    </div>
  );
}
