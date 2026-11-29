import type { VisitDTO } from "@/lib/types";
import { sanitizeDeviceDetails } from "@/lib/device";

interface RawVisit {
  _id: unknown;
  linkId?: unknown;
  code?: string;
  outcome?: string;
  latitude?: number | null;
  longitude?: number | null;
  accuracy?: number | null;
  altitude?: number | null;
  place?: string;
  city?: string;
  region?: string;
  country?: string;
  countryCode?: string;
  address?: string;
  device?: string;
  browser?: string;
  os?: string;
  language?: string;
  timezone?: string;
  referrer?: string;
  deviceDetails?: unknown;
  createdAt?: Date | string;
}

const num = (v: unknown): number | null =>
  typeof v === "number" && Number.isFinite(v) ? v : null;

/** Turns a lean Visit document into plain JSON that can cross to the client. */
export function toVisitDTO(doc: unknown): VisitDTO {
  const v = doc as RawVisit;
  const latitude = num(v.latitude);
  const longitude = num(v.longitude);
  // Older records have no `outcome`; they always carried coordinates.
  const shared =
    v.outcome !== "skipped" && latitude !== null && longitude !== null;

  return {
    id: String(v._id),
    linkId: String(v.linkId ?? ""),
    code: v.code ?? "",
    outcome: shared ? "shared" : "skipped",
    latitude: shared ? latitude : null,
    longitude: shared ? longitude : null,
    accuracy: num(v.accuracy),
    altitude: num(v.altitude),
    place: v.place ?? "",
    city: v.city ?? "",
    region: v.region ?? "",
    country: v.country ?? "",
    countryCode: v.countryCode ?? "",
    address: v.address ?? "",
    device: v.device ?? "",
    browser: v.browser ?? "",
    os: v.os ?? "",
    language: v.language ?? "",
    timezone: v.timezone ?? "",
    referrer: v.referrer ?? "",
    deviceDetails: sanitizeDeviceDetails(v.deviceDetails),
    createdAt: new Date(v.createdAt ?? Date.now()).toISOString(),
  };
}
