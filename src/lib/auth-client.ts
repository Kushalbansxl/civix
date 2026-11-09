"use client";

import { inferAdditionalFields } from "better-auth/client/plugins";
import { createAuthClient } from "better-auth/react";
import type { Auth } from "@/server/auth/auth";

/**
 * Browser-side auth client. Talks to /api/auth/* on the same origin.
 * `inferAdditionalFields` types `user.role` without bundling server code
 * (the import above is type-only).
 */
export const authClient = createAuthClient({
  plugins: [inferAdditionalFields<Auth>()],
});

export const { signIn, signUp, signOut, useSession } = authClient;
