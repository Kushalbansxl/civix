import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { AuthFormSkeleton } from "@/components/auth/auth-form-skeleton";
import { RegisterForm } from "@/components/auth/register-form";
import { env } from "@/server/env";

export const metadata: Metadata = { title: "Create account" };

export default function RegisterPage() {
  return (
    <Suspense fallback={<AuthFormSkeleton fields={4} />}>
      {env.DEMO_MODE && (
        <p className="mb-6 rounded-lg border bg-muted/50 p-3 text-sm">
          This is a demo site: your account is deleted every night. Please don&apos;t use a password you use elsewhere,
          or{" "}
          <Link href="/demo" className="font-medium underline underline-offset-4">
            try the demo without an account
          </Link>
          .
        </p>
      )}
      <RegisterForm googleEnabled={env.GOOGLE_ENABLED} />
    </Suspense>
  );
}
