import jwt from "jsonwebtoken";
import type { NextRequest } from "next/server";

const JWT_SECRET: string = process.env.JWT_SECRET!;

if (!JWT_SECRET) {
  throw new Error("Please define JWT_SECRET in .env.local");
}

export type TokenPayload = {
  userId: string;
  email: string;
};

export function signToken(payload: TokenPayload): string {
  return jwt.sign(payload, JWT_SECRET, { expiresIn: "7d" });
}

export function verifyToken(token: string): TokenPayload {
  return jwt.verify(token, JWT_SECRET) as unknown as TokenPayload;
}

export function verifyTokenFromCookie(
  token: string | undefined
): TokenPayload | null {
  if (!token) return null;

  try {
    return verifyToken(token);
  } catch {
    return null;
  }
}

/** Read the session token from a request and return the decoded payload. */
export function authenticateRequest(
  request: NextRequest
): TokenPayload | null {
  return verifyTokenFromCookie(request.cookies.get("token")?.value);
}

export function authCookieOptions(token?: string) {
  return {
    name: "token",
    value: token ?? "",
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax" as const,
    path: "/",
    maxAge: token ? 60 * 60 * 24 * 7 : 0,
  };
}
