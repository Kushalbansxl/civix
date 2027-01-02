import "server-only";
import { Role } from "@/generated/prisma/enums";
import { DEMO_ACCOUNTS, mayResetDemo } from "@/lib/demo";
import { db } from "@/server/db";
import { env } from "@/server/env";
import { forbidden } from "@/server/errors";
import { storage } from "@/server/storage";
import { seedDemoData, seedReferenceData } from "../../../prisma/seed-data";

/**
 * Deletes everything and puts the demo data back.
 *
 * All in ONE transaction: if anything fails halfway, the database keeps
 * yesterday's data, and visitors never see an empty site.
 */
export async function resetDemo() {
  const photos = await db.$transaction(
    async (tx) => {
      const demoAdmin = await tx.user.findUnique({
        where: { email: DEMO_ACCOUNTS.ADMIN, role: Role.ADMIN }, // the address alone proves nothing
        select: { id: true },
      });
      if (!mayResetDemo({ demoMode: env.DEMO_MODE, hasDemoAdmin: demoAdmin !== null })) {
        throw forbidden("This isn't a demo site. Nothing was deleted.");
      }

      const images = await tx.issueImage.findMany({ select: { imagePublicId: true } });

      // CASCADE also empties every table that points to these. RESTART
      // IDENTITY makes report numbers begin at CVX-00001 again.
      await tx.$executeRaw`
        TRUNCATE users, jurisdictions, issue_categories, audit_logs, verifications, rate_limits
        RESTART IDENTITY CASCADE`;

      await seedReferenceData(tx);
      await seedDemoData(tx);
      return images;
    },
    { maxWait: 10_000, timeout: 50_000 }, // far more queries than the default 5 seconds allow
  );

  // Only after the transaction: deleted files can't be rolled back.
  const results = await Promise.allSettled(photos.map(({ imagePublicId }) => storage.deleteImage(imagePublicId)));
  const photosFailed = results.filter((result) => result.status === "rejected").length;
  if (photosFailed > 0) console.error(`Demo reset: ${photosFailed} photos could not be deleted.`);

  return { photosDeleted: photos.length - photosFailed, photosFailed };
}
