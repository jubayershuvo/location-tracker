import { cache } from "react";
import { cookies } from "next/headers";
import { connectDB } from "@/lib/mongodb";
import { verifyTokenFromCookie } from "@/lib/auth";
import User from "@/models/User";
import type { SessionUser } from "@/lib/types";

/** Cheap check (no database): is there a valid session cookie? */
export async function getSession() {
  const store = await cookies();
  return verifyTokenFromCookie(store.get("token")?.value);
}

/** Full signed-in user, or null. Cached per request. */
export const getCurrentUser = cache(async (): Promise<SessionUser | null> => {
  const session = await getSession();
  if (!session) return null;

  await connectDB();
  const user = await User.findById(session.userId);

  if (!user || !user.uniqueCode) return null;

  return {
    id: user._id.toString(),
    name: user.name || user.email.split("@")[0],
    email: user.email,
    avatar: user.avatar ?? "",
    uniqueCode: user.uniqueCode,
  };
});
