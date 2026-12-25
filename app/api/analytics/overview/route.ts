import { getCloudflareContext } from "@opennextjs/cloudflare";
import { getServerSession, isTeamMember } from "@/lib/auth/server";
import { travelDb } from "@/lib/travel/db";

type AnalyticsEnv = CloudflareEnv & {
  POSTHOG_PERSONAL_API_KEY?: string;
  POSTHOG_PROJECT_ID?: string;
  NEXT_PUBLIC_POSTHOG_HOST?: string;
  NEXT_PUBLIC_POSTHOG_KEY?: string;
};

type HogQLResponse = {
  results?: unknown[][];
  error?: string;
  detail?: string;
};

const ALLOWED_DAYS = new Set([7, 30, 90]);

async function runHogQL(
  uiHost: string,
  projectId: string,
  apiKey: string,
  query: string,
): Promise<{ rows: unknown[][]; error?: string }> {
  const res = await fetch(`${uiHost}/api/projects/${encodeURIComponent(projectId)}/query/`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${apiKey}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      query: {
        kind: "HogQLQuery",
        query,
      },
    }),
  });

  if (!res.ok) {
    const text = await res.text().catch(() => "");
    let detail = `PostHog API returned HTTP ${res.status}`;
    try {
      const parsed = JSON.parse(text) as { detail?: string; error?: string };
      if (parsed.detail || parsed.error) detail = parsed.detail || parsed.error || detail;
    } catch {
      // ignore
    }
    return { rows: [], error: detail };
  }

  const data = (await res.json()) as HogQLResponse;
  return { rows: Array.isArray(data.results) ? data.results : [] };
}

export async function GET(request: Request) {
  const session = await getServerSession();
  if (!session?.user) {
    return Response.json({ error: "Sign in required." }, { status: 401 });
  }
  if (!(await isTeamMember(session.user))) {
    return Response.json({ error: "Admin access required." }, { status: 403 });
  }

  const url = new URL(request.url);
  const rawDays = Number(url.searchParams.get("days") || "30");
  const days = ALLOWED_DAYS.has(rawDays) ? rawDays : 30;

  let personalApiKey = process.env.POSTHOG_PERSONAL_API_KEY || "";
  let projectId = process.env.POSTHOG_PROJECT_ID || "801917";
  let ingestHost = process.env.NEXT_PUBLIC_POSTHOG_HOST || "https://us.i.posthog.com";
  let projectKeySet = Boolean(process.env.NEXT_PUBLIC_POSTHOG_KEY);

  try {
    const { env } = await getCloudflareContext({ async: true });
    const cfg = env as AnalyticsEnv;
    personalApiKey = cfg.POSTHOG_PERSONAL_API_KEY || personalApiKey;
    projectId = cfg.POSTHOG_PROJECT_ID || projectId;
    ingestHost = cfg.NEXT_PUBLIC_POSTHOG_HOST || ingestHost;
    projectKeySet = Boolean(cfg.NEXT_PUBLIC_POSTHOG_KEY || projectKeySet);
  } catch {
    // Fallback to process.env
  }

  const uiHost = ingestHost.includes("eu.") ? "https://eu.posthog.com" : "https://us.posthog.com";

  // 1. Live D1 booking/enquiry/revenue stats for the same window
  const cutoffIso = new Date(Date.now() - days * 86_400_000).toISOString();
  let d1Stats = {
    totalRequests: 0,
    bookings: 0,
    quotes: 0,
    paidBookings: 0,
    revenueCollected: 0,
    newSubscribers: 0,
  };

  try {
    const db = await travelDb();
    const [reqSummary, paySummary, subSummary] = await Promise.all([
      db
        .prepare(
          `SELECT
             COUNT(*) AS total,
             SUM(CASE WHEN kind = 'booking' THEN 1 ELSE 0 END) AS bookings,
             SUM(CASE WHEN kind = 'quote' THEN 1 ELSE 0 END) AS quotes,
             SUM(CASE WHEN status IN ('paid', 'completed') THEN 1 ELSE 0 END) AS paid_count
           FROM travel_requests
           WHERE created_at >= ?`,
        )
        .bind(cutoffIso)
        .first<{ total: number; bookings: number | null; quotes: number | null; paid_count: number | null }>()
        .catch(() => null),
      db
        .prepare(`SELECT COALESCE(SUM(amount), 0) AS total FROM travel_payments WHERE created_at >= ?`)
        .bind(cutoffIso)
        .first<{ total: number }>()
        .catch(() => null),
      db
        .prepare(`SELECT COUNT(*) AS total FROM travel_subscribers WHERE created_at >= ?`)
        .bind(cutoffIso)
        .first<{ total: number }>()
        .catch(() => null),
    ]);

    d1Stats = {
      totalRequests: Number(reqSummary?.total ?? 0),
      bookings: Number(reqSummary?.bookings ?? 0),
      quotes: Number(reqSummary?.quotes ?? 0),
      paidBookings: Number(reqSummary?.paid_count ?? 0),
      revenueCollected: Number(paySummary?.total ?? 0),
      newSubscribers: Number(subSummary?.total ?? 0),
    };
  } catch {
    // D1 fallback
  }

  if (!personalApiKey) {
    return Response.json(
      {
        days,
        posthogConnected: false,
        projectKeySet,
        projectId,
        uiHost,
        posthogError: null,
        summary: {
          visitors: 0,
          pageviews: 0,
          packageViews: 0,
          bookingStarts: 0,
          whatsappClicks: 0,
          phoneClicks: 0,
        },
        daily: [],
        topPages: [],
        referrers: [],
        devices: [],
        countries: [],
        d1Stats,
      },
      { headers: { "Cache-Control": "private, no-store" } },
    );
  }

  // 2. Parallel PostHog HogQL queries
  const summaryQuery = `
    SELECT
      count(DISTINCT if(event = '$pageview', person_id, NULL)) AS visitors,
      countIf(event = '$pageview') AS pageviews,
      countIf(event = 'package_viewed') AS package_views,
      countIf(event = 'booking_started') AS booking_starts,
      countIf(event = 'whatsapp_clicked') AS whatsapp_clicks,
      countIf(event = 'phone_clicked') AS phone_clicks
    FROM events
    WHERE timestamp >= now() - INTERVAL ${days} DAY
      AND coalesce(properties.$pathname, '') NOT LIKE '/admin%'
  `;

  const dailyQuery = `
    SELECT
      toString(toDate(timestamp)) AS day,
      countIf(event = '$pageview') AS pageviews,
      count(DISTINCT if(event = '$pageview', person_id, NULL)) AS visitors
    FROM events
    WHERE timestamp >= now() - INTERVAL ${days} DAY
      AND event = '$pageview'
      AND coalesce(properties.$pathname, '') NOT LIKE '/admin%'
    GROUP BY day
    ORDER BY day ASC
  `;

  const topPagesQuery = `
    SELECT
      coalesce(nullIf(properties.$pathname, ''), '/') AS path,
      count() AS views,
      count(DISTINCT person_id) AS visitors
    FROM events
    WHERE timestamp >= now() - INTERVAL ${days} DAY
      AND event = '$pageview'
      AND coalesce(properties.$pathname, '') NOT LIKE '/admin%'
    GROUP BY path
    ORDER BY views DESC
    LIMIT 10
  `;

  const referrersQuery = `
    SELECT
      if(coalesce(properties.$referring_domain, '') IN ('', '$direct'), 'Direct / Bookmark', properties.$referring_domain) AS source,
      count(DISTINCT person_id) AS visitors,
      count() AS views
    FROM events
    WHERE timestamp >= now() - INTERVAL ${days} DAY
      AND event = '$pageview'
      AND coalesce(properties.$pathname, '') NOT LIKE '/admin%'
    GROUP BY source
    ORDER BY visitors DESC
    LIMIT 8
  `;

  const devicesQuery = `
    SELECT
      coalesce(nullIf(properties.$device_type, ''), 'Unknown') AS device,
      count(DISTINCT person_id) AS visitors
    FROM events
    WHERE timestamp >= now() - INTERVAL ${days} DAY
      AND event = '$pageview'
      AND coalesce(properties.$pathname, '') NOT LIKE '/admin%'
    GROUP BY device
    ORDER BY visitors DESC
    LIMIT 6
  `;

  const countriesQuery = `
    SELECT
      coalesce(nullIf(properties.$geoip_country_name, ''), 'Unknown') AS country,
      count(DISTINCT person_id) AS visitors
    FROM events
    WHERE timestamp >= now() - INTERVAL ${days} DAY
      AND event = '$pageview'
      AND coalesce(properties.$pathname, '') NOT LIKE '/admin%'
    GROUP BY country
    ORDER BY visitors DESC
    LIMIT 8
  `;

  try {
    const [summaryRes, dailyRes, pagesRes, refRes, devRes, countryRes] = await Promise.all([
      runHogQL(uiHost, projectId, personalApiKey, summaryQuery),
      runHogQL(uiHost, projectId, personalApiKey, dailyQuery),
      runHogQL(uiHost, projectId, personalApiKey, topPagesQuery),
      runHogQL(uiHost, projectId, personalApiKey, referrersQuery),
      runHogQL(uiHost, projectId, personalApiKey, devicesQuery),
      runHogQL(uiHost, projectId, personalApiKey, countriesQuery),
    ]);

    const firstError =
      summaryRes.error || dailyRes.error || pagesRes.error || refRes.error || devRes.error || countryRes.error || null;

    const s = summaryRes.rows[0] ?? [];
    return Response.json(
      {
        days,
        posthogConnected: !firstError,
        projectKeySet,
        projectId,
        uiHost,
        posthogError: firstError,
        summary: {
          visitors: Number(s[0] ?? 0),
          pageviews: Number(s[1] ?? 0),
          packageViews: Number(s[2] ?? 0),
          bookingStarts: Number(s[3] ?? 0),
          whatsappClicks: Number(s[4] ?? 0),
          phoneClicks: Number(s[5] ?? 0),
        },
        daily: dailyRes.rows.map((r) => ({
          day: String(r[0] ?? ""),
          pageviews: Number(r[1] ?? 0),
          visitors: Number(r[2] ?? 0),
        })),
        topPages: pagesRes.rows.map((r) => ({
          path: String(r[0] ?? "/"),
          views: Number(r[1] ?? 0),
          visitors: Number(r[2] ?? 0),
        })),
        referrers: refRes.rows.map((r) => ({
          source: String(r[0] ?? "Direct"),
          visitors: Number(r[1] ?? 0),
          views: Number(r[2] ?? 0),
        })),
        devices: devRes.rows.map((r) => ({
          device: String(r[0] ?? "Unknown"),
          visitors: Number(r[1] ?? 0),
        })),
        countries: countryRes.rows.map((r) => ({
          country: String(r[0] ?? "Unknown"),
          visitors: Number(r[1] ?? 0),
        })),
        d1Stats,
      },
      { headers: { "Cache-Control": "private, no-store" } },
    );
  } catch (err) {
    return Response.json(
      {
        days,
        posthogConnected: false,
        projectKeySet,
        projectId,
        uiHost,
        posthogError: err instanceof Error ? err.message : "Unable to reach PostHog Query API.",
        summary: {
          visitors: 0,
          pageviews: 0,
          packageViews: 0,
          bookingStarts: 0,
          whatsappClicks: 0,
          phoneClicks: 0,
        },
        daily: [],
        topPages: [],
        referrers: [],
        devices: [],
        countries: [],
        d1Stats,
      },
      { headers: { "Cache-Control": "private, no-store" } },
    );
  }
}
