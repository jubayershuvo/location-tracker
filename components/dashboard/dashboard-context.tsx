"use client";

import { createContext, useContext } from "react";
import type { SessionUser } from "@/lib/types";

export interface DashboardContextValue {
  user: SessionUser;
  origin: string;
  openCreate: () => void;
}

export const DashboardContext = createContext<DashboardContextValue | null>(null);

export function useDashboard(): DashboardContextValue {
  const ctx = useContext(DashboardContext);
  if (!ctx) throw new Error("useDashboard must be used inside the dashboard");
  return ctx;
}
