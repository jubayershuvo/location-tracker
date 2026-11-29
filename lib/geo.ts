export function detectDevice(userAgent: string): string {
  if (/ipad|tablet/i.test(userAgent)) return "Tablet";
  if (/mobi|android|iphone/i.test(userAgent)) return "Mobile";
  return "Desktop";
}

export function detectBrowser(ua: string): string {
  if (/edg(e|a|ios)?\//i.test(ua)) return "Edge";
  if (/opr\/|opera/i.test(ua)) return "Opera";
  if (/samsungbrowser/i.test(ua)) return "Samsung Internet";
  if (/firefox|fxios/i.test(ua)) return "Firefox";
  if (/chrome|crios/i.test(ua)) return "Chrome";
  if (/safari/i.test(ua)) return "Safari";
  return "Other";
}

export function detectOS(ua: string): string {
  if (/windows/i.test(ua)) return "Windows";
  if (/android/i.test(ua)) return "Android";
  if (/iphone|ipad|ipod/i.test(ua)) return "iOS";
  if (/mac os x|macintosh/i.test(ua)) return "macOS";
  if (/cros/i.test(ua)) return "ChromeOS";
  if (/linux/i.test(ua)) return "Linux";
  return "Unknown";
}

export interface Place {
  place: string;
  city: string;
  region: string;
  country: string;
  countryCode: string;
  address: string;
}

/**
 * Best-effort reverse geocoding (OpenStreetMap Nominatim).
 * Returns null on any failure. Set REVERSE_GEOCODE=false to disable.
 */
export async function reverseGeocode(
  latitude: number,
  longitude: number
): Promise<Place | null> {
  if (process.env.REVERSE_GEOCODE === "false") return null;

  try {
    const url =
      "https://nominatim.openstreetmap.org/reverse?format=jsonv2&zoom=16&accept-language=en" +
      `&lat=${latitude}&lon=${longitude}`;

    const res = await fetch(url, {
      headers: { "User-Agent": "link-tracker/1.0" },
      signal: AbortSignal.timeout(4000),
    });

    if (!res.ok) return null;

    const data = (await res.json()) as {
      address?: Record<string, string>;
      display_name?: string;
    };

    const a = data.address ?? {};
    const city =
      a.city || a.town || a.village || a.municipality || a.suburb || a.county || "";
    const region = a.state || a.region || a.state_district || "";
    const country = a.country || "";
    const countryCode = (a.country_code || "").toUpperCase();
    const parts = [city, region, country].filter(Boolean);

    return {
      place: (parts.length ? parts.join(", ") : data.display_name ?? "").slice(0, 200),
      city: city.slice(0, 100),
      region: region.slice(0, 100),
      country: country.slice(0, 100),
      countryCode: countryCode.slice(0, 2),
      address: (data.display_name ?? "").slice(0, 400),
    };
  } catch {
    return null;
  }
}
