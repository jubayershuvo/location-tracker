// Collects whatever device/browser details are available without ever
// triggering an extra permission prompt. Every source is optional — most
// of these only exist on Chromium browsers on Android, so on iOS/Firefox
// this will come back nearly empty, and that's expected.

interface NetworkInformation {
  type?: string;
  effectiveType?: string;
  downlink?: number;
  rtt?: number;
  saveData?: boolean;
}

interface UADataValues {
  platform?: string;
  platformVersion?: string;
  architecture?: string;
  bitness?: string;
  model?: string;
  mobile?: boolean;
  fullVersionList?: { brand: string; version: string }[];
}

interface UAData {
  mobile?: boolean;
  platform?: string;
  getHighEntropyValues?(hints: string[]): Promise<UADataValues>;
}

interface BatteryManager {
  level: number;
  charging: boolean;
}

function safe<T>(fn: () => T): T | undefined {
  try {
    return fn();
  } catch {
    return undefined;
  }
}

async function readUserAgentData(): Promise<Partial<UADataValues>> {
  const uaData = (navigator as Navigator & { userAgentData?: UAData }).userAgentData;
  if (!uaData?.getHighEntropyValues) return {};

  try {
    const hints = await uaData.getHighEntropyValues([
      "platform",
      "platformVersion",
      "architecture",
      "bitness",
      "model",
      "fullVersionList",
    ]);
    return hints;
  } catch {
    return {};
  }
}

async function readBattery(): Promise<Partial<BatteryManager>> {
  const getBattery = (navigator as Navigator & { getBattery?: () => Promise<BatteryManager> })
    .getBattery;
  if (!getBattery) return {};

  try {
    const battery = await getBattery();
    return { level: battery.level, charging: battery.charging };
  } catch {
    return {};
  }
}

/** Gathers device details, capped at `budgetMs` so it never delays the redirect much. */
export async function gatherDeviceDetails(budgetMs = 900): Promise<Record<string, unknown>> {
  const timeout = new Promise<[Partial<UADataValues>, Partial<BatteryManager>]>((resolve) =>
    setTimeout(() => resolve([{}, {}]), budgetMs)
  );

  const [uaHints, battery] = await Promise.race([
    Promise.all([readUserAgentData(), readBattery()]),
    timeout,
  ]);

  const connection = (
    navigator as Navigator & { connection?: NetworkInformation }
  ).connection;

  const browserVersion = uaHints.fullVersionList?.find(
    (b) => !/not.a.brand/i.test(b.brand)
  )?.version;

  return {
    screenWidth: safe(() => screen.width),
    screenHeight: safe(() => screen.height),
    pixelRatio: safe(() => window.devicePixelRatio),
    orientation: safe(() => screen.orientation?.type),
    touchPoints: safe(() => navigator.maxTouchPoints),
    memoryGb: safe(() => (navigator as Navigator & { deviceMemory?: number }).deviceMemory),
    cpuCores: safe(() => navigator.hardwareConcurrency),
    connectionType: safe(() => connection?.type),
    effectiveType: safe(() => connection?.effectiveType),
    downlinkMbps: safe(() => connection?.downlink),
    rttMs: safe(() => connection?.rtt),
    saveData: safe(() => connection?.saveData),
    batteryLevel: typeof battery.level === "number" ? battery.level * 100 : undefined,
    batteryCharging: battery.charging,
    platform: uaHints.platform ?? safe(() => navigator.platform),
    platformVersion: uaHints.platformVersion,
    architecture: uaHints.architecture,
    bitness: uaHints.bitness,
    model: uaHints.model,
    mobile: uaHints.mobile,
    vendor: safe(() => navigator.vendor),
    browserVersion,
    languages: safe(() => navigator.languages?.join(", ")),
  };
}
