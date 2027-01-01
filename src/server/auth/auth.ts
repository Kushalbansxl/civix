import "server-only";
import { betterAuth } from "better-auth";
import { prismaAdapter } from "better-auth/adapters/prisma";
import { APIError, createAuthMiddleware, getSessionFromCtx } from "better-auth/api";
import { nextCookies } from "better-auth/next-js";
import { Role } from "@/generated/prisma/enums";
import { isDemoAccount } from "@/lib/demo";
import { nameSchema, PASSWORD_MAX, PASSWORD_MIN } from "@/lib/validations/auth";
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
    autoSignIn: true, // sign the user in right after registration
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

      if (ctx.path !== "/sign-up/email") return;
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
              message: "This account has been deactivated.",
            });
          }
        },
      },
    },
  },

  // Must be last: lets server actions that call auth.api set cookies.
  plugins: [nextCookies()],
});

export type Auth = typeof auth;
