export interface DeviceDetails {
  screenWidth?: number;
  screenHeight?: number;
  pixelRatio?: number;
  orientation?: string;
  touchPoints?: number;
  memoryGb?: number;
  cpuCores?: number;
  connectionType?: string;
  effectiveType?: string;
  downlinkMbps?: number;
  rttMs?: number;
  saveData?: boolean;
  batteryLevel?: number;
  batteryCharging?: boolean;
  platform?: string;
  platformVersion?: string;
  architecture?: string;
  bitness?: string;
  model?: string;
  mobile?: boolean;
  vendor?: string;
  browserVersion?: string;
  languages?: string;
}

const num = (v: unknown, min: number, max: number): number | undefined => {
  if (typeof v !== "number" || !Number.isFinite(v)) return undefined;
  return Math.min(Math.max(v, min), max);
};

const str = (v: unknown, max: number): string | undefined => {
  if (typeof v !== "string") return undefined;
  const trimmed = v.trim().slice(0, max);
  return trimmed || undefined;
};

const bool = (v: unknown): boolean | undefined =>
  typeof v === "boolean" ? v : undefined;

/**
 * Whitelists and clamps whatever the visitor's browser reported.
 * Every field is best-effort and optional — most browsers only expose a
 * handful of these (Safari and Firefox in particular report very little).
 */
export function sanitizeDeviceDetails(raw: unknown): DeviceDetails | undefined {
  if (typeof raw !== "object" || raw === null) return undefined;
  const r = raw as Record<string, unknown>;

  const out: DeviceDetails = {
    screenWidth: num(r.screenWidth, 0, 20000),
    screenHeight: num(r.screenHeight, 0, 20000),
    pixelRatio: num(r.pixelRatio, 0, 10),
    orientation: str(r.orientation, 30),
    touchPoints: num(r.touchPoints, 0, 50),
    memoryGb: num(r.memoryGb, 0, 1024),
    cpuCores: num(r.cpuCores, 0, 256),
    connectionType: str(r.connectionType, 20),
    effectiveType: str(r.effectiveType, 20),
    downlinkMbps: num(r.downlinkMbps, 0, 10000),
    rttMs: num(r.rttMs, 0, 60000),
    saveData: bool(r.saveData),
    batteryLevel: num(r.batteryLevel, 0, 100),
    batteryCharging: bool(r.batteryCharging),
    platform: str(r.platform, 50),
    platformVersion: str(r.platformVersion, 30),
    architecture: str(r.architecture, 20),
    bitness: str(r.bitness, 10),
    model: str(r.model, 100),
    mobile: bool(r.mobile),
    vendor: str(r.vendor, 50),
    browserVersion: str(r.browserVersion, 30),
    languages: str(r.languages, 200),
  };

  const hasAnyValue = Object.values(out).some((v) => v !== undefined);
  return hasAnyValue ? out : undefined;
}
