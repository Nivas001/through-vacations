import type { Metadata } from "next";
import { AuthForm } from "@/components/auth/auth-form";
import { AuthPage } from "@/components/auth/auth-page";
import { getAuthEnv } from "@/lib/auth/server";

export const metadata: Metadata = {
  title: "Sign in",
  robots: { index: false, follow: false },
};

async function SignInLoader() {
  const env = await getAuthEnv().catch(() => null);
  const googleEnabled = Boolean(
    (env?.GOOGLE_CLIENT_ID || process.env.GOOGLE_CLIENT_ID) &&
    (env?.GOOGLE_CLIENT_SECRET || process.env.GOOGLE_CLIENT_SECRET),
  );
  const otpEnabled = Boolean(
    (env as { RESEND_API_KEY?: string } | null)?.RESEND_API_KEY ||
    process.env.RESEND_API_KEY ||
    process.env.NODE_ENV === "development",
  );
  return <AuthForm mode="sign-in" googleEnabled={googleEnabled} otpEnabled={otpEnabled} />;
}

export default function SignInPage() {
  return (
    <AuthPage mode="sign-in">
      <SignInLoader />
    </AuthPage>
  );
}
