import { default as openNextHandler } from "./.open-next/worker.js";
import { runExpiredHoldCheck, type HoldMonitorEnv } from "./lib/travel/hold-monitor";

export { DOQueueHandler, DOShardedTagCache, BucketCachePurge } from "./.open-next/worker.js";

const worker = {
  fetch: openNextHandler.fetch,
  async scheduled(
    _controller: { cron: string; scheduledTime: number },
    env: HoldMonitorEnv,
    ctx: { waitUntil(promise: Promise<unknown>): void },
  ) {
    ctx.waitUntil(
      runExpiredHoldCheck(env).then((res) => {
        console.info(
          JSON.stringify({
            event: "cron_expired_hold_check",
            totalHeld: res.totalHeld,
            expiredCount: res.expiredCount,
            alertedCount: res.alertedCount,
            emailSent: res.emailSent,
          }),
        );
      }),
    );
  },
};

export default worker;
