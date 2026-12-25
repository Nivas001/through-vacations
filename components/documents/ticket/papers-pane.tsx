"use client";

import { useEffect, useState } from "react";
import { Loader2, Lock } from "lucide-react";
import { toast } from "sonner";
import { KEEP_DAYS, type Papers } from "@/lib/documents/papers";
import type { Passenger } from "@/lib/documents/ticket";
import { plusDays } from "@/lib/travel/group-trips";
import { Notice, Pane } from "../../travel/booking/parts";
import { documentsApi, postDocuments, reasonOf } from "../api";
import { TextField } from "../fields";

const blank = (id: string): Papers => ({ id, born: "", passport: "", expires: "", country: "" });

/**
 * Passport details and dates of birth. They are read only when someone presses Show, saved by their own button, and
 * never kept in the browser or put in the quotation.
 */
export function PapersPane({ documentId, passengers, lastDay }: { documentId: string | null; passengers: Passenger[]; /** The last day of the trip, or "". */ lastDay: string }) {
  const [kept, setKept] = useState<number | null>(null);
  const [papers, setPapers] = useState<Papers[] | null>(null);
  const [changed, setChanged] = useState(false);
  const [asking, setAsking] = useState(false);
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState("");

  useEffect(() => {
    if (!documentId) return;
    const controller = new AbortController();
    documentsApi<{ kept: number }>(`papers?document=${encodeURIComponent(documentId)}`, { signal: controller.signal }).then((r) => setKept(r.kept)).catch((cause: unknown) => { if (!controller.signal.aborted) setProblem(reasonOf(cause)); });
    return () => controller.abort();
  }, [documentId]);

  async function run(action: () => Promise<void>) {
    setBusy(true);
    setProblem("");
    try { await action(); } catch (cause) { setProblem(reasonOf(cause)); } finally { setBusy(false); }
  }
  const open = () => run(async () => setPapers((await documentsApi<{ papers: Papers[] }>(`papers?document=${encodeURIComponent(documentId!)}&open=1`)).papers));
  const save = () => run(async () => {
    const rows = named.map((p) => of(p.id));
    const result = await postDocuments<{ kept: number }>("papers", { document: documentId, papers: rows });
    setKept(result.kept);
    setChanged(false);
    toast.success(result.kept ? "Passport details saved." : "Passport details erased.");
  });
  const erase = () => run(async () => {
    await documentsApi(`papers?id=${encodeURIComponent(documentId!)}`, { method: "DELETE" });
    setKept(0);
    setPapers(null);
    setChanged(false);
    setAsking(false);
    toast.success("Passport details erased.");
  });

  const named = passengers.filter((p) => p.name.trim());
  const of = (id: string) => papers?.find((p) => p.id === id) ?? blank(id);
  const update = (id: string, patch: Partial<Papers>) => {
    setPapers((all) => [...(all ?? []).filter((p) => p.id !== id), { ...of(id), ...patch }]);
    setChanged(true);
  };
  return (
    <Pane title="Passport details">
      <p className="mt-1 flex items-start gap-2 text-sm text-[var(--cb-muted)]"><Lock aria-hidden className="mt-0.5 size-4 shrink-0" /> <span>Only for booking. Never on the quotation, the PDF or the customer&apos;s link. Erased by itself {KEEP_DAYS} days after the trip. Your team&apos;s history shows who opened them.</span></p>
      {!documentId ? <p className="mt-3 text-sm">Save the quotation first, then add passport details here.</p>
        : papers === null ? (
          <div className="mt-3 flex flex-wrap items-center gap-3 text-sm">
            <span>{kept === null ? "Checking…" : kept ? `Kept for ${kept === 1 ? "1 passenger" : `${kept} passengers`}.` : "None added."}</span>
            {kept !== null && <button type="button" disabled={busy} onClick={() => void open()} className="cb-btn cb-btn-sm">{busy && <Loader2 className="size-3.5 animate-spin" />} {kept ? "Show them" : "Add them"}</button>}
          </div>
        ) : !named.length ? <p className="mt-3 text-sm">Add the passengers&apos; names above first.</p> : (
          <>
            <ul className="mt-4 space-y-4">
              {named.map((p) => {
                const own = of(p.id);
                const soon = own.expires && lastDay && own.expires < plusDays(lastDay, 182);
                return (
                  <li key={p.id} aria-label={p.name} className="rounded-2xl border border-[var(--cb-line)] p-4">
                    <p className="text-sm font-bold">{p.name}</p>
                    <div className="mt-3 grid gap-4 sm:grid-cols-4">
                      <TextField label="Date of birth" type="date" autoComplete="off" value={own.born} onChange={(born) => update(p.id, { born })} />
                      <TextField label="Passport number" autoComplete="off" value={own.passport} maxLength={20} onChange={(passport) => update(p.id, { passport: passport.toUpperCase() })} />
                      <TextField label="Expires" type="date" autoComplete="off" value={own.expires} onChange={(expires) => update(p.id, { expires })} />
                      <TextField label="Country" autoComplete="off" value={own.country} maxLength={60} placeholder="India" onChange={(country) => update(p.id, { country })} />
                    </div>
                    {soon && <Notice tone="warn" className="mt-3">{own.expires <= lastDay ? "This passport expires before the trip ends." : "This passport expires less than 6 months after the trip. Many countries refuse that."}</Notice>}
                  </li>
                );
              })}
            </ul>
            {changed && <Notice tone="warn" className="mt-3">Save these with the button below before you leave this step. “Save draft” does not include them.</Notice>}
            <div className="mt-3 flex flex-wrap gap-2">
              <button type="button" disabled={busy || !changed} onClick={() => void save()} className="cb-btn cb-btn-ink cb-btn-sm disabled:opacity-50">Save passport details</button>
              {!changed && <button type="button" disabled={busy} onClick={() => setPapers(null)} className="cb-btn cb-btn-sm">Hide</button>}
              {Boolean(kept) && (asking
                ? <><button type="button" disabled={busy} onClick={() => setAsking(false)} className="cb-btn cb-btn-sm">Keep</button><button type="button" disabled={busy} onClick={() => void erase()} className="cb-btn cb-btn-ink cb-btn-sm">Erase for good</button></>
                : <button type="button" disabled={busy} onClick={() => setAsking(true)} className="cb-btn cb-btn-sm">Erase now</button>)}
            </div>
          </>
        )}
      {problem && <Notice tone="bad" className="mt-3"><span role="alert">{problem}</span></Notice>}
    </Pane>
  );
}
