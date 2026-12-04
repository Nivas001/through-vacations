"use client";
import { AuthForm } from "@/components/auth/auth-form";

export function LoginForm() {
  return (
    <div className="grid min-h-dvh place-items-center bg-[#f5f7fc] p-6">
      <AuthForm mode="sign-in" />
    </div>
  );
}
