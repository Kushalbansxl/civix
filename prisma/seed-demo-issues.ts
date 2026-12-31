/**
 * Demo road issues for development and the public demo site, never for a
 * real one (seed.ts asks maySeedDemoData() first). They give Explore, filters, sorting and pagination something
 * realistic to show before the official workflow exists.
 *
 * Every issue gets a consistent history, exactly as if officials had handled
 * it: a timeline row per status change, a priority change, a department
 * assignment once work starts, and real Vote rows that match upvoteCount.
 *
 * Demo issues have no photos (the report form requires one; seed data
 * bypasses the form), so list cards show a placeholder.
 *
 * Safe to run repeatedly: an issue whose title already exists is skipped.
 */
import type { PrismaClient } from "../src/generated/prisma/client";
import { IssueStatus, Priority, RejectionReason } from "../src/generated/prisma/enums";

type Place = { city: "Pune" | "Bengaluru"; locality: string; landmark: string; lat: number; lng: number };

const PLACES: Place[] = [
  { city: "Pune", locality: "FC Road", landmark: "Goodluck Chowk", lat: 18.5236, lng: 73.8414 },
  { city: "Pune", locality: "Kothrud", landmark: "Karishma Society", lat: 18.5074, lng: 73.8077 },
  { city: "Pune", locality: "Baner", landmark: "Balewadi Phata", lat: 18.559, lng: 73.7868 },
  { city: "Pune", locality: "Hadapsar", landmark: "Magarpatta gate", lat: 18.5089, lng: 73.926 },
  { city: "Pune", locality: "Viman Nagar", landmark: "Phoenix Marketcity", lat: 18.5679, lng: 73.9143 },
  { city: "Pune", locality: "Shivajinagar", landmark: "Bus stand", lat: 18.5308, lng: 73.8475 },
  { city: "Pune", locality: "Aundh", landmark: "ITI Road", lat: 18.559, lng: 73.8077 },
  { city: "Pune", locality: "Wakad", landmark: "Bhumkar Chowk", lat: 18.5994, lng: 73.7625 },
  { city: "Pune", locality: "Kharadi", landmark: "EON IT Park", lat: 18.5515, lng: 73.9348 },
  { city: "Pune", locality: "Swargate", landmark: "Swargate Chowk", lat: 18.5018, lng: 73.8636 },
  { city: "Pune", locality: "Camp", landmark: "MG Road", lat: 18.5158, lng: 73.8777 },
  { city: "Pune", locality: "Pimple Saudagar", landmark: "Kunal Icon Road", lat: 18.5981, lng: 73.8003 },
  { city: "Bengaluru", locality: "Koramangala", landmark: "Forum Mall", lat: 12.9352, lng: 77.6245 },
  { city: "Bengaluru", locality: "Indiranagar", landmark: "100 Feet Road", lat: 12.9719, lng: 77.6412 },
  { city: "Bengaluru", locality: "Whitefield", landmark: "ITPL Main Road", lat: 12.9698, lng: 77.75 },
  { city: "Bengaluru", locality: "HSR Layout", landmark: "27th Main", lat: 12.9116, lng: 77.6474 },
  { city: "Bengaluru", locality: "Jayanagar", landmark: "4th Block", lat: 12.925, lng: 77.5938 },
  { city: "Bengaluru", locality: "Marathahalli", landmark: "Outer Ring Road bridge", lat: 12.9569, lng: 77.7011 },
  { city: "Bengaluru", locality: "Electronic City", landmark: "Infosys gate", lat: 12.8452, lng: 77.6602 },
  { city: "Bengaluru", locality: "Hebbal", landmark: "Hebbal flyover", lat: 13.0358, lng: 77.597 },
  { city: "Bengaluru", locality: "BTM Layout", landmark: "Udupi Garden signal", lat: 12.9166, lng: 77.6101 },
  { city: "Bengaluru", locality: "Malleshwaram", landmark: "Sampige Road", lat: 13.0031, lng: 77.5643 },
  { city: "Bengaluru", locality: "Banashankari", landmark: "BDA Complex", lat: 12.9255, lng: 77.5468 },
  { city: "Bengaluru", locality: "Yelahanka", landmark: "New Town bus stop", lat: 13.1007, lng: 77.5963 },
];

const PROBLEMS = [
  { slug: "pothole", title: "Deep pothole near", description: "A deep pothole has formed in the middle of the lane. Two-wheelers swerve suddenly to avoid it, especially at night." },
  { slug: "crack", title: "Long cracks across the road near", description: "Wide cracks run across the full width of the road and are getting bigger after every rain." },
  { slug: "surface-damage", title: "Broken road surface near", description: "The top layer of the road has worn away, leaving loose gravel that makes bikes skid." },
  { slug: "waterlogging", title: "Waterlogging after rain near", description: "Water collects here after even light rain and stays for hours, hiding the potholes underneath." },
  { slug: "missing-manhole-cover", title: "Open manhole near", description: "The manhole cover is missing and the opening is only marked with a few branches. Dangerous for pedestrians." },
  { slug: "damaged-speed-breaker", title: "Broken, unmarked speed breaker near", description: "The speed breaker is cracked and has no paint markings, so vehicles hit it at full speed." },
  { slug: "subsidence", title: "Road sinking near", description: "A section of the road has sunk a few inches, creating a dip that fills with water." },
  { slug: "other", title: "Exposed cables on the road near", description: "Cables from recent digging are lying exposed along the edge of the road." },
];

/**
 * One status per demo issue, in PLACES order. One stays pending (never public)
 * and one is rejected, leaving 22 public issues: more than one page of 20.
 */
const STATUSES: IssueStatus[] = [
  IssueStatus.RESOLVED, IssueStatus.WORK_IN_PROGRESS, IssueStatus.VERIFIED, IssueStatus.UNDER_PROCESS,
  IssueStatus.PENDING_VERIFICATION, IssueStatus.RESOLVED, IssueStatus.VERIFIED, IssueStatus.REOPENED,
  IssueStatus.WORK_IN_PROGRESS, IssueStatus.REJECTED, IssueStatus.UNDER_PROCESS, IssueStatus.VERIFIED,
  IssueStatus.VERIFIED, IssueStatus.RESOLVED, IssueStatus.UNDER_PROCESS, IssueStatus.WORK_IN_PROGRESS,
  IssueStatus.RESOLVED, IssueStatus.VERIFIED, IssueStatus.RESOLVED, IssueStatus.VERIFIED,
  IssueStatus.WORK_IN_PROGRESS, IssueStatus.VERIFIED, IssueStatus.UNDER_PROCESS, IssueStatus.VERIFIED,
];

/** The chain of statuses an issue passes through to reach `status`. */
function statusPath(status: IssueStatus): IssueStatus[] {
  const { PENDING_VERIFICATION, VERIFIED, UNDER_PROCESS, WORK_IN_PROGRESS, RESOLVED, REOPENED, REJECTED } = IssueStatus;
  const happyPath = [PENDING_VERIFICATION, VERIFIED, UNDER_PROCESS, WORK_IN_PROGRESS, RESOLVED];
  if (status === REJECTED) return [PENDING_VERIFICATION, REJECTED];
  if (status === REOPENED) return [...happyPath, REOPENED];
  return happyPath.slice(0, happyPath.indexOf(status) + 1);
}

const PRIORITIES = [Priority.RED, Priority.YELLOW, Priority.GREEN];
const HOUR = 60 * 60 * 1000;

type DemoUsers = { citizenIds: string[]; puneOfficialId: string; adminId: string };

export async function seedDemoIssues(db: PrismaClient, users: DemoUsers) {
  const [categories, jurisdictions] = await Promise.all([
    db.issueCategory.findMany({ select: { id: true, slug: true } }),
    db.jurisdiction.findMany({ select: { id: true, city: true, departments: { select: { id: true }, take: 1 } } }),
  ]);
  const categoryId = new Map(categories.map((c) => [c.slug, c.id]));
  let created = 0;

  for (const [index, place] of PLACES.entries()) {
    const problem = PROBLEMS[index % PROBLEMS.length];
    const title = `${problem.title} ${place.landmark}, ${place.locality}`;
    const reporterId = users.citizenIds[index % users.citizenIds.length];

    const exists = await db.roadIssue.findFirst({ where: { title, createdById: reporterId }, select: { id: true } });
    if (exists) continue;

    const status = STATUSES[index];
    const path = statusPath(status);
    const jurisdiction = jurisdictions.find((j) => j.city === place.city.toLowerCase());
    // Pune has a demo official; Bengaluru issues are handled by the demo admin.
    const handlerId = place.city === "Pune" ? users.puneOfficialId : users.adminId;
    const isAssessed = status !== IssueStatus.PENDING_VERIFICATION && status !== IssueStatus.REJECTED;
    const isAssigned = path.includes(IssueStatus.UNDER_PROCESS);
    const priority = isAssessed ? PRIORITIES[index % PRIORITIES.length] : null;
    const departmentId = isAssigned ? jurisdiction?.departments[0]?.id : undefined;

    // Spread reports over the last ~60 days; each status change ~1 day apart.
    const createdAt = new Date(Date.now() - (2 + ((index * 37) % 58)) * 24 * HOUR - index * HOUR);
    const stepGap = Math.min(24 * HOUR, (Date.now() - createdAt.getTime()) / (path.length + 1));
    const at = (step: number) => new Date(createdAt.getTime() + step * stepGap);

    // Public issues get 0–3 real votes from the demo citizens (one per user).
    const voterIds = isAssessed ? users.citizenIds.slice(0, (index * 7) % (users.citizenIds.length + 1)) : [];

    await db.roadIssue.create({
      data: {
        title,
        description: problem.description,
        categoryId: categoryId.get(problem.slug)!,
        status,
        priority,
        latitude: place.lat,
        longitude: place.lng,
        landmark: place.landmark,
        locality: place.locality,
        city: place.city,
        createdById: reporterId,
        jurisdictionId: jurisdiction?.id,
        assignedDepartmentId: departmentId,
        rejectionReason: status === IssueStatus.REJECTED ? RejectionReason.INVALID : null,
        resolvedAt: status === IssueStatus.RESOLVED ? at(path.length - 1) : null,
        upvoteCount: voterIds.length,
        createdAt,
        updates: {
          create: path.map((newStatus, step) => ({
            previousStatus: step === 0 ? null : path[step - 1],
            newStatus,
            updatedById: step === 0 ? reporterId : handlerId,
            rejectionReason: newStatus === IssueStatus.REJECTED ? RejectionReason.INVALID : null,
            remarks: newStatus === IssueStatus.REJECTED ? "The photo does not show a road problem." : null,
            createdAt: at(step),
          })),
        },
        priorityChanges: priority
          ? { create: { previousPriority: null, newPriority: priority, changedById: handlerId, createdAt: at(1) } }
          : undefined,
        assignments: departmentId
          ? { create: { departmentId, assignedById: handlerId, assignedAt: at(2) } }
          : undefined,
        followers: { create: { userId: reporterId, createdAt } },
        votes: { create: voterIds.map((userId) => ({ userId, createdAt: at(1) })) },
      },
    });
    created += 1;
  }

  console.log(`Seeded ${created} demo issues (${PLACES.length - created} already existed).`);
}
