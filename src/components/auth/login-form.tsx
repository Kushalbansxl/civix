"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useState, type FormEvent } from "react";
import { AlertCircle } from "lucide-react";
import { ConfirmEmail } from "@/components/auth/confirm-email";
import { GoogleSignIn } from "@/components/auth/google-sign-in";
import { TextField } from "@/components/forms/text-field";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { FieldGroup } from "@/components/ui/field";
import { Spinner } from "@/components/ui/spinner";
import { signIn } from "@/lib/auth-client";
import { authErrorMessage, googleErrorMessage } from "@/lib/auth/errors";
import { homePathForRole } from "@/lib/auth/permissions";
import { fieldErrorsFrom, type FieldErrors } from "@/lib/form";
import { safeRedirectPath, signInSchema, type SignInInput } from "@/lib/validations/auth";

export function LoginForm({ googleEnabled, emailEnabled }: { googleEnabled: boolean; emailEnabled: boolean }) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const next = safeRedirectPath(searchParams.get("next"));
  const [errors, setErrors] = useState<FieldErrors<SignInInput>>({});
  const [formError, setFormError] = useState(() => googleErrorMessage(searchParams.get("error")));
  const [pending, setPending] = useState(false);
  const [unconfirmed, setUnconfirmed] = useState<SignInInput | null>(null);

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setFormError(null);

    const parsed = signInSchema.safeParse(Object.fromEntries(new FormData(event.currentTarget)));
    if (!parsed.success) {
      setErrors(fieldErrorsFrom(parsed.error));
      return;
    }
    setErrors({});
    setPending(true);

    const { data, error } = await signIn.email(parsed.data);
    if (error) {
      // Only said when the password was right, so it reveals nothing to others.
      if (error.code === "EMAIL_NOT_VERIFIED") setUnconfirmed(parsed.data);
      else setFormError(authErrorMessage(error));
      setPending(false);
      return;
    }

    // Keep `pending` true while navigating so the button can't be re-submitted.
    router.replace(next ?? homePathForRole(data.user.role ?? "CITIZEN"));
    router.refresh();
  }

  if (unconfirmed) return <ConfirmEmail {...unconfirmed} next={next} onBack={() => setUnconfirmed(null)} />;

  return (
    <form onSubmit={onSubmit} noValidate className="space-y-6">
      <div className="space-y-1.5">
        <h1 className="text-2xl font-semibold tracking-tight">Welcome back</h1>
        <p className="text-sm text-muted-foreground">Sign in to report and track road issues.</p>
      </div>

      {formError && (
        <Alert variant="destructive">
          <AlertCircle aria-hidden />
          <AlertDescription>{formError}</AlertDescription>
        </Alert>
      )}

      <FieldGroup>
        <TextField
          name="email"
          label="Email"
          type="email"
          autoComplete="email"
          placeholder="you@example.com"
          error={errors.email}
          disabled={pending}
          autoFocus
        />
        <TextField
          name="password"
          label="Password"
          type="password"
          autoComplete="current-password"
          error={errors.password}
          disabled={pending}
        />
        {emailEnabled && (
          <Link
            href="/forgot-password"
            className="-mt-3 self-end text-sm font-medium text-primary underline-offset-4 hover:underline"
          >
            Forgot password?
          </Link>
        )}
      </FieldGroup>

      <Button type="submit" className="w-full" size="lg" disabled={pending}>
        {pending && <Spinner />}
        {pending ? "Signing in…" : "Sign in"}
      </Button>

      {googleEnabled && <GoogleSignIn next={next} disabled={pending} onError={setFormError} />}

      <p className="text-center text-sm text-muted-foreground">
        New to Civix?{" "}
        <Link
          href={next ? `/register?next=${encodeURIComponent(next)}` : "/register"}
          className="font-medium text-primary underline-offset-4 hover:underline"
        >
          Create an account
        </Link>
      </p>
    </form>
  );
}
