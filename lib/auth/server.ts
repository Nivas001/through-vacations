import { getCloudflareContext } from "@opennextjs/cloudflare";
import { betterAuth } from "better-auth";
import { drizzleAdapter } from "better-auth/adapters/drizzle";
import { nextCookies } from "better-auth/next-js";
import { emailOTP } from "better-auth/plugins";
import { drizzle } from "drizzle-orm/d1";
import { headers } from "next/headers";
import { authSchema } from "./schema";
import { ADMIN_EMAILS } from "@/lib/phone";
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

  const isDev = process.env.NODE_ENV === "development";
  const secret = env.BETTER_AUTH_SECRET || (isDev ? process.env.BETTER_AUTH_SECRET || DEV_FALLBACK_SECRET : "");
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
              requireEmailVerification: true,
            },
          },
        }
      : {}),
    advanced: {
      ipAddress: {
        ipAddressHeaders: ["cf-connecting-ip", "x-forwarded-for"],
      },
    },
    disabledPaths: [
      "/email-otp/request-password-reset",
      "/forget-password/email-otp",
      "/email-otp/reset-password",
    ],
    databaseHooks: {
      user: {
        update: {
          before: async (user) => {
            if (typeof user.image === "string" && user.image.length > 0 && !isAllowedUserImage(user.image)) {
              throw new Error("Invalid profile image format.");
            }
            return { data: user };
          },
        },
      },
    },
    user: {
      additionalFields: {
        role: { type: "string", defaultValue: "traveler", input: false },
        branch: { type: "string", defaultValue: "pondicherry", input: false },
      },
    },
    trustedOrigins: [
      ...(isDev
        ? [
            "http://localhost:3000",
            "http://127.0.0.1:3000",
            "http://localhost:3124",
            "http://127.0.0.1:3124",
            // The preview server in .claude/launch.json.
            "http://localhost:3100",
          ]
        : []),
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
        storeOTP: "hashed",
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

function isAllowedUserImage(raw: string): boolean {
  if (raw.length > 250_000) return false;
  if (/^https:\/\//i.test(raw) && raw.length <= 1000) return true;
  if (/^data:image\/(webp|jpeg|png|avif);base64,[A-Za-z0-9+/=]+$/i.test(raw)) return true;
  if (/^data:image\/svg\+xml;utf8,/i.test(raw) && raw.length <= 4096) {
    const decoded = decodeURIComponent(raw.slice("data:image/svg+xml;utf8,".length));
    return !/<script|on[a-z]+\s*=|foreignObject|javascript:/i.test(decoded);
  }
  return false;
}

export async function isTeamMember(
  user: { id: string; email?: string | null; emailVerified?: boolean | null; role?: string | null } | null | undefined,
): Promise<boolean> {
  if (!user || user.emailVerified !== true) return false;
  const email = user.email?.trim().toLowerCase() ?? "";
  if (!email) return false;
  const env = await getAuthEnv().catch(() => ({} as AuthEnv));
  const rawList = env.TRAVEL_TEAM_EMAILS || process.env.TRAVEL_TEAM_EMAILS;
  const emailList = (rawList ? rawList.split(",") : [...ADMIN_EMAILS])
    .map((s) => s.trim().toLowerCase())
    .filter(Boolean);
  return emailList.includes(email);
}
