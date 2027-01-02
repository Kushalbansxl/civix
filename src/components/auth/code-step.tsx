"use client";

import { useState, type FormEvent, type ReactNode } from "react";
import { AlertCircle } from "lucide-react";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { FieldGroup } from "@/components/ui/field";
import { Spinner } from "@/components/ui/spinner";
import { emailOtp } from "@/lib/auth-client";
import { authErrorMessage } from "@/lib/auth/errors";

type CodeStepProps = {
  title: string;
  /** Must not reveal whether the address already has an account. */
  intro: ReactNode;
  email: string;
  formError: string | null;
  setFormError: (message: string | null) => void;
  pending: boolean;
  submitLabel: string;
  pendingLabel: string;
  onSubmit: (event: FormEvent<HTMLFormElement>) => void;
  onBack: () => void;
  /** The fields. */
  children: ReactNode;
};

/** "We sent you a code": shared by confirming an address and resetting a password. */
export function CodeStep(props: CodeStepProps) {
  const { title, intro, email, formError, setFormError, pending, submitLabel, pendingLabel, onSubmit, onBack, children } = props;
  const [resend, setResend] = useState<"idle" | "sending" | "sent">("idle");

  async function sendAgain() {
    setFormError(null);
    setResend("sending");
    const { error } = await emailOtp.requestPasswordReset({ email });
    if (error) setFormError(authErrorMessage(error));
    setResend(error ? "idle" : "sent");
  }

  return (
    <form onSubmit={onSubmit} noValidate className="space-y-6">
      <div className="space-y-1.5">
        <h1 className="text-2xl font-semibold tracking-tight">{title}</h1>
        <p className="text-sm break-words text-muted-foreground">{intro} Check your spam folder too.</p>
      </div>

      {formError && (
        <Alert variant="destructive">
          <AlertCircle aria-hidden />
          <AlertDescription>{formError}</AlertDescription>
        </Alert>
      )}

      <FieldGroup>{children}</FieldGroup>

      <Button type="submit" className="w-full" size="lg" disabled={pending}>
        {pending && <Spinner />}
        {pending ? pendingLabel : submitLabel}
      </Button>

      <div className="flex justify-between text-sm">
        <Button type="button" variant="link" className="h-auto p-0" onClick={onBack} disabled={pending}>
          Use another email
        </Button>
        <Button
          type="button"
          variant="link"
          className="h-auto p-0"
          onClick={sendAgain}
          disabled={pending || resend === "sending"}
        >
          {resend === "sending" ? "Sending…" : "Send a new code"}
        </Button>
      </div>
      <p role="status" className="text-center text-sm text-muted-foreground">
        {resend === "sent" && "A new code is on its way. The old one no longer works."}
      </p>
    </form>
  );
}
