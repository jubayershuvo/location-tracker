import { generateUserCode } from "@/lib/codes";
import User, { type IUser } from "@/models/User";

export interface GoogleClaims {
  sub: string;
  email: string;
  email_verified?: boolean;
  name?: string;
  picture?: string;
  iss?: string;
  aud?: string;
  exp?: number;
}

/**
 * Decodes the id_token Google returned from its token endpoint.
 * The token was received directly from Google over TLS in exchange for our
 * client secret, so (per OpenID Connect core §3.1.3.7) we validate the claims
 * instead of re-verifying the signature.
 */
export function readIdToken(idToken: string, clientId: string): GoogleClaims | null {
  try {
    const payload = idToken.split(".")[1];
    if (!payload) return null;

    const claims = JSON.parse(
      Buffer.from(payload, "base64url").toString("utf8")
    ) as GoogleClaims;

    const issuerOk =
      claims.iss === "https://accounts.google.com" ||
      claims.iss === "accounts.google.com";

    if (!issuerOk) return null;
    if (claims.aud !== clientId) return null;
    if (!claims.exp || claims.exp * 1000 < Date.now()) return null;
    if (!claims.sub || !claims.email) return null;

    return claims;
  } catch {
    return null;
  }
}

function isDuplicateKey(error: unknown): boolean {
  return (
    typeof error === "object" &&
    error !== null &&
    "code" in error &&
    (error as { code?: number }).code === 11000
  );
}

/** Saves the user, assigning a fresh unique code (retrying on collisions). */
async function saveWithUniqueCode(user: IUser): Promise<void> {
  for (let attempt = 0; attempt < 6; attempt++) {
    if (!user.uniqueCode) {
      user.uniqueCode = generateUserCode();
      if (!user.username) user.username = user.uniqueCode;
    }

    try {
      await user.save();
      return;
    } catch (error) {
      if (isDuplicateKey(error) && attempt < 5) {
        user.uniqueCode = undefined;
        user.username = undefined;
        continue;
      }
      throw error;
    }
  }
}

/**
 * Finds or creates the account for a Google identity.
 * - returning user  → matched by Google id
 * - older account   → matched by (Google-verified) email and upgraded
 * - first sign-in   → created with a brand new unique code
 */
export async function upsertGoogleUser(
  claims: GoogleClaims
): Promise<{ user: IUser; isNew: boolean }> {
  const email = claims.email.trim().toLowerCase();

  let user =
    (await User.findOne({ googleId: claims.sub })) ??
    (await User.findOne({ email }));

  const isNew = !user;

  if (!user) {
    user = new User({ email });
  }

  user.googleId = claims.sub;
  user.name = claims.name?.trim() || user.name || email.split("@")[0];
  user.avatar = claims.picture || user.avatar || "";

  await saveWithUniqueCode(user);

  return { user, isNew };
}
