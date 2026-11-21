"use server";

import type { ActionResult } from "@/lib/action-result";
import type { CreateIssueInput } from "@/lib/validations/issue";
import { runAction } from "@/server/action";
import { requireApiPermission } from "@/server/auth/session";
import { createIssue } from "@/server/services/issues";

/**
 * Server action behind the report form. Thin on purpose: authenticate,
 * then hand off to the service, which validates and enforces the rules.
 * (The input is typed for convenience but treated as untrusted.)
 */
export async function submitReport(
  input: CreateIssueInput,
): Promise<ActionResult<{ id: string; referenceNumber: number }>> {
  return runAction(async () => {
    const user = await requireApiPermission("issue:create");
    return createIssue(user, input);
  });
}
