/**
 * Creates the FIRST admin of a new site, which has nobody who could do it on
 * the Users page. Refuses once an admin exists: from then on, admins create
 * accounts in the app, where it goes into the audit log.
 *
 * Run: npm run admin:create -- admin@example.com "Head Office"
 */
import "dotenv/config";
import { randomUUID } from "node:crypto";
import { PrismaPg } from "@prisma/adapter-pg";
import { hashPassword } from "better-auth/crypto";
import { PrismaClient } from "../src/generated/prisma/client";
import { Role } from "../src/generated/prisma/enums";
import { temporaryPassword } from "../src/lib/auth/temporary-password";
import { emailSchema, nameSchema } from "../src/lib/validations/auth";

const db = new PrismaClient({ adapter: new PrismaPg({ connectionString: process.env.DATABASE_URL! }) });

async function main() {
  const email = emailSchema.safeParse(process.argv[2]);
  const name = nameSchema.safeParse(process.argv[3] ?? "Administrator");
  if (!email.success || !name.success) {
    throw new Error('Usage: npm run admin:create -- admin@example.com "Position name"');
  }

  const { hostname } = new URL(process.env.DATABASE_URL!);
  if ((await db.user.count({ where: { role: Role.ADMIN, deactivatedAt: null } })) > 0) {
    throw new Error(`The database on ${hostname} already has an admin. Create more on the Users page.`);
  }

  const password = temporaryPassword();
  const id = randomUUID();
  await db.user.create({
    data: {
      id,
      name: name.data,
      email: email.data,
      role: Role.ADMIN,
      emailVerified: true,
      mustChangePassword: true,
      accounts: {
        create: { id: randomUUID(), accountId: id, providerId: "credential", password: await hashPassword(password) },
      },
    },
  });

  console.log(`Created admin ${email.data} on ${hostname}.`);
  console.log(`Temporary password (shown once): ${password}`);
}

main()
  .catch((error: unknown) => {
    console.error(error instanceof Error ? error.message : error);
    process.exitCode = 1;
  })
  .finally(() => db.$disconnect());
