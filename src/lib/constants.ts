import type { Role } from "@/generated/prisma/enums";

export const ROLE_LABELS: Record<Role, string> = {
  CITIZEN: "Citizen",
  OFFICIAL: "Official",
  ADMIN: "Administrator",
};
