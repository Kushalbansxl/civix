/**
 * Fills a database with the data from seed-data.ts: always the reference
 * data, and the demo data only where maySeedDemoData() allows it.
 *
 * Run: npm run db:seed
 */
import "dotenv/config";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "../src/generated/prisma/client";
import { maySeedDemoData } from "../src/lib/demo";
import { seedDemoData, seedReferenceData } from "./seed-data";

const db = new PrismaClient({
  adapter: new PrismaPg({ connectionString: process.env.DATABASE_URL! }),
});

async function main() {
  await seedReferenceData(db);

  if (maySeedDemoData({ DATABASE_URL: process.env.DATABASE_URL, DEMO_MODE: process.env.DEMO_MODE })) {
    await seedDemoData(db);
  } else {
    console.log("Not a local database, and DEMO_MODE is off: skipping the demo accounts and reports.");
  }
}

main()
  .catch((error) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(() => db.$disconnect());
