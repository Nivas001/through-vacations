import { creatorPaymentStatus } from "@/lib/creators/admin";
import type {
  ContentApprovalStatus, ContentReceivedStatus, CreatorApplicationRecord, CreatorApplicationStatus, CreatorDeliverablesRecord,
  CreatorNotificationLogRecord, CreatorRegistrationRecord, CreatorStatusAuditRecord,
} from "@/lib/creators/types";
import { parseRupees } from "@/lib/travel/booking";
import { isSafeHttpUrl } from "@/lib/url-safety";
import { tidyLink } from "../booking/draft";

export type CreatorDetail = {
  application: CreatorApplicationRecord;
  registration: CreatorRegistrationRecord | null;
  deliverables: CreatorDeliverablesRecord | null;
  auditTrail: CreatorStatusAuditRecord[];
  notifications: CreatorNotificationLogRecord[];
  previousApplications: { id: string; token: string; preferredDestination: string; status: CreatorApplicationStatus; createdAt: string }[];
  waLinks: Record<"application_received" | "selected" | "registration_reminder" | "status_update", string>;
};

/** Short, sentence-case names for the team. Applicants see the longer ones. */
export const STATUS_NAMES: Record<CreatorApplicationStatus, string> = {
  application_received: "New", under_review: "In review", shortlisted: "Shortlisted", selected: "Selected",
  registration_pending: "Registration pending", registration_confirmed: "Registration confirmed", completed: "Completed",
  not_selected: "Not selected", withdrawn: "Withdrawn",
};

export const MESSAGE_NAMES: Record<string, string> = {
  application_received: "Application received", admin_new_application: "New application alert to the team", selected: "You are selected",
  not_selected: "Not selected", status_update: "Status update", registration_reminder: "Registration reminder",
};

export type RegistrationDraft = { batchId: string | null; label: string; dates: string; fee: string; received: string; refunded: boolean; reference: string };
export type ContentDraft = {
  agreed: string; links: string; stories: boolean; deadline: string; received: ContentReceivedStatus; approval: ContentApprovalStatus; consent: boolean; completed: boolean;
};
export type CreatorEdits = { message?: string; note?: string; registration?: RegistrationDraft; content?: ContentDraft };

const AGREED = "At least 1 Instagram Reel (or short-form video) + 3 Instagram Stories tagging @throughvacations";
const amount = (n: number | undefined) => (n ? String(n) : "");

export function registrationDraft({ application, registration: saved }: CreatorDetail): RegistrationDraft {
  return {
    batchId: saved ? saved.batchId : application.batchId,
    label: saved?.programmeBatchLabel || application.preferredDestination,
    dates: saved?.confirmedTravelDates ?? "",
    fee: amount(saved?.participationFeeInr),
    received: amount(saved?.amountReceivedInr),
    refunded: saved?.paymentStatus === "refunded",
    reference: saved?.paymentReference ?? "",
  };
}

export function contentDraft({ application, deliverables: saved }: CreatorDetail): ContentDraft {
  return {
    agreed: saved?.agreedDeliverablesText || AGREED,
    links: (saved?.reelLinks ?? []).join("\n"),
    stories: saved?.storiesCompleted ?? false,
    deadline: saved?.submissionDeadline ?? "",
    received: saved?.contentReceivedStatus ?? "pending",
    approval: saved?.contentApprovalStatus ?? "pending",
    consent: saved ? saved.mediaUsageConsent : application.mediaConsentOptIn,
    completed: saved?.participationCompleted ?? false,
  };
}

/** Fee, money in and what is left, as typed. An amount is null when it is not whole rupees. */
export function feeSummary(draft: RegistrationDraft) {
  const read = (text: string) => (text.trim() ? parseRupees(text) : 0);
  const fee = read(draft.fee);
  const received = read(draft.received);
  return { fee, received, left: Math.max(0, (fee ?? 0) - (received ?? 0)), over: fee ? Math.max(0, (received ?? 0) - fee) : 0, status: creatorPaymentStatus(fee ?? 0, received ?? 0, draft.refunded) };
}

export function registrationPayload(draft: RegistrationDraft) {
  const { fee, received, status } = feeSummary(draft);
  return {
    batchId: draft.batchId, programmeBatchLabel: draft.label.trim(), confirmedTravelDates: draft.dates.trim(),
    participationFeeInr: fee ?? 0, amountReceivedInr: received ?? 0, paymentStatus: status, paymentReference: draft.reference.trim(),
  };
}

const linkLines = (text: string) => text.split("\n").map(tidyLink).filter(Boolean);

export function contentPayload(draft: ContentDraft) {
  return {
    agreedDeliverablesText: draft.agreed.trim(), reelLinks: linkLines(draft.links), storiesCompleted: draft.stories, submissionDeadline: draft.deadline,
    contentReceivedStatus: draft.received, contentApprovalStatus: draft.approval, mediaUsageConsent: draft.consent, participationCompleted: draft.completed,
  };
}

export const same = (a: object, b: object) => JSON.stringify(a) === JSON.stringify(b);

export function registrationProblem(draft: RegistrationDraft): string {
  const { fee, received } = feeSummary(draft);
  if (fee === null) return "Type the fee in whole rupees, such as 2,500.";
  if (received === null) return "Type the amount received in whole rupees, such as 2,500.";
  if (fee > 5_000_000 || received > 5_000_000) return "The amount is too high. Check the number of zeros.";
  return "";
}

export function contentProblem(draft: ContentDraft): string {
  const links = linkLines(draft.links);
  const wrong = links.findIndex((link) => !isSafeHttpUrl(link));
  if (wrong >= 0) return `Content link ${wrong + 1} does not work. Copy the full web address and paste it again.`;
  return links.length > 20 ? "You can add up to 20 content links." : "";
}
