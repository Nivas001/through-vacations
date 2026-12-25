import {
  DEFAULT_DESIGN, EMAIL_RE, STARTER_PRESETS,
  type AudienceKind, type BroadcastCampaign, type BroadcastRecipient, type StarterPreset,
} from "./types";
import type { BroadcastDesign } from "@/lib/travel/email-templates";

/** An email being written: who it goes to, what it says and when it leaves. */
export type EmailDraft = {
  /** Empty until it is first saved. */
  id: string;
  /** True while a saved schedule is being changed. */
  scheduled: boolean;
  audienceKind: AudienceKind;
  /** Contact lists to send to; none means every contact. */
  lists: string[];
  departureId: string;
  includeHeld: boolean;
  chosen: BroadcastRecipient[];
  /** Lower-case addresses left out. */
  excluded: string[];
  /** Only for emails saved before unticked people were recorded: the list they were saved for. */
  savedFor: { emails: string[]; day: string } | null;
  subject: string;
  badgeText: string;
  headline: string;
  message: string;
  offer: boolean;
  highlightLabel: string;
  highlightValue: string;
  highlightNote: string;
  ctaLabel: string;
  ctaUrl: string;
  design: BroadcastDesign;
  when: "now" | "schedule";
  /** India time, as the date field gives it: 2026-12-26T09:00. */
  at: string;
};

const IST_MS = 5.5 * 3_600_000;

/** A moment as the text a date-and-time field needs, in India time whatever the computer is set to. */
export const toIstInput = (date: Date) => new Date(date.getTime() + IST_MS).toISOString().slice(0, 16);

/** The moment an India-time field stands for, or null when it is empty or unreadable. */
export function fromIstInput(value: string): Date | null {
  if (!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(value)) return null;
  const date = new Date(`${value}:00+05:30`);
  return Number.isNaN(date.getTime()) ? null : date;
}

/** False when a time is empty, unreadable or less than a minute away. */
export const isStillToCome = (value: string) => (fromIstInput(value)?.getTime() ?? 0) >= Date.now() + 60_000;

export const tomorrowIst = (hour: number, now = new Date()) =>
  `${toIstInput(new Date(now.getTime() + 86_400_000)).slice(0, 10)}T${String(hour).padStart(2, "0")}:00`;

export function blankDraft(): EmailDraft {
  return {
    id: "", scheduled: false, audienceKind: "subscribers", lists: [], departureId: "", includeHeld: false, chosen: [], excluded: [], savedFor: null,
    subject: "", badgeText: "", headline: "", message: "",
    offer: false, highlightLabel: "", highlightValue: "", highlightNote: "",
    ctaLabel: "See our trips", ctaUrl: "https://throughvacations.com/upcoming",
    design: DEFAULT_DESIGN, when: "now", at: tomorrowIst(9),
  };
}

export const emailKey = (email: string) => email.trim().toLowerCase();
const listKey = (name: string | undefined) => (name || "").trim().toLowerCase();

/** Which contact lists an email was saved for. The label is the only place the server records them. */
function savedLists(c: BroadcastCampaign): string[] {
  if (c.audienceLabel.startsWith("Category: ")) return [c.audienceLabel.slice("Category: ".length).trim()];
  if (!c.audienceLabel.startsWith("Categories (")) return [];
  const names = new Map<string, string>();
  for (const r of c.selectedRecipients ?? []) if (listKey(r.groupName)) names.set(listKey(r.groupName), r.groupName!.trim());
  return [...names.values()];
}

/** Opens a saved email. A copy starts as a new email to the same people. */
export function draftFromCampaign(c: BroadcastCampaign, copy = false): EmailDraft {
  const lists = c.audienceKind === "subscribers" ? savedLists(c) : [];
  const saved = c.selectedRecipients;
  // Several lists where nobody was ticked leaves no list names behind. Start from an empty hand-picked
  // list then, because no names would otherwise mean every contact.
  const lostLists = c.audienceKind === "subscribers" && c.audienceLabel.startsWith("Categories (") && lists.length === 0;
  const scheduled = !copy && c.status === "scheduled";
  const at = scheduled && c.scheduledFor ? new Date(c.scheduledFor) : null;
  return {
    ...blankDraft(),
    id: copy ? "" : c.id,
    scheduled,
    audienceKind: lostLists ? "custom" : c.audienceKind,
    lists,
    departureId: c.departureId ?? "",
    includeHeld: c.includeHeld,
    chosen: c.audienceKind === "custom" ? saved ?? [] : [],
    excluded: (c.excludedEmails ?? []).map(emailKey),
    savedFor: c.excludedEmails || !saved || c.audienceKind === "custom" ? null : { emails: saved.map((r) => emailKey(r.email)), day: c.updatedAt.slice(0, 10) },
    subject: c.subject === "(Untitled Draft)" ? "" : copy ? `${c.subject} (copy)`.slice(0, 160) : c.subject,
    badgeText: c.badgeText,
    headline: c.headline,
    message: c.message,
    offer: Boolean(c.highlightValue),
    highlightLabel: c.highlightLabel,
    highlightValue: c.highlightValue,
    highlightNote: c.highlightNote,
    ctaLabel: c.ctaLabel,
    ctaUrl: c.ctaUrl,
    design: { ...DEFAULT_DESIGN, ...(c.design ?? {}) },
    when: scheduled ? "schedule" : "now",
    at: at && !Number.isNaN(at.getTime()) ? toIstInput(at) : tomorrowIst(9),
  };
}

export type AudienceSources = { subscribers: BroadcastRecipient[]; users: BroadcastRecipient[]; roster: BroadcastRecipient[] };

/** Everyone the chosen audience contains, before anyone is unticked. */
export function audienceOf(draft: EmailDraft, sources: AudienceSources): BroadcastRecipient[] {
  if (draft.audienceKind === "users") return sources.users;
  if (draft.audienceKind === "departure") return sources.roster;
  if (draft.audienceKind === "custom") return draft.chosen;
  if (!draft.lists.length) return sources.subscribers;
  const wanted = new Set(draft.lists.map(listKey));
  return sources.subscribers.filter((r) => wanted.has(listKey(r.groupName)));
}

/** Addresses left out of this audience. */
export function excludedFrom(draft: EmailDraft, audience: BroadcastRecipient[]): string[] {
  if (!draft.savedFor) return draft.excluded;
  // Before unticked people were recorded, anyone who was already on the list but not in the saved email had been unticked.
  const { emails, day } = draft.savedFor;
  const kept = new Set(emails);
  return audience.filter((r) => !kept.has(emailKey(r.email)) && (r.createdAt || "") <= day).map((r) => emailKey(r.email));
}

/** Fills in the message from a template. Who it goes to and which saved email it is stay as they are. */
export function applyTemplate(draft: EmailDraft, preset: StarterPreset): EmailDraft {
  return {
    ...draft,
    subject: preset.subject, badgeText: preset.badgeText, headline: preset.headline, message: preset.message,
    offer: Boolean(preset.highlightValue), highlightLabel: preset.highlightLabel, highlightValue: preset.highlightValue, highlightNote: preset.highlightNote,
    ctaLabel: preset.ctaLabel, ctaUrl: preset.ctaUrl, design: { ...DEFAULT_DESIGN, ...(preset.design ?? {}) },
  };
}

/** Lets the team type "/upcoming" or "throughvacations.com/offers" and still get a working link. */
export function fullLink(value: string): string {
  const link = value.trim();
  if (!link || /^https?:\/\//i.test(link)) return link;
  if (link.startsWith("/")) return `https://throughvacations.com${link}`;
  return /^[^\s/]+\.[^\s/]+/.test(link) ? `https://${link}` : link;
}

export type WriteProblems = Partial<Record<"subject" | "headline" | "message" | "ctaLabel" | "ctaUrl", string>>;

/** What still needs filling in before the email can be checked and sent. */
export function writeProblems(draft: EmailDraft): WriteProblems {
  const problems: WriteProblems = {};
  if (draft.subject.trim().length < 3) problems.subject = "Write a subject.";
  if (draft.headline.trim().length < 3) problems.headline = "Write a headline.";
  if (draft.message.trim().length < 10) problems.message = "Write the message.";
  const link = fullLink(draft.ctaUrl);
  if (link && !/^https?:\/\/[^\s/]+\.[^\s]+$/i.test(link)) problems.ctaUrl = "Type a page such as /upcoming, or a full link.";
  if (draft.ctaLabel.trim() && !link) problems.ctaUrl = "Add the page this button opens, or clear the button text.";
  if (!draft.ctaLabel.trim() && link && draft.ctaUrl.trim()) problems.ctaLabel = "Add the button text, or clear the link.";
  return problems;
}

/** True while the offer box still holds a template's made-up code. */
export const hasSampleOffer = (draft: EmailDraft) =>
  draft.offer && STARTER_PRESETS.some((p) => p.highlightValue && p.highlightValue === draft.highlightValue.trim());

export function emailPayload(draft: EmailDraft, mode: "preview" | "test" | "draft" | "schedule" | "send", excluded: string[]) {
  const offer = draft.offer;
  return {
    mode,
    campaignId: draft.id,
    audienceKind: draft.audienceKind,
    subscriberGroups: draft.audienceKind === "subscribers" ? draft.lists : [],
    departureId: draft.audienceKind === "departure" ? draft.departureId : "",
    includeHeld: draft.audienceKind === "departure" && draft.includeHeld,
    excludedEmails: excluded,
    customRecipients: draft.audienceKind === "custom" ? draft.chosen.map(({ email, name, meta }) => ({ email, name, meta })) : [],
    subject: draft.subject,
    badgeText: draft.badgeText,
    headline: draft.headline,
    message: draft.message,
    highlightLabel: offer ? draft.highlightLabel : "",
    highlightValue: offer ? draft.highlightValue : "",
    highlightNote: offer ? draft.highlightNote : "",
    ctaLabel: draft.ctaLabel,
    ctaUrl: fullLink(draft.ctaUrl),
    scheduledFor: mode === "schedule" ? fromIstInput(draft.at)?.toISOString() ?? "" : "",
    design: draft.design,
  };
}

/** Adds people to a hand-picked list once each, keeping the names already known. */
export function mergePeople(current: BroadcastRecipient[], added: { email: string; name?: string; meta?: string; groupName?: string }[]): BroadcastRecipient[] {
  const people = new Map(current.map((r) => [emailKey(r.email), r]));
  for (const person of added) {
    const email = emailKey(person.email);
    if (!EMAIL_RE.test(email)) continue;
    const known = people.get(email);
    if (!known) people.set(email, { email, name: person.name?.trim() ?? "", meta: person.groupName || person.meta || "Chosen" });
    else if (!known.name && person.name) people.set(email, { ...known, name: person.name.trim() });
  }
  return [...people.values()];
}

/** People as "1 person" or "43 people". */
export const people = (count: number) => (count === 1 ? "1 person" : `${count.toLocaleString("en-IN")} people`);
