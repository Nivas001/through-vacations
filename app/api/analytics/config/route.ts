import { getCloudflareContext } from "@opennextjs/cloudflare";

type AnalyticsConfigEnv = CloudflareEnv & {
  NEXT_PUBLIC_POSTHOG_KEY?: string;
  NEXT_PUBLIC_POSTHOG_HOST?: string;
};

export async function GET() {
  let key = process.env.NEXT_PUBLIC_POSTHOG_KEY || "";
  let host = process.env.NEXT_PUBLIC_POSTHOG_HOST || "https://us.i.posthog.com";

  try {
    const { env } = await getCloudflareContext({ async: true });
    const cfg = env as AnalyticsConfigEnv;
    key = cfg.NEXT_PUBLIC_POSTHOG_KEY || key;
    host = cfg.NEXT_PUBLIC_POSTHOG_HOST || host;
  } catch {
    // Fallback to process.env in local Node dev
  }

  const uiHost = host.includes("eu.") ? "https://eu.posthog.com" : "https://us.posthog.com";

  return Response.json(
    {
      enabled: Boolean(key),
      key: key || null,
      uiHost,
    },
    {
      headers: {
        "Cache-Control": "public, max-age=300, s-maxage=300",
      },
    },
  );
}
