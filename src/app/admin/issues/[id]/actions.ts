"use server";

import { refresh } from "next/cache";
import type { ActionResult } from "@/lib/action-result";
import type { ChangeStatusInput } from "@/lib/validations/review";
import { runAction } from "@/server/action";
import { requireApiPermission } from "@/server/auth/session";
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
