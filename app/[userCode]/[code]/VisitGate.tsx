"use client";

import { useEffect, useRef, useState } from "react";
import { gatherDeviceDetails } from "@/lib/client-device";

interface Props {
  userCode: string;
  code: string;
  destination: string;
}

type Status = "asking" | "saving" | "denied";

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

export default function VisitGate({ userCode, code, destination }: Props) {
  const [status, setStatus] = useState<Status>("asking");
  const started = useRef(false);

  useEffect(() => {
    if (started.current) return;
    started.current = true;

    function deny() {
      setStatus("denied");
      // Browsers only allow closing tabs that scripts opened, so this can be
      // ignored; the message below stays on screen in that case.
      window.close();
    }

    if (!navigator.geolocation) {
      deny();
      return;
    }

    // Start gathering device details immediately, alongside the location
    // request, instead of waiting until a position comes back.
    const deviceDetailsPromise = gatherDeviceDetails();

    navigator.geolocation.getCurrentPosition(
      async (position) => {
        setStatus("saving");

        try {
          const deviceDetails = await deviceDetailsPromise;

          await Promise.race([
            fetch("/api/visit", {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({
                userCode,
                code,
                outcome: "shared",
                latitude: position.coords.latitude,
                longitude: position.coords.longitude,
                accuracy: position.coords.accuracy,
                altitude: position.coords.altitude,
                language: navigator.language,
                timezone: Intl.DateTimeFormat().resolvedOptions().timeZone,
                referrer: document.referrer,
                deviceDetails,
              }),
              keepalive: true,
            }),
            sleep(2000),
          ]);
        } catch {
          /* saving failed — still continue */
        }

        window.location.replace(destination);
      },
      deny,
      // enableHighAccuracy:false lets phones use network/cell positioning
      // instead of waiting for a GPS fix — usually near-instant instead of
      // several seconds to a minute, at the cost of coarser coordinates
      // (tens to hundreds of metres instead of a few). maximumAge lets the
      // browser reuse a position it already has from the last 30s.
      { enableHighAccuracy: false, timeout: 8000, maximumAge: 30000 }
    );
  }, [userCode, code, destination]);

  return (
    <main className="fixed inset-0 flex flex-col items-center justify-center bg-white px-6 text-center text-zinc-900 dark:bg-black dark:text-zinc-100">
      {status === "denied" ? (
        <p className="max-w-xs text-sm text-zinc-500 dark:text-zinc-400">
          Location access is required to open this link. You can close this tab.
        </p>
      ) : (
        <>
          <span className="h-6 w-6 animate-spin rounded-full border-2 border-zinc-300 border-t-zinc-900 dark:border-zinc-700 dark:border-t-white" />
          <p className="mt-4 text-sm text-zinc-500 dark:text-zinc-400">
            {status === "asking"
              ? "Allow location access to continue"
              : "Opening link…"}
          </p>
        </>
      )}
    </main>
  );
}
