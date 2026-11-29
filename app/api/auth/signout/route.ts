import { NextRequest, NextResponse } from "next/server";
import { authCookieOptions } from "@/lib/auth";
import { getOriginFromRequest } from "@/lib/origin";

export async function POST() {
  const response = NextResponse.json({ success: true });
  response.cookies.set({ ...authCookieOptions() });
  return response;
}

/**
 * Used when a session cookie is still valid but its account no longer exists:
 * clears the cookie and sends the person back to the sign-in page.
 */
export async function GET(request: NextRequest) {
  const response = NextResponse.redirect(
    `${getOriginFromRequest(request)}/signin`
  );
  response.cookies.set({ ...authCookieOptions() });
  return response;
}
