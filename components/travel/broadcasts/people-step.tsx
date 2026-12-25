"use client";

import { useMemo, useState } from "react";
import { Compass, ListChecks, Search, Upload, UserCheck, Users, X } from "lucide-react";
import { toast } from "sonner";
import { Textarea } from "@/components/ui/textarea";
import { parseBulkEmails } from "@/lib/travel/bulk-email-parser";
import { formatDay } from "@/lib/travel/dates";
import { cn } from "@/lib/utils";
import { emailKey, mergePeople, people, type EmailDraft } from "./draft";
import type { AudienceKind, BroadcastMeta, BroadcastRecipient } from "./types";

export type ListCount = { name: string; count: number };

const CHOICES: { id: AudienceKind; label: string; note: string; icon: React.ComponentType<{ className?: string }> }[] = [
  { id: "subscribers", label: "Contact lists", note: "Your newsletter and imported lists", icon: Users },
  { id: "departure", label: "A group trip", note: "Everyone booked on one trip", icon: Compass },
  { id: "users", label: "Customers", note: "Everyone with an account", icon: UserCheck },
  { id: "custom", label: "Choose people", note: "Pick, paste or import addresses", icon: ListChecks },
];

/** A searchable tick list of people. Long lists show the first 100 matches, so searching stays quick. */
function TickList({ list, ticked, onToggle, label }: { list: BroadcastRecipient[]; ticked: (email: string) => boolean; onToggle: (person: BroadcastRecipient) => void; label: string }) {
  const [query, setQuery] = useState("");
  const q = query.trim().toLowerCase();
  const found = q ? list.filter((r) => `${r.email} ${r.name} ${r.groupName ?? ""}`.toLowerCase().includes(q)) : list;
  return (
    <div className="overflow-hidden rounded-xl border bg-[var(--cb-float)]">
      <label className="relative block border-b">
        <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
        <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search name or email" aria-label={label} className="h-11 w-full pr-3 pl-10 text-sm outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-inset" style={{ borderRadius: 0, background: "transparent" }} />
      </label>
      <ul className="max-h-72 divide-y overflow-y-auto">
        {found.slice(0, 100).map((r) => (
          <li key={r.email}>
            <label className="flex min-h-11 cursor-pointer items-center gap-3 px-3 py-2 text-sm hover:bg-muted/60">
              <input type="checkbox" checked={ticked(r.email)} onChange={() => onToggle(r)} className="size-[18px] shrink-0 accent-[var(--cb-pill)]" />
              <span className="min-w-0 flex-1">
                <span className="block truncate font-medium">{r.name || r.email}</span>
                {r.name && <span className="block truncate text-[13px] text-muted-foreground">{r.email}</span>}
              </span>
              {r.groupName && <span className="hidden shrink-0 text-[13px] text-muted-foreground sm:block">{r.groupName}</span>}
            </label>
          </li>
        ))}
        {found.length === 0 && <li className="px-3 py-6 text-center text-sm text-muted-foreground">No one matches.</li>}
      </ul>
      {found.length > 100 && <p className="border-t px-3 py-2 text-[13px] text-muted-foreground">Showing 100 of {found.length}. Search to find someone.</p>}
    </div>
  );
}

export function PeopleStep({ draft, change, meta, lists, audience, excluded, setExcluded, loadingRoster, onImport }: {
  draft: EmailDraft;
  change: (patch: Partial<EmailDraft>) => void;
  meta: BroadcastMeta;
  lists: ListCount[];
  audience: BroadcastRecipient[];
  excluded: string[];
  setExcluded: (emails: string[]) => void;
  loadingRoster: boolean;
  onImport: () => void;
}) {
  const [checking, setChecking] = useState(false);
  const [pasted, setPasted] = useState("");
  const contacts = meta.audiences.subscribers.recipients;
  const users = meta.audiences.users.recipients;
  const left = useMemo(() => new Set(excluded), [excluded]);
  const count = audience.filter((r) => !left.has(emailKey(r.email))).length;
  const chosen = useMemo(() => new Set(draft.chosen.map((r) => emailKey(r.email))), [draft.chosen]);
  /** Everyone already known: contacts first, then customers who are not contacts. */
  const known = useMemo(() => {
    const seen = new Set(contacts.map((r) => emailKey(r.email)));
    return [...contacts, ...users.filter((r) => !seen.has(emailKey(r.email)))];
  }, [contacts, users]);
  const filled = lists.filter((l) => l.count > 0);

  /** Another audience starts with everyone ticked. */
  const audienceChange = (patch: Partial<EmailDraft>) => { setChecking(false); change({ ...patch, excluded: [], savedFor: null }); };

  function addPasted() {
    const { valid, invalid } = parseBulkEmails(pasted);
    if (!valid.length) return toast.error("No email address found in that text.");
    audienceChange({ chosen: mergePeople(draft.chosen, valid) });
    setPasted("");
    toast.success(`${people(valid.length)} added${invalid.length ? `, ${invalid.length} not readable` : ""}`);
  }

  return (
    <div className="grid gap-6">
      <fieldset>
        <legend className="sr-only">Who should get this email?</legend>
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
          {CHOICES.map(({ id, label, note, icon: Icon }) => (
            <label key={id} className={cn("relative flex cursor-pointer items-start gap-3 rounded-2xl border p-4 transition has-focus-visible:ring-2 has-focus-visible:ring-ring", draft.audienceKind === id ? "border-[var(--cb-pill)] bg-[var(--cb-well)] ring-1 ring-[var(--cb-pill)]" : "bg-[var(--cb-float)] hover:bg-muted/50")}>
              <input type="radio" name="audience" checked={draft.audienceKind === id} onChange={() => audienceChange({ audienceKind: id })} className="sr-only" />
              <Icon className="mt-0.5 size-5 shrink-0" />
              <span>
                <span className="block text-base font-semibold">{label}</span>
                <span className="mt-0.5 block text-[13px] text-muted-foreground">{note}</span>
              </span>
            </label>
          ))}
        </div>
      </fieldset>

      {draft.audienceKind === "subscribers" && (
        <fieldset>
          <legend className="text-sm font-semibold">Which lists?</legend>
          <div className="mt-2.5 flex flex-wrap gap-2">
            {[{ name: "", count: contacts.length }, ...filled, ...draft.lists.filter((n) => !filled.some((l) => l.name.toLowerCase() === n.toLowerCase())).map((name) => ({ name, count: 0 }))].map((l) => {
              const on = l.name ? draft.lists.some((n) => n.toLowerCase() === l.name.toLowerCase()) : !draft.lists.length;
              return (
                <button
                  key={l.name || "all"}
                  type="button"
                  aria-pressed={on}
                  onClick={() => audienceChange({ lists: !l.name ? [] : on ? draft.lists.filter((n) => n.toLowerCase() !== l.name.toLowerCase()) : [...draft.lists, l.name] })}
                  className={cn("min-h-10 rounded-full border px-4 text-sm font-medium transition", on ? "border-transparent bg-[var(--cb-pill)] text-[var(--cb-on-pill)]" : "bg-[var(--cb-float)] hover:bg-muted")}
                >
                  {l.name || "All contacts"} <span className="tabular-nums opacity-75">{l.count}</span>
                </button>
              );
            })}
          </div>
          {filled.length === 0 && <p className="mt-2.5 text-[13px] text-muted-foreground">Lists you import under Contacts appear here.</p>}
        </fieldset>
      )}

      {draft.audienceKind === "departure" && (
        <div className="grid max-w-xl gap-3">
          {meta.departures.length === 0 ? <p className="text-sm text-muted-foreground">There are no group trips yet.</p> : (
            <label className="text-sm font-semibold">
              Which trip?
              <select value={draft.departureId} onChange={(e) => audienceChange({ departureId: e.target.value })} className="mt-1.5 block h-11 w-full border px-3 text-sm font-normal">
                <option value="">Choose a trip</option>
                {meta.departures.map((d) => <option key={d.id} value={d.id}>{d.packageTitle}, {formatDay(d.startDate)} ({people(d.confirmedEmails)} confirmed)</option>)}
              </select>
            </label>
          )}
          <label className="flex min-h-11 cursor-pointer items-center gap-3 text-sm">
            <input type="checkbox" checked={draft.includeHeld} onChange={(e) => audienceChange({ includeHeld: e.target.checked })} className="size-[18px] accent-[var(--cb-pill)]" />
            Also include people who have only blocked seats
          </label>
        </div>
      )}

      {draft.audienceKind === "custom" && (
        <div className="grid gap-5 lg:grid-cols-2">
          <div>
            <p className="mb-2 text-sm font-semibold">Pick from people you know</p>
            <TickList label="Search contacts and customers" list={known} ticked={(e) => chosen.has(emailKey(e))} onToggle={(r) => audienceChange({ chosen: chosen.has(emailKey(r.email)) ? draft.chosen.filter((c) => emailKey(c.email) !== emailKey(r.email)) : mergePeople(draft.chosen, [r]) })} />
          </div>
          <div>
            <label htmlFor="email-paste" className="text-sm font-semibold">Or paste addresses</label>
            <Textarea id="email-paste" rows={5} value={pasted} onChange={(e) => setPasted(e.target.value)} className="mt-2 text-sm" placeholder={"Asha Raman, asha@example.com\nkarthik@example.com"} />
            <div className="mt-2.5 flex flex-wrap gap-2">
              <button type="button" onClick={addPasted} disabled={!pasted.trim()} className="cb-btn cb-btn-sm disabled:opacity-50">Add these</button>
              <button type="button" onClick={onImport} className="cb-btn cb-btn-sm"><Upload className="size-4" /> Import a file</button>
            </div>
            {draft.chosen.length > 0 && (
              <div className="mt-4">
                <div className="flex items-center justify-between gap-2">
                  <p className="text-sm font-semibold">Chosen: {people(draft.chosen.length)}</p>
                  <button type="button" onClick={() => audienceChange({ chosen: [] })} className="min-h-10 px-2 text-sm font-medium underline underline-offset-4">Clear</button>
                </div>
                <ul className="mt-1.5 flex max-h-44 flex-wrap gap-1.5 overflow-y-auto">
                  {draft.chosen.slice(0, 60).map((r) => (
                    <li key={r.email} className="inline-flex max-w-full items-center gap-1 rounded-full bg-[var(--cb-well)] py-0.5 pr-0.5 pl-3 text-[13px]">
                      <span className="truncate">{r.name || r.email}</span>
                      <button type="button" aria-label={`Remove ${r.name || r.email}`} onClick={() => audienceChange({ chosen: draft.chosen.filter((c) => c.email !== r.email) })} className="grid size-7 shrink-0 place-items-center rounded-full hover:bg-[var(--cb-line)]"><X className="size-3.5" /></button>
                    </li>
                  ))}
                  {draft.chosen.length > 60 && <li className="self-center px-2 text-[13px] text-muted-foreground">and {draft.chosen.length - 60} more</li>}
                </ul>
              </div>
            )}
          </div>
        </div>
      )}

      <section aria-label="People who will get this email" className="rounded-2xl bg-[var(--cb-well)] p-4 sm:p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <p role="status" className="text-lg font-semibold">
            {loadingRoster ? "Finding people on this trip…" : count ? `${people(count)} will get this email` : "No one is selected yet"}
            {!loadingRoster && excluded.length > 0 && audience.length > count && <span className="block text-sm font-normal text-muted-foreground">{people(audience.length - count)} left out</span>}
          </p>
          {audience.length > 0 && <button type="button" aria-expanded={checking} onClick={() => setChecking(!checking)} className="cb-btn cb-btn-sm">{checking ? "Hide names" : "See names"}</button>}
        </div>
        {checking && audience.length > 0 && (
          <div className="mt-4">
            <div className="mb-2 flex flex-wrap items-center justify-between gap-2 text-sm">
              <p className="text-muted-foreground">Untick anyone who should not get it.</p>
              <span className="flex gap-1">
                <button type="button" onClick={() => setExcluded([])} className="min-h-10 px-2 font-medium underline underline-offset-4">Tick all</button>
                <button type="button" onClick={() => setExcluded(audience.map((r) => emailKey(r.email)))} className="min-h-10 px-2 font-medium underline underline-offset-4">Untick all</button>
              </span>
            </div>
            <TickList label="Search the people getting this email" list={audience} ticked={(e) => !left.has(emailKey(e))} onToggle={(r) => setExcluded(left.has(emailKey(r.email)) ? excluded.filter((e) => e !== emailKey(r.email)) : [...excluded, emailKey(r.email)])} />
          </div>
        )}
      </section>
    </div>
  );
}
