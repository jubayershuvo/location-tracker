import { NextRequest, NextResponse } from "next/server";
import mongoose from "mongoose";
import { connectDB } from "@/lib/mongodb";
import ShortLink from "@/models/ShortLink";
import User from "@/models/User";
import Visit from "@/models/Visit";
import { authenticateRequest } from "@/lib/auth";
import { isValidSlug } from "@/lib/codes";
import { getOriginFromRequest } from "@/lib/origin";
import { getLinksWithStats } from "@/lib/stats";

function isValidUrl(value: string): boolean {
  try {
    const url = new URL(value);
    return url.protocol === "https:" || url.protocol === "http:";
  } catch {
    return false;
  }
}

const unauthorized = () =>
  NextResponse.json({ success: false, message: "Unauthorized" }, { status: 401 });

const fail = (message: string, status: number) =>
  NextResponse.json({ success: false, message }, { status });

const isDuplicate = (error: unknown) =>
  typeof error === "object" &&
  error !== null &&
  "code" in error &&
  (error as { code?: number }).code === 11000;

/** Resolves the signed-in owner together with their personal code. */
async function getOwner(request: NextRequest) {
  const payload = authenticateRequest(request);
  if (!payload) return null;

  await connectDB();
  const user = await User.findById(payload.userId);
  if (!user || !user.uniqueCode) return null;

  return { id: user._id.toString(), uniqueCode: user.uniqueCode };
}

export async function GET(request: NextRequest) {
  try {
    const owner = await getOwner(request);
    if (!owner) return unauthorized();

    const links = await getLinksWithStats(
      owner.id,
      owner.uniqueCode,
      getOriginFromRequest(request)
    );

    return NextResponse.json({ success: true, links });
  } catch (error) {
    console.error("Get short links error:", error);
    return fail("Internal server error", 500);
  }
}

export async function POST(request: NextRequest) {
  try {
    const owner = await getOwner(request);
    if (!owner) return unauthorized();

    const body: unknown = await request.json();

    if (
      typeof body !== "object" ||
      body === null ||
      !("url" in body) ||
      !("code" in body) ||
      typeof body.url !== "string" ||
      typeof body.code !== "string"
    ) {
      return fail("Destination URL and link name are required", 400);
    }

    const url = body.url.trim();
    const code = body.code.trim().toLowerCase();

    if (!isValidUrl(url)) return fail("Enter a valid HTTP or HTTPS URL", 400);
    if (!isValidSlug(code)) {
      return fail(
        "Link names can use letters, numbers, dots, hyphens and underscores",
        400
      );
    }

    if (await ShortLink.exists({ userId: owner.id, code })) {
      return fail("You already have a link with this name", 409);
    }

    const link = await ShortLink.create({ code, url, userId: owner.id });
    const origin = getOriginFromRequest(request);

    return NextResponse.json(
      {
        success: true,
        message: "Short link created",
        link: {
          id: link._id.toString(),
          code: link.code,
          url: link.url,
          isActive: link.isActive,
          shortUrl: `${origin}/${owner.uniqueCode}/${link.code}`,
        },
      },
      { status: 201 }
    );
  } catch (error) {
    if (isDuplicate(error)) return fail("This link name is already taken", 409);
    console.error("Create short link error:", error);
    return fail("Internal server error", 500);
  }
}

/** Pause / resume a link or change its destination. */
export async function PATCH(request: NextRequest) {
  try {
    const owner = await getOwner(request);
    if (!owner) return unauthorized();

    const body: unknown = await request.json();
    if (typeof body !== "object" || body === null) {
      return fail("Invalid request", 400);
    }

    const { id, isActive, url } = body as Record<string, unknown>;

    if (typeof id !== "string" || !mongoose.isValidObjectId(id)) {
      return fail("Invalid link id", 400);
    }

    const update: { isActive?: boolean; url?: string } = {};

    if (typeof isActive === "boolean") update.isActive = isActive;

    if (url !== undefined) {
      if (typeof url !== "string" || !isValidUrl(url.trim())) {
        return fail("Enter a valid HTTP or HTTPS URL", 400);
      }
      update.url = url.trim();
    }

    if (Object.keys(update).length === 0) return fail("Nothing to update", 400);

    const link = await ShortLink.findOneAndUpdate(
      { _id: id, userId: owner.id },
      { $set: update },
      { new: true }
    );

    if (!link) return fail("Link not found", 404);

    return NextResponse.json({
      success: true,
      link: { id: link._id.toString(), url: link.url, isActive: link.isActive },
    });
  } catch (error) {
    console.error("Update short link error:", error);
    return fail("Internal server error", 500);
  }
}

export async function DELETE(request: NextRequest) {
  try {
    const owner = await getOwner(request);
    if (!owner) return unauthorized();

    const id = request.nextUrl.searchParams.get("id");

    if (!id || !mongoose.isValidObjectId(id)) {
      return fail("Invalid link id", 400);
    }

    const deleted = await ShortLink.findOneAndDelete({
      _id: id,
      userId: owner.id,
    });

    if (!deleted) return fail("Link not found", 404);

    await Visit.deleteMany({ linkId: deleted._id });

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Delete short link error:", error);
    return fail("Internal server error", 500);
  }
}
