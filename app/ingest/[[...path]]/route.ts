import { getCloudflareContext } from "@opennextjs/cloudflare";

type PostHogEnv = CloudflareEnv & {
  NEXT_PUBLIC_POSTHOG_HOST?: string;
};

const DEFAULT_INGEST_HOST = "https://us.i.posthog.com";
const DEFAULT_ASSETS_HOST = "https://us-assets.i.posthog.com";

function resolveHosts(rawHost?: string) {
  const host = (rawHost || DEFAULT_INGEST_HOST).replace(/\/+$/, "");
  if (host.includes("eu.i.posthog.com") || host.includes("eu.posthog.com")) {
    return {
      ingest: "https://eu.i.posthog.com",
      assets: "https://eu-assets.i.posthog.com",
    };
  }
  return {
    ingest: host.startsWith("https://") ? host : DEFAULT_INGEST_HOST,
    assets: DEFAULT_ASSETS_HOST,
  };
}

async function proxyToPostHog(request: Request, pathSegments: string[] = []) {
  let configuredHost = process.env.NEXT_PUBLIC_POSTHOG_HOST;
  try {
    const { env } = await getCloudflareContext({ async: true });
    configuredHost = (env as PostHogEnv).NEXT_PUBLIC_POSTHOG_HOST || configuredHost;
  } catch {
    // Fallback to process.env outside Cloudflare Worker context
  }

  const { ingest, assets } = resolveHosts(configuredHost);
  const subPath = pathSegments.join("/");
  const isStatic = subPath.startsWith("static/");
  const targetBase = isStatic ? assets : ingest;

  const incomingUrl = new URL(request.url);
  const targetUrl = new URL(`${targetBase}/${subPath}`);
  targetUrl.search = incomingUrl.search;

  const headers = new Headers();
  const forwardAllowlist = [
    "content-type",
    "content-encoding",
    "accept",
    "accept-encoding",
    "user-agent",
    "origin",
    "referer",
  ];
  for (const key of forwardAllowlist) {
    const val = request.headers.get(key);
    if (val) headers.set(key, val);
  }

  const clientIp =
    request.headers.get("cf-connecting-ip") ||
    request.headers.get("x-forwarded-for")?.split(",")[0]?.trim();
  if (clientIp) {
    headers.set("x-forwarded-for", clientIp);
  }

  const method = request.method.toUpperCase();
  const hasBody = method !== "GET" && method !== "HEAD" && method !== "OPTIONS";

  const upstream = await fetch(targetUrl.toString(), {
    method,
    headers,
    body: hasBody ? await request.arrayBuffer() : undefined,
    redirect: "follow",
  });

  const responseHeaders = new Headers();
  const contentType = upstream.headers.get("content-type");
  if (contentType) responseHeaders.set("content-type", contentType);
  const cacheControl = upstream.headers.get("cache-control");
  if (isStatic) {
    responseHeaders.set("cache-control", cacheControl || "public, max-age=86400");
  } else {
    responseHeaders.set("cache-control", "no-store");
  }

  return new Response(upstream.body, {
    status: upstream.status,
    headers: responseHeaders,
  });
}

type RouteParams = { params: Promise<{ path?: string[] }> };

export async function GET(request: Request, ctx: RouteParams) {
  const { path } = await ctx.params;
  return proxyToPostHog(request, path);
}

export async function POST(request: Request, ctx: RouteParams) {
  const { path } = await ctx.params;
  return proxyToPostHog(request, path);
}

export async function OPTIONS() {
  return new Response(null, {
    status: 204,
    headers: {
      "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
      "Access-Control-Allow-Headers": "Content-Type",
      "Cache-Control": "public, max-age=86400",
    },
  });
}
