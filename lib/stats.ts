import type { PipelineStage } from "mongoose";
import { connectDB } from "@/lib/mongodb";
import ShortLink from "@/models/ShortLink";
import Visit from "@/models/Visit";
import { toVisitDTO } from "@/lib/serialize";
import type { LinkDTO, VisitDTO } from "@/lib/types";

const SHARED_SUM = {
  $sum: { $cond: [{ $eq: ["$outcome", "skipped"] }, 0, 1] },
};

/** Builds an aggregation pipeline without fighting mongoose's strict stage types. */
const pipeline = (...stages: Record<string, unknown>[]) =>
  stages as unknown as PipelineStage[];

interface PerLinkStat {
  _id: unknown;
  clicks: number;
  shared: number;
  lastVisitAt: Date | null;
}

/** All of a user's links with click / location counts, in two queries. */
export async function getLinksWithStats(
  userId: string,
  userCode: string,
  origin: string
): Promise<LinkDTO[]> {
  await connectDB();

  const links = await ShortLink.find({ userId }).sort({ createdAt: -1 }).lean();
  if (links.length === 0) return [];

  const stats = await Visit.aggregate<PerLinkStat>(pipeline(
    { $match: { linkId: { $in: links.map((l) => l._id) } } },
    {
      $group: {
        _id: "$linkId",
        clicks: { $sum: 1 },
        shared: SHARED_SUM,
        lastVisitAt: { $max: "$createdAt" },
      },
    }
  ));

  const byLink = new Map(stats.map((s) => [String(s._id), s]));

  return links.map((link) => {
    const s = byLink.get(String(link._id));
    return {
      id: String(link._id),
      code: link.code,
      url: link.url,
      isActive: link.isActive,
      createdAt: new Date(link.createdAt).toISOString(),
      shortUrl: `${origin}/${userCode}/${link.code}`,
      clicks: s?.clicks ?? 0,
      shared: s?.shared ?? 0,
      lastVisitAt: s?.lastVisitAt ? new Date(s.lastVisitAt).toISOString() : null,
    };
  });
}

export interface Overview {
  totalLinks: number;
  activeLinks: number;
  clicks: number;
  shared: number;
  countries: number;
  daily: { date: string; clicks: number }[];
  topLinks: { code: string; clicks: number; shared: number }[];
  recent: (VisitDTO & { linkCode: string })[];
}

export async function getOverview(userId: string): Promise<Overview> {
  await connectDB();

  const links = await ShortLink.find({ userId })
    .select("code isActive")
    .lean();

  const ids = links.map((l) => l._id);
  const codeById = new Map(links.map((l) => [String(l._id), l.code]));

  // Last 14 days (UTC), including today.
  const since = new Date();
  since.setUTCHours(0, 0, 0, 0);
  since.setUTCDate(since.getUTCDate() - 13);

  const days: { date: string; clicks: number }[] = Array.from(
    { length: 14 },
    (_, i) => {
      const d = new Date(since);
      d.setUTCDate(since.getUTCDate() + i);
      return { date: d.toISOString().slice(0, 10), clicks: 0 };
    }
  );

  const base: Overview = {
    totalLinks: links.length,
    activeLinks: links.filter((l) => l.isActive).length,
    clicks: 0,
    shared: 0,
    countries: 0,
    daily: days,
    topLinks: [],
    recent: [],
  };

  if (ids.length === 0) return base;

  const [totals, daily, perLink, recent] = await Promise.all([
    Visit.aggregate<{ clicks: number; shared: number; countries: string[] }>(pipeline(
      { $match: { linkId: { $in: ids } } },
      {
        $group: {
          _id: null,
          clicks: { $sum: 1 },
          shared: SHARED_SUM,
          countries: { $addToSet: "$countryCode" },
        },
      }
    )),
    Visit.aggregate<{ _id: string; clicks: number }>(pipeline(
      { $match: { linkId: { $in: ids }, createdAt: { $gte: since } } },
      {
        $group: {
          _id: { $dateToString: { format: "%Y-%m-%d", date: "$createdAt" } },
          clicks: { $sum: 1 },
        },
      }
    )),
    Visit.aggregate<PerLinkStat>(pipeline(
      { $match: { linkId: { $in: ids } } },
      { $group: { _id: "$linkId", clicks: { $sum: 1 }, shared: SHARED_SUM } },
      { $sort: { clicks: -1 } },
      { $limit: 5 }
    )),
    Visit.find({ linkId: { $in: ids } })
      .sort({ createdAt: -1 })
      .limit(8)
      .lean(),
  ]);

  const total = totals[0];
  const dailyMap = new Map(daily.map((d) => [d._id, d.clicks]));

  return {
    ...base,
    clicks: total?.clicks ?? 0,
    shared: total?.shared ?? 0,
    countries: (total?.countries ?? []).filter(Boolean).length,
    daily: days.map((d) => ({ ...d, clicks: dailyMap.get(d.date) ?? 0 })),
    topLinks: perLink.map((s) => ({
      code: codeById.get(String(s._id)) ?? "?",
      clicks: s.clicks,
      shared: s.shared,
    })),
    recent: recent.map((v) => ({
      ...toVisitDTO(v),
      linkCode: codeById.get(String(v.linkId)) ?? "?",
    })),
  };
}
