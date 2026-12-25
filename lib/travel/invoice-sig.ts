import { getCloudflareContext } from "@opennextjs/cloudflare";

type SigEnv = CloudflareEnv & { BETTER_AUTH_SECRET?: string };

/** The server's own secret, for signing codes and private links. */
export async function getSigningSecret(): Promise<string> {
  try {
    const { env } = await getCloudflareContext({ async: true });
    const secret = (env as SigEnv).BETTER_AUTH_SECRET;
    if (secret && secret.length >= 16) return secret;
  } catch {
    // Fallback below in local Node/dev contexts
  }
  if (process.env.NODE_ENV === "development") {
    return process.env.BETTER_AUTH_SECRET || "dev-only-through-vacations-invoice-signing-key";
  }
  throw new Error("BETTER_AUTH_SECRET is required to sign codes and private links.");
}

async function computeHmacHex(secret: string, message: string): Promise<string> {
  const enc = new TextEncoder();
  const key = await crypto.subtle.importKey(
    "raw",
    enc.encode(secret),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"]
  );
  const signature = await crypto.subtle.sign("HMAC", key, enc.encode(message));
  return Array.from(new Uint8Array(signature))
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("")
    .slice(0, 24);
}

function timingSafeEqualStr(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) {
    diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  }
  return diff === 0;
}

export async function signInvoiceCode(invoiceNumber: string): Promise<string> {
  const secret = await getSigningSecret();
  return computeHmacHex(secret, `tv-invoice:${invoiceNumber.trim().toUpperCase()}`);
}

export async function verifyInvoiceSig(invoiceNumber: string, sig: string): Promise<boolean> {
  const cleanSig = sig.trim().toLowerCase();
  if (!/^[a-f0-9]{24}$/.test(cleanSig)) return false;
  try {
    const expected = await signInvoiceCode(invoiceNumber);
    return timingSafeEqualStr(expected, cleanSig);
  } catch {
    return false;
  }
}
