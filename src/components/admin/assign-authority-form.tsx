"use client";

import { useState, useTransition } from "react";
import { assignJurisdictionAction } from "@/app/admin/issues/[id]/actions";
import { Button } from "@/components/ui/button";

type AssignAuthorityFormProps = { issueId: string; authorities: { id: string; name: string }[] };

/** For reports from places no authority covers: an admin chooses who handles it. */
export function AssignAuthorityForm({ issueId, authorities }: AssignAuthorityFormProps) {
  const [authorityId, setAuthorityId] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  function handleAssign() {
    setError(null);
    startTransition(async () => {
      const result = await assignJurisdictionAction(issueId, authorityId);
      startTransition(() => {
        if (!result.ok) setError(result.error);
      });
    });
  }

  return (
    <div className="space-y-2">
      <label htmlFor="authority" className="text-sm">
        No authority covers this place yet. Who should handle this report?
      </label>
      <div className="flex flex-wrap gap-2">
        <select
          id="authority"
          value={authorityId}
          onChange={(event) => setAuthorityId(event.target.value)}
          disabled={isPending}
          className="h-8 rounded-lg border border-input bg-surface px-2.5 text-sm outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50"
        >
          <option value="" disabled>
            Choose an authority…
          </option>
          {authorities.map((authority) => (
            <option key={authority.id} value={authority.id}>
              {authority.name}
            </option>
          ))}
        </select>
        <Button onClick={handleAssign} disabled={isPending || !authorityId}>
          {isPending ? "Assigning…" : "Assign authority"}
        </Button>
      </div>
      {error && (
        <p role="alert" className="text-sm text-destructive">
          {error}
        </p>
      )}
    </div>
  );
}
