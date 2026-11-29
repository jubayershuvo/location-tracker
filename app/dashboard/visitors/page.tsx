import type { Metadata } from "next";
import { connectDB } from "@/lib/mongodb";
import { getCurrentUser } from "@/lib/session";
import { toVisitDTO } from "@/lib/serialize";
import ShortLink from "@/models/ShortLink";
import Visit from "@/models/Visit";
import { PageHeader } from "@/components/dashboard/ui";
import VisitsExplorer from "@/components/dashboard/visits-explorer";
import NewLinkButton from "@/components/dashboard/new-link-button";

export const metadata: Metadata = { title: "Visitors" };
export const dynamic = "force-dynamic";

export default async function VisitorsPage() {
  const user = (await getCurrentUser())!;
  await connectDB();

  const links = await ShortLink.find({ userId: user.id }).select("_id").lean();
  const ids = links.map((l) => l._id);

  let total = 0;
  let visits: unknown[] = [];

  if (ids.length > 0) {
    [total, visits] = await Promise.all([
      Visit.countDocuments({ linkId: { $in: ids } }),
      Visit.find({ linkId: { $in: ids } })
        .sort({ createdAt: -1 })
        .limit(1000)
        .lean(),
    ]);
  }

  return (
    <>
      <PageHeader
        title="Visitors"
        subtitle="Every visitor across all of your links, on one map."
        actions={ids.length === 0 ? <NewLinkButton /> : undefined}
      />
      <VisitsExplorer
        visits={visits.map(toVisitDTO)}
        total={total}
        showLink
        exportName="all-visitors"
      />
    </>
  );
}
