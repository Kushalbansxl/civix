/**
 * What a fresh database contains. Used by `npm run db:seed` and by the demo
 * site's nightly reset (src/server/services/demo-reset.ts), so both always
 * produce the same data. Safe to run repeatedly (upserts).
 */
import { randomUUID } from "node:crypto";
import { hashPassword } from "better-auth/crypto";
import type { Prisma } from "../src/generated/prisma/client";
import { Role } from "../src/generated/prisma/enums";
import { DEMO_ACCOUNTS, DEMO_PASSWORD } from "../src/lib/demo";
import { seedDemoIssues } from "./seed-demo-issues";

/** The normal client, or the one inside a transaction. */
type SeedClient = Prisma.TransactionClient;

const categories = [
  { slug: "pothole", name: "Pothole", icon: "circle-dot", description: "Holes or depressions in the road surface." },
  { slug: "crack", name: "Cracked road", icon: "zap", description: "Cracks, fissures or alligator cracking." },
  { slug: "surface-damage", name: "Damaged surface", icon: "layers", description: "Broken, uneven or eroded road surface." },
  { slug: "subsidence", name: "Road subsidence", icon: "arrow-down-to-line", description: "Sinking or collapsed sections of road." },
  { slug: "waterlogging", name: "Waterlogging", icon: "droplets", description: "Standing water that blocks or damages the road." },
  { slug: "missing-manhole-cover", name: "Missing manhole cover", icon: "circle-off", description: "Open or broken manhole and drain covers." },
  { slug: "damaged-speed-breaker", name: "Damaged speed breaker", icon: "triangle-alert", description: "Broken, unmarked or dangerous speed breakers." },
  { slug: "other", name: "Other hazard", icon: "construction", description: "Any other road-related hazard." },
];

const jurisdictions = [
  {
    name: "Pune Municipal Corporation",
    city: "pune",
    state: "Maharashtra",
    departments: ["Road Department", "Storm Water Drainage", "Ward Maintenance"],
  },
  {
    name: "Bruhat Bengaluru Mahanagara Palike",
    city: "bengaluru",
    state: "Karnataka",
    departments: ["Road Infrastructure", "Storm Water Drains", "Ward Engineering"],
  },
];

// Public knowledge: never on a real site (see src/lib/demo.ts).
const demoUsers = [
  { name: "Asha Citizen", email: DEMO_ACCOUNTS.CITIZEN, role: Role.CITIZEN },
  { name: "Vikram Citizen", email: "citizen2@civix.dev", role: Role.CITIZEN },
  { name: "Priya Citizen", email: "citizen3@civix.dev", role: Role.CITIZEN },
  {
    name: "Rahul Official",
    email: DEMO_ACCOUNTS.OFFICIAL,
    role: Role.OFFICIAL,
    department: { jurisdiction: "Pune Municipal Corporation", name: "Road Department", title: "Junior Engineer" },
  },
  { name: "Meera Admin", email: DEMO_ACCOUNTS.ADMIN, role: Role.ADMIN },
];

/**
 * Writes the same rows Better Auth's sign-up would (User + "credential"
 * Account holding the hashed password), so these accounts log in normally.
 */
async function seedDemoUsers(db: SeedClient) {
  const ids = new Map<string, string>(); // email -> user id
  for (const { department, ...demo } of demoUsers) {
    const passwordHash = await hashPassword(DEMO_PASSWORD); // fresh salt per user
    const user = await db.user.upsert({
      where: { email: demo.email },
      update: { name: demo.name, role: demo.role },
      create: { id: randomUUID(), ...demo, emailVerified: true },
    });
    ids.set(user.email, user.id);

    const credential = await db.account.findFirst({
      where: { userId: user.id, providerId: "credential" },
    });
    if (credential) {
      await db.account.update({ where: { id: credential.id }, data: { password: passwordHash } });
    } else {
      await db.account.create({
        data: {
          id: randomUUID(),
          userId: user.id,
          accountId: user.id,
          providerId: "credential",
          password: passwordHash,
        },
      });
    }

    if (department) {
      const dept = await db.department.findFirstOrThrow({
        where: { name: department.name, jurisdiction: { name: department.jurisdiction } },
      });
      await db.departmentMember.upsert({
        where: { userId_departmentId: { userId: user.id, departmentId: dept.id } },
        update: { title: department.title },
        create: { userId: user.id, departmentId: dept.id, title: department.title },
      });
    }
  }

  console.log(`Seeded ${demoUsers.length} demo users: ${demoUsers.map((u) => u.email).join(", ")}`);
  return ids;
}

/** Categories, jurisdictions and departments: every site needs these. */
export async function seedReferenceData(db: SeedClient) {
  for (const [index, category] of categories.entries()) {
    await db.issueCategory.upsert({
      where: { slug: category.slug },
      update: { name: category.name, icon: category.icon, description: category.description, sortOrder: index },
      create: { ...category, sortOrder: index },
    });
  }

  for (const { departments, ...jurisdiction } of jurisdictions) {
    const record = await db.jurisdiction.upsert({
      where: { name: jurisdiction.name },
      update: { city: jurisdiction.city, state: jurisdiction.state },
      create: jurisdiction,
    });

    for (const name of departments) {
      await db.department.upsert({
        where: { jurisdictionId_name: { jurisdictionId: record.id, name } },
        update: {},
        create: { name, jurisdictionId: record.id },
      });
    }
  }

  const [categoryCount, jurisdictionCount, departmentCount] = await Promise.all([
    db.issueCategory.count(),
    db.jurisdiction.count(),
    db.department.count(),
  ]);
  console.log(
    `Seeded ${categoryCount} categories, ${jurisdictionCount} jurisdictions, ${departmentCount} departments.`,
  );
}

/** Demo accounts and reports. The CALLER must check that this is allowed here. */
export async function seedDemoData(db: SeedClient) {
  const ids = await seedDemoUsers(db);
  await seedDemoIssues(db, {
    citizenIds: demoUsers.filter((u) => u.role === Role.CITIZEN).map((u) => ids.get(u.email)!),
    puneOfficialId: ids.get(DEMO_ACCOUNTS.OFFICIAL)!,
    adminId: ids.get(DEMO_ACCOUNTS.ADMIN)!,
  });
}
