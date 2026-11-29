import { randomBytes } from "crypto";

/** Link names live under each user's own code, so any safe slug is allowed. */
export const SLUG_REGEX = /^[a-z0-9_-]+(?:\.[a-z0-9_-]+)*$/;

/** Accepts upper-case in incoming URLs; everything is lower-cased on lookup. */
export const CODE_REGEX = /^[a-zA-Z0-9_-]+(?:\.[a-zA-Z0-9_-]+)*$/;

export const USER_CODE_REGEX = /^[a-z0-9]{6,16}$/i;

export function isValidSlug(slug: string): boolean {
  return slug.length >= 1 && slug.length <= 80 && SLUG_REGEX.test(slug);
}

export function isValidUserCode(code: string): boolean {
  return USER_CODE_REGEX.test(code);
}

/** Top-level routes a user code must never collide with. */
const RESERVED = new Set([
  "api",
  "dashboard",
  "signin",
  "signup",
  "signout",
  "settings",
  "login",
  "logout",
  "admin",
  "links",
  "link",
]);

// No i / l / o / 0 / 1 so codes are easy to read and type.
const ALPHABET = "abcdefghjkmnpqrstuvwxyz23456789";

/**
 * Generates the personal code that prefixes all of a user's links,
 * e.g. "k7m2qx9a" → /k7m2qx9a/my-link
 * Always contains a digit so it can never be an ordinary word / route name.
 */
export function generateUserCode(length = 8): string {
  for (;;) {
    const bytes = randomBytes(length);
    let out = "";
    for (const b of bytes) out += ALPHABET[b % ALPHABET.length];

    if (/\d/.test(out) && !RESERVED.has(out)) return out;
  }
}
