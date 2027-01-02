import type { Metadata } from "next";
import { Suspense } from "react";
import { LoginForm } from "@/components/auth/login-form";
import { AuthFormSkeleton } from "@/components/auth/auth-form-skeleton";
import { TryDemoButton } from "@/components/auth/try-demo-button";
import { env } from "@/server/env";

export const metadata: Metadata = { title: "Sign in" };

export default function LoginPage() {
  // The form reads `?next=` (request data), so it streams behind Suspense.
  return (
    <Suspense fallback={<AuthFormSkeleton fields={2} />}>
      <LoginForm googleEnabled={env.GOOGLE_ENABLED} emailEnabled={env.EMAIL_ENABLED} />
      <TryDemoButton variant="outline" size="lg" className="mt-3 w-full">
        Try the demo without an account
      </TryDemoButton>
    </Suspense>
  );
}
