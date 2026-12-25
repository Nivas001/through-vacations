"use client";

import { useEffect, useState } from "react";
import { Loader2, MessageCircle, Plus } from "lucide-react";
import { toast } from "sonner";
import { ListSkeleton } from "@/components/ui/loading-skeletons";
import { Input } from "@/components/ui/input";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { PERMISSIONS, permissionsOf, ROLES, STAFF_EXTRAS, type Permission, type Role, type StaffExtra } from "@/lib/auth/permissions";
import { formatDay, formatDayTime } from "@/lib/travel/dates";
import type { Activity, TeamPerson } from "@/lib/travel/team";
import { AskDialog, Field, FIELD, FOCUS, Notice, Pane, SELECT, type Question } from "../booking/parts";
import { Land, RiseTitle, Segmented } from "../corbel/primitives";
import { useMember } from "./access";

async function teamApi<T>(path = "", init?: RequestInit): Promise<T> {
  const res = await fetch(`/api/team${path}`, { cache: "no-store", ...init }).catch(() => {
    if (init?.signal?.aborted) throw new DOMException("Stopped", "AbortError");
    throw new Error("No connection. Check your internet, then try again.");
  });
  const body = (await res.json().catch(() => null)) as (T & { error?: string }) | null;
  if (!res.ok || !body) throw new Error(body?.error ?? "That didn't work. Please try again.");
  return body;
}
const reasonOf = (cause: unknown) => (cause instanceof Error ? cause.message : "That didn't work. Please try again.");

/** What someone can do beyond the everyday work, in a few words. */
function accessOf(person: TeamPerson): string {
  if (person.role !== "staff") return ROLES[person.role].about;
  return person.extra.length ? `Everyday work, and can also: ${person.extra.map((e) => PERMISSIONS[e].label.toLowerCase()).join(", ")}.` : "Everyday work only.";
}

/** Who can open this admin, what each may do, and what they did. Owners only. */
export function TeamDesk() {
  const [view, setView] = useState<"people" | "history">("people");
  const [people, setPeople] = useState<TeamPerson[] | null>(null);
  const [problem, setProblem] = useState("");
  const [attempt, setAttempt] = useState(0);
  const [editing, setEditing] = useState<TeamPerson | "new" | null>(null);

  useEffect(() => {
    const controller = new AbortController();
    teamApi<{ people: TeamPerson[] }>("", { signal: controller.signal })
      .then((r) => { setPeople(r.people); setProblem(""); })
      .catch((cause: unknown) => { if (!controller.signal.aborted) setProblem(reasonOf(cause)); });
    return () => controller.abort();
  }, [attempt]);

  return (
    <section className="space-y-6">
      <RiseTitle
        title="Team" subtitle="Who can open this admin, and what each person can do."
        actions={<button type="button" disabled={!people} onClick={() => setEditing("new")} className="cb-btn cb-btn-ink disabled:opacity-60"><Plus className="size-4" /> Add person</button>}
      />
      {problem && <Notice tone="bad" className="flex flex-wrap items-center justify-between gap-2"><span role="alert">{problem}</span><button type="button" className="cb-btn cb-btn-sm" onClick={() => setAttempt((n) => n + 1)}>Try again</button></Notice>}
      {!people && !problem && <ListSkeleton label="Loading the team…" />}
      {people && (
        <>
          <Land delay={0.04}><Segmented layoutId="cb-team-view" value={view} onChange={(v) => setView(v as typeof view)} items={[{ id: "people", label: "People" }, { id: "history", label: "What everyone did" }]} /></Land>
          {view === "people" ? <><People people={people} onOpen={setEditing} /><RolesPane /></> : <History people={people} />}
        </>
      )}
      {editing && <PersonDialog key={editing === "new" ? "new" : editing.email} person={editing === "new" ? null : editing} onSaved={setPeople} onClose={() => setEditing(null)} />}
    </section>
  );
}

function People({ people, onOpen }: { people: TeamPerson[]; onOpen: (person: TeamPerson) => void }) {
  const me = useMember();
  return (
    <ul aria-label="Team" className="cb-pane divide-y divide-[var(--cb-line)] overflow-hidden">
      {people.map((person) => (
        <li key={person.email} className="flex flex-wrap items-center justify-between gap-x-6 gap-y-3 px-4 py-4 sm:px-6">
          <div className="min-w-0 flex-1 basis-64">
            <p className="text-base font-semibold break-words">{person.name}{person.email === me.email && <span className="font-normal text-[var(--cb-muted)]"> (you)</span>} <span className="ml-1 rounded-full bg-[var(--cb-well)] px-2.5 py-0.5 text-[13px] font-medium">{ROLES[person.role].label}</span></p>
            {person.name !== person.email && <p className="text-sm break-all text-[var(--cb-muted)]">{person.email}</p>}
            <p className="mt-1 text-sm">{accessOf(person)}</p>
          </div>
          <p className="text-[13px] text-[var(--cb-muted)]">{person.lastSeen ? `Last active ${formatDay(person.lastSeen)}` : person.hasAccount ? "Signed out" : "Hasn't signed in yet"}</p>
          {person.fixed || person.email === me.email ? (
            <p className="w-32 text-right text-[13px] text-[var(--cb-muted)]">{person.fixed ? "Always an owner" : "Your own access"}</p>
          ) : <button type="button" aria-label={`Change ${person.name}`} onClick={() => onOpen(person)} className="cb-btn cb-btn-sm w-24">Change</button>}
        </li>
      ))}
    </ul>
  );
}

const OPEN_TO_ALL = "Bookings, payments, enquiries, customers, group trips, quotations and vouchers";
function RolesPane() {
  const roles = Object.keys(ROLES) as Role[];
  const answer = (role: Role, permission: Permission) => (permissionsOf(role).includes(permission) ? "Yes" : role === "staff" && (STAFF_EXTRAS as readonly Permission[]).includes(permission) ? "If switched on" : "No");
  const rows: [string, string, string[]][] = [
    ["Everyday work", OPEN_TO_ALL, roles.map(() => "Yes")],
    ...(Object.keys(PERMISSIONS) as Permission[]).map((p): [string, string, string[]] => [PERMISSIONS[p].label, PERMISSIONS[p].about, roles.map((role) => answer(role, p))]),
  ];
  return (
    <Pane title="What each role can do">
      <div className="-mx-4 mt-3 overflow-x-auto px-4 sm:mx-0 sm:px-0">
        <table className="w-full min-w-[34rem] text-left text-sm">
          <thead><tr className="border-b border-[var(--cb-line)]"><th scope="col" className="py-2 pr-4 font-medium text-[var(--cb-muted)]">What</th>{roles.map((role) => <th key={role} scope="col" className="w-28 py-2 pr-2 font-semibold">{ROLES[role].label}</th>)}</tr></thead>
          <tbody className="divide-y divide-[var(--cb-line)]">
            {rows.map(([label, about, answers]) => (
              <tr key={label}>
                <th scope="row" className="py-3 pr-4 font-normal"><span className="block font-semibold">{label}</span><span className="block text-[13px] text-[var(--cb-muted)]">{about}</span></th>
                {answers.map((a, i) => <td key={i} className={a === "Yes" ? "pr-2 font-semibold" : "pr-2 text-[var(--cb-muted)]"}>{a}</td>)}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </Pane>
  );
}

type Form = { name: string; email: string; role: Role; extra: StaffExtra[]; invite: boolean };

function PersonDialog({ person, onSaved, onClose }: { person: TeamPerson | null; onSaved: (people: TeamPerson[]) => void; onClose: () => void }) {
  const [form, setForm] = useState<Form>({ name: person?.name ?? "", email: person?.email ?? "", role: person?.role ?? "staff", extra: person?.extra ?? [], invite: !person });
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState("");
  const [question, setQuestion] = useState<Question | null>(null);
  const [added, setAdded] = useState("");
  const set = (patch: Partial<Form>) => setForm((f) => ({ ...f, ...patch }));

  async function save() {
    setBusy(true);
    setProblem("");
    try {
      const { people, email } = await teamApi<{ people: TeamPerson[]; email: { sent: boolean; reason?: string } | null }>("", {
        method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ ...form, savedAt: person?.savedAt ?? null }),
      });
      onSaved(people);
      if (person) { toast.success(`${form.name.trim()} saved.`); return onClose(); }
      setAdded(email?.sent ? `An email with the sign-in link went to ${form.email.trim()}.` : email ? `The email was not sent: ${email.reason ?? "please try again."} Send the link yourself instead.` : "No email was sent. Send them the link yourself.");
    } catch (cause) {
      setProblem(reasonOf(cause));
    } finally {
      setBusy(false);
    }
  }
  const askRemove = () => setQuestion({
    title: `Remove ${person!.name}?`, text: "They can't open the admin any more, starting now. Everything they made stays.", confirm: "Remove",
    run: async () => {
      try {
        onSaved((await teamApi<{ people: TeamPerson[] }>(`?email=${encodeURIComponent(person!.email)}`, { method: "DELETE" })).people);
        toast.success(`${person!.name} removed from the team.`);
        onClose();
      } catch (cause) {
        setProblem(reasonOf(cause));
      }
    },
  });
  const link = typeof window === "undefined" ? "" : `${window.location.origin}/admin/website`;
  const message = `Hello ${form.name.trim()}, you can now open the Through Vacations admin: ${link}\nSign in with ${form.email.trim()}, using Google or the code emailed to you.`;

  return (
    <>
      <AskDialog question={question} onClose={() => setQuestion(null)} />
      <Dialog open={!question} onOpenChange={(open) => { if (!open && !busy && !question) onClose(); }}>
        <DialogContent showCloseButton={false} className="max-h-[92dvh] overflow-y-auto p-5 sm:max-w-lg">
          <DialogTitle className="font-display text-xl font-bold">{added ? `${form.name.trim()} is in the team` : person ? person.name : "Add a person"}</DialogTitle>
          <DialogDescription className="text-sm">{added || (person ? person.email : "They sign in with this email address. There is no password to share.")}</DialogDescription>
          {added ? (
            <div className="flex flex-wrap justify-end gap-2">
              <a href={`https://wa.me/?text=${encodeURIComponent(message)}`} target="_blank" rel="noreferrer" className="cb-btn"><MessageCircle className="size-4" /> Send the link on WhatsApp</a>
              <button type="button" onClick={onClose} className="cb-btn cb-btn-ink">Done</button>
            </div>
          ) : (
            <form className="space-y-4" onSubmit={(e) => { e.preventDefault(); void save(); }}>
              <Field label="Name"><Input className={FIELD} value={form.name} maxLength={80} autoComplete="off" onChange={(e) => set({ name: e.target.value })} /></Field>
              {!person && <Field label="Email they sign in with"><Input type="email" className={FIELD} value={form.email} maxLength={254} autoComplete="off" onChange={(e) => set({ email: e.target.value })} /></Field>}
              <fieldset>
                <legend className="text-sm font-medium">Role</legend>
                <div className="mt-1.5 space-y-2">
                  {(["staff", "manager", "owner"] as Role[]).map((role) => (
                    <label key={role} className="flex cursor-pointer items-start gap-3 rounded-2xl border border-[var(--cb-line-2)] px-4 py-3 text-sm has-checked:border-[var(--cb-text)] has-checked:bg-[var(--cb-well)]">
                      <input type="radio" name="role" checked={form.role === role} onChange={() => set({ role })} className={`mt-0.5 size-4 shrink-0 accent-[var(--cb-text)] ${FOCUS}`} />
                      <span><span className="block font-semibold">{ROLES[role].label}</span><span className="text-[var(--cb-muted)]">{ROLES[role].about}</span></span>
                    </label>
                  ))}
                </div>
              </fieldset>
              {form.role === "staff" && (
                <fieldset>
                  <legend className="text-sm font-medium">Also allow</legend>
                  <div className="mt-1 divide-y divide-[var(--cb-line)]">
                    {STAFF_EXTRAS.map((extra) => (
                      <label key={extra} className="flex cursor-pointer items-start gap-3 py-2.5 text-sm">
                        <input type="checkbox" checked={form.extra.includes(extra)} onChange={(e) => set({ extra: e.target.checked ? [...form.extra, extra] : form.extra.filter((x) => x !== extra) })} className={`mt-0.5 size-4 shrink-0 accent-[var(--cb-text)] ${FOCUS}`} />
                        <span><span className="block font-semibold">{PERMISSIONS[extra].label}</span><span className="text-[var(--cb-muted)]">{PERMISSIONS[extra].about}</span></span>
                      </label>
                    ))}
                  </div>
                </fieldset>
              )}
              {form.role === "owner" && <Notice tone="warn">An owner can change bank details, and add or remove other people, including you.</Notice>}
              {!person && (
                <label className="flex cursor-pointer items-center gap-3 text-sm"><input type="checkbox" checked={form.invite} onChange={(e) => set({ invite: e.target.checked })} className={`size-4 shrink-0 accent-[var(--cb-text)] ${FOCUS}`} /> Email them the sign-in link now</label>
              )}
              {problem && <Notice tone="bad"><span role="alert">{problem}</span></Notice>}
              <div className="flex flex-wrap justify-end gap-2">
                {person && <button type="button" disabled={busy} onClick={askRemove} className="cb-btn mr-auto text-[var(--cb-down)]">Remove from team</button>}
                <button type="button" disabled={busy} onClick={onClose} className="cb-btn">Cancel</button>
                <button type="submit" disabled={busy || !form.name.trim() || !form.email.trim()} className="cb-btn cb-btn-ink disabled:opacity-60">{busy ? <Loader2 className="size-4 animate-spin" /> : null} {person ? "Save" : "Add to team"}</button>
              </div>
            </form>
          )}
        </DialogContent>
      </Dialog>
    </>
  );
}

function History({ people }: { people: TeamPerson[] }) {
  const [who, setWho] = useState("");
  const [page, setPage] = useState<{ activity: Activity[]; hasMore: boolean } | null>(null);
  const [problem, setProblem] = useState("");
  const [busy, setBusy] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const path = (offset: number) => `?${new URLSearchParams({ show: "history", who, offset: String(offset) })}`;
  const first = path(0);
  useEffect(() => {
    const controller = new AbortController();
    teamApi<{ activity: Activity[]; hasMore: boolean }>(first, { signal: controller.signal })
      .then((next) => { setPage(next); setProblem(""); })
      .catch((cause: unknown) => { if (!controller.signal.aborted) setProblem(reasonOf(cause)); });
    return () => controller.abort();
  }, [first, attempt]);

  async function more() {
    setBusy(true);
    try {
      const next = await teamApi<{ activity: Activity[]; hasMore: boolean }>(path(page!.activity.length));
      setPage({ hasMore: next.hasMore, activity: [...page!.activity, ...next.activity] });
    } catch (cause) {
      toast.error(reasonOf(cause));
    } finally {
      setBusy(false);
    }
  }
  const nameOf = (email: string) => people.find((p) => p.email === email)?.name ?? email;
  return (
    <Pane
      title="What everyone did"
      aside={
        <select aria-label="Show one person" value={who} onChange={(e) => setWho(e.target.value)} className={`${SELECT} ${FOCUS} !mt-0 !w-auto max-w-full`}>
          <option value="">Everyone</option>
          {people.map((p) => <option key={p.email} value={p.email}>{p.name}</option>)}
          <option value="Customer">Customers, on their quotation page</option>
        </select>
      }
    >
      <p className="mt-1 text-sm text-[var(--cb-muted)]">Bookings, payments, enquiries, quotations, vouchers, the website, email campaigns and the team. Kept from the day this page was added; quotations go back further.</p>
      {problem && <Notice tone="bad" className="mt-3 flex flex-wrap items-center justify-between gap-2"><span role="alert">{problem}</span><button type="button" className="cb-btn cb-btn-sm" onClick={() => setAttempt((n) => n + 1)}>Try again</button></Notice>}
      {!page && !problem && <ListSkeleton label="Loading history…" className="mt-4" />}
      {page?.activity.length === 0 && <p className="mt-4 text-sm">Nothing yet.</p>}
      {page && page.activity.length > 0 && (
        <ul className="mt-3 divide-y divide-[var(--cb-line)]">
          {page.activity.map((a, i) => (
            <li key={i} className="grid gap-x-6 gap-y-0.5 py-3 text-sm sm:grid-cols-[10rem_minmax(0,1fr)_11rem]">
              <span className="font-semibold break-words">{nameOf(a.who)}</span>
              <span className="break-words">{a.what}{a.about && <> <span className="whitespace-nowrap text-[var(--cb-muted)]">· {a.about}</span></>}</span>
              <span className="text-[13px] text-[var(--cb-muted)] sm:text-right">{formatDayTime(a.at)}</span>
            </li>
          ))}
        </ul>
      )}
      {page?.hasMore && <button type="button" disabled={busy} onClick={() => void more()} className="cb-btn cb-btn-sm mt-3">{busy ? "Loading…" : "Show more"}</button>}
    </Pane>
  );
}
