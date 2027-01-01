import { randomInt } from "node:crypto";

// No 0/O or 1/l/I: someone may have to read this aloud or copy it by hand.
const ALPHABET = "ABCDEFGHJKMNPQRSTUVWXYZabcdefghjkmnpqrstuvwxyz23456789";

/** 16 random characters from the crypto generator (Math.random is guessable). */
export function temporaryPassword(): string {
  return Array.from({ length: 16 }, () => ALPHABET[randomInt(ALPHABET.length)]).join("");
}
