"use client";

import { AlertCircle, RefreshCw } from "lucide-react";

export default function DashboardError({
  reset,
}: {
  error: Error;
  reset: () => void;
}) {
  return (
    <div className="mx-auto mt-16 max-w-md rounded-3xl border border-red-500/20 bg-red-500/[0.04] p-8 text-center">
      <AlertCircle className="mx-auto mb-4 h-9 w-9 text-red-400" />
      <h2 className="text-lg font-semibold">Something went wrong</h2>
      <p className="mt-2 text-sm text-zinc-400">
        We couldn’t load this page. Check your connection and try again.
      </p>
      <button
        type="button"
        onClick={reset}
        className="mt-6 inline-flex items-center gap-2 rounded-xl bg-white px-4 py-2.5 text-sm font-semibold text-zinc-900 transition hover:bg-zinc-200"
      >
        <RefreshCw className="h-4 w-4" />
        Try again
      </button>
    </div>
  );
}
