"use client";

import { useState, useTransition, type FormEvent } from "react";
import { handOverAction, type NewCredentials } from "@/app/admin/users/actions";
import { CredentialsNotice } from "@/components/admin/credentials-notice";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

/** Gives a position's account to a new person: new password, everyone signed out. */
export function HandOverForm({ userId, name }: { userId: string; name: string }) {
  const [open, setOpen] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [credentials, setCredentials] = useState<NewCredentials | null>(null);
  const [isPending, startTransition] = useTransition();
  const inputId = `hand-over-${userId}`;

  if (credentials) return <CredentialsNotice credentials={credentials} onDone={() => setCredentials(null)} />;

  if (!open) {
    return (
      <Button type="button" variant="outline" size="sm" onClick={() => setOpen(true)} aria-label={`Hand over ${name}`}>
        Hand over
      </Button>
    );
  }

  function close() {
    setOpen(false);
    setError(null);
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const note = String(new FormData(event.currentTarget).get("note") ?? "").trim();
    if (note.length < 2) return setError("Say who takes over the account.");

    setError(null);
    startTransition(async () => {
      const result = await handOverAction({ userId, note });
      startTransition(() => {
        if (!result.ok) return setError(result.error);
        close();
        setCredentials(result.data);
      });
    });
  }

  return (
    <form onSubmit={handleSubmit} noValidate className="space-y-2 rounded-lg border bg-muted/40 p-3">
      <label htmlFor={inputId} className="text-sm font-medium">
        Who takes over {name}?
      </label>
      <Input
        id={inputId}
        name="note"
        maxLength={200}
        placeholder="A. Sharma, from 1 January"
        disabled={isPending}
        aria-invalid={error ? true : undefined}
        aria-describedby={`${inputId}-hint`}
      />
      <p id={`${inputId}-hint`} className="text-xs text-muted-foreground">
        The current person is signed out everywhere and their password stops working. This is saved in the audit log.
      </p>
      {error && (
        <p role="alert" className="text-sm text-destructive">
          {error}
        </p>
      )}
      <div className="flex gap-2">
        <Button type="submit" variant="destructive" size="sm" disabled={isPending}>
          {isPending ? "Handing over…" : "Hand over account"}
        </Button>
        <Button type="button" variant="ghost" size="sm" onClick={close} disabled={isPending}>
          Cancel
        </Button>
      </div>
    </form>
  );
}
