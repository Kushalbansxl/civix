"use client";

import { useState } from "react";
import { Check, Copy, KeyRound } from "lucide-react";
import type { NewCredentials } from "@/app/admin/users/actions";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";

type CredentialsNoticeProps = { credentials: NewCredentials; onDone: () => void };

/**
 * Shows a temporary password once. It exists only in this component's state:
 * the database keeps just the hash, so after "Done" or a reload it is gone.
 */
export function CredentialsNotice({ credentials, onDone }: CredentialsNoticeProps) {
  const [copied, setCopied] = useState(false);

  async function copy() {
    try {
      await navigator.clipboard.writeText(credentials.temporaryPassword);
      setCopied(true);
    } catch {
      // Clipboard blocked by the browser: the password is on screen to select.
    }
  }

  return (
    <Alert>
      <KeyRound aria-hidden />
      <AlertTitle>Temporary password for {credentials.email}</AlertTitle>
      <AlertDescription className="space-y-3">
        <code className="block w-fit rounded-md border bg-muted px-2 py-1 font-mono text-base text-foreground select-all">
          {credentials.temporaryPassword}
        </code>
        <p>Pass it on now: it won&apos;t be shown again. They choose their own password when they first sign in.</p>
        <div className="flex gap-2">
          <Button type="button" variant="outline" size="sm" onClick={copy}>
            {copied ? <Check aria-hidden /> : <Copy aria-hidden />} {copied ? "Copied" : "Copy password"}
          </Button>
          <Button type="button" variant="ghost" size="sm" onClick={onDone}>
            Done
          </Button>
        </div>
      </AlertDescription>
    </Alert>
  );
}
