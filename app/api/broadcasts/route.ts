import { getCloudflareContext } from "@opennextjs/cloudflare";
import { z } from "zod";
import { getServerSession, isTeamMember } from "@/lib/auth/server";
import { COMPANY, siteUrl } from "@/lib/site";
import {
  dispatchBroadcastBatch,
  EMAIL_RE,
  ensureSubscriberColumns,
  formatPackageSlug,
  personalizeText,
  resolveAudienceRecipients,
  type AudienceKind,
  type BroadcastCampaign,
  type BroadcastDb,
  type BroadcastRecipient,
  type BroadcastStatus,
} from "@/lib/travel/broadcast-engine";
import { departures, travelDb } from "@/lib/travel/db";
import { getResendQuotaSummary, recordEmailLogs, recordResendQuotaHeaders } from "@/lib/travel/email-log";
import { buildBroadcastEmail, type BroadcastDesign } from "@/lib/travel/email-templates";
import { signUnsubscribeEmail } from "@/lib/travel/unsubscribe-sig";

type BroadcastEnv = CloudflareEnv & {
  RESEND_API_KEY?: string;
  RESEND_FROM?: string;
  BETTER_AUTH_SECRET?: string;
};

const recipientSchema = z.object({
  email: z.string().trim().email(),
  name: z.string().trim().max(120).optional().default(""),
  meta: z.string().trim().max(120).optional(),
});

const safeUrlString = z
  .string()
  .trim()
  .max(500)
  .optional()
  .default("")
  .refine((v) => !v || /^https?:\/\//i.test(v) || v.startsWith("/"), "URL must start with https://, http://, or /");

const designSchema = z
  .object({
    theme: z.enum(["royal", "editorial", "sunset", "midnight"]).optional().default("royal"),
    preheader: z.string().trim().max(180).optional().default(""),
    heroImageUrl: safeUrlString,
    heroCaption: z.string().trim().max(160).optional().default(""),
    heroLinkUrl: safeUrlString,
    galleryImages: z
      .array(
        z.object({
          url: safeUrlString,
          caption: z.string().trim().max(120).optional().default(""),
        }),
      )
      .max(4)
      .optional()
      .default([]),
    factPills: z
      .array(
        z.object({
          label: z.string().trim().max(40),
          value: z.string().trim().max(60),
        }),
      )
      .max(4)
      .optional()
      .default([]),
    checklistTitle: z.string().trim().max(80).optional().default(""),
    checklistItems: z.array(z.string().trim().max(180)).max(8).optional().default([]),
    featuredTrips: z
      .array(
        z.object({
          title: z.string().trim().max(100),
          subtitle: z.string().trim().max(120).optional().default(""),
          price: z.string().trim().max(60).optional().default(""),
          imageUrl: safeUrlString,
          href: safeUrlString,
          tag: z.string().trim().max(32).optional().default(""),
        }),
      )
      .max(3)
      .optional()
      .default([]),
    secondaryCtaLabel: z.string().trim().max(60).optional().default(""),
    secondaryCtaUrl: safeUrlString,
    includeWhatsappCta: z.boolean().optional().default(false),
    whatsappMessage: z.string().trim().max(300).optional().default(""),
    showTrustBar: z.boolean().optional().default(true),
    showSignature: z.boolean().optional().default(false),
    signatureName: z.string().trim().max(80).optional().default(""),
    signatureRole: z.string().trim().max(100).optional().default(""),
  })
  .optional()
  .default({});

const composerSchema = z.object({
  mode: z.enum(["preview", "test", "draft", "schedule", "send"]),
  campaignId: z.string().trim().max(80).optional().default(""),
  audienceKind: z.enum(["users", "departure", "subscribers", "custom"]),
  subscriberGroup: z.string().trim().max(80).optional().default(""),
  subscriberGroups: z.array(z.string().trim().max(80)).max(30).optional().default([]),
  departureId: z.string().trim().max(120).optional().default(""),
  includeHeld: z.boolean().optional().default(false),
  excludedEmails: z.array(z.string().trim().max(200)).max(2000).optional().default([]),
  customRecipients: z.array(recipientSchema).max(2000).optional().default([]),
  subject: z.string().trim().max(160).optional().default(""),
  badgeText: z.string().trim().max(32).optional().default("NEW UPDATE"),
  headline: z.string().trim().max(180).optional().default(""),
  message: z.string().trim().max(8000).optional().default(""),
  highlightLabel: z.string().trim().max(60).optional().default(""),
  highlightValue: z.string().trim().max(140).optional().default(""),
  highlightNote: z.string().trim().max(260).optional().default(""),
  ctaLabel: z.string().trim().max(60).optional().default(""),
  ctaUrl: z
    .string()
    .trim()
    .max(500)
    .optional()
    .default("")
    .refine((v) => !v || /^https?:\/\//i.test(v), "CTA URL must start with https:// or http://"),
  scheduledFor: z.string().trim().max(64).optional().default(""),
  design: designSchema,
});

async function ensureDesignColumn(db: BroadcastDb) {
  await db
    .prepare("ALTER TABLE travel_broadcasts ADD COLUMN design_json TEXT")
    .bind()
    .run()
    .catch(() => {});
}

const bulkContactItemSchema = z.object({
  email: z.string().trim().email().max(200),
  name: z.string().trim().max(120).optional().default(""),
  groupName: z.string().trim().max(80).optional().default(""),
});

const actionSchema = z.discriminatedUnion("action", [
  z.object({ action: z.literal("send_now"), id: z.string().trim().min(1).max(80) }),
  z.object({ action: z.literal("cancel"), id: z.string().trim().min(1).max(80) }),
  z.object({ action: z.literal("delete"), id: z.string().trim().min(1).max(80) }),
  z.object({
    action: z.literal("add_subscriber"),
    email: z.string().trim().email().max(200),
    name: z.string().trim().max(120).optional().default(""),
    groupName: z.string().trim().max(80).optional().default(""),
  }),
  z.object({
    action: z.literal("bulk_add_subscribers"),
    contacts: z.array(bulkContactItemSchema).min(1).max(2000),
    defaultGroupName: z.string().trim().max(80).optional().default(""),
    source: z.enum(["csv", "bulk_paste", "manual"]).optional().default("bulk_paste"),
  }),
  z.object({ action: z.literal("remove_subscriber"), email: z.string().trim().email().max(200) }),
  z.object({
    action: z.literal("bulk_remove_subscribers"),
    emails: z.array(z.string().trim().email().max(200)).min(1).max(2000),
  }),
  z.object({
    action: z.literal("update_subscriber_group"),
    emails: z.array(z.string().trim().email().max(200)).min(1).max(2000),
    groupName: z.string().trim().max(80).default(""),
  }),
]);

async function getResendConfig() {
  let apiKey = process.env.RESEND_API_KEY || "";
  let from = process.env.RESEND_FROM || `${COMPANY.brand} <${COMPANY.emails.general}>`;
  let signingSecret = process.env.BETTER_AUTH_SECRET || "";
  try {
    const { env } = await getCloudflareContext({ async: true });
    const cfg = env as BroadcastEnv;
    apiKey = cfg.RESEND_API_KEY || apiKey;
    from = cfg.RESEND_FROM || from;
    signingSecret = cfg.BETTER_AUTH_SECRET || signingSecret;
  } catch {
    // fallback
  }
  if (!signingSecret && process.env.NODE_ENV === "development") {
    signingSecret = "dev-only-through-vacations-unsubscribe-signing-key";
  }
  return { apiKey, from, signingSecret: signingSecret || null };
}

type RawCampaignRow = {
  id: string;
  subject: string;
  headline: string;
  badgeText: string | null;
  message: string | null;
  ctaLabel: string | null;
  ctaUrl: string | null;
  highlightLabel: string | null;
  highlightValue: string | null;
  highlightNote: string | null;
  designJson?: string | null;
  audienceKind: string;
  audienceLabel: string;
  departureId: string | null;
  includeHeld: number | null;
  selectedRecipientsJson: string | null;
  recipientCount: number;
  sentCount: number;
  failedCount: number;
  status: string | null;
  scheduledFor: string | null;
  sentAt: string | null;
  sentBy: string;
  createdAt: string;
  updatedAt: string | null;
};

function mapCampaignRow(row: RawCampaignRow): BroadcastCampaign {
  let selectedRecipients: BroadcastRecipient[] | null = null;
  if (row.selectedRecipientsJson) {
    try {
      const parsed = JSON.parse(row.selectedRecipientsJson) as BroadcastRecipient[];
      if (Array.isArray(parsed)) selectedRecipients = parsed;
    } catch {
      selectedRecipients = null;
    }
  }
  const audienceKind = (
    ["users", "departure", "subscribers", "custom"].includes(row.audienceKind)
      ? row.audienceKind
      : "subscribers"
  ) as AudienceKind;
  const status = (
    ["draft", "scheduled", "sending", "sent", "partial", "failed", "cancelled"].includes(row.status || "")
      ? row.status
      : "sent"
  ) as BroadcastStatus;

  let design: BroadcastDesign | null = null;
  if (row.designJson) {
    try {
      design = JSON.parse(row.designJson) as BroadcastDesign;
    } catch {
      design = null;
    }
  }

  return {
    id: row.id,
    subject: row.subject,
    headline: row.headline,
    badgeText: row.badgeText || "NEW UPDATE",
    message: row.message || "",
    ctaLabel: row.ctaLabel || "",
    ctaUrl: row.ctaUrl || "",
    highlightLabel: row.highlightLabel || "",
    highlightValue: row.highlightValue || "",
    highlightNote: row.highlightNote || "",
    design,
    audienceKind,
    audienceLabel: row.audienceLabel,
    departureId: row.departureId,
    includeHeld: Boolean(row.includeHeld),
    selectedRecipients,
    recipientCount: Number(row.recipientCount) || 0,
    sentCount: Number(row.sentCount) || 0,
    failedCount: Number(row.failedCount) || 0,
    status,
    scheduledFor: row.scheduledFor || null,
    sentAt: row.sentAt || null,
    sentBy: row.sentBy,
    createdAt: row.createdAt,
    updatedAt: row.updatedAt || row.createdAt,
  };
}

export async function GET(request: Request) {
  const session = await getServerSession();
  if (!session?.user) return Response.json({ error: "Sign in required." }, { status: 401 });
  if (!(await isTeamMember(session.user))) return Response.json({ error: "Admin access required." }, { status: 403 });

  try {
    const db = (await travelDb()) as unknown as BroadcastDb;
  await ensureDesignColumn(db);
    const url = new URL(request.url);
    const queryDepartureId = url.searchParams.get("departureId")?.trim();

    if (queryDepartureId) {
      const includeHeld = url.searchParams.get("includeHeld") === "1" || url.searchParams.get("includeHeld") === "true";
      const resolved = await resolveAudienceRecipients(db, "departure", {
        departureId: queryDepartureId,
        includeHeld,
      });
      return Response.json(resolved, { headers: { "Cache-Control": "private, no-store" } });
    }

    const { apiKey, from } = await getResendConfig();

    const [usersRes, subRes, deps, depCountRows, campaignsRes, quota] = await Promise.all([
      resolveAudienceRecipients(db, "users"),
      resolveAudienceRecipients(db, "subscribers"),
      departures(db as unknown as Awaited<ReturnType<typeof travelDb>>).catch(() => []),
      db
        .prepare(
          `SELECT departure_id,
                  COUNT(DISTINCT CASE WHEN status IN ('confirmed', 'paid', 'completed') THEN LOWER(TRIM(email)) END) AS confirmed_emails,
                  COUNT(DISTINCT CASE WHEN status = 'held' THEN LOWER(TRIM(email)) END) AS held_emails
           FROM travel_requests
           WHERE kind = 'booking' AND departure_id IS NOT NULL AND email != ''
           GROUP BY departure_id`,
        )
        .all<{ departure_id: string; confirmed_emails: number; held_emails: number }>()
        .catch(() => ({ results: [] as { departure_id: string; confirmed_emails: number; held_emails: number }[] })),
      db
        .prepare(
          `SELECT id, subject, headline, badge_text AS badgeText, message, cta_label AS ctaLabel, cta_url AS ctaUrl,
                  highlight_label AS highlightLabel, highlight_value AS highlightValue, highlight_note AS highlightNote,
                  design_json AS designJson,
                  audience_kind AS audienceKind, audience_label AS audienceLabel,
                  departure_id AS departureId, include_held AS includeHeld,
                  selected_recipients_json AS selectedRecipientsJson,
                  recipient_count AS recipientCount, sent_count AS sentCount, failed_count AS failedCount,
                  status, scheduled_for AS scheduledFor, sent_at AS sentAt,
                  sent_by AS sentBy, created_at AS createdAt, updated_at AS updatedAt
           FROM travel_broadcasts
           ORDER BY
             CASE status WHEN 'scheduled' THEN 0 WHEN 'sending' THEN 1 WHEN 'draft' THEN 2 ELSE 3 END ASC,
             COALESCE(scheduled_for, created_at) DESC
           LIMIT 60`,
        )
        .all<RawCampaignRow>()
        .catch(() => ({ results: [] as RawCampaignRow[] })),
      getResendQuotaSummary(db, apiKey),
    ]);

    const depEmailCounts = new Map<string, { confirmed: number; held: number }>();
    for (const r of depCountRows.results) {
      depEmailCounts.set(r.departure_id, {
        confirmed: Number(r.confirmed_emails) || 0,
        held: Number(r.held_emails) || 0,
      });
    }

    const groupCounts = new Map<string, number>();
    for (const sub of subRes.recipients) {
      const g = (sub.groupName || "").trim();
      if (g) groupCounts.set(g, (groupCounts.get(g) ?? 0) + 1);
    }
    const subscriberGroups = Array.from(groupCounts.entries())
      .map(([name, count]) => ({ name, count }))
      .sort((a, b) => b.count - a.count || a.name.localeCompare(b.name));

    return Response.json(
      {
        resendConfigured: Boolean(apiKey),
        resendFrom: from,
        adminEmail: session.user?.email ?? "",
        quota,
        audiences: {
          users: { count: usersRes.recipients.length, recipients: usersRes.recipients },
          subscribers: { count: subRes.recipients.length, recipients: subRes.recipients },
        },
        subscriberGroups,
        departures: deps.map((d) => {
          const counts = depEmailCounts.get(d.id) ?? { confirmed: 0, held: 0 };
          return {
            id: d.id,
            packageSlug: d.packageSlug,
            packageTitle: formatPackageSlug(d.packageSlug),
            startDate: d.startDate,
            status: d.status,
            seatsBooked: d.seatsBooked + d.websiteSeats,
            confirmedEmails: counts.confirmed,
            heldEmails: counts.held,
          };
        }),
        campaigns: campaignsRes.results.map(mapCampaignRow),
      },
      { headers: { "Cache-Control": "private, no-store" } },
    );
  } catch (err) {
    return Response.json(
      { error: err instanceof Error ? err.message : "Could not load broadcasts." },
      { status: 500 },
    );
  }
}

export async function POST(request: Request) {
  const session = await getServerSession();
  if (!session?.user) return Response.json({ error: "Sign in required." }, { status: 401 });
  if (!(await isTeamMember(session.user))) return Response.json({ error: "Admin access required." }, { status: 403 });

  const rawBody = (await request.json().catch(() => null)) as Record<string, unknown> | null;
  if (!rawBody || typeof rawBody !== "object") {
    return Response.json({ error: "Invalid JSON payload." }, { status: 400 });
  }

  const db = (await travelDb()) as unknown as BroadcastDb;
  await ensureDesignColumn(db);

  // Handle quick actions (cancel, delete, send_now, add_subscriber, remove_subscriber)
  if ("action" in rawBody) {
    const parsedAction = actionSchema.safeParse(rawBody);
    if (!parsedAction.success) {
      return Response.json(
        { error: parsedAction.error.issues[0]?.message || "Invalid action." },
        { status: 400 },
      );
    }
    const act = parsedAction.data;

    if (act.action === "add_subscriber") {
      await ensureSubscriberColumns(db);
      const email = act.email.toLowerCase();
      const name = act.name.trim();
      const groupName = act.groupName.trim();
      const id = `sub_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`;
      const nowIso = new Date().toISOString();
      await db
        .prepare(
          `INSERT INTO travel_subscribers (id, email, name, group_name, source, created_at)
           VALUES (?, ?, ?, ?, 'manual', ?)
           ON CONFLICT(email) DO UPDATE SET
             name = CASE WHEN excluded.name != '' THEN excluded.name ELSE travel_subscribers.name END,
             group_name = CASE WHEN excluded.group_name != '' THEN excluded.group_name ELSE travel_subscribers.group_name END`,
        )
        .bind(id, email, name, groupName, nowIso)
        .run();
      return Response.json({ ok: true, email, name, groupName });
    }

    if (act.action === "bulk_add_subscribers") {
      await ensureSubscriberColumns(db);
      const nowIso = new Date().toISOString();
      const deduped = new Map<string, { email: string; name: string; groupName: string }>();
      let duplicateInPayload = 0;

      for (const item of act.contacts) {
        const email = item.email.trim().toLowerCase();
        if (!EMAIL_RE.test(email)) continue;
        const name = (item.name || "").trim().slice(0, 120);
        const groupName = (item.groupName || act.defaultGroupName || "").trim().slice(0, 80);
        const prev = deduped.get(email);
        if (prev) {
          duplicateInPayload += 1;
          if (!prev.name && name) prev.name = name;
          if (!prev.groupName && groupName) prev.groupName = groupName;
        } else {
          deduped.set(email, { email, name, groupName });
        }
      }

      const existingRows = await db
        .prepare("SELECT LOWER(email) AS email FROM travel_subscribers LIMIT 5000")
        .all<{ email: string }>()
        .catch(() => ({ results: [] as { email: string }[] }));
      const existingSet = new Set(existingRows.results.map((r) => r.email));

      const items = Array.from(deduped.values());
      let added = 0;
      let updated = 0;
      const BATCH_SIZE = 80;

      for (let i = 0; i < items.length; i += BATCH_SIZE) {
        const slice = items.slice(i, i + BATCH_SIZE);
        const stmts = slice.map((c, idx) => {
          if (existingSet.has(c.email)) {
            updated += 1;
          } else {
            added += 1;
          }
          const id = `sub_${Date.now().toString(36)}_${(i + idx).toString(36)}_${Math.random().toString(36).slice(2, 6)}`;
          return db
            .prepare(
              `INSERT INTO travel_subscribers (id, email, name, group_name, source, created_at)
               VALUES (?, ?, ?, ?, ?, ?)
               ON CONFLICT(email) DO UPDATE SET
                 name = CASE WHEN excluded.name != '' THEN excluded.name ELSE travel_subscribers.name END,
                 group_name = CASE WHEN excluded.group_name != '' THEN excluded.group_name ELSE travel_subscribers.group_name END`,
            )
            .bind(id, c.email, c.name, c.groupName, act.source, nowIso);
        });

        if (typeof db.batch === "function") {
          await db.batch(stmts);
        } else {
          for (const stmt of stmts) {
            await stmt.run();
          }
        }
      }

      return Response.json({
        ok: true,
        added,
        updated,
        duplicateInPayload,
        total: items.length,
      });
    }

    if (act.action === "remove_subscriber") {
      const email = act.email.toLowerCase();
      await db.prepare("DELETE FROM travel_subscribers WHERE LOWER(email) = ?").bind(email).run();
      return Response.json({ ok: true, email });
    }

    if (act.action === "bulk_remove_subscribers") {
      const uniqueEmails = Array.from(new Set(act.emails.map((e) => e.trim().toLowerCase())));
      const CHUNK = 80;
      for (let i = 0; i < uniqueEmails.length; i += CHUNK) {
        const slice = uniqueEmails.slice(i, i + CHUNK);
        const placeholders = slice.map(() => "?").join(", ");
        await db
          .prepare(`DELETE FROM travel_subscribers WHERE LOWER(email) IN (${placeholders})`)
          .bind(...slice)
          .run();
      }
      return Response.json({ ok: true, removed: uniqueEmails.length });
    }

    if (act.action === "update_subscriber_group") {
      await ensureSubscriberColumns(db);
      const uniqueEmails = Array.from(new Set(act.emails.map((e) => e.trim().toLowerCase())));
      const groupName = act.groupName.trim().slice(0, 80);
      const CHUNK = 80;
      for (let i = 0; i < uniqueEmails.length; i += CHUNK) {
        const slice = uniqueEmails.slice(i, i + CHUNK);
        const placeholders = slice.map(() => "?").join(", ");
        await db
          .prepare(`UPDATE travel_subscribers SET group_name = ? WHERE LOWER(email) IN (${placeholders})`)
          .bind(groupName, ...slice)
          .run();
      }
      return Response.json({ ok: true, updated: uniqueEmails.length, groupName });
    }

    if (act.action === "cancel") {
      await db
        .prepare(
          `UPDATE travel_broadcasts
           SET status = 'cancelled', updated_at = datetime('now')
           WHERE id = ? AND status = 'scheduled'`,
        )
        .bind(act.id)
        .run();
      return Response.json({ ok: true, id: act.id });
    }

    if (act.action === "delete") {
      await db
        .prepare("DELETE FROM travel_broadcasts WHERE id = ? AND status IN ('draft', 'cancelled', 'failed')")
        .bind(act.id)
        .run();
      return Response.json({ ok: true, id: act.id });
    }

    if (act.action === "send_now") {
      const row = await db
        .prepare(
          `SELECT id, subject, headline, badge_text AS badgeText, message, cta_label AS ctaLabel, cta_url AS ctaUrl,
                  highlight_label AS highlightLabel, highlight_value AS highlightValue, highlight_note AS highlightNote,
                  design_json AS designJson,
                  audience_kind AS audienceKind, audience_label AS audienceLabel,
                  departure_id AS departureId, include_held AS includeHeld,
                  selected_recipients_json AS selectedRecipientsJson,
                  recipient_count AS recipientCount, sent_count AS sentCount, failed_count AS failedCount,
                  status, scheduled_for AS scheduledFor, sent_at AS sentAt,
                  sent_by AS sentBy, created_at AS createdAt, updated_at AS updatedAt
           FROM travel_broadcasts
           WHERE id = ? AND status IN ('scheduled', 'draft')`,
        )
        .bind(act.id)
        .first<RawCampaignRow>();

      if (!row) {
        return Response.json({ error: "Campaign not found or already sent." }, { status: 404 });
      }

      const { apiKey, from, signingSecret } = await getResendConfig();
      if (!apiKey) {
        return Response.json({ error: "RESEND_API_KEY is not configured." }, { status: 503 });
      }

      const campaign = mapCampaignRow(row);
      let recipients = campaign.selectedRecipients ?? [];
      if (recipients.length === 0) {
        const resolved = await resolveAudienceRecipients(db, campaign.audienceKind, {
          departureId: campaign.departureId || undefined,
          includeHeld: campaign.includeHeld,
        });
        recipients = resolved.recipients;
      }
      if (recipients.length === 0) {
        return Response.json({ error: "No recipients found for this campaign." }, { status: 400 });
      }

      await db
        .prepare("UPDATE travel_broadcasts SET status = 'sending', updated_at = datetime('now') WHERE id = ?")
        .bind(campaign.id)
        .run();

      const result = await dispatchBroadcastBatch(
        db,
        { apiKey, from, signingSecret },
        {
          id: campaign.id,
          audienceKind: campaign.audienceKind,
          subject: campaign.subject,
          badgeText: campaign.badgeText,
          headline: campaign.headline,
          message: campaign.message,
          highlightLabel: campaign.highlightLabel,
          highlightValue: campaign.highlightValue,
          highlightNote: campaign.highlightNote,
          ctaLabel: campaign.ctaLabel,
          ctaUrl: campaign.ctaUrl,
          design: campaign.design ?? undefined,
          recipients,
        },
      );

      const nowIso = new Date().toISOString();
      await db
        .prepare(
          `UPDATE travel_broadcasts
           SET status = ?, recipient_count = ?, sent_count = ?, failed_count = ?, sent_at = ?, updated_at = datetime('now')
           WHERE id = ?`,
        )
        .bind(result.status, recipients.length, result.sentCount, result.failedCount, nowIso, campaign.id)
        .run();

      return Response.json({
        ok: true,
        id: campaign.id,
        recipientCount: recipients.length,
        sentCount: result.sentCount,
        failedCount: result.failedCount,
        status: result.status,
      });
    }
  }

  // Composer modes: preview, test, draft, schedule, send
  const parsed = composerSchema.safeParse(rawBody);
  if (!parsed.success) {
    return Response.json(
      { error: parsed.error.issues[0]?.message || "Invalid broadcast input." },
      { status: 400 },
    );
  }

  const input = parsed.data;

  // For non-draft modes, enforce subject/headline/message minimums
  if (input.mode !== "draft") {
    if (input.subject.length < 3) {
      return Response.json({ error: "Subject must be at least 3 characters." }, { status: 400 });
    }
    if (input.headline.length < 3) {
      return Response.json({ error: "Headline must be at least 3 characters." }, { status: 400 });
    }
    if (input.message.length < 10) {
      return Response.json({ error: "Message must be at least 10 characters." }, { status: 400 });
    }
  } else if (!input.subject && !input.headline && !input.message) {
    return Response.json({ error: "Add a subject, headline, or message before saving a draft." }, { status: 400 });
  }

  const resolved = await resolveAudienceRecipients(db, input.audienceKind, {
    departureId: input.departureId || undefined,
    includeHeld: input.includeHeld,
    customRecipients: input.customRecipients,
    subscriberGroup: input.audienceKind === "subscribers" ? input.subscriberGroup || undefined : undefined,
    subscriberGroups: input.audienceKind === "subscribers" ? input.subscriberGroups : undefined,
  });

  const excludedSet = new Set(input.excludedEmails.map((e) => e.trim().toLowerCase()));
  const finalRecipients = resolved.recipients.filter((r) => !excludedSet.has(r.email.toLowerCase()));

  if (input.mode === "preview") {
    const sampleName = finalRecipients[0]?.name || session.user?.name || "Aarav";
    const sampleUnsub =
      input.audienceKind === "subscribers"
        ? `${siteUrl}/api/broadcasts/unsubscribe?email=preview@example.com&sig=preview`
        : undefined;
    const previewOrigin = new URL(request.url).origin;
    const personalizedDesign: BroadcastDesign = {
      ...input.design,
      preheader: input.design.preheader ? personalizeText(input.design.preheader, sampleName) : undefined,
      heroCaption: input.design.heroCaption ? personalizeText(input.design.heroCaption, sampleName) : undefined,
      whatsappMessage: input.design.whatsappMessage
        ? personalizeText(input.design.whatsappMessage, sampleName)
        : undefined,
    };
    const built = buildBroadcastEmail({
      subject: personalizeText(input.subject, sampleName),
      badgeText: input.badgeText,
      headline: personalizeText(input.headline, sampleName),
      message: personalizeText(input.message, sampleName),
      highlightLabel: input.highlightLabel || undefined,
      highlightValue: input.highlightValue || undefined,
      highlightNote: input.highlightNote ? personalizeText(input.highlightNote, sampleName) : undefined,
      ctaLabel: input.ctaLabel || undefined,
      ctaUrl: input.ctaUrl || undefined,
      unsubscribeUrl: sampleUnsub,
      design: personalizedDesign,
      assetOrigin: previewOrigin,
    });
    return Response.json({
      recipientCount: finalRecipients.length,
      audienceLabel: resolved.label,
      subject: built.subject,
      html: built.html,
    });
  }

  const sentBy = session.user?.email || "admin";

  const designJson = JSON.stringify(input.design ?? {});

  if (input.mode === "draft") {
    const id = input.campaignId || `bc_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`;
    const recipientsJson = JSON.stringify(finalRecipients);

    if (input.campaignId) {
      await db
        .prepare(
          `UPDATE travel_broadcasts
           SET subject = ?, headline = ?, badge_text = ?, message = ?,
               cta_label = ?, cta_url = ?, highlight_label = ?, highlight_value = ?, highlight_note = ?,
               design_json = ?,
               audience_kind = ?, audience_label = ?, departure_id = ?, include_held = ?,
               selected_recipients_json = ?, recipient_count = ?, status = 'draft', scheduled_for = NULL,
               updated_at = datetime('now')
           WHERE id = ? AND status IN ('draft', 'scheduled')`,
        )
        .bind(
          input.subject || "(Untitled Draft)",
          input.headline || "",
          input.badgeText,
          input.message,
          input.ctaLabel,
          input.ctaUrl,
          input.highlightLabel,
          input.highlightValue,
          input.highlightNote,
          designJson,
          input.audienceKind,
          resolved.label,
          input.audienceKind === "departure" ? input.departureId || null : null,
          input.includeHeld ? 1 : 0,
          recipientsJson,
          finalRecipients.length,
          id,
        )
        .run();
    } else {
      await db
        .prepare(
          `INSERT INTO travel_broadcasts
            (id, subject, headline, badge_text, message, cta_label, cta_url,
             highlight_label, highlight_value, highlight_note, design_json,
             audience_kind, audience_label, departure_id, include_held,
             selected_recipients_json, recipient_count, sent_count, failed_count,
             status, scheduled_for, sent_by)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 0, 0, 'draft', NULL, ?)`,
        )
        .bind(
          id,
          input.subject || "(Untitled Draft)",
          input.headline || "",
          input.badgeText,
          input.message,
          input.ctaLabel,
          input.ctaUrl,
          input.highlightLabel,
          input.highlightValue,
          input.highlightNote,
          designJson,
          input.audienceKind,
          resolved.label,
          input.audienceKind === "departure" ? input.departureId || null : null,
          input.includeHeld ? 1 : 0,
          recipientsJson,
          finalRecipients.length,
          sentBy,
        )
        .run();
    }

    return Response.json({ ok: true, id, status: "draft", recipientCount: finalRecipients.length });
  }

  if (input.mode === "schedule") {
    if (finalRecipients.length === 0) {
      return Response.json({ error: `No recipients selected for ${resolved.label}.` }, { status: 400 });
    }
    const schedDate = new Date(input.scheduledFor);
    if (!input.scheduledFor || Number.isNaN(schedDate.getTime())) {
      return Response.json({ error: "Choose a valid future date & time to schedule." }, { status: 400 });
    }
    if (schedDate.getTime() < Date.now() + 60_000) {
      return Response.json({ error: "Scheduled time must be at least 1 minute in the future." }, { status: 400 });
    }

    const schedIso = schedDate.toISOString();
    const id = input.campaignId || `bc_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`;
    const recipientsJson = JSON.stringify(finalRecipients);

    if (input.campaignId) {
      await db
        .prepare(
          `UPDATE travel_broadcasts
           SET subject = ?, headline = ?, badge_text = ?, message = ?,
               cta_label = ?, cta_url = ?, highlight_label = ?, highlight_value = ?, highlight_note = ?,
               design_json = ?,
               audience_kind = ?, audience_label = ?, departure_id = ?, include_held = ?,
               selected_recipients_json = ?, recipient_count = ?, status = 'scheduled', scheduled_for = ?,
               updated_at = datetime('now')
           WHERE id = ? AND status IN ('draft', 'scheduled')`,
        )
        .bind(
          input.subject,
          input.headline,
          input.badgeText,
          input.message,
          input.ctaLabel,
          input.ctaUrl,
          input.highlightLabel,
          input.highlightValue,
          input.highlightNote,
          designJson,
          input.audienceKind,
          resolved.label,
          input.audienceKind === "departure" ? input.departureId || null : null,
          input.includeHeld ? 1 : 0,
          recipientsJson,
          finalRecipients.length,
          schedIso,
          id,
        )
        .run();
    } else {
      await db
        .prepare(
          `INSERT INTO travel_broadcasts
            (id, subject, headline, badge_text, message, cta_label, cta_url,
             highlight_label, highlight_value, highlight_note, design_json,
             audience_kind, audience_label, departure_id, include_held,
             selected_recipients_json, recipient_count, sent_count, failed_count,
             status, scheduled_for, sent_by)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 0, 0, 'scheduled', ?, ?)`,
        )
        .bind(
          id,
          input.subject,
          input.headline,
          input.badgeText,
          input.message,
          input.ctaLabel,
          input.ctaUrl,
          input.highlightLabel,
          input.highlightValue,
          input.highlightNote,
          designJson,
          input.audienceKind,
          resolved.label,
          input.audienceKind === "departure" ? input.departureId || null : null,
          input.includeHeld ? 1 : 0,
          recipientsJson,
          finalRecipients.length,
          schedIso,
          sentBy,
        )
        .run();
    }

    return Response.json({
      ok: true,
      id,
      status: "scheduled",
      scheduledFor: schedIso,
      recipientCount: finalRecipients.length,
      audienceLabel: resolved.label,
    });
  }

  // Test or Live Send requires Resend config
  const { apiKey, from, signingSecret } = await getResendConfig();
  if (!apiKey) {
    return Response.json(
      { error: "RESEND_API_KEY is not configured in this environment." },
      { status: 503 },
    );
  }

  if (input.mode === "test") {
    const adminEmail = (session.user?.email || "").trim().toLowerCase();
    if (!EMAIL_RE.test(adminEmail)) {
      return Response.json({ error: "No valid admin email available on your session." }, { status: 400 });
    }
    const sig = await signUnsubscribeEmail(adminEmail);
    const unsubUrl =
      input.audienceKind === "subscribers" && sig
        ? `${siteUrl}/api/broadcasts/unsubscribe?email=${encodeURIComponent(adminEmail)}&sig=${sig}`
        : undefined;
    const adminName = session.user?.name || "Admin";
    const personalizedDesign: BroadcastDesign = {
      ...input.design,
      preheader: input.design.preheader ? personalizeText(input.design.preheader, adminName) : undefined,
      heroCaption: input.design.heroCaption ? personalizeText(input.design.heroCaption, adminName) : undefined,
      whatsappMessage: input.design.whatsappMessage
        ? personalizeText(input.design.whatsappMessage, adminName)
        : undefined,
    };
    const built = buildBroadcastEmail({
      subject: `[TEST] ${personalizeText(input.subject, adminName)}`,
      badgeText: input.badgeText,
      headline: personalizeText(input.headline, adminName),
      message: personalizeText(input.message, adminName),
      highlightLabel: input.highlightLabel || undefined,
      highlightValue: input.highlightValue || undefined,
      highlightNote: input.highlightNote ? personalizeText(input.highlightNote, adminName) : undefined,
      ctaLabel: input.ctaLabel || undefined,
      ctaUrl: input.ctaUrl || undefined,
      unsubscribeUrl: unsubUrl,
      design: personalizedDesign,
    });

    const res = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        from,
        to: [adminEmail],
        reply_to: COMPANY.emails.general,
        subject: built.subject,
        html: built.html,
      }),
    });

    await recordResendQuotaHeaders(db, res.headers);
    if (!res.ok) {
      const errText = await res.text().catch(() => "");
      await recordEmailLogs(db, [
        {
          source: "broadcast",
          category: "broadcast_test",
          recipientEmail: adminEmail,
          subject: built.subject,
          status: "failed",
          errorMessage: `HTTP ${res.status}: ${errText.slice(0, 160)}`,
        },
      ]);
      return Response.json(
        { error: `Resend test send failed (${res.status}): ${errText.slice(0, 160)}` },
        { status: 502 },
      );
    }

    const body = (await res.json().catch(() => null)) as { id?: string } | null;
    await recordEmailLogs(db, [
      {
        source: "broadcast",
        category: "broadcast_test",
        recipientEmail: adminEmail,
        subject: built.subject,
        status: "sent",
        resendId: body?.id ?? null,
      },
    ]);
    return Response.json({ ok: true, sentTo: adminEmail });
  }

  // mode === "send"
  if (finalRecipients.length === 0) {
    return Response.json({ error: `No recipients found for ${resolved.label}.` }, { status: 400 });
  }

  const id = input.campaignId || `bc_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`;
  const recipientsJson = JSON.stringify(finalRecipients);

  const result = await dispatchBroadcastBatch(
    db,
    { apiKey, from, signingSecret },
    {
      id,
      audienceKind: input.audienceKind,
      subject: input.subject,
      badgeText: input.badgeText,
      headline: input.headline,
      message: input.message,
      highlightLabel: input.highlightLabel || undefined,
      highlightValue: input.highlightValue || undefined,
      highlightNote: input.highlightNote || undefined,
      ctaLabel: input.ctaLabel || undefined,
      ctaUrl: input.ctaUrl || undefined,
      design: input.design,
      recipients: finalRecipients,
    },
  );

  const nowIso = new Date().toISOString();

  if (input.campaignId) {
    await db
      .prepare(
        `UPDATE travel_broadcasts
         SET subject = ?, headline = ?, badge_text = ?, message = ?,
             cta_label = ?, cta_url = ?, highlight_label = ?, highlight_value = ?, highlight_note = ?,
             design_json = ?,
             audience_kind = ?, audience_label = ?, departure_id = ?, include_held = ?,
             selected_recipients_json = ?, recipient_count = ?, sent_count = ?, failed_count = ?,
             status = ?, scheduled_for = NULL, sent_at = ?, updated_at = datetime('now')
         WHERE id = ?`,
      )
      .bind(
        input.subject,
        input.headline,
        input.badgeText,
        input.message,
        input.ctaLabel,
        input.ctaUrl,
        input.highlightLabel,
        input.highlightValue,
        input.highlightNote,
        designJson,
        input.audienceKind,
        resolved.label,
        input.audienceKind === "departure" ? input.departureId || null : null,
        input.includeHeld ? 1 : 0,
        recipientsJson,
        finalRecipients.length,
        result.sentCount,
        result.failedCount,
        result.status,
        nowIso,
        id,
      )
      .run()
      .catch(() => {});
  } else {
    await db
      .prepare(
        `INSERT INTO travel_broadcasts
          (id, subject, headline, badge_text, message, cta_label, cta_url,
           highlight_label, highlight_value, highlight_note, design_json,
           audience_kind, audience_label, departure_id, include_held,
           selected_recipients_json, recipient_count, sent_count, failed_count,
           status, scheduled_for, sent_at, sent_by)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, NULL, ?, ?)`,
      )
      .bind(
        id,
        input.subject,
        input.headline,
        input.badgeText,
        input.message,
        input.ctaLabel,
        input.ctaUrl,
        input.highlightLabel,
        input.highlightValue,
        input.highlightNote,
        designJson,
        input.audienceKind,
        resolved.label,
        input.audienceKind === "departure" ? input.departureId || null : null,
        input.includeHeld ? 1 : 0,
        recipientsJson,
        finalRecipients.length,
        result.sentCount,
        result.failedCount,
        result.status,
        nowIso,
        sentBy,
      )
      .run()
      .catch(() => {});
  }

  return Response.json({
    ok: true,
    id,
    recipientCount: finalRecipients.length,
    sentCount: result.sentCount,
    failedCount: result.failedCount,
    status: result.status,
    audienceLabel: resolved.label,
  });
}
