import { NextRequest, NextResponse, after } from "next/server";
import type { Types } from "mongoose";
import { connectDB } from "@/lib/mongodb";
import ShortLink from "@/models/ShortLink";
import User from "@/models/User";
import Visit from "@/models/Visit";
import { CODE_REGEX, isValidUserCode } from "@/lib/codes";
import {
  detectBrowser,
  detectDevice,
  detectOS,
  reverseGeocode,
} from "@/lib/geo";
import { sanitizeDeviceDetails } from "@/lib/device";

// Tiny in-memory rate limit (per server instance): 30 requests / minute / IP.
// The IP is only held in memory for the limiter — it is never stored.
const hits = new Map<string, { count: number; reset: number }>();

function rateLimited(ip: string): boolean {
  const now = Date.now();
  const entry = hits.get(ip);

  if (!entry || entry.reset < now) {
    hits.set(ip, { count: 1, reset: now + 60_000 });
    return false;
  }

  entry.count += 1;
  return entry.count > 30;
}

const clip = (value: unknown, max: number): string =>
  typeof value === "string" ? value.trim().slice(0, max) : "";

const inRange = (value: unknown, min: number, max: number): value is number =>
  typeof value === "number" &&
  Number.isFinite(value) &&
  value >= min &&
  value <= max;

const bad = (message: string, status = 400) =>
  NextResponse.json({ success: false, message }, { status });

function hostnameOnly(referrer: string): string {
  try {
    return new URL(referrer).hostname.slice(0, 200);
  } catch {
    return "";
  }
}

export async function POST(request: NextRequest) {
  try {
    const ip =
      request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ?? "unknown";

    if (rateLimited(ip)) return bad("Too many requests", 429);

    const body: unknown = await request.json();
    if (typeof body !== "object" || body === null) return bad("Invalid body");

    const data = body as Record<string, unknown>;
    const userCode = clip(data.userCode, 16).toLowerCase();
    const code = clip(data.code, 80).toLowerCase();

    if (!isValidUserCode(userCode) || !code || !CODE_REGEX.test(code)) {
      return bad("Invalid link");
    }

    const outcome = data.outcome === "skipped" ? "skipped" : "shared";

    const latitude =
      outcome === "shared" && inRange(data.latitude, -90, 90) ? data.latitude : null;
    const longitude =
      outcome === "shared" && inRange(data.longitude, -180, 180) ? data.longitude : null;
    const accuracy =
      outcome === "shared" && inRange(data.accuracy, 0, 100000) ? data.accuracy : null;
    const altitude =
      outcome === "shared" && inRange(data.altitude, -1000, 100000) ? data.altitude : null;

    if (outcome === "shared" && (latitude === null || longitude === null)) {
      return bad("Invalid coordinates");
    }

    await connectDB();

    const owner = await User.findOne({ uniqueCode: userCode })
      .select("_id")
      .lean<{ _id: Types.ObjectId } | null>();
    if (!owner) return bad("Link not found", 404);

    const link = await ShortLink.findOne({
      userId: owner._id,
      code,
      isActive: true,
    })
      .select("_id code")
      .lean();
    if (!link) return bad("Link not found", 404);

    const userAgent = (request.headers.get("user-agent") ?? "").slice(0, 300);

    const visit = await Visit.create({
      linkId: link._id,
      code: link.code,
      outcome,
      // Location is only ever stored when the visitor chose to share it.
      latitude,
      longitude,
      accuracy,
      altitude,
      device: detectDevice(userAgent),
      browser: detectBrowser(userAgent),
      os: detectOS(userAgent),
      language: clip(data.language, 20),
      timezone: outcome === "shared" ? clip(data.timezone, 60) : "",
      referrer: hostnameOnly(clip(data.referrer, 300)),
      userAgent,
      deviceDetails: sanitizeDeviceDetails(data.deviceDetails),
    });

    // Resolve a readable place name without delaying the visitor's redirect.
    if (outcome === "shared" && latitude !== null && longitude !== null) {
      const lat = latitude;
      const lng = longitude;
      after(async () => {
        const place = await reverseGeocode(lat, lng);
        if (place) await Visit.updateOne({ _id: visit._id }, { $set: place });
      });
    }

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Visit API error:", error);
    return bad("Internal server error", 500);
  }
}
