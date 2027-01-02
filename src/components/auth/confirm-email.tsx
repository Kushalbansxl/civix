"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import { CodeStep } from "@/components/auth/code-step";
import { CodeField } from "@/components/auth/code-field";
import { emailOtp, signIn, updateUser } from "@/lib/auth-client";
import { authErrorMessage } from "@/lib/auth/errors";
import { homePathForRole } from "@/lib/auth/permissions";
import { fieldErrorsFrom } from "@/lib/form";
import { confirmEmailSchema } from "@/lib/validations/auth";

type ConfirmEmailProps = {
  email: string;
  /** What they just typed. The code sets it, see src/server/auth/email-codes.ts. */
  password: string;
  /** Only after registering. */
  name?: string;
  next: string | null;
  onBack: () => void;
};

/** Second step of registering, or of signing in with an unconfirmed address. */
export function ConfirmEmail({ email, password, name, next, onBack }: ConfirmEmailProps) {
  const [codeError, setCodeError] = useState<string>();
  const [formError, setFormError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  // Send the first code once. (React runs effects twice in development.)
  const sent = useRef(false);
  useEffect(() => {
    if (sent.current) return;
    sent.current = true;
    void emailOtp.requestPasswordReset({ email }).then(({ error }) => {
      if (error) setFormError(authErrorMessage(error));
    });
  }, [email]);

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setFormError(null);
    const parsed = confirmEmailSchema.safeParse(Object.fromEntries(new FormData(event.currentTarget)));
    setCodeError(parsed.success ? undefined : fieldErrorsFrom(parsed.error).code);
    if (!parsed.success) return;
    setPending(true);

    const confirmed = await emailOtp.resetPassword({ email, otp: parsed.data.code, password });
    if (confirmed.error) {
      setFormError(authErrorMessage(confirmed.error));
      setPending(false);
      return;
    }
    const { data, error } = await signIn.email({ email, password });
    if (error) {
      setFormError(authErrorMessage(error));
      setPending(false);
      return;
    }
    // Someone else may have registered this address first, under their name.
    if (name && data.user.name !== name) await updateUser({ name });

    window.location.replace(next ?? homePathForRole(data.user.role ?? "CITIZEN"));
  }

  return (
    <CodeStep
      title="Confirm your email"
      intro={
        <>
          We&apos;re sending a code to <span className="font-medium text-foreground">{email}</span>.
        </>
      }
      email={email}
      formError={formError}
      setFormError={setFormError}
      pending={pending}
      submitLabel="Confirm"
      pendingLabel="Confirming…"
      onSubmit={onSubmit}
      onBack={onBack}
    >
      <CodeField error={codeError} disabled={pending} />
    </CodeStep>
  );
}
