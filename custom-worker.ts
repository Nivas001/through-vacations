import { default as openNextHandler } from "./.open-next/worker.js";
import { runExpiredHoldCheck, type HoldMonitorEnv } from "./lib/travel/hold-monitor";

export { DOQueueHandler, DOShardedTagCache, BucketCachePurge } from "./.open-next/worker.js";

const worker = {
  async fetch(request: Request, env: HoldMonitorEnv, ctx: { waitUntil(promise: Promise<unknown>): void }) {
    const url = new URL(request.url);
    const cdnMatch = url.pathname.match(/^\/cdn-cgi\/image\/[^/]+\/(.+)$/);
    if (cdnMatch && /^https?:\/\//i.test(cdnMatch[1])) {
      return new Response('"url" parameter is not allowed', {
        status: 400,
        headers: { "X-Content-Type-Options": "nosniff" },
      });
    }
    const response = await (openNextHandler.fetch as (r: Request, e: HoldMonitorEnv, c: unknown) => Promise<Response>)(
      request,
      env,
      ctx,
    );
    if (cdnMatch) {
      const headers = new Headers(response.headers);
      headers.set("X-Content-Type-Options", "nosniff");
      headers.set("Content-Security-Policy", "default-src 'none'");
      return new Response(response.body, {
        status: response.status,
        statusText: response.statusText,
        headers,
      });
    }
    return response;
  },
  async scheduled(
    _controller: { cron: string; scheduledTime: number },
    env: HoldMonitorEnv,
    ctx: { waitUntil(promise: Promise<unknown>): void },
  ) {
    ctx.waitUntil(
      runExpiredHoldCheck(env)
        .then((res) => {
          console.info(
            JSON.stringify({
              event: "cron_expired_hold_check",
              totalHeld: res.totalHeld,
              expiredCount: res.expiredCount,
              alertedCount: res.alertedCount,
              emailSent: res.emailSent,
            }),
          );
        })
        .catch((cause) => {
          console.error("cron_expired_hold_check_failed", cause);
        }),
    );
  },
};

export default worker;
