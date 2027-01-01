"use client";

import { useState } from "react";
import { demoSignInAction } from "@/app/(public)/demo/actions";
import { Button } from "@/components/ui/button";
import type { DemoRole } from "@/lib/demo";

export function DemoSignInButton({ role, label }: { role: DemoRole; label: string }) {
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  async function handleClick() {
    setError(null);
    setPending(true);
    const result = await demoSignInAction(role);
    if (!result.ok) {
      setError(result.error);
      setPending(false);
      return;
    }
    // A full page load: nothing remembered from another account may stay.
    window.location.assign(result.data.path);
  }

  return (
    <div className="space-y-2">
      <Button onClick={handleClick} disabled={pending} className="w-full">
        {pending ? "Opening…" : label}
      </Button>
      {error && (
        <p role="alert" className="text-sm text-destructive">
          {error}
        </p>
      )}
    </div>
  );
}
