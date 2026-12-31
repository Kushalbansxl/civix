"use server";

import { headers } from "next/headers";
import { z } from "zod";
import type { ActionResult } from "@/lib/action-result";
import { homePathForRole } from "@/lib/auth/permissions";
import { DEMO_ACCOUNTS, DEMO_PASSWORD } from "@/lib/demo";
import { runAction } from "@/server/action";
import { auth } from "@/server/auth/auth";
import { env } from "@/server/env";
import { badRequest, notFound } from "@/server/errors";
import { enforceRateLimit } from "@/server/rate-limit";

const roleSchema = z.enum(["CITIZEN", "OFFICIAL", "ADMIN"]);

/** Signs the visitor in to a shared demo account. Does nothing on a real site. */
export async function demoSignInAction(role: string): Promise<ActionResult<{ path: string }>> {
  return runAction(async () => {
    if (!env.DEMO_MODE) throw notFound();
    const parsed = roleSchema.safeParse(role);
    if (!parsed.success) throw badRequest("Invalid request.");

    const address = (await headers()).get("x-forwarded-for")?.split(",")[0]?.trim() || "unknown";
    await enforceRateLimit("demoSignIn", address);

    await auth.api.signInEmail({ body: { email: DEMO_ACCOUNTS[parsed.data], password: DEMO_PASSWORD } });
    return { path: homePathForRole(parsed.data) };
  });
}
