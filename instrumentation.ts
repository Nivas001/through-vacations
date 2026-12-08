// Next.js calls onRequestError when a Server Component, Route Handler, or Server Action throws.
export async function onRequestError(
  error: unknown,
  request: { path: string; method: string },
  context: { routerKind: string; routePath: string; routeType: string },
) {
  try {
    const { getPostHogServer } = await import("./lib/posthog-server");
    const posthog = getPostHogServer();
    if (!posthog) return;
    await posthog.captureExceptionImmediate(error, {
      properties: {
        request_path: request.path,
        request_method: request.method,
        router_kind: context.routerKind,
        route_path: context.routePath,
        route_type: context.routeType,
      },
    });
  } catch {
    // Error reporting must never break the app.
  }
}
