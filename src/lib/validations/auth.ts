import { z } from "zod";

/**
 * Shared by the auth forms (instant feedback) and the Better Auth
 * `before` hook (authoritative server-side check).
 */
export const PASSWORD_MIN = 8;
export const PASSWORD_MAX = 128;

export const nameSchema = z
  .string()
  .trim()
  .min(2, "Name must be at least 2 characters")
  .max(80, "Name must be at most 80 characters");

export const emailSchema = z.email("Enter a valid email address").trim().toLowerCase();

/** The code we send by email. */
export const CODE_LENGTH = 6;
export const CODE_MINUTES = 10;

// Spaces are removed: people copy "123 456" or a trailing space.
export const codeSchema = z
  .string()
  .transform((value) => value.replace(/\s/g, ""))
  .pipe(z.string().regex(/^\d{6}$/, `Enter the ${CODE_LENGTH} digits from the email`));

export const signInSchema = z.object({
  email: emailSchema,
  password: z.string().min(1, "Enter your password"),
});

export const signUpSchema = z
  .object({
    name: nameSchema,
    email: emailSchema,
    password: z
      .string()
      .min(PASSWORD_MIN, `Password must be at least ${PASSWORD_MIN} characters`)
      .max(PASSWORD_MAX, `Password must be at most ${PASSWORD_MAX} characters`),
    confirmPassword: z.string(),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: "Passwords do not match",
    path: ["confirmPassword"],
  });

export const changePasswordSchema = z
  .object({
    currentPassword: z.string().min(1, "Enter your current password").max(PASSWORD_MAX),
    newPassword: z
      .string()
      .min(PASSWORD_MIN, `Password must be at least ${PASSWORD_MIN} characters`)
      .max(PASSWORD_MAX, `Password must be at most ${PASSWORD_MAX} characters`),
    confirmPassword: z.string(),
  })
  .refine((data) => data.newPassword === data.confirmPassword, {
    message: "Passwords do not match",
    path: ["confirmPassword"],
  })
  // Otherwise someone could "change" the temporary password to itself.
  .refine((data) => data.newPassword !== data.currentPassword, {
    message: "Choose a password different from the current one",
    path: ["newPassword"],
  });

export const confirmEmailSchema = z.object({ code: codeSchema });

export const requestCodeSchema = z.object({ email: emailSchema });

export const resetPasswordSchema = z
  .object({
    code: codeSchema,
    newPassword: z
      .string()
      .min(PASSWORD_MIN, `Password must be at least ${PASSWORD_MIN} characters`)
      .max(PASSWORD_MAX, `Password must be at most ${PASSWORD_MAX} characters`),
    confirmPassword: z.string(),
  })
  .refine((data) => data.newPassword === data.confirmPassword, {
    message: "Passwords do not match",
    path: ["confirmPassword"],
  });

/** What people without a password type to delete their account. */
export const DELETE_WORD = "DELETE";

/** `confirmation` is the password, or DELETE_WORD for people without one. */
export const deleteAccountSchema = z.object({
  confirmation: z.string().min(1, "Please fill this in").max(PASSWORD_MAX),
});

export type DeleteAccountInput = z.infer<typeof deleteAccountSchema>;
export type ResetPasswordInput = z.infer<typeof resetPasswordSchema>;
export type ChangePasswordInput = z.infer<typeof changePasswordSchema>;
export type SignInInput = z.infer<typeof signInSchema>;
export type SignUpInput = z.infer<typeof signUpSchema>;

/**
 * Only allow same-site relative redirects after login (prevents open
 * redirects such as `?next=https://evil.example`).
 */
export function safeRedirectPath(next: string | null | undefined): string | null {
  if (!next || !next.startsWith("/") || next.startsWith("//") || next.startsWith("/\\")) {
    return null;
  }
  return next;
}
