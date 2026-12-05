"use client";

import { createAuthClient } from "better-auth/react";
import { emailOTPClient } from "better-auth/client/plugins";

export const authClient = createAuthClient({
  baseURL: typeof window !== "undefined" ? window.location.origin : undefined,
  plugins: [emailOTPClient()],
});

export const { useSession, signIn, emailOtp } = authClient;

export function signOut(
  ...args: Parameters<typeof authClient.signOut>
): ReturnType<typeof authClient.signOut> {
  try {
    localStorage.removeItem("tv-saved");
  } catch {}
  return authClient.signOut(...args);
}
