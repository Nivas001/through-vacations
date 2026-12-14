import type { Metadata } from "next";
import { AuthForm } from "@/components/auth/auth-form";
import { AuthPage } from "@/components/auth/auth-page";
import { getAuthEnv } from "@/lib/auth/server";

export const metadata: Metadata = {
  title: "Sign up",
  robots: { index: false, follow: false },
};

async function SignUpLoader() {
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
  return <AuthForm mode="sign-up" googleEnabled={googleEnabled} otpEnabled={otpEnabled} />;
}

export default function SignUpPage() {
  return (
    <AuthPage mode="sign-up">
      <SignUpLoader />
    </AuthPage>
  );
}
