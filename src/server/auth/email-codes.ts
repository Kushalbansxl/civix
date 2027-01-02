import "server-only";
import { APIError } from "better-auth/api";
import { emailOTP } from "better-auth/plugins";
import { Role } from "@/generated/prisma/enums";
import { CODE_LENGTH, CODE_MINUTES } from "@/lib/validations/auth";
import { db } from "@/server/db";
import { sendEmail } from "@/server/email";
import { AppError } from "@/server/errors";
import { enforceRateLimit } from "@/server/rate-limit";

/**
 * Email codes. Civix uses ONE kind, for new accounts and forgotten passwords
 * alike: whoever reads the code in the mailbox sets the password.
 *
 * Merely "confirming" an address would be a trap: an attacker registers with
 * your address and THEIR password, you type in the code you received, and
 * have confirmed an account they can open.
 */
export const REQUEST_CODE_PATH = "/email-otp/request-password-reset";
export const USE_CODE_PATH = "/email-otp/reset-password";

/** The plugin's other endpoints: unused, so switched off. */
export const DISABLED_CODE_PATHS = [
  "/sign-in/email-otp",
  "/email-otp/send-verification-otp",
  "/email-otp/check-verification-otp",
  "/email-otp/verify-email",
  "/email-otp/request-email-change",
  "/email-otp/change-email",
  "/forget-password/email-otp",
];

/** Official accounts are handed over, so an admin resets them, never an old mailbox. */
async function isStaff(email: string): Promise<boolean> {
  const user = await db.user.findUnique({ where: { email }, select: { role: true } });
  return user !== null && user.role !== Role.CITIZEN;
}

export const emailCodes = () =>
  emailOTP({
    otpLength: CODE_LENGTH,
    expiresIn: CODE_MINUTES * 60,
    allowedAttempts: 3, // then the code is dead
    storeOTP: "hashed", // someone who can read the database still can't use it
    async sendVerificationOTP({ email, otp }) {
      // Never put anything a visitor typed (like their name) in these emails:
      // it would let anyone send their own text to strangers from our address.
      if (await isStaff(email)) {
        await sendEmail({
          to: email,
          subject: "Your Civix password",
          text: "Someone asked for a new password for your official Civix account.\n\nOnly an administrator can reset it. Please contact yours. If this wasn't you, you can ignore this email.",
        });
        return;
      }
      await sendEmail({
        to: email,
        subject: "Your Civix code",
        text: `Your Civix code is ${otp}\n\nEnter it on the Civix page you have open. It works for ${CODE_MINUTES} minutes. Never give it to anyone, not even someone who says they are from Civix.\n\nIf you didn't ask for it, you can ignore this email.`,
      });
    },
  });

/**
 * Runs before both code endpoints. Behaves the same whether or not the
 * address has an account, so nobody can use it to find out who does.
 */
export async function guardEmailCode(path: string, rawEmail: unknown) {
  if (typeof rawEmail !== "string") return; // the endpoint refuses it
  const email = rawEmail.trim().toLowerCase();

  if (path === REQUEST_CODE_PATH) {
    try {
      await enforceRateLimit("emailCode", email); // per mailbox, from wherever it is requested
    } catch (error) {
      if (error instanceof AppError) throw new APIError("TOO_MANY_REQUESTS", { message: error.message });
      throw error;
    }
  }
  if (path === USE_CODE_PATH && (await isStaff(email))) {
    throw new APIError("BAD_REQUEST", { code: "INVALID_OTP", message: "Invalid OTP" });
  }
}
