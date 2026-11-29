"use client";

import { useMemo, useState } from "react";
import dynamic from "next/dynamic";
import Link from "next/link";
import {
  Clock,
  Copy,
  Download,
  ExternalLink,
  Globe,
  Languages,
  MapPin,
  MapPinOff,
  Monitor,
  Navigation,
  Search,
  Smartphone,
  Tablet,
  X,
} from "lucide-react";
import LocalTime from "@/components/ui/local-time";
import { useToast } from "@/components/ui/toast";
import { copyText, downloadCsv } from "@/lib/client";
import { flag, percent } from "@/lib/format";
import type { VisitDTO } from "@/lib/types";
import type { MapPoint } from "@/components/dashboard/visitor-map";

// Leaflet touches `window`, so it must only load in the browser.
const VisitorMap = dynamic(() => import("@/components/dashboard/visitor-map"), {
  ssr: false,
  loading: () => <div className="skeleton h-[320px] rounded-2xl sm:h-[400px]" />,
});

type Range = "all" | "24h" | "7d" | "30d";
type Outcome = "all" | "shared" | "skipped";

const RANGE_MS: Record<Exclude<Range, "all">, number> = {
  "24h": 86_400_000,
  "7d": 7 * 86_400_000,
  "30d": 30 * 86_400_000,
};

const PAGE = 40;

function DeviceIcon({ device, className }: { device: string; className?: string }) {
  if (device === "Mobile") return <Smartphone className={className} />;
  if (device === "Tablet") return <Tablet className={className} />;
  return <Monitor className={className} />;
}

function title(v: VisitDTO): string {
  if (v.outcome === "skipped") return "Location not shared";
  return (
    v.place ||
    `${(v.latitude ?? 0).toFixed(4)}, ${(v.longitude ?? 0).toFixed(4)}`
  );
}

function Pills<T extends string>({
  value,
  onChange,
  options,
  label,
}: {
  value: T;
  onChange: (v: T) => void;
  options: { value: T; label: string }[];
  label: string;
}) {
  return (
    <div
      role="group"
      aria-label={label}
      className="inline-flex rounded-xl border border-white/10 bg-white/[0.03] p-0.5"
    >
      {options.map((o) => (
        <button
          key={o.value}
          type="button"
          onClick={() => onChange(o.value)}
          aria-pressed={value === o.value}
          className={`rounded-[10px] px-3 py-1.5 text-xs font-medium transition ${
            value === o.value
              ? "bg-white/10 text-white"
              : "text-zinc-500 hover:text-zinc-200"
          }`}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}

function Bars({
  heading,
  rows,
}: {
  heading: string;
  rows: { label: string; count: number }[];
}) {
  const total = rows.reduce((s, r) => s + r.count, 0);

  return (
    <div>
      <h3 className="mb-3 text-xs font-medium uppercase tracking-wider text-zinc-500">
        {heading}
      </h3>
      {rows.length === 0 ? (
        <p className="text-xs text-zinc-600">No data yet</p>
      ) : (
        <ul className="space-y-2.5">
          {rows.map((r) => (
            <li key={r.label}>
              <div className="mb-1 flex items-center justify-between text-xs">
                <span className="truncate text-zinc-300">{r.label}</span>
                <span className="ml-2 shrink-0 text-zinc-500">
                  {r.count} · {percent(r.count, total)}%
                </span>
              </div>
              <div className="h-1.5 overflow-hidden rounded-full bg-white/5">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-indigo-500 to-violet-500"
                  style={{ width: `${percent(r.count, total)}%` }}
                />
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

function top(items: string[], n = 5) {
  const counts = new Map<string, number>();
  for (const item of items) {
    if (item) counts.set(item, (counts.get(item) ?? 0) + 1);
  }
  return [...counts.entries()]
    .sort((a, b) => b[1] - a[1])
    .slice(0, n)
    .map(([label, count]) => ({ label, count }));
}

function Field({
  label,
  children,
}: {
  label: string;
  children: React.ReactNode;
}) {
  return (
    <div className="min-w-0">
      <dt className="text-[11px] font-medium uppercase tracking-wider text-zinc-500">
        {label}
      </dt>
      <dd className="mt-1 break-words text-sm text-zinc-200">{children || "—"}</dd>
    </div>
  );
}

function VisitorDetail({
  visit,
  showLink,
  onClose,
}: {
  visit: VisitDTO;
  showLink: boolean;
  onClose: () => void;
}) {
  const toast = useToast();
  const shared = visit.outcome === "shared";
  const coords = shared
    ? `${visit.latitude!.toFixed(6)}, ${visit.longitude!.toFixed(6)}`
    : "";

  return (
    <section className="animate-pop rounded-2xl border border-amber-400/20 bg-amber-400/[0.04] p-5">
      <div className="mb-5 flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="flex items-center gap-2 text-base font-semibold">
            <span className="text-xl leading-none">{flag(visit.countryCode)}</span>
            <span className="break-words">{title(visit)}</span>
          </p>
          <p className="mt-1 text-xs text-zinc-500">
            <LocalTime iso={visit.createdAt} mode="full" />
          </p>
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label="Close details"
          className="rounded-lg p-1.5 text-zinc-500 transition hover:bg-white/10 hover:text-white"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      <dl className="grid grid-cols-2 gap-x-4 gap-y-4 sm:grid-cols-3">
        {shared && (
          <>
            <Field label="City">{visit.city}</Field>
            <Field label="Region">{visit.region}</Field>
            <Field label="Country">{visit.country}</Field>
            <Field label="Coordinates">
              <span className="font-mono text-xs">{coords}</span>
            </Field>
            <Field label="Accuracy">
              {visit.accuracy !== null ? `±${Math.round(visit.accuracy)} m` : ""}
            </Field>
            <Field label="Altitude">
              {visit.altitude !== null ? `${Math.round(visit.altitude)} m` : ""}
            </Field>
          </>
        )}
        <Field label="Device">{visit.device}</Field>
        <Field label="Browser">{visit.browser}</Field>
        <Field label="Operating system">{visit.os}</Field>
        <Field label="Language">{visit.language}</Field>
        {shared && <Field label="Timezone">{visit.timezone}</Field>}
        <Field label="Came from">{visit.referrer || "Direct / unknown"}</Field>
        {showLink && (
          <Field label="Link">
            <Link
              href={`/dashboard/links/${visit.code}`}
              className="text-indigo-300 hover:underline"
            >
              /{visit.code}
            </Link>
          </Field>
        )}
      </dl>

      {visit.deviceDetails && (
        <div className="mt-5 border-t border-white/10 pt-4">
          <h3 className="mb-3 text-xs font-medium uppercase tracking-wider text-zinc-500">
            Device details
          </h3>
          <dl className="grid grid-cols-2 gap-x-4 gap-y-4 sm:grid-cols-3">
            {(visit.deviceDetails.model || visit.deviceDetails.platform) && (
              <Field label="Model / platform">
                {[visit.deviceDetails.model, visit.deviceDetails.platform, visit.deviceDetails.platformVersion]
                  .filter(Boolean)
                  .join(" · ")}
              </Field>
            )}
            {visit.deviceDetails.browserVersion && (
              <Field label="Browser version">{visit.deviceDetails.browserVersion}</Field>
            )}
            {(visit.deviceDetails.architecture || visit.deviceDetails.bitness) && (
              <Field label="Architecture">
                {[visit.deviceDetails.architecture, visit.deviceDetails.bitness && `${visit.deviceDetails.bitness}-bit`]
                  .filter(Boolean)
                  .join(" · ")}
              </Field>
            )}
            {visit.deviceDetails.vendor && (
              <Field label="Vendor">{visit.deviceDetails.vendor}</Field>
            )}
            {(visit.deviceDetails.screenWidth && visit.deviceDetails.screenHeight) && (
              <Field label="Screen">
                {visit.deviceDetails.screenWidth}×{visit.deviceDetails.screenHeight}
                {visit.deviceDetails.pixelRatio ? ` @${visit.deviceDetails.pixelRatio}x` : ""}
              </Field>
            )}
            {visit.deviceDetails.orientation && (
              <Field label="Orientation">{visit.deviceDetails.orientation}</Field>
            )}
            {visit.deviceDetails.touchPoints !== undefined && (
              <Field label="Touch points">{visit.deviceDetails.touchPoints}</Field>
            )}
            {visit.deviceDetails.memoryGb !== undefined && (
              <Field label="Memory">{visit.deviceDetails.memoryGb} GB</Field>
            )}
            {visit.deviceDetails.cpuCores !== undefined && (
              <Field label="CPU cores">{visit.deviceDetails.cpuCores}</Field>
            )}
            {(visit.deviceDetails.effectiveType || visit.deviceDetails.connectionType) && (
              <Field label="Network">
                {[visit.deviceDetails.connectionType, visit.deviceDetails.effectiveType]
                  .filter(Boolean)
                  .join(" · ")}
                {visit.deviceDetails.downlinkMbps !== undefined
                  ? ` · ${visit.deviceDetails.downlinkMbps} Mbps`
                  : ""}
                {visit.deviceDetails.saveData ? " · data saver on" : ""}
              </Field>
            )}
            {visit.deviceDetails.batteryLevel !== undefined && (
              <Field label="Battery">
                {Math.round(visit.deviceDetails.batteryLevel)}%
                {visit.deviceDetails.batteryCharging ? " · charging" : ""}
              </Field>
            )}
            {visit.deviceDetails.languages && (
              <Field label="Languages">{visit.deviceDetails.languages}</Field>
            )}
          </dl>
        </div>
      )}

      {shared && visit.address && (
        <p className="mt-4 rounded-xl bg-black/20 px-3.5 py-2.5 text-xs leading-5 text-zinc-400">
          {visit.address}
        </p>
      )}

      {shared && (
        <div className="mt-4 flex flex-wrap gap-2">
          <a
            href={`https://www.google.com/maps?q=${visit.latitude},${visit.longitude}`}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-2 rounded-xl bg-white px-3.5 py-2 text-xs font-semibold text-zinc-900 transition hover:bg-zinc-200"
          >
            <ExternalLink className="h-3.5 w-3.5" />
            Open in Google Maps
          </a>
          <button
            type="button"
            onClick={async () => {
              if (await copyText(coords)) toast("Coordinates copied");
            }}
            className="inline-flex items-center gap-2 rounded-xl border border-white/10 px-3.5 py-2 text-xs font-medium text-zinc-300 transition hover:bg-white/5"
          >
            <Copy className="h-3.5 w-3.5" />
            Copy coordinates
          </button>
        </div>
      )}
    </section>
  );
}

export default function VisitsExplorer({
  visits,
  total,
  showLink = false,
  exportName = "visitors",
}: {
  visits: VisitDTO[];
  /** Total number of visits in the database (may exceed what was loaded). */
  total: number;
  showLink?: boolean;
  exportName?: string;
}) {
  const toast = useToast();
  const [now] = useState(() => Date.now());

  const [query, setQuery] = useState("");
  const [range, setRange] = useState<Range>("all");
  const [outcome, setOutcome] = useState<Outcome>("all");
  const [device, setDevice] = useState("all");
  const [country, setCountry] = useState("all");
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [shown, setShown] = useState(PAGE);

  const devices = useMemo(() => [...new Set(visits.map((v) => v.device).filter(Boolean))], [visits]);
  const countries = useMemo(
    () =>
      [
        ...new Map(
          visits
            .filter((v) => v.country)
            .map((v): [string, string] => [v.country, v.countryCode])
        ).entries(),
      ].sort((a, b) => a[0].localeCompare(b[0])),
    [visits]
  );

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    const since = range === "all" ? 0 : now - RANGE_MS[range];

    return visits.filter((v) => {
      if (outcome !== "all" && v.outcome !== outcome) return false;
      if (device !== "all" && v.device !== device) return false;
      if (country !== "all" && v.country !== country) return false;
      if (since && new Date(v.createdAt).getTime() < since) return false;

      if (q) {
        const haystack = [
          v.place, v.city, v.region, v.country, v.address,
          v.device, v.browser, v.os, v.code, v.referrer,
        ]
          .join(" ")
          .toLowerCase();
        if (!haystack.includes(q)) return false;
      }
      return true;
    });
  }, [visits, query, range, outcome, device, country, now]);

  const points = useMemo<MapPoint[]>(
    () =>
      filtered
        .filter((v) => v.outcome === "shared")
        .map((v) => ({
          id: v.id,
          latitude: v.latitude!,
          longitude: v.longitude!,
          accuracy: v.accuracy ?? 0,
          title: title(v),
        })),
    [filtered]
  );

  const selected = filtered.find((v) => v.id === selectedId) ?? null;
  const activeSelectedId = selected ? selected.id : null;

  const sharedCount = points.length;
  const countryRows = useMemo(
    () => top(filtered.filter((v) => v.outcome === "shared").map((v) => v.country)),
    [filtered]
  );
  const deviceRows = useMemo(() => top(filtered.map((v) => v.device)), [filtered]);

  const filtersActive =
    query !== "" || range !== "all" || outcome !== "all" || device !== "all" || country !== "all";

  function clearFilters() {
    setQuery("");
    setRange("all");
    setOutcome("all");
    setDevice("all");
    setCountry("all");
    setShown(PAGE);
  }

  function exportCsv() {
    downloadCsv(`${exportName}-${new Date().toISOString().slice(0, 10)}.csv`, [
      [
        "Time (UTC)", "Link", "Location shared", "Place", "City", "Region", "Country",
        "Latitude", "Longitude", "Accuracy (m)", "Altitude (m)", "Device", "Browser",
        "OS", "Language", "Timezone", "Referrer", "Model", "Platform", "Platform version",
        "Browser version", "Architecture", "Vendor", "Screen", "Pixel ratio", "Memory (GB)",
        "CPU cores", "Network type", "Connection speed", "Battery %", "Charging",
      ],
      ...filtered.map((v) => {
        const d = v.deviceDetails;
        return [
          v.createdAt, v.code, v.outcome === "shared" ? "yes" : "no", v.place, v.city,
          v.region, v.country, v.latitude, v.longitude,
          v.accuracy === null ? null : Math.round(v.accuracy), v.altitude === null ? null : Math.round(v.altitude),
          v.device, v.browser, v.os, v.language, v.timezone, v.referrer,
          d?.model ?? null, d?.platform ?? null, d?.platformVersion ?? null,
          d?.browserVersion ?? null, d?.architecture ?? null, d?.vendor ?? null,
          d?.screenWidth && d?.screenHeight ? `${d.screenWidth}x${d.screenHeight}` : null,
          d?.pixelRatio ?? null, d?.memoryGb ?? null, d?.cpuCores ?? null,
          d?.effectiveType ?? d?.connectionType ?? null, d?.downlinkMbps ?? null,
          d?.batteryLevel !== undefined ? Math.round(d.batteryLevel) : null,
          d?.batteryCharging === undefined ? null : d.batteryCharging ? "yes" : "no",
        ];
      }),
    ]);
    toast(`Exported ${filtered.length} visitors`);
  }

  if (visits.length === 0) {
    return (
      <div className="rounded-2xl border border-dashed border-white/10 bg-white/[0.02] px-6 py-16 text-center">
        <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-2xl bg-indigo-500/10">
          <MapPin className="h-6 w-6 text-indigo-400" />
        </div>
        <h3 className="font-medium text-zinc-200">No visitors yet</h3>
        <p className="mx-auto mt-2 max-w-sm text-sm leading-6 text-zinc-500">
          Share your link. Each person who opens it is asked whether they want to
          share their location — those who agree appear here on the map.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-5">
      {/* Filters */}
      <div className="space-y-3 rounded-2xl border border-white/[0.08] bg-white/[0.03] p-3 sm:p-4">
        <div className="flex flex-wrap items-center gap-2.5">
          <div className="relative min-w-[200px] flex-1">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-500" />
            <input
              type="search"
              value={query}
              onChange={(e) => { setQuery(e.target.value); setShown(PAGE); }}
              placeholder="Search city, country, device…"
              aria-label="Search visitors"
              className="w-full rounded-xl border border-white/10 bg-black/30 py-2.5 pl-9 pr-3 text-sm outline-none transition placeholder:text-zinc-600 focus:border-indigo-500/60"
            />
          </div>

          <Pills
            label="Time range"
            value={range}
            onChange={(v) => { setRange(v); setShown(PAGE); }}
            options={[
              { value: "all", label: "All time" },
              { value: "24h", label: "24h" },
              { value: "7d", label: "7 days" },
              { value: "30d", label: "30 days" },
            ]}
          />
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <Pills
            label="Location status"
            value={outcome}
            onChange={(v) => { setOutcome(v); setShown(PAGE); }}
            options={[
              { value: "all", label: "Everyone" },
              { value: "shared", label: "Shared location" },
              { value: "skipped", label: "Didn’t share" },
            ]}
          />

          <select
            value={device}
            onChange={(e) => { setDevice(e.target.value); setShown(PAGE); }}
            aria-label="Filter by device"
            className="rounded-xl border border-white/10 bg-[#141418] px-3 py-2 text-xs text-zinc-300 outline-none focus:border-indigo-500/60"
          >
            <option value="all">All devices</option>
            {devices.map((d) => <option key={d} value={d}>{d}</option>)}
          </select>

          <select
            value={country}
            onChange={(e) => { setCountry(e.target.value); setShown(PAGE); }}
            aria-label="Filter by country"
            className="rounded-xl border border-white/10 bg-[#141418] px-3 py-2 text-xs text-zinc-300 outline-none focus:border-indigo-500/60"
          >
            <option value="all">All countries</option>
            {countries.map(([name, code]) => (
              <option key={name} value={name}>{flag(code)} {name}</option>
            ))}
          </select>

          {filtersActive && (
            <button
              type="button"
              onClick={clearFilters}
              className="inline-flex items-center gap-1.5 rounded-xl px-2.5 py-2 text-xs text-zinc-400 transition hover:bg-white/5 hover:text-white"
            >
              <X className="h-3.5 w-3.5" />
              Clear
            </button>
          )}

          <button
            type="button"
            onClick={exportCsv}
            disabled={filtered.length === 0}
            className="ml-auto inline-flex items-center gap-2 rounded-xl border border-white/10 px-3 py-2 text-xs font-medium text-zinc-300 transition hover:bg-white/5 disabled:opacity-40"
          >
            <Download className="h-3.5 w-3.5" />
            Export CSV
          </button>
        </div>
      </div>

      {/* Map + insights */}
      <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_280px]">
        <div>
          {points.length > 0 ? (
            <VisitorMap
              points={points}
              selectedId={activeSelectedId}
              onSelect={setSelectedId}
            />
          ) : (
            <div className="flex h-[320px] flex-col items-center justify-center rounded-2xl border border-dashed border-white/10 bg-white/[0.02] text-center sm:h-[400px]">
              <MapPinOff className="mb-3 h-8 w-8 text-zinc-600" />
              <p className="text-sm text-zinc-400">No locations match these filters</p>
            </div>
          )}
        </div>

        <aside className="space-y-6 rounded-2xl border border-white/[0.08] bg-white/[0.03] p-5">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <p className="text-2xl font-semibold tracking-tight">{filtered.length}</p>
              <p className="text-xs text-zinc-500">
                {filtersActive ? "matching" : "visitors"}
              </p>
            </div>
            <div>
              <p className="text-2xl font-semibold tracking-tight">
                {percent(sharedCount, filtered.length)}%
              </p>
              <p className="text-xs text-zinc-500">shared location</p>
            </div>
          </div>
          <Bars heading="Top countries" rows={countryRows} />
          <Bars heading="Devices" rows={deviceRows} />
        </aside>
      </div>

      {selected && (
        <VisitorDetail
          visit={selected}
          showLink={showLink}
          onClose={() => setSelectedId(null)}
        />
      )}

      {/* List */}
      <section className="overflow-hidden rounded-2xl border border-white/[0.08] bg-white/[0.03]">
        <div className="flex items-center justify-between border-b border-white/[0.06] px-5 py-3.5">
          <h2 className="text-sm font-semibold">
            Visitor log{" "}
            <span className="font-normal text-zinc-500">
              ({filtered.length}
              {total > visits.length ? ` of latest ${visits.length} · ${total} total` : ""})
            </span>
          </h2>
        </div>

        {filtered.length === 0 ? (
          <p className="px-5 py-12 text-center text-sm text-zinc-500">
            Nobody matches these filters.
          </p>
        ) : (
          <ul className="divide-y divide-white/[0.05]">
            {filtered.slice(0, shown).map((v) => {
              const active = v.id === activeSelectedId;
              const isShared = v.outcome === "shared";
              return (
                <li key={v.id}>
                  <button
                    type="button"
                    onClick={() => setSelectedId(active ? null : v.id)}
                    aria-pressed={active}
                    className={`flex w-full items-center gap-3.5 px-5 py-3.5 text-left transition ${
                      active ? "bg-amber-400/[0.06]" : "hover:bg-white/[0.03]"
                    }`}
                  >
                    <span
                      className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${
                        isShared ? "bg-indigo-500/10 text-lg" : "bg-white/5"
                      }`}
                    >
                      {isShared ? (
                        flag(v.countryCode)
                      ) : (
                        <MapPinOff className="h-4 w-4 text-zinc-600" />
                      )}
                    </span>

                    <span className="min-w-0 flex-1">
                      <span
                        className={`block truncate text-sm font-medium ${
                          isShared ? "text-zinc-100" : "text-zinc-500"
                        }`}
                      >
                        {title(v)}
                      </span>
                      <span className="mt-0.5 flex flex-wrap items-center gap-x-3 gap-y-0.5 text-xs text-zinc-500">
                        <span className="inline-flex items-center gap-1.5">
                          <DeviceIcon device={v.device} className="h-3 w-3" />
                          {[v.browser, v.os].filter(Boolean).join(" · ") || v.device}
                        </span>
                        {isShared && v.accuracy !== null && (
                          <span className="inline-flex items-center gap-1">
                            <Navigation className="h-3 w-3" />±{Math.round(v.accuracy)} m
                          </span>
                        )}
                        {v.language && (
                          <span className="hidden items-center gap-1 sm:inline-flex">
                            <Languages className="h-3 w-3" />
                            {v.language}
                          </span>
                        )}
                        {showLink && (
                          <span className="inline-flex items-center gap-1 text-indigo-300/80">
                            <Globe className="h-3 w-3" />/{v.code}
                          </span>
                        )}
                      </span>
                    </span>

                    <span className="flex shrink-0 items-center gap-1.5 text-xs text-zinc-500">
                      <Clock className="hidden h-3 w-3 sm:block" />
                      <LocalTime iso={v.createdAt} />
                    </span>
                  </button>
                </li>
              );
            })}
          </ul>
        )}

        {filtered.length > shown && (
          <div className="border-t border-white/[0.06] p-3 text-center">
            <button
              type="button"
              onClick={() => setShown((n) => n + PAGE)}
              className="rounded-xl px-4 py-2 text-xs font-medium text-indigo-300 transition hover:bg-white/5"
            >
              Show {Math.min(PAGE, filtered.length - shown)} more
            </button>
          </div>
        )}
      </section>

      <p className="text-center text-[11px] text-zinc-600">
        Times are shown in your local timezone. Only visitors who chose to share
        their location appear on the map.
      </p>
    </div>
  );
}
