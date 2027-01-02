"use client";

import Link from "next/link";
import { useState, type FormEvent } from "react";
import { AlertCircle } from "lucide-react";
import { deleteAccountAction } from "@/app/(citizen)/profile/actions";
import { TextField } from "@/components/forms/text-field";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Spinner } from "@/components/ui/spinner";
import { fieldErrorsFrom } from "@/lib/form";
import { DELETE_WORD, deleteAccountSchema } from "@/lib/validations/auth";

/** `hasPassword` is false for people who sign in with Google only. */
export function DeleteAccount({ hasPassword }: { hasPassword: boolean }) {
  const [open, setOpen] = useState(false);
  const [fieldError, setFieldError] = useState<string>();
  const [formError, setFormError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setFormError(null);
    const parsed = deleteAccountSchema.safeParse(Object.fromEntries(new FormData(event.currentTarget)));
    setFieldError(parsed.success ? undefined : fieldErrorsFrom(parsed.error).confirmation);
    if (!parsed.success) return;
    setPending(true);

    const result = await deleteAccountAction(parsed.data);
    if (!result.ok) {
      setFormError(result.error);
      setPending(false);
      return;
    }
    // A full page load, so nothing of the old account stays in memory.
    window.location.replace("/account-deleted");
  }

  return (
    <Card>
      <CardContent className="space-y-4">
        <div className="space-y-1.5">
          <h2 className="font-semibold">Delete your account</h2>
          <p className="text-sm text-muted-foreground">
            This erases your name, email and sign-in details, your upvotes, and the reports you follow. Your reports and
            comments stay, without your name. It can&apos;t be undone.{" "}
            <Link href="/privacy" className="font-medium text-primary underline-offset-4 hover:underline">
              How we use your data
            </Link>
          </p>
        </div>

        {!open ? (
          <Button type="button" variant="outline" onClick={() => setOpen(true)}>
            Delete my account…
          </Button>
        ) : (
          <form onSubmit={onSubmit} noValidate className="space-y-4">
            {formError && (
              <Alert variant="destructive">
                <AlertCircle aria-hidden />
                <AlertDescription>{formError}</AlertDescription>
              </Alert>
            )}
            <TextField
              name="confirmation"
              label={hasPassword ? "Your password" : `Type ${DELETE_WORD} to confirm`}
              type={hasPassword ? "password" : "text"}
              autoComplete={hasPassword ? "current-password" : "off"}
              error={fieldError}
              disabled={pending}
              autoFocus
            />
            <div className="flex flex-wrap gap-2">
              <Button type="submit" variant="destructive" disabled={pending}>
                {pending && <Spinner />}
                {pending ? "Deleting…" : "Delete my account forever"}
              </Button>
              <Button
                type="button"
                variant="ghost"
                disabled={pending}
                onClick={() => {
                  setOpen(false);
                  setFormError(null);
                  setFieldError(undefined);
                }}
              >
                Keep my account
              </Button>
            </div>
          </form>
        )}
      </CardContent>
    </Card>
  );
}
