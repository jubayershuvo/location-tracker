import { headers } from "next/headers";
import type { NextRequest } from "next/server";

function clean(url: string) {
  return url.replace(/\/+$/, "");
}

/** Public origin of the app for server components (e.g. https://tracker.app). */
export async function getOrigin(): Promise<string> {
  if (process.env.APP_URL) return clean(process.env.APP_URL);

  const h = await headers();
  const host = h.get("x-forwarded-host") ?? h.get("host") ?? "localhost:3000";
  const proto =
    h.get("x-forwarded-proto") ??
    (host.startsWith("localhost") || host.startsWith("127.") ? "http" : "https");

  return `${proto}://${host}`;
}

/** Public origin of the app for route handlers. */
export function getOriginFromRequest(request: NextRequest): string {
  if (process.env.APP_URL) return clean(process.env.APP_URL);

  const host =
    request.headers.get("x-forwarded-host") ??
    request.headers.get("host") ??
    request.nextUrl.host;
  const proto =
    request.headers.get("x-forwarded-proto") ??
    request.nextUrl.protocol.replace(":", "");

  return `${proto}://${host}`;
}
