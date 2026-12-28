"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition, type FormEvent } from "react";
import { CircleCheckBig, RotateCw } from "lucide-react";
import { changeStatusAction } from "@/app/admin/issues/[id]/actions";
import { IssueStatus, type Priority, type RejectionReason } from "@/generated/prisma/enums";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { PRIORITY_META, PRIORITY_ORDER, REJECTION_REASON_LABELS, STATUS_META } from "@/lib/issues/display";
import { ALLOWED_TRANSITIONS, TRANSITION_LABELS } from "@/lib/issues/workflow";
import { cn } from "@/lib/utils";
import { REVIEW_REMARKS_MAX } from "@/lib/validations/review";

type ReviewPanelProps = {
  issueId: string;
  status: IssueStatus;
  priority: Priority | null;
  assignedDepartmentId: string | null;
  departments: { id: string; name: string }[];
};

const selectClass =
  "h-9 w-full rounded-lg border border-input bg-surface px-2.5 text-sm outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50";

/**
 * The official's actions for one report. Only moves allowed by the workflow
 * (ALLOWED_TRANSITIONS, Decision P) are offered; the server checks them again.
 */
export function ReviewPanel({ issueId, status, priority, assignedDepartmentId, departments }: ReviewPanelProps) {
  const router = useRouter();
  const nextStatuses = ALLOWED_TRANSITIONS[status];

  const [target, setTarget] = useState<IssueStatus | null>(null);
  const [newPriority, setNewPriority] = useState<Priority | "">(priority ?? "");
  // Keep the current department, unless it has been deactivated since.
  const [departmentId, setDepartmentId] = useState(
    (departments.find(({ id }) => id === assignedDepartmentId) ?? departments[0])?.id ?? "",
  );
  const [rejectionReason, setRejectionReason] = useState<RejectionReason | "">("");
  const [remarks, setRemarks] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [stale, setStale] = useState(false);
  const [isPending, startTransition] = useTransition();

  if (nextStatuses.length === 0) {
    return (
      <p className="text-sm text-muted-foreground">
        No further actions: {STATUS_META[status].label.toLowerCase()} is a final status.
      </p>
    );
  }

  function choose(next: IssueStatus) {
    setTarget(next);
    setError(null);
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!target) return;
    setError(null);
    startTransition(async () => {
      const result = await changeStatusAction({
        issueId,
        from: status, // what this page shows: the server refuses if it changed (Decision S)
        to: target,
        remarks,
        priority: target === IssueStatus.VERIFIED && newPriority ? newPriority : undefined,
        departmentId: target === IssueStatus.UNDER_PROCESS && departmentId ? departmentId : undefined,
        rejectionReason: target === IssueStatus.REJECTED && rejectionReason ? rejectionReason : undefined,
      });
      startTransition(() => {
        if (result.ok) {
          setTarget(null);
          setRemarks("");
        } else {
          setError(result.error);
          setStale(result.error.startsWith("This report changed"));
        }
      });
    });
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap gap-2">
        {nextStatuses.map((next) => (
          <Button
            key={next}
            type="button"
            variant={target === next ? "default" : next === IssueStatus.REJECTED ? "destructive" : "outline"}
            onClick={() => choose(next)}
            aria-pressed={target === next}
          >
            {TRANSITION_LABELS[next]}
          </Button>
        ))}
      </div>

      {target && (
        <form onSubmit={handleSubmit} className="space-y-4 rounded-xl border bg-surface p-4">
          {target === IssueStatus.VERIFIED && (
            <fieldset className="space-y-2">
              <legend className="text-sm font-medium">Priority (required)</legend>
              <div className="grid gap-2 sm:grid-cols-3">
                {PRIORITY_ORDER.map((option) => (
                  <label
                    key={option}
                    className={cn(
                      "flex cursor-pointer items-start gap-2 rounded-lg border p-3 text-sm has-[:checked]:border-primary has-[:checked]:bg-primary/5",
                    )}
                  >
                    <input
                      type="radio"
                      name="priority"
                      value={option}
                      checked={newPriority === option}
                      onChange={() => setNewPriority(option)}
                      className="mt-0.5"
                    />
                    <span>
                      <span className="flex items-center gap-1.5 font-medium">
                        <span className={cn("size-2.5 rounded-full", PRIORITY_META[option].dotClassName)} aria-hidden />
                        {PRIORITY_META[option].label}
                      </span>
                      <span className="text-xs text-muted-foreground">{PRIORITY_META[option].description}</span>
                    </span>
                  </label>
                ))}
              </div>
            </fieldset>
          )}

          {target === IssueStatus.UNDER_PROCESS && (
            <div className="space-y-1.5">
              <label htmlFor="department" className="text-sm font-medium">
                Responsible department (required)
              </label>
              <select
                id="department"
                value={departmentId}
                onChange={(event) => setDepartmentId(event.target.value)}
                className={selectClass}
              >
                {departments.map((department) => (
                  <option key={department.id} value={department.id}>
                    {department.name}
                  </option>
                ))}
              </select>
            </div>
          )}

          {target === IssueStatus.REJECTED && (
            <div className="space-y-1.5">
              <label htmlFor="rejection-reason" className="text-sm font-medium">
                Reason (required)
              </label>
              <select
                id="rejection-reason"
                value={rejectionReason}
                onChange={(event) => setRejectionReason(event.target.value as RejectionReason)}
                className={selectClass}
              >
                <option value="" disabled>
                  Choose a reason…
                </option>
                {Object.entries(REJECTION_REASON_LABELS).map(([value, label]) => (
                  <option key={value} value={value}>
                    {label}
                  </option>
                ))}
              </select>
            </div>
          )}

          <div className="space-y-1.5">
            <label htmlFor="remarks" className="text-sm font-medium">
              Remarks{target === IssueStatus.REJECTED && rejectionReason === "OTHER" ? " (required)" : " (optional)"}
            </label>
            <Textarea
              id="remarks"
              value={remarks}
              onChange={(event) => setRemarks(event.target.value)}
              maxLength={REVIEW_REMARKS_MAX}
              rows={2}
              placeholder="e.g. Checked on site, crew scheduled for Monday."
              aria-describedby="remarks-hint"
            />
            <p id="remarks-hint" className="text-xs text-muted-foreground">
              Shown publicly on the report&apos;s status timeline.
            </p>
          </div>

          {error && (
            <div role="alert" className="flex flex-wrap items-center gap-2 text-sm text-destructive">
              {error}
              {stale && (
                <Button type="button" size="sm" variant="outline" onClick={() => router.refresh()}>
                  <RotateCw aria-hidden /> Reload
                </Button>
              )}
            </div>
          )}

          <div className="flex gap-2">
            <Button type="submit" disabled={isPending}>
              <CircleCheckBig aria-hidden /> {isPending ? "Saving…" : `Confirm: ${TRANSITION_LABELS[target]}`}
            </Button>
            <Button type="button" variant="ghost" onClick={() => setTarget(null)} disabled={isPending}>
              Cancel
            </Button>
          </div>
        </form>
      )}
    </div>
  );
}
