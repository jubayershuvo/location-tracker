import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import {
  ArrowLeft,
  ArrowUpRight,
  Clock,
  MapPin,
  MousePointerClick,
  Percent,
} from "lucide-react";
import { connectDB } from "@/lib/mongodb";
import { getCurrentUser } from "@/lib/session";
import { getOrigin } from "@/lib/origin";
import { CODE_REGEX } from "@/lib/codes";
import { percent } from "@/lib/format";
import { toVisitDTO } from "@/lib/serialize";
import ShortLink from "@/models/ShortLink";
import Visit from "@/models/Visit";
import { PageHeader, StatCard } from "@/components/dashboard/ui";
import LinkActions from "@/components/dashboard/link-actions";
import VisitsExplorer from "@/components/dashboard/visits-explorer";
import LocalTime from "@/components/ui/local-time";

export const dynamic = "force-dynamic";

interface Props {
  params: Promise<{ code: string }>;
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { code } = await params;
  return { title: `/${code}` };
}

export default async function LinkDetailPage({ params }: Props) {
  const { code } = await params;
  if (code.length > 80 || !CODE_REGEX.test(code)) notFound();

  const user = (await getCurrentUser())!;
  await connectDB();

  // Only the owner can ever see a link's visitors.
  const link = await ShortLink.findOne({
    userId: user.id,
    code: code.toLowerCase(),
  }).lean();

  if (!link) notFound();

  const [total, shared, visits] = await Promise.all([
    Visit.countDocuments({ linkId: link._id }),
    Visit.countDocuments({ linkId: link._id, outcome: { $ne: "skipped" } }),
    Visit.find({ linkId: link._id }).sort({ createdAt: -1 }).limit(1000).lean(),
  ]);

  const origin = await getOrigin();
  const shortUrl = `${origin}/${user.uniqueCode}/${link.code}`;
  const lastVisit = visits[0]?.createdAt
    ? new Date(visits[0].createdAt).toISOString()
    : null;

  return (
    <>
      <Link
        href="/dashboard/links"
        className="mb-5 inline-flex items-center gap-2 text-sm text-zinc-500 transition hover:text-white"
      >
        <ArrowLeft className="h-4 w-4" />
        All links
      </Link>

      <PageHeader
        title={
          <span className="flex flex-wrap items-center gap-3">
            <span>/{link.code}</span>
            <span
              className={`rounded-full px-2.5 py-0.5 text-xs font-medium ${
                link.isActive
                  ? "bg-emerald-500/10 text-emerald-400"
                  : "bg-zinc-800 text-zinc-400"
              }`}
            >
              {link.isActive ? "Active" : "Paused"}
            </span>
          </span>
        }
        subtitle={
          <span className="flex flex-col gap-1">
            <span className="break-all text-indigo-300/90">{shortUrl}</span>
            <span className="flex items-center gap-1.5 break-all">
              <ArrowUpRight className="h-3.5 w-3.5 shrink-0" />
              {link.url}
            </span>
          </span>
        }
      />

      <div className="mb-6">
        <LinkActions
          id={String(link._id)}
          code={link.code}
          shortUrl={shortUrl}
          isActive={link.isActive}
          clicks={total}
        />
      </div>

      <div className="mb-6 grid grid-cols-2 gap-4 lg:grid-cols-3">
        <StatCard icon={MousePointerClick} label="Clicks" value={total} accent="sky" />
        <StatCard
          icon={MapPin}
          label="Locations shared"
          value={shared}
          accent="emerald"
        />
        <div className="col-span-2 lg:col-span-1">
          <StatCard
            icon={lastVisit ? Clock : Percent}
            label={lastVisit ? "Last visit" : "Share rate"}
            value={
              lastVisit ? (
                <span className="text-xl">
                  <LocalTime iso={lastVisit} />
                </span>
              ) : (
                `${percent(shared, total)}%`
              )
            }
            hint={total > 0 ? `${percent(shared, total)}% shared their location` : undefined}
            accent="amber"
          />
        </div>
      </div>

      <VisitsExplorer
        visits={visits.map(toVisitDTO)}
        total={total}
        exportName={`visitors-${link.code}`}
      />
    </>
  );
}
