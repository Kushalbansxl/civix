import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ForgotPasswordForm } from "@/components/auth/forgot-password-form";
import { env } from "@/server/env";

export const metadata: Metadata = { title: "Forgot password" };

export default function ForgotPasswordPage() {
  if (!env.EMAIL_ENABLED) notFound();
  return <ForgotPasswordForm />;
}
