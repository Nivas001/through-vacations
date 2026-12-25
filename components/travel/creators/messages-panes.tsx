"use client";

import { Mail, MessageCircle, RotateCcw } from "lucide-react";
import { mailProblem } from "@/lib/creators/admin";
import type { CreatorNotificationLogRecord } from "@/lib/creators/types";
import { formatDayTime } from "@/lib/travel/dates";
import { StatusDot } from "../corbel/primitives";
import { Pane } from "../booking/parts";
import { MESSAGE_NAMES, STATUS_NAMES, type CreatorDetail } from "./draft";

export type MessageKey = "selected" | "registration_reminder" | "status_update";
const MESSAGES: { key: MessageKey; about: string }[] = [
  { key: "selected", about: "Congratulations, with the destination and travel dates." },
  { key: "registration_reminder", about: "Asks them to finish registering." },
  { key: "status_update", about: "Tells them the status they are at now." },
];

export function SendPane({ detail, busy, onEmail, onWhatsApp }: { detail: CreatorDetail; busy: boolean; onEmail: (key: MessageKey) => void; onWhatsApp: (key: MessageKey) => void }) {
  return (
    <Pane title="Send a message">
      <p className="mt-1 text-sm text-[var(--cb-muted)]">Your saved message to the applicant is added to each of these.</p>
      <ul className="mt-3 divide-y divide-[var(--cb-line)]">
        {MESSAGES.map(({ key, about }) => (
          <li key={key} className="flex flex-wrap items-center justify-between gap-3 py-3">
            <div className="min-w-0 flex-1 basis-56"><p className="text-sm font-semibold">{MESSAGE_NAMES[key]}</p><p className="text-[13px] text-[var(--cb-muted)]">{about}</p></div>
            <div className="flex gap-2">
              <button type="button" disabled={busy} onClick={() => onEmail(key)} className="cb-btn cb-btn-sm disabled:opacity-60"><Mail className="size-3.5" /> Email</button>
              <a href={detail.waLinks[key]} target="_blank" rel="noreferrer" onClick={() => onWhatsApp(key)} className="cb-btn cb-btn-sm"><MessageCircle className="size-3.5" /> WhatsApp</a>
            </div>
          </li>
        ))}
      </ul>
    </Pane>
  );
}

const outcome = (n: CreatorNotificationLogRecord) =>
  n.status === "failed" ? { status: "danger" as const, label: "Not sent" }
    : n.status === "manual_ready" ? { status: "warn" as const, label: "Not sent yet" }
      : { status: "success" as const, label: n.channel === "whatsapp" ? "Opened in WhatsApp" : "Sent" };

export function LogPane({ list, busy, onRetry }: { list: CreatorNotificationLogRecord[]; busy: boolean; onRetry: (log: CreatorNotificationLogRecord) => void }) {
  return (
    <Pane title="Messages so far">
      {list.length === 0 ? <p className="mt-2 text-sm text-[var(--cb-muted)]">None yet.</p> : (
        <ul className="mt-3 divide-y divide-[var(--cb-line)]">
          {list.map((n) => (
            <li key={n.id} className="flex flex-wrap items-center justify-between gap-3 py-3">
              <div className="min-w-0 flex-1 basis-56">
                <p className="text-sm font-semibold">{MESSAGE_NAMES[n.templateKey] ?? "Message"} <span className="font-normal text-[var(--cb-muted)]">by {n.channel === "email" ? "email" : "WhatsApp"}</span></p>
                <p className="text-[13px] break-words text-[var(--cb-muted)]">{formatDayTime(n.lastAttemptAt)} · {n.recipient}</p>
                {n.status === "failed" && <p className="text-[13px] font-medium text-[var(--cb-down)]">{mailProblem(n.errorMessage)}</p>}
              </div>
              <div className="flex items-center gap-2">
                <StatusDot {...outcome(n)} />
                {n.status === "failed" && n.channel === "email" && <button type="button" disabled={busy} onClick={() => onRetry(n)} className="cb-btn cb-btn-sm disabled:opacity-60"><RotateCcw className="size-3.5" /> Send again</button>}
              </div>
            </li>
          ))}
        </ul>
      )}
    </Pane>
  );
}

const nameOf = (status: string) => STATUS_NAMES[status as keyof typeof STATUS_NAMES] ?? status;

export function HistoryPane({ list }: { list: CreatorDetail["auditTrail"] }) {
  return (
    <Pane title="History">
      <ol className="mt-3 space-y-4">
        {list.map((a, i) => (
          <li key={a.id} className="border-l-2 border-[var(--cb-line-2)] pl-3 text-sm">
            <p className="font-semibold">{!a.fromStatus ? "Applied on the website" : a.fromStatus === a.toStatus ? "Message changed" : `${nameOf(a.fromStatus)} to ${nameOf(a.toStatus)}`}</p>
            <p className="text-[13px] break-words text-[var(--cb-muted)]">{formatDayTime(a.createdAt)}{a.fromStatus ? ` · ${a.changedByEmail}` : ""}</p>
            {a.publicMessage && a.publicMessage !== list[i + 1]?.publicMessage && <p className="mt-1 break-words whitespace-pre-line">{a.publicMessage}</p>}
          </li>
        ))}
      </ol>
    </Pane>
  );
}
