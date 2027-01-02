import "server-only";
import { betterAuth } from "better-auth";
import { prismaAdapter } from "better-auth/adapters/prisma";
import { APIError, createAuthMiddleware, getSessionFromCtx } from "better-auth/api";
import { nextCookies } from "better-auth/next-js";
import { after } from "next/server";
import { Role } from "@/generated/prisma/enums";
import { isDemoAccount } from "@/lib/demo";
import { nameSchema, PASSWORD_MAX, PASSWORD_MIN } from "@/lib/validations/auth";
import {
  DISABLED_CODE_PATHS,
  emailCodes,
  guardEmailCode,
  REQUEST_CODE_PATH,
  USE_CODE_PATH,
} from "@/server/auth/email-codes";
import { db } from "@/server/db";
import { env } from "@/server/env";

const ONE_DAY = 60 * 60 * 24;

/** The only auth endpoints a shared demo account may use. */
const DEMO_ACCOUNT_PATHS = new Set(["/get-session", "/sign-in/email", "/sign-up/email", "/sign-out"]);

export const auth = betterAuth({
  appName: "Civix",
  baseURL: env.BETTER_AUTH_URL,
  secret: env.BETTER_AUTH_SECRET,
  database: prismaAdapter(db, { provider: "postgresql" }),

  emailAndPassword: {
    enabled: true,
    minPasswordLength: PASSWORD_MIN,
    maxPasswordLength: PASSWORD_MAX,
    autoSignIn: true, // right after registration, if no confirmation is needed
    requireEmailVerification: env.EMAIL_ENABLED,
    revokeSessionsOnPasswordReset: true, // whoever knew the old password is out
  },

  socialProviders: env.GOOGLE_ENABLED
    ? {
        google: {
          clientId: env.GOOGLE_CLIENT_ID!,
          clientSecret: env.GOOGLE_CLIENT_SECRET!,
          prompt: "select_account", // on a shared computer, never just take the last account
          mapProfileToUser: (profile) => ({
            // Google's names don't have to follow our rules.
            name: nameSchema.safeParse(profile.name).data ?? "Civix user",
            image: undefined, // we don't need the profile picture, so we don't store it
          }),
        },
      }
    : undefined,

  account: {
    updateAccountOnSignIn: false, // nothing to update: we keep no Google tokens (see below)
    // Better Auth only connects Google to an existing account whose email is
    // VERIFIED. Otherwise someone could register with a stranger's address
    // and wait until that person signs in with Google. Don't loosen this.
  },

  user: {
    additionalFields: {
      // `input: false` means the sign-up endpoint ignores any `role` the
      // client sends. Everyone registers as CITIZEN; only admins promote.
      role: {
        type: [Role.CITIZEN, Role.OFFICIAL, Role.ADMIN],
        required: false,
        input: false,
        defaultValue: Role.CITIZEN,
      },
      deactivatedAt: {
        type: "date",
        required: false,
        input: false,
        returned: true,
      },
      // Set by an admin's temporary password; cleared by changeOwnPassword().
      // `input: false`: the user can't clear it through the auth API.
      mustChangePassword: {
        type: "boolean",
        required: false,
        input: false,
        returned: true,
        defaultValue: false,
      },
    },
  },

  // Database sessions (not JWTs): revoking a row signs the user out
  // everywhere immediately. No cookie cache, so role changes and
  // deactivation take effect on the very next request.
  session: {
    expiresIn: 7 * ONE_DAY,
    updateAge: ONE_DAY, // slide expiry at most once a day
  },

  disabledPaths: DISABLED_CODE_PATHS,

  // Send emails AFTER answering. Waiting for Gmail only when an account exists
  // would reveal, by the response time, which addresses have one.
  advanced: { backgroundTasks: { handler: (promise) => after(promise) } },

  // Where a failed Google sign-in lands if we no longer know its origin, e.g.
  // after waiting too long. The login page explains the `?error=` code.
  onAPIError: { errorURL: `${env.BETTER_AUTH_URL}/login` },

  rateLimit: {
    enabled: true,
    storage: "database",
    window: 60,
    max: 100,
    customRules: {
      "/sign-in/email": { window: 60, max: 5 },
      "/sign-up/email": { window: 60 * 60, max: 5 },
    },
  },

  hooks: {
    // Better Auth validates email/password itself; we add our own rules
    // for the display name so the server never trusts the form.
    before: createAuthMiddleware(async (ctx) => {
      // Demo site: strangers share these accounts, so no changing the password
      // or name, no signing others out, and no reading /list-sessions, which
      // would show every other visitor's IP address.
      if (env.DEMO_MODE && !DEMO_ACCOUNT_PATHS.has(ctx.path)) {
        const session = await getSessionFromCtx(ctx);
        if (session && isDemoAccount(session.user.email)) {
          throw new APIError("FORBIDDEN", { message: "Not available for the shared demo accounts." });
        }
      }

      if (ctx.path === REQUEST_CODE_PATH || ctx.path === USE_CODE_PATH) {
        await guardEmailCode(ctx.path, ctx.body?.email);
        return;
      }

      const setsName = ctx.path === "/sign-up/email" || (ctx.path === "/update-user" && ctx.body?.name !== undefined);
      if (!setsName) return;
      const result = nameSchema.safeParse(ctx.body?.name);
      if (!result.success) {
        throw new APIError("BAD_REQUEST", {
          message: result.error.issues[0]?.message ?? "Invalid name",
        });
      }
      return { context: { body: { ...ctx.body, name: result.data } } };
    }),
  },

  databaseHooks: {
    account: {
      create: {
        before: async (account) => {
          if (account.providerId === "credential") return;
          // Staff accounts are handed over from person to person. A connected
          // Google account would still let the previous person in.
          const user = await db.user.findUnique({ where: { id: account.userId }, select: { role: true } });
          if (user && user.role !== Role.CITIZEN) {
            throw new APIError("FORBIDDEN", {
              code: "STAFF_USES_PASSWORD",
              message: "Official accounts sign in with their password.",
            });
          }
          // We only use Google to learn who is signing in. Its tokens could
          // open more than that, so they never reach our database.
          return { data: { ...account, accessToken: null, refreshToken: null, idToken: null } };
        },
      },
    },
    session: {
      create: {
        // Block sign-in for deactivated accounts.
        before: async (session) => {
          const user = await db.user.findUnique({
            where: { id: session.userId },
            select: { deactivatedAt: true },
          });
          if (user?.deactivatedAt) {
            throw new APIError("FORBIDDEN", {
              code: "ACCOUNT_DEACTIVATED", // without a code, Google sign-in shows raw JSON
              message: "This account has been deactivated.",
            });
          }
        },
      },
    },
  },

  // Must be last: lets server actions that call auth.api set cookies.
  plugins: [...(env.EMAIL_ENABLED ? [emailCodes()] : []), nextCookies()],
});

export type Auth = typeof auth;
