"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Check,
  Copy,
  LayoutDashboard,
  Link2,
  LogOut,
  MapPin,
  Menu,
  Plus,
  X,
} from "lucide-react";
import Avatar from "@/components/ui/avatar";
import Logo from "@/components/ui/logo";
import { ToastProvider, useToast } from "@/components/ui/toast";
import CreateLinkDialog from "@/components/dashboard/create-link-dialog";
import {
  DashboardContext,
  useDashboard,
  type DashboardContextValue,
} from "@/components/dashboard/dashboard-context";
import { copyText } from "@/lib/client";
import type { SessionUser } from "@/lib/types";

const NAV = [
  { href: "/dashboard", label: "Overview", icon: LayoutDashboard, exact: true },
  { href: "/dashboard/links", label: "Links", icon: Link2, exact: false },
  { href: "/dashboard/visitors", label: "Visitors", icon: MapPin, exact: false },
];

function SidebarContent({ onNavigate }: { onNavigate?: () => void }) {
  const { user, origin, openCreate } = useDashboard();
  const pathname = usePathname();
  const toast = useToast();
  const [copied, setCopied] = useState(false);

  const host = origin.replace(/^https?:\/\//, "");
  const prefix = `${host}/${user.uniqueCode}/`;

  async function copyPrefix() {
    if (await copyText(`${origin}/${user.uniqueCode}/`)) {
      setCopied(true);
      toast("Link prefix copied");
      window.setTimeout(() => setCopied(false), 1800);
    }
  }

  async function signOut() {
    try {
      await fetch("/api/auth/signout", { method: "POST" });
    } finally {
      window.location.href = "/";
    }
  }

  return (
    <div className="flex h-full flex-col">
      <div className="px-5 pb-4 pt-5">
        <Logo href="/dashboard" />
      </div>

      <div className="px-3">
        <button
          type="button"
          onClick={() => {
            onNavigate?.();
            openCreate();
          }}
          className="flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-indigo-500 to-violet-600 px-4 py-2.5 text-sm font-semibold text-white shadow-lg shadow-indigo-600/20 transition hover:brightness-110 active:scale-[0.98]"
        >
          <Plus className="h-4 w-4" />
          New link
        </button>
      </div>

      <nav className="mt-5 flex-1 space-y-1 px-3" aria-label="Main">
        {NAV.map(({ href, label, icon: Icon, exact }) => {
          const active = exact ? pathname === href : pathname.startsWith(href);
          return (
            <Link
              key={href}
              href={href}
              onClick={onNavigate}
              aria-current={active ? "page" : undefined}
              className={`group flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition ${
                active
                  ? "bg-white/[0.07] text-white"
                  : "text-zinc-400 hover:bg-white/[0.04] hover:text-zinc-100"
              }`}
            >
              <Icon
                className={`h-4 w-4 transition ${
                  active ? "text-indigo-400" : "text-zinc-500 group-hover:text-zinc-300"
                }`}
              />
              {label}
            </Link>
          );
        })}
      </nav>

      <div className="space-y-3 p-3">
        <div className="rounded-2xl border border-white/[0.08] bg-white/[0.03] p-3.5">
          <p className="text-[11px] font-medium uppercase tracking-wider text-zinc-500">
            Your link prefix
          </p>
          <div className="mt-2 flex items-center gap-2">
            <code className="min-w-0 flex-1 truncate text-xs text-indigo-300">
              {prefix}
            </code>
            <button
              type="button"
              onClick={() => void copyPrefix()}
              aria-label="Copy link prefix"
              className="shrink-0 rounded-lg border border-white/10 p-1.5 text-zinc-400 transition hover:bg-white/10 hover:text-white"
            >
              {copied ? (
                <Check className="h-3.5 w-3.5 text-emerald-400" />
              ) : (
                <Copy className="h-3.5 w-3.5" />
              )}
            </button>
          </div>
          <p className="mt-2 text-[11px] leading-4 text-zinc-600">
            Every link you create lives under this personal code.
          </p>
        </div>

        <div className="flex items-center gap-3 rounded-2xl px-2 py-1.5">
          <Avatar name={user.name} src={user.avatar} size={36} />
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-medium">{user.name}</p>
            <p className="truncate text-xs text-zinc-500">{user.email}</p>
          </div>
          <button
            type="button"
            onClick={() => void signOut()}
            aria-label="Sign out"
            title="Sign out"
            className="rounded-lg p-2 text-zinc-500 transition hover:bg-red-500/10 hover:text-red-400"
          >
            <LogOut className="h-4 w-4" />
          </button>
        </div>
      </div>
    </div>
  );
}

function Frame({ children }: { children: React.ReactNode }) {
  const { openCreate } = useDashboard();
  const [drawer, setDrawer] = useState(false);

  return (
    <div className="min-h-screen bg-[#09090b]">
      {/* Desktop sidebar */}
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-[264px] border-r border-white/[0.06] bg-[#0c0c10] lg:block">
        <SidebarContent />
      </aside>

      {/* Mobile top bar */}
      <header className="sticky top-0 z-30 flex items-center justify-between border-b border-white/[0.06] bg-[#09090b]/85 px-4 py-3 backdrop-blur-md lg:hidden">
        <button
          type="button"
          onClick={() => setDrawer(true)}
          aria-label="Open menu"
          className="-ml-1 rounded-lg p-2 text-zinc-300 transition hover:bg-white/10"
        >
          <Menu className="h-5 w-5" />
        </button>
        <Logo href="/dashboard" />
        <button
          type="button"
          onClick={openCreate}
          aria-label="New link"
          className="rounded-lg bg-indigo-600 p-2 text-white transition hover:bg-indigo-500"
        >
          <Plus className="h-5 w-5" />
        </button>
      </header>

      {/* Mobile drawer */}
      {drawer && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <div
            className="animate-fade-in absolute inset-0 bg-black/70"
            onClick={() => setDrawer(false)}
          />
          <aside className="animate-pop absolute inset-y-0 left-0 w-[280px] max-w-[85vw] border-r border-white/10 bg-[#0c0c10]">
            <button
              type="button"
              onClick={() => setDrawer(false)}
              aria-label="Close menu"
              className="absolute right-3 top-4 rounded-lg p-2 text-zinc-500 hover:bg-white/10 hover:text-white"
            >
              <X className="h-4 w-4" />
            </button>
            <SidebarContent onNavigate={() => setDrawer(false)} />
          </aside>
        </div>
      )}

      <main className="lg:pl-[264px]">
        <div className="mx-auto max-w-6xl px-4 py-6 sm:px-6 lg:px-8 lg:py-10">
          {children}
        </div>
      </main>
    </div>
  );
}

export default function DashboardShell({
  user,
  origin,
  children,
}: {
  user: SessionUser;
  origin: string;
  children: React.ReactNode;
}) {
  const [createOpen, setCreateOpen] = useState(false);

  const value: DashboardContextValue = {
    user,
    origin,
    openCreate: () => setCreateOpen(true),
  };

  return (
    <ToastProvider>
      <DashboardContext.Provider value={value}>
        <Frame>{children}</Frame>
        <CreateLinkDialog open={createOpen} onClose={() => setCreateOpen(false)} />
      </DashboardContext.Provider>
    </ToastProvider>
  );
}
