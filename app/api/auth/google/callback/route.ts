import { NextRequest, NextResponse } from "next/server";
import { connectDB } from "@/lib/mongodb";
import { authCookieOptions, signToken } from "@/lib/auth";
import { getOriginFromRequest } from "@/lib/origin";
import { readIdToken, upsertGoogleUser } from "@/lib/google";

/** Step 2: Google sends the visitor back here with a one-time code. */
export async function GET(request: NextRequest) {
  const origin = getOriginFromRequest(request);

  const fail = (reason: string) => {
    const res = NextResponse.redirect(`${origin}/signin?error=${reason}`);
    res.cookies.delete({ name: "g_state", path: "/api/auth/google" });
    return res;
  };

  const clientId = process.env.GOOGLE_CLIENT_ID;
  const clientSecret = process.env.GOOGLE_CLIENT_SECRET;
  if (!clientId || !clientSecret) return fail("not_configured");

  const params = request.nextUrl.searchParams;
  if (params.get("error")) return fail("google_denied");

  const code = params.get("code");
  const state = params.get("state");
  const savedState = request.cookies.get("g_state")?.value;

  if (!code || !state || !savedState || state !== savedState) {
    return fail("invalid_state");
  }

  try {
    const tokenResponse = await fetch("https://oauth2.googleapis.com/token", {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({
        code,
        client_id: clientId,
        client_secret: clientSecret,
        redirect_uri: `${origin}/api/auth/google/callback`,
        grant_type: "authorization_code",
      }),
    });

    if (!tokenResponse.ok) return fail("google_failed");

    const tokens = (await tokenResponse.json()) as { id_token?: string };
    if (!tokens.id_token) return fail("google_failed");

    const claims = readIdToken(tokens.id_token, clientId);
    if (!claims) return fail("google_failed");
    if (!claims.email_verified) return fail("unverified_email");

    await connectDB();
    const { user, isNew } = await upsertGoogleUser(claims);

    const token = signToken({
      userId: user._id.toString(),
      email: user.email,
    });

    const response = NextResponse.redirect(
      `${origin}/dashboard${isNew ? "?welcome=1" : ""}`
    );

    response.cookies.set({ ...authCookieOptions(token) });
    response.cookies.delete({ name: "g_state", path: "/api/auth/google" });

    return response;
  } catch (error) {
    console.error("Google callback error:", error);
    return fail("server");
  }
}
