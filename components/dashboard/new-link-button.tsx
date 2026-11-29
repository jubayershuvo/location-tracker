"use client";

import { Plus } from "lucide-react";
import { useDashboard } from "@/components/dashboard/dashboard-context";

export default function NewLinkButton({
  label = "New link",
  variant = "primary",
}: {
  label?: string;
  variant?: "primary" | "ghost";
}) {
  const { openCreate } = useDashboard();

  const styles =
    variant === "primary"
      ? "bg-gradient-to-r from-indigo-500 to-violet-600 text-white shadow-lg shadow-indigo-600/20 hover:brightness-110"
      : "border border-white/10 text-zinc-200 hover:bg-white/5";

  return (
    <button
      type="button"
      onClick={openCreate}
      className={`inline-flex items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold transition active:scale-[0.98] ${styles}`}
    >
      <Plus className="h-4 w-4" />
      {label}
    </button>
  );
}
