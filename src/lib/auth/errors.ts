/** Turns a Better Auth client error into a message safe to show users. */
export function authErrorMessage(error: {
  status?: number;
  code?: string;
  message?: string;
}): string {
  if (error.status === 429) {
    return "Too many attempts. Please wait a minute and try again.";
  }
  switch (error.code) {
    case "INVALID_EMAIL_OR_PASSWORD":
      return "That email and password don't match an account.";
    case "USER_ALREADY_EXISTS":
    case "USER_ALREADY_EXISTS_USE_ANOTHER_EMAIL":
      return "An account with this email already exists. Try signing in.";
  }
  if (error.status === 403 && error.message) return error.message; // e.g. deactivated
  if (error.status && error.status < 500 && error.message) return error.message;
  return "Something went wrong. Please try again.";
}
