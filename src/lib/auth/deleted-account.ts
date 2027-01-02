import { randomUUID } from "node:crypto";

/** Addresses ending in ".invalid" can never exist: that ending is reserved. */
const DELETED_DOMAIN = "@deleted.invalid";

/** What replaces a deleted user's details. Nothing here leads back to the person. */
export function anonymousDetails() {
  return {
    name: "Deleted user",
    email: `${randomUUID()}${DELETED_DOMAIN}`, // random, because every email must be unique
    emailVerified: false,
    image: null,
    homeCity: null,
  };
}

export function isDeletedAccount(email: string): boolean {
  return email.endsWith(DELETED_DOMAIN);
}
