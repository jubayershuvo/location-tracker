import type { DeviceDetails } from "@/lib/device";

export type Outcome = "shared" | "skipped";
export type { DeviceDetails };

export interface SessionUser {
  id: string;
  name: string;
  email: string;
  avatar: string;
  uniqueCode: string;
}

export interface VisitDTO {
  id: string;
  linkId: string;
  code: string;
  outcome: Outcome;
  latitude: number | null;
  longitude: number | null;
  accuracy: number | null;
  altitude: number | null;
  place: string;
  city: string;
  region: string;
  country: string;
  countryCode: string;
  address: string;
  device: string;
  browser: string;
  os: string;
  language: string;
  timezone: string;
  referrer: string;
  deviceDetails?: DeviceDetails;
  createdAt: string;
}

export interface LinkDTO {
  id: string;
  code: string;
  url: string;
  isActive: boolean;
  createdAt: string;
  shortUrl: string;
  clicks: number;
  shared: number;
  lastVisitAt: string | null;
}
