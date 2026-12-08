"use client";

import { useEffect, useRef } from "react";
import posthog from "posthog-js";
import { createAuthClient } from "better-auth/react";
import { emailOTPClient } from "better-auth/client/plugins";

export const authClient = createAuthClient({
  baseURL: typeof window !== "undefined" ? window.location.origin : undefined,
  plugins: [emailOTPClient()],
});

export const { useSession, signIn, emailOtp } = authClient;

/**
 * Keeps PostHog's identity in step with the better-auth session. Mounted once in the root layout, it covers every way the user
 * becomes known (email OTP, Google redirect, an already-signed-in page load) and every way they stop being known (sign-out,
 * session expiry), so no individual auth handler has to call PostHog. The distinct id is the stable better-auth user id;
 * email and name are person properties only. Renders nothing.
 */
export function PostHogIdentity(): null {
  const { data, isPending } = useSession();
  const user = data?.user as
    | { id?: string; email?: string | null; name?: string | null; role?: string | null; branch?: string | null }
    | undefined;
  const userId = user?.id;
  const email = user?.email;
  const name = user?.name;
  const role = user?.role;
  const branch = user?.branch;
  const identifiedId = useRef<string | null>(null);

  // Synchronizes with an external system (the PostHog SDK) as the auth session changes.
  useEffect(() => {
    if (isPending || !posthog.__loaded) return;
    if (userId) {
      posthog.identify(userId, {
        ...(email ? { email } : {}),
        ...(name ? { name } : {}),
        ...(role ? { role } : {}),
        ...(branch ? { branch } : {}),
      });
      identifiedId.current = userId;
    } else if (identifiedId.current) {
      // Only the transition out of an identified session resets; an anonymous page load keeps its anonymous id.
      posthog.reset();
      identifiedId.current = null;
    }
  }, [isPending, userId, email, name, role, branch]);

  return null;
}

export function signOut(
  ...args: Parameters<typeof authClient.signOut>
): ReturnType<typeof authClient.signOut> {
  try {
    localStorage.removeItem("tv-saved");
  } catch {}
  return authClient.signOut(...args);
}
