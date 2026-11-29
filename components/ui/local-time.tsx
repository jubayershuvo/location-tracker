"use client";

import { formatDateTime, timeAgo } from "@/lib/format";

/**
 * Shows a timestamp in the viewer's own timezone.
 * suppressHydrationWarning: the server renders in its timezone / "now",
 * the browser then shows the viewer's local time.
 */
export default function LocalTime({
  iso,
  mode = "relative",
}: {
  iso: string;
  mode?: "relative" | "full";
}) {
  return (
    <time
      dateTime={iso}
      title={formatDateTime(iso)}
      suppressHydrationWarning
    >
      {mode === "relative" ? timeAgo(iso) : formatDateTime(iso)}
    </time>
  );
}
