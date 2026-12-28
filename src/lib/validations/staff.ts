import { z } from "zod";
import { emailSchema, nameSchema } from "@/lib/validations/auth";

const idSchema = z.string().min(1).max(50);

/**
 * A new official or admin account (Decision A1: admins create them). The
 * account belongs to a POSITION, so `name` is the position's name, e.g.
 * "Pune Road Department". Officials must belong to a department: that is what
 * decides which reports they can see.
 */
export const createStaffSchema = z.discriminatedUnion("role", [
  z.object({ role: z.literal("OFFICIAL"), name: nameSchema, email: emailSchema, departmentId: idSchema }),
  z.object({ role: z.literal("ADMIN"), name: nameSchema, email: emailSchema }),
]);

export type CreateStaffInput = z.input<typeof createStaffSchema>;

/** The position gets a new person (Decision A2). `note` says who, for the audit log. */
export const handOverSchema = z.object({
  userId: idSchema,
  note: z.string().trim().min(2, "Say who takes over the account").max(200, "Use at most 200 characters"),
});

export type HandOverInput = z.input<typeof handOverSchema>;
