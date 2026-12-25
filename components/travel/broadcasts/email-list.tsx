"use client";

import { useState } from "react";
import { Copy, MoreHorizontal, PenLine, Trash2, XCircle } from "lucide-react";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { Segmented, StatusDot } from "../corbel/primitives";
import { people } from "./draft";
import { formatIstDateTime, type BroadcastCampaign, type BroadcastStatus } from "./types";

export type EmailFilter = "all" | "scheduled" | "draft" | "sent";

const STATUS: Record<BroadcastStatus, { label: string; tone: "success" | "warn" | "danger" | "info" | "neutral" }> = {
  draft: { label: "Draft", tone: "neutral" },
  scheduled: { label: "Scheduled", tone: "info" },
  sending: { label: "Sending", tone: "warn" },
  sent: { label: "Sent", tone: "success" },
  partial: { label: "Partly sent", tone: "warn" },
  failed: { label: "Not sent", tone: "danger" },
  cancelled: { label: "Cancelled", tone: "neutral" },
};
const inFilter = (status: BroadcastStatus, filter: EmailFilter) => filter === "all" || (filter === "sent" ? !["draft", "scheduled"].includes(status) : status === filter);

/** The server names audiences for its own records; this is how the team would say it. */
const audienceName = (c: BroadcastCampaign) =>
  c.audienceLabel.replace(/^Category: /, "").replace(/^Categories \(\d+\): /, "").replace(/^Newsletter & Contact Lists$/, "All contacts").replace(/^All Registered Users$/, "Customers").replace(/^Custom Pick \(\d+\)$/, "People you chose").replace(/^Stranger Trip: /, "");

const subjectText = (c: BroadcastCampaign) => c.subject.replace(/\{\{\s*name\s*\}\}/gi, "[their name]");

function detail(c: BroadcastCampaign): string {
  if (c.status === "scheduled") return `Goes to ${people(c.recipientCount)} on ${formatIstDateTime(c.scheduledFor)}`;
  if (c.status === "draft") return `Last changed ${formatIstDateTime(c.updatedAt)}`;
  if (c.status === "sending") return `Going to ${people(c.recipientCount)} now`;
  if (c.status === "cancelled") return `Cancelled ${formatIstDateTime(c.updatedAt)}`;
  const reached = c.failedCount ? `${c.sentCount} of ${people(c.sentCount + c.failedCount)} reached` : `Reached ${people(c.sentCount)}`;
  return `${reached} on ${formatIstDateTime(c.sentAt || c.createdAt)}`;
}

export function EmailList({ campaigns, filter, onFilter, onOpen, onAction, onNew }: {
  campaigns: BroadcastCampaign[];
  filter: EmailFilter;
  onFilter: (next: EmailFilter) => void;
  onOpen: (campaign: BroadcastCampaign, copy: boolean) => void;
  onAction: (action: "cancel" | "delete", campaign: BroadcastCampaign) => Promise<void>;
  onNew: () => void;
}) {
  const [ask, setAsk] = useState<{ action: "cancel" | "delete"; campaign: BroadcastCampaign } | null>(null);
  const [busy, setBusy] = useState(false);
  const shown = campaigns.filter((c) => inFilter(c.status, filter));
  const tab = (id: EmailFilter, label: string) => ({ id, label: `${label} (${campaigns.filter((c) => inFilter(c.status, id)).length})` });

  return (
    <div className="grid gap-4">
      <div><Segmented layoutId="cb-email-filter" value={filter} onChange={onFilter} items={[tab("all", "All"), tab("draft", "Drafts"), tab("scheduled", "Scheduled"), tab("sent", "Sent")]} /></div>
      {shown.length === 0 ? (
        <div className="cb-pane p-8 text-center">
          <p className="text-base font-semibold">{campaigns.length ? "Nothing here" : "No emails yet"}</p>
          <p className="mx-auto mt-1 max-w-md text-sm text-muted-foreground">{campaigns.length ? "Emails move between these groups as you write, schedule and send them." : "Choose who it is for, write it, check it, then send. You can start from a template."}</p>
          {!campaigns.length && <button type="button" onClick={onNew} className="cb-btn cb-btn-ink mt-4">Write your first email</button>}
        </div>
      ) : (
        <ul className="cb-pane divide-y divide-[var(--cb-line)] overflow-hidden">
          {shown.map((c) => {
            const open = c.status === "draft" || c.status === "scheduled";
            return (
              <li key={c.id} className="cb-row relative flex items-center gap-3 px-4 py-4 sm:gap-4 sm:px-5">
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5">
                    <button type="button" onClick={() => onOpen(c, !open)} disabled={c.status === "sending"} className="min-w-0 text-left text-base font-semibold break-words after:absolute after:inset-0">{!open && <span className="sr-only">Make a copy of </span>}{subjectText(c)}</button>
                    <StatusDot status={STATUS[c.status].tone} label={STATUS[c.status].label} />
                  </div>
                  <p className="mt-1 text-sm">To {audienceName(c)}</p>
                  <p className="mt-0.5 text-[13px] text-muted-foreground">{detail(c)}</p>
                </div>
                <span aria-hidden="true" className="hidden shrink-0 sm:block"><span className="cb-btn cb-btn-sm">{open ? <><PenLine className="size-3.5" /> {c.status === "draft" ? "Continue" : "Edit"}</> : <><Copy className="size-3.5" /> Use again</>}</span></span>
                <DropdownMenu>
                  <DropdownMenuTrigger aria-label={`More for ${subjectText(c)}`} className="relative z-10 grid size-10 shrink-0 place-items-center rounded-full text-muted-foreground hover:bg-[var(--cb-well)] hover:text-foreground"><MoreHorizontal className="size-5" /></DropdownMenuTrigger>
                  <DropdownMenuContent align="end" className="w-52">
                    {open && <DropdownMenuItem onClick={() => onOpen(c, false)}><PenLine className="size-4" /> {c.status === "draft" ? "Continue writing" : "Edit"}</DropdownMenuItem>}
                    <DropdownMenuItem onClick={() => onOpen(c, true)}><Copy className="size-4" /> Make a copy</DropdownMenuItem>
                    {c.status === "scheduled" && <DropdownMenuItem onClick={() => setAsk({ action: "cancel", campaign: c })}><XCircle className="size-4" /> Cancel sending</DropdownMenuItem>}
                    {["draft", "cancelled", "failed"].includes(c.status) && <DropdownMenuItem variant="destructive" onClick={() => setAsk({ action: "delete", campaign: c })}><Trash2 className="size-4" /> Delete</DropdownMenuItem>}
                  </DropdownMenuContent>
                </DropdownMenu>
              </li>
            );
          })}
        </ul>
      )}

      <Dialog open={Boolean(ask)} onOpenChange={(next) => !next && !busy && setAsk(null)}>
        <DialogContent showCloseButton={false} className="sm:max-w-md">
          <DialogTitle className="font-display text-xl font-bold">{ask?.action === "cancel" ? "Cancel this email?" : "Delete this email?"}</DialogTitle>
          <DialogDescription className="text-sm">“{ask && subjectText(ask.campaign)}” {ask?.action === "cancel" ? "will not be sent. You can still make a copy of it." : "will be removed for good."}</DialogDescription>
          <div className="mt-2 flex justify-end gap-2">
            <button type="button" onClick={() => setAsk(null)} disabled={busy} className="cb-btn">Keep it</button>
            <button type="button" disabled={busy} onClick={async () => { if (!ask) return; setBusy(true); await onAction(ask.action, ask.campaign); setBusy(false); setAsk(null); }} className="cb-btn cb-btn-ink disabled:opacity-60">{ask?.action === "cancel" ? "Cancel sending" : "Delete"}</button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
