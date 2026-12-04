import { AuthForm } from "@/components/auth/auth-form";
import { AuthPage } from "@/components/auth/auth-page";

export default function SignUpPage() {
  const googleEnabled = Boolean(process.env.GOOGLE_CLIENT_ID && process.env.GOOGLE_CLIENT_SECRET);
  return (
    <AuthPage mode="sign-up">
      <AuthForm mode="sign-up" googleEnabled={googleEnabled} />
    </AuthPage>
  );
}
