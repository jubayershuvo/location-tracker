import type { Metadata } from "next";
import Link from "next/link";
import {
  ArrowRight,
  CheckCircle2,
  Globe,
  Link2,
  MapPin,
  MapPinOff,
  MousePointerClick,
} from "lucide-react";
import { getCurrentUser } from "@/lib/session";
import { getOverview } from "@/lib/stats";
import { flag, formatNumber, percent } from "@/lib/format";
import { Card, PageHeader, StatCard } from "@/components/dashboard/ui";
import NewLinkButton from "@/components/dashboard/new-link-button";
import LocalTime from "@/components/ui/local-time";

export const metadata: Metadata = { title: "Overview" };
export const dynamic = "force-dynamic";

export default async function OverviewPage({
  searchParams,
}: {
  searchParams: Promise<{ welcome?: string }>;
}) {
  const [{ welcome }, user] = await Promise.all([searchParams, getCurrentUser()]);
  const overview = await getOverview(user!.id);

  const firstName = user!.name.split(" ")[0];
  const maxDaily = Math.max(1, ...overview.daily.map((d) => d.clicks));
  const last14 = overview.daily.reduce((s, d) => s + d.clicks, 0);
  const isEmpty = overview.totalLinks === 0;

  return (
    <>
      <PageHeader
        title={welcome ? `Welcome, ${firstName} 👋` : `Hi, ${firstName}`}
        subtitle={
          welcome
            ? "Your account is ready. Here’s how to get started."
            : "Here’s how your links are performing."
        }
        actions={<NewLinkButton />}
      />

      {isEmpty ? (
        <Card className="overflow-hidden">
          <div className="grid gap-8 py-4 md:grid-cols-[1.1fr_1fr] md:items-center">
            <div>
              <h2 className="text-xl font-semibold tracking-tight">
                Create your first tracked link
              </h2>
              <p className="mt-2 max-w-md text-sm leading-6 text-zinc-400">
                Every link you make lives at{" "}
                <code className="rounded bg-white/5 px-1.5 py-0.5 text-indigo-300">
                  /{user!.uniqueCode}/your-name
                </code>
                . When someone opens it, they’re asked if they’d like to share
                their location — and you see it here.
              </p>
              <div className="mt-6">
                <NewLinkButton label="Create a link" />
              </div>
            </div>

            <ol className="space-y-3">
              {[
                "Paste a destination URL and pick a name",
                "Share the link anywhere",
                "Watch visitors appear on your map",
              ].map((step, i) => (
                <li
                  key={step}
                  className="flex items-center gap-3 rounded-xl border border-white/[0.06] bg-black/20 px-4 py-3 text-sm text-zinc-300"
                >
                  <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-indigo-500/15 text-xs font-semibold text-indigo-300">
                    {i + 1}
                  </span>
                  {step}
                </li>
              ))}
            </ol>
          </div>
        </Card>
      ) : (
        <div className="space-y-5">
          <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
            <StatCard
              icon={Link2}
              label="Links"
              value={formatNumber(overview.totalLinks)}
              hint={`${overview.activeLinks} active`}
            />
            <StatCard
              icon={MousePointerClick}
              label="Total clicks"
              value={formatNumber(overview.clicks)}
              hint={`${formatNumber(last14)} in the last 14 days`}
              accent="sky"
            />
            <StatCard
              icon={MapPin}
              label="Locations shared"
              value={formatNumber(overview.shared)}
              hint={
                overview.clicks > 0
                  ? `${percent(overview.shared, overview.clicks)}% of visitors`
                  : "No visitors yet"
              }
              accent="emerald"
            />
            <StatCard
              icon={Globe}
              label="Countries"
              value={formatNumber(overview.countries)}
              hint="Reached by your links"
              accent="amber"
            />
          </div>

          <div className="grid gap-5 lg:grid-cols-3">
            <Card title="Clicks · last 14 days" className="lg:col-span-2">
              <div className="mt-4 flex h-44 items-end gap-1.5 sm:gap-2">
                {overview.daily.map((d) => (
                  <div
                    key={d.date}
                    className="group relative flex h-full flex-1 flex-col justify-end"
                    title={`${d.date}: ${d.clicks} click${d.clicks === 1 ? "" : "s"}`}
                  >
                    <div
                      className={`w-full rounded-md transition-all ${
                        d.clicks > 0
                          ? "bg-gradient-to-t from-indigo-600 to-violet-400 group-hover:brightness-125"
                          : "bg-white/[0.06]"
                      }`}
                      style={{ height: `${d.clicks > 0 ? Math.max(6, (d.clicks / maxDaily) * 100) : 3}%` }}
                    />
                    <span className="pointer-events-none absolute -top-7 left-1/2 hidden -translate-x-1/2 rounded-md bg-zinc-800 px-2 py-1 text-[11px] font-medium text-white group-hover:block">
                      {d.clicks}
                    </span>
                  </div>
                ))}
              </div>
              <div className="mt-3 flex justify-between text-[11px] text-zinc-600">
                <span>{overview.daily[0].date.slice(5)}</span>
                <span>Today</span>
              </div>
            </Card>

            <Card
              title="Top links"
              action={
                <Link href="/dashboard/links" className="text-xs text-indigo-300 hover:underline">
                  All links
                </Link>
              }
            >
              {overview.topLinks.length === 0 || overview.clicks === 0 ? (
                <p className="py-8 text-center text-sm text-zinc-500">No clicks yet.</p>
              ) : (
                <ul className="mt-2 space-y-4">
                  {overview.topLinks.map((l) => (
                    <li key={l.code}>
                      <Link
                        href={`/dashboard/links/${l.code}`}
                        className="group block"
                      >
                        <div className="mb-1.5 flex items-center justify-between text-sm">
                          <span className="truncate font-medium text-zinc-200 group-hover:text-indigo-300">
                            /{l.code}
                          </span>
                          <span className="ml-2 shrink-0 text-xs text-zinc-500">
                            {l.clicks} clicks
                          </span>
                        </div>
                        <div className="h-1.5 overflow-hidden rounded-full bg-white/5">
                          <div
                            className="h-full rounded-full bg-gradient-to-r from-indigo-500 to-violet-500"
                            style={{ width: `${percent(l.clicks, overview.topLinks[0].clicks)}%` }}
                          />
                        </div>
                      </Link>
                    </li>
                  ))}
                </ul>
              )}
            </Card>
          </div>

          <Card
            title="Recent visitors"
            action={
              <Link
                href="/dashboard/visitors"
                className="inline-flex items-center gap-1 text-xs text-indigo-300 hover:underline"
              >
                View all <ArrowRight className="h-3 w-3" />
              </Link>
            }
          >
            {overview.recent.length === 0 ? (
              <div className="py-10 text-center">
                <CheckCircle2 className="mx-auto mb-3 h-8 w-8 text-zinc-700" />
                <p className="text-sm text-zinc-400">Waiting for your first visitor</p>
                <p className="mt-1 text-xs text-zinc-600">
                  Share a link — it takes a moment for the first click to show up.
                </p>
              </div>
            ) : (
              <ul className="-mx-2 mt-2 divide-y divide-white/[0.05]">
                {overview.recent.map((v) => (
                  <li key={v.id}>
                    <Link
                      href={`/dashboard/links/${v.linkCode}`}
                      className="flex items-center gap-3.5 rounded-xl px-2 py-3 transition hover:bg-white/[0.03]"
                    >
                      <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-white/5 text-lg">
                        {v.outcome === "shared" ? (
                          flag(v.countryCode)
                        ) : (
                          <MapPinOff className="h-4 w-4 text-zinc-600" />
                        )}
                      </span>
                      <span className="min-w-0 flex-1">
                        <span
                          className={`block truncate text-sm font-medium ${
                            v.outcome === "shared" ? "text-zinc-100" : "text-zinc-500"
                          }`}
                        >
                          {v.outcome === "shared"
                            ? v.place || `${v.latitude?.toFixed(3)}, ${v.longitude?.toFixed(3)}`
                            : "Didn’t share location"}
                        </span>
                        <span className="text-xs text-zinc-500">
                          /{v.linkCode} · {[v.browser, v.device].filter(Boolean).join(" · ")}
                        </span>
                      </span>
                      <span className="shrink-0 text-xs text-zinc-500">
                        <LocalTime iso={v.createdAt} />
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </Card>
        </div>
      )}
    </>
  );
}
