import { default as openNextHandler } from "./.open-next/worker.js";
import { processScheduledBroadcasts, type BroadcastWorkerEnv } from "./lib/travel/broadcast-engine";
import { runExpiredHoldCheck, type HoldMonitorEnv } from "./lib/travel/hold-monitor";
import { eraseOldPapers } from "./lib/documents/papers";
import { indiaDate } from "./lib/travel/types";
import { MEDIA_PATH, mediaResponse } from "./lib/travel/media";

export { DOQueueHandler, DOShardedTagCache, BucketCachePurge } from "./.open-next/worker.js";

type WorkerEnv = HoldMonitorEnv & BroadcastWorkerEnv;

type Fetcher = { fetch(input: Request | URL | string, init?: RequestInit): Promise<Response> };

/**
 * The image optimiser reads same-site photos from the static assets only, so photos uploaded from the
 * admin desk (stored in D1) would be "not found". Hand it those from the database instead.
 */
function withUploadedPhotos(url: URL, env: WorkerEnv): WorkerEnv {
  if (url.pathname !== "/_next/image" || !url.searchParams.get("url")?.startsWith(MEDIA_PATH)) return env;
  const { ASSETS: assets, TRAVEL_DB: db } = env as WorkerEnv & {
    ASSETS: Fetcher;
    TRAVEL_DB: Parameters<typeof mediaResponse>[0];
  };
  const fetchPhoto: Fetcher["fetch"] = (input, init) => {
    const { pathname } = new URL(input instanceof Request ? input.url : input);
    return pathname.startsWith(MEDIA_PATH) ? mediaResponse(db, pathname.slice(MEDIA_PATH.length)) : assets.fetch(input, init);
  };
  return { ...env, ASSETS: { fetch: fetchPhoto } } as WorkerEnv;
}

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
      withUploadedPhotos(url, env),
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
      // Passport details are not kept longer than they are needed.
      if (env.TRAVEL_DB) {
        ctx.waitUntil(
          eraseOldPapers(env.TRAVEL_DB, indiaDate())
            .then((erased) => { if (erased) console.info(JSON.stringify({ event: "cron_passport_details_erased", erased })); })
            .catch((cause) => { console.error("cron_passport_details_failed", cause); }),
        );
      }
    }
  },
};

export default worker;
