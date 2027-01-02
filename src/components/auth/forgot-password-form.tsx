"use client";

import Link from "next/link";
import { useState, type FormEvent } from "react";
import { AlertCircle } from "lucide-react";
import { CodeField } from "@/components/auth/code-field";
import { CodeStep } from "@/components/auth/code-step";
import { TextField } from "@/components/forms/text-field";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Spinner } from "@/components/ui/spinner";
import { emailOtp, signIn } from "@/lib/auth-client";
import { authErrorMessage } from "@/lib/auth/errors";
import { homePathForRole } from "@/lib/auth/permissions";
import { fieldErrorsFrom, type FieldErrors } from "@/lib/form";
import { PASSWORD_MIN, requestCodeSchema, resetPasswordSchema, type ResetPasswordInput } from "@/lib/validations/auth";

/** Step 1: which address? Step 2: the code and a new password. */
export function ForgotPasswordForm() {
  const [email, setEmail] = useState<string | null>(null); // set once the code was requested
  const [emailError, setEmailError] = useState<string>();
  const [errors, setErrors] = useState<FieldErrors<ResetPasswordInput>>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  async function requestCode(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setFormError(null);
    const parsed = requestCodeSchema.safeParse(Object.fromEntries(new FormData(event.currentTarget)));
    setEmailError(parsed.success ? undefined : fieldErrorsFrom(parsed.error).email);
    if (!parsed.success) return;
    setPending(true);
    const { error } = await emailOtp.requestPasswordReset({ email: parsed.data.email });
    setPending(false);
    if (error) setFormError(authErrorMessage(error));
    else setEmail(parsed.data.email);
  }

  async function savePassword(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!email) return;
    setFormError(null);
    const parsed = resetPasswordSchema.safeParse(Object.fromEntries(new FormData(event.currentTarget)));
    setErrors(parsed.success ? {} : fieldErrorsFrom(parsed.error));
    if (!parsed.success) return;
    setPending(true);

    const { code, newPassword } = parsed.data;
    const reset = await emailOtp.resetPassword({ email, otp: code, password: newPassword });
    const signedIn = reset.error ? null : await signIn.email({ email, password: newPassword });
    const error = reset.error ?? signedIn?.error;
    if (error) {
      setFormError(authErrorMessage(error));
      setPending(false);
      return;
    }
    window.location.replace(homePathForRole(signedIn?.data?.user.role ?? "CITIZEN"));
  }

  if (email) {
    return (
      <CodeStep
        title="Choose a new password"
        intro={
          <>
            If <span className="font-medium text-foreground">{email}</span> has an account, a code is on its way.
          </>
        }
        email={email}
        formError={formError}
        setFormError={setFormError}
        pending={pending}
        submitLabel="Save and sign in"
        pendingLabel="Saving…"
        onSubmit={savePassword}
        onBack={() => {
          setFormError(null);
          setErrors({});
          setEmail(null);
        }}
      >
        <CodeField error={errors.code} disabled={pending} />
        <TextField
          name="newPassword"
          label={`New password (at least ${PASSWORD_MIN} characters)`}
          type="password"
          autoComplete="new-password"
          error={errors.newPassword}
          disabled={pending}
        />
        <TextField
          name="confirmPassword"
          label="Repeat the new password"
          type="password"
          autoComplete="new-password"
          error={errors.confirmPassword}
          disabled={pending}
        />
      </CodeStep>
    );
  }

  return (
    <form onSubmit={requestCode} noValidate className="space-y-6">
      <div className="space-y-1.5">
        <h1 className="text-2xl font-semibold tracking-tight">Forgot your password?</h1>
        <p className="text-sm text-muted-foreground">Enter your email, and we&apos;ll send you a code to choose a new one.</p>
      </div>
      {formError && (
        <Alert variant="destructive">
          <AlertCircle aria-hidden />
          <AlertDescription>{formError}</AlertDescription>
        </Alert>
      )}
      <TextField
        name="email"
        label="Email"
        type="email"
        autoComplete="email"
        placeholder="you@example.com"
        error={emailError}
        disabled={pending}
        autoFocus
      />
      <Button type="submit" className="w-full" size="lg" disabled={pending}>
        {pending && <Spinner />}
        {pending ? "Sending…" : "Send code"}
      </Button>
      <p className="text-center text-sm">
        <Link href="/login" className="font-medium text-primary underline-offset-4 hover:underline">
          Back to sign in
        </Link>
      </p>
    </form>
  );
}
