import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { LoginForm } from "@/components/auth/login-form";
import { AuthFormSkeleton } from "@/components/auth/auth-form-skeleton";
import { Button } from "@/components/ui/button";
import { env } from "@/server/env";

export const metadata: Metadata = { title: "Sign in" };

export default function LoginPage() {
  // The form reads `?next=` (request data), so it streams behind Suspense.
  return (
    <Suspense fallback={<AuthFormSkeleton fields={2} />}>
      <LoginForm googleEnabled={env.GOOGLE_ENABLED} emailEnabled={env.EMAIL_ENABLED} />
      {env.DEMO_MODE && (
        <Button asChild variant="outline" size="lg" className="mt-3 w-full">
          <Link href="/demo">Try the demo without an account</Link>
        </Button>
      )}
    </Suspense>
  );
}
