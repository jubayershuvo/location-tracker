"use client";

import { useEffect, useRef } from "react";
import "leaflet/dist/leaflet.css";
import type * as Leaflet from "leaflet";

export interface MapPoint {
  id: string;
  latitude: number;
  longitude: number;
  accuracy: number;
  title: string;
}

interface Ctx {
  L: typeof Leaflet;
  map: Leaflet.Map;
  markers: Map<string, Leaflet.CircleMarker>;
  byId: Map<string, MapPoint>;
  accuracy: Leaflet.Circle | null;
}

const BASE = { radius: 7, color: "#312e81", weight: 2, fillColor: "#818cf8", fillOpacity: 0.85 };
const ACTIVE = { radius: 10, color: "#78350f", weight: 3, fillColor: "#fbbf24", fillOpacity: 1 };

function applySelection(ctx: Ctx, id: string | null, fly: boolean) {
  ctx.markers.forEach((marker, key) => marker.setStyle(key === id ? ACTIVE : BASE));

  ctx.accuracy?.remove();
  ctx.accuracy = null;

  if (!id) return;
  const point = ctx.byId.get(id);
  if (!point) return;

  ctx.markers.get(id)?.bringToFront();

  // Shows how precise the visitor's device said the position was.
  if (point.accuracy > 0) {
    ctx.accuracy = ctx.L.circle([point.latitude, point.longitude], {
      radius: point.accuracy,
      color: "#f59e0b",
      weight: 1,
      fillColor: "#f59e0b",
      fillOpacity: 0.1,
      interactive: false,
    }).addTo(ctx.map);
  }

  if (fly) {
    ctx.map.flyTo([point.latitude, point.longitude], Math.max(ctx.map.getZoom(), 12), {
      duration: 0.7,
    });
  }
}

export default function VisitorMap({
  points,
  selectedId,
  onSelect,
}: {
  points: MapPoint[];
  selectedId: string | null;
  onSelect: (id: string) => void;
}) {
  const container = useRef<HTMLDivElement>(null);
  const ctxRef = useRef<Ctx | null>(null);
  const selectedRef = useRef(selectedId);
  const onSelectRef = useRef(onSelect);

  useEffect(() => {
    selectedRef.current = selectedId;
    onSelectRef.current = onSelect;
  });

  // Rebuild the map whenever the set of points changes (e.g. a filter).
  useEffect(() => {
    let cancelled = false;

    async function init() {
      const L = (await import("leaflet")).default;
      if (cancelled || !container.current) return;

      const map = L.map(container.current, {
        scrollWheelZoom: false,
        worldCopyJump: true,
      }).setView([20, 0], 2);

      L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
        maxZoom: 19,
        attribution:
          '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>',
      }).addTo(map);

      const markers = new Map<string, Leaflet.CircleMarker>();
      const byId = new Map<string, MapPoint>();
      const bounds: [number, number][] = [];

      for (const p of points) {
        const marker = L.circleMarker([p.latitude, p.longitude], BASE)
          .bindTooltip(p.title, { direction: "top", offset: [0, -6] })
          .on("click", () => onSelectRef.current(p.id))
          .addTo(map);

        markers.set(p.id, marker);
        byId.set(p.id, p);
        bounds.push([p.latitude, p.longitude]);
      }

      if (bounds.length === 1) map.setView(bounds[0], 12);
      else if (bounds.length > 1) map.fitBounds(bounds, { padding: [40, 40], maxZoom: 14 });

      const ctx: Ctx = { L, map, markers, byId, accuracy: null };
      ctxRef.current = ctx;
      applySelection(ctx, selectedRef.current, false);
    }

    void init();

    return () => {
      cancelled = true;
      ctxRef.current?.map.remove();
      ctxRef.current = null;
    };
  }, [points]);

  // Highlight (and fly to) the selected visitor.
  useEffect(() => {
    if (ctxRef.current) applySelection(ctxRef.current, selectedId, true);
  }, [selectedId]);

  return (
    <div
      ref={container}
      className="h-[320px] w-full overflow-hidden rounded-2xl border border-white/10 sm:h-[400px]"
    />
  );
}
