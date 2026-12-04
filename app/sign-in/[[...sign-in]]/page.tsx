import { AuthForm } from "@/components/auth/auth-form";
import { AuthPage } from "@/components/auth/auth-page";
import { getAuthEnv } from "@/lib/auth/server";

export const dynamic = "force-dynamic";

export default async function SignInPage() {
  const env = await getAuthEnv().catch(() => null);
  const googleEnabled = Boolean(
    (env?.GOOGLE_CLIENT_ID || process.env.GOOGLE_CLIENT_ID) &&
    (env?.GOOGLE_CLIENT_SECRET || process.env.GOOGLE_CLIENT_SECRET),
  );
  return (
    <AuthPage mode="sign-in">
      <AuthForm mode="sign-in" googleEnabled={googleEnabled} />
    </AuthPage>
  );
}
