"use client";

import { useState, useTransition } from "react";
import { setDepartmentActiveAction } from "@/app/admin/departments/actions";
import { Button } from "@/components/ui/button";

type DepartmentToggleProps = { departmentId: string; name: string; isActive: boolean };

/** Turns a department off, or back on. No "are you sure?": it's easy to undo. */
export function DepartmentToggle({ departmentId, name, isActive }: DepartmentToggleProps) {
  const [error, setError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();
  const label = isActive ? "Deactivate" : "Activate";

  function handleClick() {
    setError(null);
    startTransition(async () => {
      const result = await setDepartmentActiveAction(departmentId, !isActive);
      startTransition(() => {
        if (!result.ok) setError(result.error);
      });
    });
  }

  return (
    <div className="space-y-2">
      <Button variant="outline" size="sm" onClick={handleClick} disabled={isPending} aria-label={`${label} ${name}`}>
        {isPending ? "Saving…" : label}
      </Button>
      {error && (
        <p role="alert" className="text-sm text-destructive">
          {error}
        </p>
      )}
    </div>
  );
}
