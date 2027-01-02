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
import { signUp } from "@/lib/auth-client";
import { authErrorMessage } from "@/lib/auth/errors";
import { fieldErrorsFrom, type FieldErrors } from "@/lib/form";
import {
  PASSWORD_MIN,
  safeRedirectPath,
  signUpSchema,
  type SignUpInput,
} from "@/lib/validations/auth";

export function RegisterForm({ googleEnabled }: { googleEnabled: boolean }) {
  const router = useRouter();
  const next = safeRedirectPath(useSearchParams().get("next"));
  const [errors, setErrors] = useState<FieldErrors<SignUpInput>>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);
  const [unconfirmed, setUnconfirmed] = useState<{ name: string; email: string; password: string } | null>(null);

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setFormError(null);

    const parsed = signUpSchema.safeParse(Object.fromEntries(new FormData(event.currentTarget)));
    if (!parsed.success) {
      setErrors(fieldErrorsFrom(parsed.error));
      return;
    }
    setErrors({});
    setPending(true);

    // No role is sent: the server assigns CITIZEN and ignores any role field.
    const { name, email, password } = parsed.data;
    const { data, error } = await signUp.email({ name, email, password });
    if (error) {
      setFormError(authErrorMessage(error));
      setPending(false);
      return;
    }

    // No session yet: the address has to be confirmed first. The server answers
    // the same way if the address already has an account.
    if (!data.token) {
      setUnconfirmed({ name, email, password });
      setPending(false);
      return;
    }

    router.replace(next ?? "/dashboard");
    router.refresh();
  }

  if (unconfirmed) return <ConfirmEmail {...unconfirmed} next={next} onBack={() => setUnconfirmed(null)} />;

  return (
    <form onSubmit={onSubmit} noValidate className="space-y-6">
      <div className="space-y-1.5">
        <h1 className="text-2xl font-semibold tracking-tight">Create your account</h1>
        <p className="text-sm text-muted-foreground">
          Report road damage and follow it through to repair.
        </p>
      </div>

      {formError && (
        <Alert variant="destructive">
          <AlertCircle aria-hidden />
          <AlertDescription>{formError}</AlertDescription>
        </Alert>
      )}

      <FieldGroup>
        <TextField
          name="name"
          label="Full name"
          autoComplete="name"
          error={errors.name}
          disabled={pending}
          autoFocus
        />
        <TextField
          name="email"
          label="Email"
          type="email"
          autoComplete="email"
          placeholder="you@example.com"
          error={errors.email}
          disabled={pending}
        />
        <TextField
          name="password"
          label="Password"
          type="password"
          autoComplete="new-password"
          description={`At least ${PASSWORD_MIN} characters.`}
          error={errors.password}
          disabled={pending}
        />
        <TextField
          name="confirmPassword"
          label="Confirm password"
          type="password"
          autoComplete="new-password"
          error={errors.confirmPassword}
          disabled={pending}
        />
      </FieldGroup>

      <Button type="submit" className="w-full" size="lg" disabled={pending}>
        {pending && <Spinner />}
        {pending ? "Creating account…" : "Create account"}
      </Button>

      {googleEnabled && <GoogleSignIn next={next} disabled={pending} onError={setFormError} />}

      <p className="text-center text-xs text-muted-foreground">
        <Link href="/privacy" className="font-medium text-primary underline-offset-4 hover:underline">
          How we use your data
        </Link>
      </p>

      <p className="text-center text-xs text-muted-foreground">
        Government officials: your account is set up by your platform administrator.
      </p>

      <p className="text-center text-sm text-muted-foreground">
        Already have an account?{" "}
        <Link
          href={next ? `/login?next=${encodeURIComponent(next)}` : "/login"}
          className="font-medium text-primary underline-offset-4 hover:underline"
        >
          Sign in
        </Link>
      </p>
    </form>
  );
}
