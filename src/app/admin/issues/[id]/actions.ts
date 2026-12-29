"use server";

import { refresh } from "next/cache";
import { z } from "zod";
import type { ActionResult } from "@/lib/action-result";
import type { ChangeStatusInput } from "@/lib/validations/review";
import { runAction } from "@/server/action";
import { requireApiPermission } from "@/server/auth/session";
import { badRequest } from "@/server/errors";
import { assignJurisdiction } from "@/server/services/jurisdictions";
import { changeIssueStatus } from "@/server/services/review";

/**
 * Review panel → moves a report to a new status. Thin on purpose: the
 * service validates the input and enforces every workflow rule.
 */
export async function changeStatusAction(input: ChangeStatusInput): Promise<ActionResult<{ status: string }>> {
  return runAction(async () => {
    const reviewer = await requireApiPermission("issue:review");
    const result = await changeIssueStatus(reviewer, input);
    refresh(); // re-render with the new status, timeline entry and actions
    return result;
  });
}

const assignSchema = z.object({
  issueId: z.string().min(1).max(50),
  jurisdictionId: z.string().min(1).max(50),
});

/** Gives a report without an authority to one. Admins only. */
export async function assignJurisdictionAction(issueId: string, jurisdictionId: string): Promise<ActionResult<null>> {
  return runAction(async () => {
    const admin = await requireApiPermission("issue:review-any-jurisdiction");
    const parsed = assignSchema.safeParse({ issueId, jurisdictionId });
    if (!parsed.success) throw badRequest("Choose an authority.");

    await assignJurisdiction(admin, parsed.data.issueId, parsed.data.jurisdictionId);
    refresh(); // its departments become available, and the form disappears
    return null;
  });
}
