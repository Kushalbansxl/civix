/**
 * Seeds reference data the app needs to run (issue categories,
 * jurisdictions, departments) and, where maySeedDemoData() allows it, demo accounts and
 * demo road issues (see seed-demo-issues.ts).
 * Safe to run repeatedly (upserts).
 *
 * Run: npm run db:seed
 */
import "dotenv/config";
import { randomUUID } from "node:crypto";
import { PrismaPg } from "@prisma/adapter-pg";
import { hashPassword } from "better-auth/crypto";
import { PrismaClient } from "../src/generated/prisma/client";
import { Role } from "../src/generated/prisma/enums";
import { maySeedDemoData } from "../src/lib/demo";
import { seedDemoIssues } from "./seed-demo-issues";

const db = new PrismaClient({
  adapter: new PrismaPg({ connectionString: process.env.DATABASE_URL! }),
});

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

// Public knowledge: never on a real site (see src/lib/demo.ts). Override the password with SEED_DEMO_PASSWORD.
const DEMO_PASSWORD = process.env.SEED_DEMO_PASSWORD ?? "civix-demo-123";
const demoUsers = [
  { name: "Asha Citizen", email: "citizen@civix.dev", role: Role.CITIZEN },
  { name: "Vikram Citizen", email: "citizen2@civix.dev", role: Role.CITIZEN },
  { name: "Priya Citizen", email: "citizen3@civix.dev", role: Role.CITIZEN },
  {
    name: "Rahul Official",
    email: "official.pune@civix.dev",
    role: Role.OFFICIAL,
    department: { jurisdiction: "Pune Municipal Corporation", name: "Road Department", title: "Junior Engineer" },
  },
  { name: "Meera Admin", email: "admin@civix.dev", role: Role.ADMIN },
];

/**
 * Writes the same rows Better Auth's sign-up would (User + "credential"
 * Account holding the hashed password), so these accounts log in normally.
 */
async function seedDemoUsers() {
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

async function main() {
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

  if (!maySeedDemoData({ DATABASE_URL: process.env.DATABASE_URL, DEMO_MODE: process.env.DEMO_MODE })) {
    console.log("Not a local database, and DEMO_MODE is off: skipping the demo accounts and reports.");
  } else {
    const ids = await seedDemoUsers();
    await seedDemoIssues(db, {
      citizenIds: demoUsers.filter((u) => u.role === Role.CITIZEN).map((u) => ids.get(u.email)!),
      puneOfficialId: ids.get("official.pune@civix.dev")!,
      adminId: ids.get("admin@civix.dev")!,
    });
  }
}

main()
  .catch((error) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(() => db.$disconnect());
