"use client";

import { useState, type FormEvent } from "react";
import { AlertCircle } from "lucide-react";
import { changePasswordAction } from "@/app/(auth)/change-password/actions";
import { TextField } from "@/components/forms/text-field";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { FieldGroup } from "@/components/ui/field";
import { Spinner } from "@/components/ui/spinner";
import { fieldErrorsFrom, type FieldErrors } from "@/lib/form";
import { changePasswordSchema, PASSWORD_MIN, type ChangePasswordInput } from "@/lib/validations/auth";

type ChangePasswordFormProps = {
  /** True when an admin set the current password. */
  temporary: boolean;
  /** Where to go afterwards. */
  homePath: string;
};

export function ChangePasswordForm({ temporary, homePath }: ChangePasswordFormProps) {
  const [errors, setErrors] = useState<FieldErrors<ChangePasswordInput>>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setFormError(null);

    const parsed = changePasswordSchema.safeParse(Object.fromEntries(new FormData(event.currentTarget)));
    if (!parsed.success) {
      setErrors(fieldErrorsFrom(parsed.error));
      return;
    }
    setErrors({});
    setPending(true);

    const result = await changePasswordAction(parsed.data);
    if (!result.ok) {
      setFormError(result.error);
      setPending(false);
      return;
    }

    // A full page load, not router.replace(): Next.js still remembers that
    // homePath redirected here, and would send the user straight back.
    // `pending` stays true meanwhile so the button can't be re-submitted.
    window.location.replace(homePath);
  }

  return (
    <form onSubmit={onSubmit} noValidate className="space-y-6">
      <div className="space-y-1.5">
        <h1 className="text-2xl font-semibold tracking-tight">Choose a new password</h1>
        <p className="text-sm text-muted-foreground">
          {temporary
            ? "Your current password is temporary. Choose one only you know to continue."
            : "You'll be signed out everywhere else."}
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
          name="currentPassword"
          label={temporary ? "Temporary password" : "Current password"}
          type="password"
          autoComplete="current-password"
          error={errors.currentPassword}
          disabled={pending}
          autoFocus
        />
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
      </FieldGroup>

      <Button type="submit" className="w-full" size="lg" disabled={pending}>
        {pending && <Spinner />}
        {pending ? "Saving…" : "Save password"}
      </Button>
    </form>
  );
}
