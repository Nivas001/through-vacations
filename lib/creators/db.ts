import type { TravelDb } from "@/lib/travel/db";
import { creatorPaymentStatus, tripSlug } from "./admin";
import {
  calculateAgeFromDob,
  normalizeCreatorEmail,
  normalizeCreatorPhone,
  type CreatorAdminUpdateInput,
  type CreatorApplicationInput,
  type CreatorBatchInput,
} from "./schemas";
import {
  CREATOR_STATUS_LABELS,
  isPartneredCreatorStatus,
  DEFAULT_PONDICHERRY_BATCH,
  type CreatorApplicationRecord,
  type CreatorApplicationStatus,
  type CreatorBatch,
  type CreatorDashboardStats,
  type CreatorDeliverablesRecord,
  type CreatorNotificationLogRecord,
  type CreatorRegistrationRecord,
  type CreatorSocials,
  type CreatorStatusAuditRecord,
  type CreatorTrackResult,
  type UserCreatorSummary,
} from "./types";

type BatchRow = {
  id: string;
  slug: string;
  title: string;
  destination: string;
  duration_label: string;
  status: CreatorBatch["status"];
  travel_dates_label: string;
  participation_fee_inr: number | null;
  fee_display_text: string;
  summary: string;
  highlights_json: string;
  experiences_json: string;
  welcome_kit_json: string;
  exclusions_json: string;
  max_seats: number | null;
  featured: number;
  created_at: string;
  updated_at: string;
};

type AppRow = {
  id: string;
  token: string;
  batch_id: string | null;
  programme_name: string;
  full_name: string;
  dob: string;
  age_at_apply: number;
  gender: string;
  mobile_raw: string;
  mobile_norm: string;
  whatsapp_raw: string;
  whatsapp_norm: string;
  email_raw: string;
  email_norm: string;
  city: string;
  state: string;
  country: string;
  socials_json: string;
  primary_platform: string;
  max_followers: number;
  categories_json: string;
  experience_level: string;
  sample_links_json: string;
  motivation: string;
  comfortable_reels: number;
  preferred_destination: string;
  preferred_month: string;
  comfortable_group: number;
  has_two_wheeler_licence: CreatorApplicationRecord["hasTwoWheelerLicence"];
  interested_community_activity: number;
  emergency_name: string;
  emergency_relation: string;
  emergency_phone: string;
  additional_notes: string;
  referral_source: string;
  declarations_accepted_at: string;
  media_consent_opt_in: number;
  media_consent_updated_at: string | null;
  status: CreatorApplicationStatus;
  public_message: string;
  internal_notes: string;
  created_at: string;
  updated_at: string;
};

type RegistrationRow = {
  id: string;
  application_id: string;
  batch_id: string | null;
  programme_batch_label: string;
  confirmed_travel_dates: string;
  participation_fee_inr: number;
  payment_status: CreatorRegistrationRecord["paymentStatus"];
  amount_received_inr: number;
  balance_amount_inr: number;
  payment_reference: string;
  confirmed_at: string | null;
  voucher_code: string;
  updated_at: string;
};

type DeliverablesRow = {
  id: string;
  application_id: string;
  agreed_deliverables_text: string;
  reel_links_json: string;
  stories_completed: number;
  submission_deadline: string;
  content_received_status: CreatorDeliverablesRecord["contentReceivedStatus"];
  content_approval_status: CreatorDeliverablesRecord["contentApprovalStatus"];
  media_usage_consent: number;
  participation_completed: number;
  certificate_code: string;
  certificate_issued_at: string | null;
  updated_at: string;
};

type AuditRow = {
  id: string;
  application_id: string;
  from_status: string | null;
  to_status: string;
  changed_by_email: string;
  public_message: string;
  internal_note: string;
  created_at: string;
};

type NotifRow = {
  id: string;
  application_id: string;
  channel: "email" | "whatsapp";
  template_key: string;
  recipient: string;
  subject: string;
  status: "sent" | "failed" | "manual_ready";
  provider_ref: string | null;
  error_message: string | null;
  attempts: number;
  last_attempt_at: string;
  created_at: string;
};

function safeJsonParse<T>(raw: string | null | undefined, fallback: T): T {
  if (!raw) return fallback;
  try {
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function mapBatch(row: BatchRow): CreatorBatch {
  return {
    id: row.id,
    slug: row.slug,
    title: row.title,
    destination: row.destination,
    durationLabel: row.duration_label,
    status: row.status,
    travelDatesLabel: row.travel_dates_label,
    participationFeeInr: row.participation_fee_inr,
    feeDisplayText: row.fee_display_text,
    summary: row.summary,
    highlights: safeJsonParse<string[]>(row.highlights_json, []),
    experiences: safeJsonParse<string[]>(row.experiences_json, []),
    welcomeKit: safeJsonParse<string[]>(row.welcome_kit_json, []),
    exclusions: safeJsonParse<string[]>(row.exclusions_json, []),
    maxSeats: row.max_seats,
    featured: Boolean(row.featured),
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

function mapApp(row: AppRow): CreatorApplicationRecord {
  return {
    id: row.id,
    token: row.token,
    batchId: row.batch_id,
    programmeName: row.programme_name,
    fullName: row.full_name,
    dob: row.dob,
    ageAtApply: row.age_at_apply,
    gender: row.gender,
    mobileRaw: row.mobile_raw,
    mobileNorm: row.mobile_norm,
    whatsappRaw: row.whatsapp_raw,
    whatsappNorm: row.whatsapp_norm,
    emailRaw: row.email_raw,
    emailNorm: row.email_norm,
    city: row.city,
    state: row.state,
    country: row.country,
    socials: safeJsonParse<CreatorSocials>(row.socials_json, {}),
    primaryPlatform: row.primary_platform,
    maxFollowers: row.max_followers,
    categories: safeJsonParse<string[]>(row.categories_json, []),
    experienceLevel: row.experience_level,
    sampleLinks: safeJsonParse<string[]>(row.sample_links_json, []),
    motivation: row.motivation,
    comfortableReels: Boolean(row.comfortable_reels),
    preferredDestination: row.preferred_destination,
    preferredMonth: row.preferred_month,
    comfortableGroup: Boolean(row.comfortable_group),
    hasTwoWheelerLicence: row.has_two_wheeler_licence,
    interestedCommunityActivity: Boolean(row.interested_community_activity),
    emergencyName: row.emergency_name,
    emergencyRelation: row.emergency_relation,
    emergencyPhone: row.emergency_phone,
    additionalNotes: row.additional_notes,
    referralSource: row.referral_source,
    declarationsAcceptedAt: row.declarations_accepted_at,
    mediaConsentOptIn: Boolean(row.media_consent_opt_in),
    mediaConsentUpdatedAt: row.media_consent_updated_at,
    status: row.status,
    publicMessage: row.public_message,
    internalNotes: row.internal_notes,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

function mapRegistration(row: RegistrationRow): CreatorRegistrationRecord {
  return {
    id: row.id,
    applicationId: row.application_id,
    batchId: row.batch_id,
    programmeBatchLabel: row.programme_batch_label,
    confirmedTravelDates: row.confirmed_travel_dates,
    participationFeeInr: row.participation_fee_inr,
    paymentStatus: row.payment_status,
    amountReceivedInr: row.amount_received_inr,
    balanceAmountInr: row.balance_amount_inr,
    paymentReference: row.payment_reference,
    confirmedAt: row.confirmed_at,
    voucherCode: row.voucher_code,
    updatedAt: row.updated_at,
  };
}

function mapDeliverables(row: DeliverablesRow): CreatorDeliverablesRecord {
  return {
    id: row.id,
    applicationId: row.application_id,
    agreedDeliverablesText: row.agreed_deliverables_text,
    reelLinks: safeJsonParse<string[]>(row.reel_links_json, []),
    storiesCompleted: Boolean(row.stories_completed),
    submissionDeadline: row.submission_deadline,
    contentReceivedStatus: row.content_received_status,
    contentApprovalStatus: row.content_approval_status,
    mediaUsageConsent: Boolean(row.media_usage_consent),
    participationCompleted: Boolean(row.participation_completed),
    certificateCode: row.certificate_code,
    certificateIssuedAt: row.certificate_issued_at,
    updatedAt: row.updated_at,
  };
}

function mapAudit(row: AuditRow): CreatorStatusAuditRecord {
  return {
    id: row.id,
    applicationId: row.application_id,
    fromStatus: row.from_status,
    toStatus: row.to_status,
    changedByEmail: row.changed_by_email,
    publicMessage: row.public_message,
    internalNote: row.internal_note,
    createdAt: row.created_at,
  };
}

function mapNotif(row: NotifRow): CreatorNotificationLogRecord {
  return {
    id: row.id,
    applicationId: row.application_id,
    channel: row.channel,
    templateKey: row.template_key,
    recipient: row.recipient,
    subject: row.subject,
    status: row.status,
    providerRef: row.provider_ref,
    errorMessage: row.error_message,
    attempts: row.attempts,
    lastAttemptAt: row.last_attempt_at,
    createdAt: row.created_at,
  };
}

export function formatCreatorToken(year: number, seq: number): string {
  return `TV-CR-${year}-${String(seq).padStart(4, "0")}`;
}

/**
 * Atomically increments the year-scoped sequence in SQLite/D1 and returns a unique TV-CR-YYYY-NNNN token.
 */
export async function generateCreatorToken(db: TravelDb, year = new Date().getUTCFullYear()): Promise<string> {
  const row = await db
    .prepare(
      `INSERT INTO creator_token_counters (year, last_seq)
       VALUES (?, 1)
       ON CONFLICT(year) DO UPDATE SET last_seq = last_seq + 1
       RETURNING last_seq`,
    )
    .bind(year)
    .first<{ last_seq: number }>();

  const seq = row?.last_seq ?? 1;
  return formatCreatorToken(year, seq);
}

function summarizeSocials(socials: CreatorSocials): { primaryPlatform: string; maxFollowers: number } {
  const candidates: Array<{ platform: string; count: number }> = [];
  if (socials.instagram?.url) {
    candidates.push({ platform: "Instagram", count: socials.instagram.followers ?? 0 });
  }
  if (socials.youtube?.url) {
    candidates.push({ platform: "YouTube", count: socials.youtube.subscribers ?? 0 });
  }
  if (socials.facebook?.url) {
    candidates.push({ platform: "Facebook", count: socials.facebook.followers ?? 0 });
  }
  if (socials.other?.url) {
    candidates.push({
      platform: socials.other.platformName?.trim() || "Other",
      count: socials.other.followers ?? 0,
    });
  }
  if (candidates.length === 0) return { primaryPlatform: "", maxFollowers: 0 };
  candidates.sort((a, b) => b.count - a.count);
  return { primaryPlatform: candidates[0].platform, maxFollowers: candidates[0].count };
}

export async function listCreatorBatches(db: TravelDb, onlyActive = false): Promise<CreatorBatch[]> {
  try {
    const sql = onlyActive
      ? "SELECT * FROM creator_batches WHERE status IN ('open', 'upcoming') ORDER BY featured DESC, created_at ASC"
      : "SELECT * FROM creator_batches ORDER BY featured DESC, created_at ASC";
    const { results } = await db.prepare(sql).bind().all<BatchRow>();
    if (!results.length) {
      // Trips that exist but are all closed must read as closed, not as the built-in open one.
      const any = onlyActive ? await db.prepare("SELECT id FROM creator_batches LIMIT 1").bind().first<{ id: string }>() : null;
      return any ? [] : [DEFAULT_PONDICHERRY_BATCH];
    }
    return results.map(mapBatch);
  } catch {
    return [DEFAULT_PONDICHERRY_BATCH];
  }
}

export async function saveCreatorBatch(db: TravelDb, input: CreatorBatchInput): Promise<CreatorBatch> {
  const now = new Date().toISOString();
  let id = input.id?.trim() ?? "";
  let slug = input.slug;
  if (!id) {
    // A new trip gets a name of its own, so it can never replace a trip that is already there.
    const base = tripSlug(slug || `${input.destination} ${input.durationLabel}`);
    for (let n = 1; ; n++) {
      slug = n === 1 ? base : `${base}-${n}`;
      id = `batch-${slug}`;
      if (!(await db.prepare("SELECT id FROM creator_batches WHERE id = ? OR slug = ? LIMIT 1").bind(id, slug).first())) break;
    }
  }
  slug ||= id.replace(/^batch-/, "");
  await db
    .prepare(
      `INSERT INTO creator_batches (
        id, slug, title, destination, duration_label, status, travel_dates_label,
        participation_fee_inr, fee_display_text, summary,
        highlights_json, experiences_json, welcome_kit_json, exclusions_json,
        max_seats, featured, created_at, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      ON CONFLICT(id) DO UPDATE SET
        slug = excluded.slug,
        title = excluded.title,
        destination = excluded.destination,
        duration_label = excluded.duration_label,
        status = excluded.status,
        travel_dates_label = excluded.travel_dates_label,
        participation_fee_inr = excluded.participation_fee_inr,
        fee_display_text = excluded.fee_display_text,
        summary = excluded.summary,
        highlights_json = excluded.highlights_json,
        experiences_json = excluded.experiences_json,
        welcome_kit_json = excluded.welcome_kit_json,
        exclusions_json = excluded.exclusions_json,
        max_seats = excluded.max_seats,
        featured = excluded.featured,
        updated_at = excluded.updated_at`,
    )
    .bind(
      id,
      slug,
      input.title,
      input.destination,
      input.durationLabel,
      input.status,
      input.travelDatesLabel,
      input.participationFeeInr ?? null,
      input.feeDisplayText,
      input.summary,
      JSON.stringify(input.highlights),
      JSON.stringify(input.experiences),
      JSON.stringify(input.welcomeKit),
      JSON.stringify(input.exclusions),
      input.maxSeats ?? null,
      input.featured ? 1 : 0,
      now,
      now,
    )
    .run();

  // The website shows one main trip.
  if (input.featured) await db.prepare("UPDATE creator_batches SET featured = 0 WHERE id <> ? AND featured = 1").bind(id).run();

  const row = await db.prepare("SELECT * FROM creator_batches WHERE id = ?").bind(id).first<BatchRow>();
  if (!row) throw new Error("Failed to save creator batch");
  return mapBatch(row);
}

export async function createCreatorApplication(
  db: TravelDb,
  input: CreatorApplicationInput,
): Promise<CreatorApplicationRecord> {
  const age = calculateAgeFromDob(input.dob);
  if (age === null || age < 18) {
    throw new Error("Applicants must be at least 18 years old.");
  }

  const now = new Date().toISOString();
  const id = crypto.randomUUID();
  const token = await generateCreatorToken(db);
  const mobileNorm = normalizeCreatorPhone(input.mobile);
  const whatsappNorm = normalizeCreatorPhone(input.whatsapp);
  const emailNorm = normalizeCreatorEmail(input.email);
  const { primaryPlatform, maxFollowers } = summarizeSocials(input.socials);

  let resolvedBatchId: string | null = null;
  if (input.batchId) {
    const existingBatch = await db
      .prepare("SELECT id FROM creator_batches WHERE (id = ? OR slug = ?) AND status <> 'closed' LIMIT 1")
      .bind(input.batchId, input.batchId)
      .first<{ id: string }>();
    resolvedBatchId = existingBatch?.id ?? null;
  }

  await db
    .prepare(
      `INSERT INTO creator_applications (
        id, token, batch_id, programme_name,
        full_name, dob, age_at_apply, gender,
        mobile_raw, mobile_norm, whatsapp_raw, whatsapp_norm, email_raw, email_norm,
        city, state, country,
        socials_json, primary_platform, max_followers,
        categories_json, experience_level, sample_links_json, motivation, comfortable_reels,
        preferred_destination, preferred_month, comfortable_group, has_two_wheeler_licence, interested_community_activity,
        emergency_name, emergency_relation, emergency_phone, additional_notes, referral_source,
        declarations_accepted_at, media_consent_opt_in, media_consent_updated_at,
        status, public_message, internal_notes, created_at, updated_at
      ) VALUES (
        ?, ?, ?, 'Through Vacations Creator Programme',
        ?, ?, ?, ?,
        ?, ?, ?, ?, ?, ?,
        ?, ?, ?,
        ?, ?, ?,
        ?, ?, ?, ?, ?,
        ?, ?, ?, ?, ?,
        ?, ?, ?, ?, ?,
        ?, ?, ?,
        'application_received', '', '', ?, ?
      )`,
    )
    .bind(
      id,
      token,
      resolvedBatchId,
      input.fullName,
      input.dob,
      age,
      input.gender || "",
      input.mobile,
      mobileNorm,
      input.whatsapp,
      whatsappNorm,
      input.email,
      emailNorm,
      input.city,
      input.state,
      input.country || "India",
      JSON.stringify(input.socials),
      primaryPlatform,
      maxFollowers,
      JSON.stringify(input.categories),
      input.experienceLevel,
      JSON.stringify(input.sampleLinks),
      input.motivation,
      input.comfortableReels ? 1 : 0,
      input.preferredDestination,
      input.preferredMonth,
      input.comfortableGroup ? 1 : 0,
      input.hasTwoWheelerLicence,
      input.interestedCommunityActivity ? 1 : 0,
      input.emergencyName,
      input.emergencyRelation,
      input.emergencyPhone,
      input.additionalNotes || "",
      input.referralSource || "",
      now,
      input.mediaConsentOptIn ? 1 : 0,
      input.mediaConsentOptIn ? now : null,
      now,
      now,
    )
    .run();

  await db
    .prepare(
      `INSERT INTO creator_status_audit (id, application_id, from_status, to_status, changed_by_email, public_message, internal_note, created_at)
       VALUES (?, ?, NULL, 'application_received', 'system:applicant', '', 'Application submitted online', ?)`,
    )
    .bind(crypto.randomUUID(), id, now)
    .run();

  const created = await db.prepare("SELECT * FROM creator_applications WHERE id = ?").bind(id).first<AppRow>();
  if (!created) throw new Error("Failed to read created creator application");
  return mapApp(created);
}

/**
 * Verifies Token + Email OR Mobile and returns ONLY the 8 approved non-PII status fields (Doc §8).
 */
export async function trackCreatorApplication(
  db: TravelDb,
  tokenRaw: string,
  contactRaw: string,
): Promise<CreatorTrackResult | null> {
  const token = tokenRaw.trim().toUpperCase();
  const isEmail = contactRaw.includes("@");
  const normalized = isEmail ? normalizeCreatorEmail(contactRaw) : normalizeCreatorPhone(contactRaw);
  if (!normalized) return null;

  const row = isEmail
    ? await db
        .prepare(
          `SELECT full_name, token, programme_name, preferred_destination, created_at, status, updated_at, public_message
           FROM creator_applications
           WHERE token = ? AND email_norm = ?
           LIMIT 1`,
        )
        .bind(token, normalized)
        .first<{
          full_name: string;
          token: string;
          programme_name: string;
          preferred_destination: string;
          created_at: string;
          status: CreatorApplicationStatus;
          updated_at: string;
          public_message: string;
        }>()
    : await db
        .prepare(
          `SELECT full_name, token, programme_name, preferred_destination, created_at, status, updated_at, public_message
           FROM creator_applications
           WHERE token = ? AND (mobile_norm = ? OR whatsapp_norm = ?)
           LIMIT 1`,
        )
        .bind(token, normalized, normalized)
        .first<{
          full_name: string;
          token: string;
          programme_name: string;
          preferred_destination: string;
          created_at: string;
          status: CreatorApplicationStatus;
          updated_at: string;
          public_message: string;
        }>();

  if (!row) return null;

  return {
    applicantName: row.full_name,
    token: row.token,
    programmeName: row.programme_name,
    preferredDestination: row.preferred_destination,
    submittedAt: row.created_at,
    status: row.status,
    statusLabel: CREATOR_STATUS_LABELS[row.status],
    updatedAt: row.updated_at,
    publicMessage: row.public_message,
  };
}

/** A message that failed and was not sent successfully later. */
const STILL_FAILED = `n.status = 'failed' AND NOT EXISTS (
  SELECT 1 FROM creator_notification_logs later
  WHERE later.application_id = n.application_id AND later.channel = n.channel AND later.template_key = n.template_key
    AND later.status = 'sent' AND later.last_attempt_at >= n.last_attempt_at)`;

export async function getCreatorDashboardStats(db: TravelDb): Promise<CreatorDashboardStats> {
  const counts = await db
    .prepare("SELECT status, COUNT(*) as count FROM creator_applications GROUP BY status")
    .bind()
    .all<{ status: CreatorApplicationStatus; count: number }>();

  const failedRow = await db
    .prepare(`SELECT COUNT(*) as count FROM creator_notification_logs n WHERE ${STILL_FAILED}`)
    .bind()
    .first<{ count: number }>();

  const stats: CreatorDashboardStats = {
    total: 0,
    application_received: 0,
    under_review: 0,
    shortlisted: 0,
    selected: 0,
    not_selected: 0,
    registration_pending: 0,
    registration_confirmed: 0,
    completed: 0,
    withdrawn: 0,
    failedNotifications: Number(failedRow?.count ?? 0),
  };

  for (const row of counts.results) {
    const n = Number(row.count) || 0;
    stats.total += n;
    if (row.status in stats) {
      stats[row.status] = n;
    }
  }
  return stats;
}

export type CreatorAdminListFilters = {
  q?: string;
  status?: string;
  destination?: string;
  category?: string;
  fromDate?: string;
  toDate?: string;
  mediaConsent?: string;
  limit?: number;
};

export async function listCreatorApplicationsAdmin(
  db: TravelDb,
  filters: CreatorAdminListFilters = {},
): Promise<{
  applications: CreatorApplicationRecord[];
  stats: CreatorDashboardStats;
  failedNotifications: Array<CreatorNotificationLogRecord & { applicantName: string; token: string }>;
  batches: CreatorBatch[];
}> {
  const where: string[] = [];
  const params: Array<string | number> = [];

  if (filters.status && filters.status !== "all") {
    where.push("status = ?");
    params.push(filters.status);
  }
  if (filters.destination && filters.destination !== "all") {
    where.push("LOWER(preferred_destination) LIKE ?");
    params.push(`%${filters.destination.trim().toLowerCase()}%`);
  }
  if (filters.category && filters.category !== "all") {
    where.push("categories_json LIKE ?");
    params.push(`%"${filters.category.trim()}"%`);
  }
  if (filters.fromDate) {
    where.push("created_at >= ?");
    params.push(filters.fromDate);
  }
  if (filters.toDate) {
    where.push("created_at <= ?");
    params.push(`${filters.toDate}T23:59:59.999Z`);
  }
  if (filters.mediaConsent === "yes") {
    where.push("media_consent_opt_in = 1");
  } else if (filters.mediaConsent === "no") {
    where.push("media_consent_opt_in = 0");
  }
  if (filters.q?.trim()) {
    const q = filters.q.trim().toLowerCase();
    const digits = q.replace(/\D/g, "");
    if (digits.length >= 4) {
      where.push(
        "(LOWER(full_name) LIKE ? OR LOWER(token) LIKE ? OR email_norm LIKE ? OR mobile_norm LIKE ? OR whatsapp_norm LIKE ?)",
      );
      params.push(`%${q}%`, `%${q}%`, `%${q}%`, `%${digits}%`, `%${digits}%`);
    } else {
      where.push("(LOWER(full_name) LIKE ? OR LOWER(token) LIKE ? OR email_norm LIKE ? OR LOWER(city) LIKE ?)");
      params.push(`%${q}%`, `%${q}%`, `%${q}%`, `%${q}%`);
    }
  }

  const limit = Math.min(Math.max(filters.limit ?? 500, 1), 500);
  const whereSql = where.length ? `WHERE ${where.join(" AND ")}` : "";
  const sql = `SELECT * FROM creator_applications ${whereSql} ORDER BY created_at DESC LIMIT ?`;

  const [appsRes, stats, failedRes, batches] = await Promise.all([
    db.prepare(sql).bind(...params, limit).all<AppRow>(),
    getCreatorDashboardStats(db),
    db
      .prepare(
        `SELECT n.*, a.full_name as applicant_name, a.token as token
         FROM creator_notification_logs n
         JOIN creator_applications a ON a.id = n.application_id
         WHERE ${STILL_FAILED}
         ORDER BY n.last_attempt_at DESC
         LIMIT 25`,
      )
      .bind()
      .all<NotifRow & { applicant_name: string; token: string }>(),
    listCreatorBatches(db, false),
  ]);

  return {
    applications: appsRes.results.map(mapApp),
    stats,
    failedNotifications: failedRes.results.map((r) => ({
      ...mapNotif(r),
      applicantName: r.applicant_name,
      token: r.token,
    })),
    batches,
  };
}

export async function getCreatorApplicationDetail(db: TravelDb, idOrToken: string) {
  const appRow = await db
    .prepare("SELECT * FROM creator_applications WHERE id = ? OR token = ? LIMIT 1")
    .bind(idOrToken, idOrToken.toUpperCase())
    .first<AppRow>();

  if (!appRow) return null;
  const application = mapApp(appRow);

  const [regRow, delivRow, auditRes, notifRes, prevRes] = await Promise.all([
    db
      .prepare("SELECT * FROM creator_registrations WHERE application_id = ? LIMIT 1")
      .bind(application.id)
      .first<RegistrationRow>(),
    db
      .prepare("SELECT * FROM creator_deliverables WHERE application_id = ? LIMIT 1")
      .bind(application.id)
      .first<DeliverablesRow>(),
    db
      .prepare("SELECT * FROM creator_status_audit WHERE application_id = ? ORDER BY created_at DESC LIMIT 50")
      .bind(application.id)
      .all<AuditRow>(),
    db
      .prepare("SELECT * FROM creator_notification_logs WHERE application_id = ? ORDER BY created_at DESC LIMIT 50")
      .bind(application.id)
      .all<NotifRow>(),
    db
      .prepare(
        `SELECT id, token, preferred_destination, status, created_at
         FROM creator_applications
         WHERE id <> ? AND (email_norm = ? OR mobile_norm = ?)
         ORDER BY created_at DESC
         LIMIT 15`,
      )
      .bind(application.id, application.emailNorm, application.mobileNorm)
      .all<{
        id: string;
        token: string;
        preferred_destination: string;
        status: CreatorApplicationStatus;
        created_at: string;
      }>(),
  ]);

  return {
    application,
    registration: regRow ? mapRegistration(regRow) : null,
    deliverables: delivRow ? mapDeliverables(delivRow) : null,
    auditTrail: auditRes.results.map(mapAudit),
    notifications: notifRes.results.map(mapNotif),
    previousApplications: prevRes.results.map((p) => ({
      id: p.id,
      token: p.token,
      preferredDestination: p.preferred_destination,
      status: p.status,
      statusLabel: CREATOR_STATUS_LABELS[p.status],
      createdAt: p.created_at,
    })),
  };
}

export async function updateCreatorApplicationAdmin(
  db: TravelDb,
  id: string,
  patch: CreatorAdminUpdateInput,
  adminEmail: string,
) {
  const existing = await db.prepare("SELECT * FROM creator_applications WHERE id = ? LIMIT 1").bind(id).first<AppRow>();
  if (!existing) return null;

  const now = new Date().toISOString();
  const nextStatus = patch.status ?? existing.status;
  const nextPublicMessage = patch.publicMessage !== undefined ? patch.publicMessage : existing.public_message;
  const nextInternalNotes = patch.internalNotes !== undefined ? patch.internalNotes : existing.internal_notes;
  const statusChanged = nextStatus !== existing.status;
  // Applicants see this date as "Updated", so private notes and payments must not move it.
  const updatedAt = statusChanged || nextPublicMessage !== existing.public_message ? now : existing.updated_at;

  await db
    .prepare(
      `UPDATE creator_applications
       SET status = ?, public_message = ?, internal_notes = ?, updated_at = ?
       WHERE id = ?`,
    )
    .bind(nextStatus, nextPublicMessage, nextInternalNotes, updatedAt, id)
    .run();

  if (statusChanged || (patch.publicMessage !== undefined && patch.publicMessage !== existing.public_message)) {
    await db
      .prepare(
        `INSERT INTO creator_status_audit (id, application_id, from_status, to_status, changed_by_email, public_message, internal_note, created_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
      )
      .bind(
        crypto.randomUUID(),
        id,
        existing.status,
        nextStatus,
        adminEmail,
        nextPublicMessage,
        statusChanged ? `Status changed to ${CREATOR_STATUS_LABELS[nextStatus]}` : "Public message updated",
        now,
      )
      .run();
  }

  if (patch.registration) {
    const curReg = await db
      .prepare("SELECT * FROM creator_registrations WHERE application_id = ? LIMIT 1")
      .bind(id)
      .first<RegistrationRow>();

    const fee = patch.registration.participationFeeInr ?? curReg?.participation_fee_inr ?? 0;
    const received = patch.registration.amountReceivedInr ?? curReg?.amount_received_inr ?? 0;
    const balance = Math.max(fee - received, 0);
    const paymentStatus = creatorPaymentStatus(fee, received, (patch.registration.paymentStatus ?? curReg?.payment_status) === "refunded");
    const confirmedAt =
      patch.registration.confirmedAt !== undefined
        ? patch.registration.confirmedAt
        : curReg?.confirmed_at ?? (nextStatus === "registration_confirmed" || patch.registration.generateVoucher ? now : null);

    let voucherCode = curReg?.voucher_code ?? "";
    if (!voucherCode && patch.registration.generateVoucher) {
      voucherCode = `TV-CRV-${existing.token.replace(/^TV-CR-/, "")}`;
    }

    await db
      .prepare(
        `INSERT INTO creator_registrations (
          id, application_id, batch_id, programme_batch_label, confirmed_travel_dates,
          participation_fee_inr, payment_status, amount_received_inr, balance_amount_inr,
          payment_reference, confirmed_at, voucher_code, updated_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        ON CONFLICT(application_id) DO UPDATE SET
          batch_id = excluded.batch_id,
          programme_batch_label = excluded.programme_batch_label,
          confirmed_travel_dates = excluded.confirmed_travel_dates,
          participation_fee_inr = excluded.participation_fee_inr,
          payment_status = excluded.payment_status,
          amount_received_inr = excluded.amount_received_inr,
          balance_amount_inr = excluded.balance_amount_inr,
          payment_reference = excluded.payment_reference,
          confirmed_at = excluded.confirmed_at,
          voucher_code = excluded.voucher_code,
          updated_at = excluded.updated_at`,
      )
      .bind(
        curReg?.id ?? crypto.randomUUID(),
        id,
        patch.registration.batchId !== undefined ? patch.registration.batchId : curReg?.batch_id ?? existing.batch_id,
        patch.registration.programmeBatchLabel ?? curReg?.programme_batch_label ?? existing.preferred_destination,
        patch.registration.confirmedTravelDates ?? curReg?.confirmed_travel_dates ?? "",
        fee,
        paymentStatus,
        received,
        balance,
        patch.registration.paymentReference ?? curReg?.payment_reference ?? "",
        confirmedAt,
        voucherCode,
        now,
      )
      .run();
  }

  if (patch.deliverables) {
    const curDeliv = await db
      .prepare("SELECT * FROM creator_deliverables WHERE application_id = ? LIMIT 1")
      .bind(id)
      .first<DeliverablesRow>();

    const completed = Boolean(patch.deliverables.issueCertificate || (patch.deliverables.participationCompleted ?? curDeliv?.participation_completed));
    let certCode = curDeliv?.certificate_code ?? "";
    let certIssuedAt = curDeliv?.certificate_issued_at ?? null;
    if (!certCode && patch.deliverables.issueCertificate) {
      certCode = `TV-CRC-${existing.token.replace(/^TV-CR-/, "")}`;
      certIssuedAt = now;
    }

    await db
      .prepare(
        `INSERT INTO creator_deliverables (
          id, application_id, agreed_deliverables_text, reel_links_json, stories_completed,
          submission_deadline, content_received_status, content_approval_status,
          media_usage_consent, participation_completed, certificate_code, certificate_issued_at, updated_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        ON CONFLICT(application_id) DO UPDATE SET
          agreed_deliverables_text = excluded.agreed_deliverables_text,
          reel_links_json = excluded.reel_links_json,
          stories_completed = excluded.stories_completed,
          submission_deadline = excluded.submission_deadline,
          content_received_status = excluded.content_received_status,
          content_approval_status = excluded.content_approval_status,
          media_usage_consent = excluded.media_usage_consent,
          participation_completed = excluded.participation_completed,
          certificate_code = excluded.certificate_code,
          certificate_issued_at = excluded.certificate_issued_at,
          updated_at = excluded.updated_at`,
      )
      .bind(
        curDeliv?.id ?? crypto.randomUUID(),
        id,
        patch.deliverables.agreedDeliverablesText ??
          curDeliv?.agreed_deliverables_text ??
          "At least 1 Instagram Reel (or short-form video) + 3 Instagram Stories tagging @throughvacations",
        JSON.stringify(
          patch.deliverables.reelLinks ?? safeJsonParse<string[]>(curDeliv?.reel_links_json, []),
        ),
        (patch.deliverables.storiesCompleted ?? Boolean(curDeliv?.stories_completed)) ? 1 : 0,
        patch.deliverables.submissionDeadline ?? curDeliv?.submission_deadline ?? "",
        patch.deliverables.contentReceivedStatus ?? curDeliv?.content_received_status ?? "pending",
        patch.deliverables.contentApprovalStatus ?? curDeliv?.content_approval_status ?? "pending",
        (patch.deliverables.mediaUsageConsent ?? Boolean(curDeliv?.media_usage_consent ?? existing.media_consent_opt_in))
          ? 1
          : 0,
        completed ? 1 : 0,
        certCode,
        certIssuedAt,
        now,
      )
      .run();
  }

  return getCreatorApplicationDetail(db, id);
}

export async function recordCreatorNotificationLog(
  db: TravelDb,
  entry: {
    id?: string;
    applicationId: string;
    channel: "email" | "whatsapp";
    templateKey: string;
    recipient: string;
    subject?: string;
    status: "sent" | "failed" | "manual_ready";
    providerRef?: string | null;
    errorMessage?: string | null;
  },
): Promise<string> {
  const now = new Date().toISOString();
  if (entry.id) {
    await db
      .prepare(
        `UPDATE creator_notification_logs
         SET status = ?, provider_ref = ?, error_message = ?, attempts = attempts + 1, last_attempt_at = ?
         WHERE id = ?`,
      )
      .bind(entry.status, entry.providerRef ?? null, entry.errorMessage ?? null, now, entry.id)
      .run();
    return entry.id;
  }

  const id = crypto.randomUUID();
  await db
    .prepare(
      `INSERT INTO creator_notification_logs (
        id, application_id, channel, template_key, recipient, subject,
        status, provider_ref, error_message, attempts, last_attempt_at, created_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 1, ?, ?)`,
    )
    .bind(
      id,
      entry.applicationId,
      entry.channel,
      entry.templateKey,
      entry.recipient,
      entry.subject ?? "",
      entry.status,
      entry.providerRef ?? null,
      entry.errorMessage ?? null,
      now,
      now,
    )
    .run();
  return id;
}

export async function getCreatorNotificationLog(
  db: TravelDb,
  logId: string,
): Promise<CreatorNotificationLogRecord | null> {
  const row = await db
    .prepare("SELECT * FROM creator_notification_logs WHERE id = ? LIMIT 1")
    .bind(logId)
    .first<NotifRow>();
  return row ? mapNotif(row) : null;
}


/**
 * Finds all creator applications matching a signed-in user's email or verified phone.
 * Used by /api/travel/account to power the Partnered Creator badge and inline /profile tracker.
 */
export async function getCreatorApplicationsForUser(
  db: TravelDb,
  email?: string | null,
  phone?: string | null,
): Promise<{ applications: UserCreatorSummary[]; isPartneredCreator: boolean }> {
  const emailNorm = email ? normalizeCreatorEmail(email) : "";
  const phoneNorm = phone ? normalizeCreatorPhone(phone) : "";
  if (!emailNorm && !phoneNorm) {
    return { applications: [], isPartneredCreator: false };
  }

  const clauses: string[] = [];
  const binds: string[] = [];
  if (emailNorm) {
    clauses.push("a.email_norm = ?");
    binds.push(emailNorm);
  }
  if (phoneNorm) {
    clauses.push("a.mobile_norm = ? OR a.whatsapp_norm = ?");
    binds.push(phoneNorm, phoneNorm);
  }

  try {
    const res = await db
      .prepare(
        `SELECT a.full_name, a.token, a.programme_name, a.preferred_destination,
                a.created_at, a.status, a.updated_at, a.public_message,
                b.title AS batch_title, b.travel_dates_label AS travel_dates_label
         FROM creator_applications a
         LEFT JOIN creator_batches b ON b.id = a.batch_id
         WHERE (${clauses.join(" OR ")})
         ORDER BY a.created_at DESC
         LIMIT 10`,
      )
      .bind(...binds)
      .all<{
        full_name: string;
        token: string;
        programme_name: string;
        preferred_destination: string;
        created_at: string;
        status: CreatorApplicationStatus;
        updated_at: string;
        public_message: string;
        batch_title: string | null;
        travel_dates_label: string | null;
      }>();

    const applications: UserCreatorSummary[] = (res.results ?? []).map((row) => ({
      applicantName: row.full_name,
      token: row.token,
      programmeName: row.programme_name,
      preferredDestination: row.preferred_destination,
      submittedAt: row.created_at,
      status: row.status,
      statusLabel: CREATOR_STATUS_LABELS[row.status] ?? row.status,
      updatedAt: row.updated_at,
      publicMessage: row.public_message || "",
      batchTitle: row.batch_title,
      travelDatesLabel: row.travel_dates_label,
      isPartnered: isPartneredCreatorStatus(row.status),
    }));

    return {
      applications,
      isPartneredCreator: applications.some((a) => a.isPartnered),
    };
  } catch {
    // Gracefully handle environments where 0013_creator_programme.sql hasn't been applied yet
    return { applications: [], isPartneredCreator: false };
  }
}
