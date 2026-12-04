import { getCloudflareContext } from "@opennextjs/cloudflare";
import { betterAuth } from "better-auth";
import { drizzleAdapter } from "better-auth/adapters/drizzle";
import { nextCookies } from "better-auth/next-js";
import { emailOTP } from "better-auth/plugins";
import { drizzle } from "drizzle-orm/d1";
import { headers } from "next/headers";
import { authSchema } from "./schema";
import { dispatchOtpEmail } from "@/lib/travel/notify";

type D1Binding = Parameters<typeof drizzle>[0];

type AuthEnv = CloudflareEnv & {
  TRAVEL_DB?: D1Binding;
  BETTER_AUTH_SECRET?: string;
  BETTER_AUTH_URL?: string;
  GOOGLE_CLIENT_ID?: string;
  GOOGLE_CLIENT_SECRET?: string;
  TRAVEL_TEAM_EMAILS?: string;
  TRAVEL_TEAM_USER_IDS?: string;
};

const DEV_FALLBACK_SECRET = "through-vacations-local-dev-secret-change-in-production-32chars";

export async function getAuthEnv(): Promise<AuthEnv> {
  const { env } = await getCloudflareContext({ async: true });
  return env as AuthEnv;
}

export async function getAuth() {
  const env = await getAuthEnv();
  const d1 = env.TRAVEL_DB;
  if (!d1) throw new Error("TRAVEL_DB binding is missing");

  const secret = env.BETTER_AUTH_SECRET || process.env.BETTER_AUTH_SECRET || (process.env.NODE_ENV === "development" ? DEV_FALLBACK_SECRET : "");
  if (!secret) throw new Error("BETTER_AUTH_SECRET is required in production");

  const googleClientId = env.GOOGLE_CLIENT_ID || process.env.GOOGLE_CLIENT_ID;
  const googleClientSecret = env.GOOGLE_CLIENT_SECRET || process.env.GOOGLE_CLIENT_SECRET;
  const baseURL =
    env.BETTER_AUTH_URL ||
    process.env.BETTER_AUTH_URL ||
    process.env.NEXT_PUBLIC_SITE_URL ||
    (process.env.NODE_ENV === "development" ? "http://127.0.0.1:3124" : "https://throughvacations.com");

  const db = drizzle(d1, { schema: authSchema });

  return betterAuth({
    appName: "Through Vacations",
    baseURL,
    secret,
    database: drizzleAdapter(db, { provider: "sqlite", schema: authSchema }),
    emailAndPassword: {
      enabled: false,
    },
    ...(googleClientId && googleClientSecret
      ? {
          socialProviders: {
            google: {
              clientId: googleClientId,
              clientSecret: googleClientSecret,
            },
          },
        }
      : {}),
    user: {
      additionalFields: {
        role: { type: "string", defaultValue: "traveler", input: false },
        branch: { type: "string", defaultValue: "pondicherry", input: false },
      },
    },
    trustedOrigins: [
      "http://localhost:3000",
      "http://127.0.0.1:3000",
      "http://localhost:3124",
      "http://127.0.0.1:3124",
      "https://throughvacations.com",
      "https://www.throughvacations.com",
      "https://website.throughvacations.com",
      ...(process.env.NEXT_PUBLIC_SITE_URL ? [process.env.NEXT_PUBLIC_SITE_URL] : []),
    ],
    plugins: [
      emailOTP({
        otpLength: 6,
        expiresIn: 300,
        allowedAttempts: 5,
        disableSignUp: false,
        sendVerificationOTP: async ({ email, otp, type }) => {
          await dispatchOtpEmail({ email, otp, type });
        },
      }),
      nextCookies(),
    ],
  });
}

export type AuthSession = Awaited<ReturnType<Awaited<ReturnType<typeof getAuth>>["api"]["getSession"]>>;

export async function getServerSession() {
  const hdrs = await headers();
  if (!(hdrs.get("cookie") ?? "").includes("better-auth.")) return null;
  try {
    const auth = await getAuth();
    return await auth.api.getSession({ headers: hdrs });
  } catch (cause) {
    console.error("Failed to read auth session", cause);
    return null;
  }
}

export async function isTeamMember(user: { id: string; email?: string | null; role?: string | null } | null | undefined): Promise<boolean> {
  if (!user) return false;
  if (user.role === "owner" || user.role === "staff") return true;
  const env = await getAuthEnv().catch(() => ({} as AuthEnv));
  const idList = (env.TRAVEL_TEAM_USER_IDS || process.env.TRAVEL_TEAM_USER_IDS || "")
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);
  if (idList.includes(user.id)) return true;

  const email = user.email?.trim().toLowerCase() ?? "";
  if (!email) return false;
  const emailList = (env.TRAVEL_TEAM_EMAILS || process.env.TRAVEL_TEAM_EMAILS || "hello@throughvacations.com,info@throughvacations.com,nivassri183@gmail.com")
    .split(",")
    .map((s) => s.trim().toLowerCase())
    .filter(Boolean);
  return emailList.includes(email);
}
