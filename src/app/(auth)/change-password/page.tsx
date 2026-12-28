import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { AuthFormSkeleton } from "@/components/auth/auth-form-skeleton";
import { ChangePasswordForm } from "@/components/auth/change-password-form";
import { homePathForRole } from "@/lib/auth/permissions";
import { getCurrentUser } from "@/server/auth/session";

export const metadata: Metadata = { title: "Choose a password" };

export default function ChangePasswordPage() {
  return (
    <Suspense fallback={<AuthFormSkeleton fields={3} />}>
      <ChangePassword />
    </Suspense>
  );
}

async function ChangePassword() {
  // Not requireUser(): it redirects HERE, which would loop forever.
  const user = await getCurrentUser();
  if (!user) redirect("/login");

  return <ChangePasswordForm temporary={user.mustChangePassword} homePath={homePathForRole(user.role)} />;
}
