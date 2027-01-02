/** Turns a Better Auth client error into a message safe to show users. */
export function authErrorMessage(error: {
  status?: number;
  code?: string;
  message?: string;
}): string {
  if (error.status === 429) {
    return "Too many attempts. Please wait a while and try again.";
  }
  switch (error.code) {
    case "INVALID_EMAIL_OR_PASSWORD":
      return "That email and password don't match an account.";
    case "USER_ALREADY_EXISTS":
    case "USER_ALREADY_EXISTS_USE_ANOTHER_EMAIL":
      return "An account with this email already exists. Try signing in.";
  }
  switch (error.code) {
    case "INVALID_OTP":
      return "That code isn't right. Check the newest email from us.";
    case "OTP_EXPIRED":
      return "That code has expired. Please send a new one.";
    case "TOO_MANY_ATTEMPTS":
      return "Too many wrong codes. Please send a new one.";
  }
  if (error.status === 403 && error.message) return error.message; // e.g. deactivated
  if (error.status && error.status < 500 && error.message) return error.message;
  return "Something went wrong. Please try again.";
}

/**
 * Message for the `?error=` code that Better Auth adds when a Google sign-in
 * comes back without success. Only known codes get their own text: anyone can
 * write anything into a link.
 */
export function googleErrorMessage(code: string | null): string | null {
  switch (code) {
    case null:
    case "access_denied": // they pressed Cancel at Google
      return null;
    case "account_not_linked":
      return "There is already an account with this email. Please sign in with your password.";
    case "ACCOUNT_DEACTIVATED":
      return "This account has been deactivated.";
    case "STAFF_USES_PASSWORD":
      return "Official accounts sign in with their password.";
    default:
      return "Signing in with Google didn't work. Please try again.";
  }
}
