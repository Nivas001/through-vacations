import { getCloudflareContext } from "@opennextjs/cloudflare";
import { hmacUnsubscribeHex, timingSafeEqualStr } from "@/lib/travel/unsubscribe-hmac";

type SigEnv = CloudflareEnv & { BETTER_AUTH_SECRET?: string };

async function getSigningSecret(): Promise<string | null> {
  try {
    const { env } = await getCloudflareContext({ async: true });
    const secret = (env as SigEnv).BETTER_AUTH_SECRET;
    if (secret && secret.length >= 16) return secret;
  } catch {
    // Fallback below in local dev
  }
  if (process.env.BETTER_AUTH_SECRET && process.env.BETTER_AUTH_SECRET.length >= 16) {
    return process.env.BETTER_AUTH_SECRET;
  }
  if (process.env.NODE_ENV === "development") {
    return "dev-only-through-vacations-unsubscribe-signing-key";
  }
  return null;
}

export async function signUnsubscribeEmail(email: string): Promise<string | null> {
  const secret = await getSigningSecret();
  if (!secret) return null;
  return hmacUnsubscribeHex(secret, email);
}

export async function verifyUnsubscribeEmail(email: string, sig: string): Promise<boolean> {
  const expected = await signUnsubscribeEmail(email);
  if (!expected) return false;
  return timingSafeEqualStr(expected, sig.trim().toLowerCase());
}
