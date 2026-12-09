import { default as openNextHandler } from "./.open-next/worker.js";
import { processScheduledBroadcasts, type BroadcastWorkerEnv } from "./lib/travel/broadcast-engine";
import { runExpiredHoldCheck, type HoldMonitorEnv } from "./lib/travel/hold-monitor";

export { DOQueueHandler, DOShardedTagCache, BucketCachePurge } from "./.open-next/worker.js";

type WorkerEnv = HoldMonitorEnv & BroadcastWorkerEnv;

const worker = {
  async fetch(request: Request, env: WorkerEnv, ctx: { waitUntil(promise: Promise<unknown>): void }) {
    const url = new URL(request.url);
    const cdnMatch = url.pathname.match(/^\/cdn-cgi\/image\/[^/]+\/(.+)$/);
    if (cdnMatch && /^https?:\/\//i.test(cdnMatch[1])) {
      return new Response('"url" parameter is not allowed', {
        status: 400,
        headers: { "X-Content-Type-Options": "nosniff" },
      });
    }
    const response = await (openNextHandler.fetch as (r: Request, e: WorkerEnv, c: unknown) => Promise<Response>)(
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
    controller: { cron: string; scheduledTime: number },
    env: WorkerEnv,
    ctx: { waitUntil(promise: Promise<unknown>): void },
  ) {
    // Always process due scheduled broadcasts (runs every 15 mins)
    ctx.waitUntil(
      processScheduledBroadcasts(env)
        .then((res) => {
          if (res.checked > 0 || res.dispatched > 0) {
            console.info(
              JSON.stringify({
                event: "cron_scheduled_broadcasts",
                cron: controller.cron,
                checked: res.checked,
                dispatched: res.dispatched,
                sentEmails: res.sentEmails,
                failedEmails: res.failedEmails,
              }),
            );
          }
        })
        .catch((cause) => {
          console.error("cron_scheduled_broadcasts_failed", cause);
        }),
    );

    // Run expired seat hold check on the 6-hour trigger
    if (!controller.cron || controller.cron === "0 */6 * * *") {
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
    }
  },
};

export default worker;
