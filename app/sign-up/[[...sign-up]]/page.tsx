import { AuthForm } from "@/components/auth/auth-form";
import { AuthPage } from "@/components/auth/auth-page";
import { getAuthEnv } from "@/lib/auth/server";

async function SignUpLoader() {
  const env = await getAuthEnv().catch(() => null);
  const googleEnabled = Boolean(
    (env?.GOOGLE_CLIENT_ID || process.env.GOOGLE_CLIENT_ID) &&
    (env?.GOOGLE_CLIENT_SECRET || process.env.GOOGLE_CLIENT_SECRET),
  );
  return <AuthForm mode="sign-up" googleEnabled={googleEnabled} />;
}

export default function SignUpPage() {
  return (
    <AuthPage mode="sign-up">
      <SignUpLoader />
    </AuthPage>
  );
}
