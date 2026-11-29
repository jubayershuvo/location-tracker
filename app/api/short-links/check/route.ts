import { NextRequest, NextResponse } from "next/server";
import { connectDB } from "@/lib/mongodb";
import ShortLink from "@/models/ShortLink";
import { authenticateRequest } from "@/lib/auth";
import { isValidSlug } from "@/lib/codes";

/** Live "is this link name free?" check used by the create-link form. */
export async function GET(request: NextRequest) {
  const payload = authenticateRequest(request);
  if (!payload) {
    return NextResponse.json({ valid: false, available: false }, { status: 401 });
  }

  const code = (request.nextUrl.searchParams.get("code") ?? "")
    .trim()
    .toLowerCase();

  if (!isValidSlug(code)) {
    return NextResponse.json({ valid: false, available: false });
  }

  await connectDB();
  const taken = await ShortLink.exists({ userId: payload.userId, code });

  return NextResponse.json({ valid: true, available: !taken });
}
