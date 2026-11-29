"use client";

import { useMemo, useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowUpRight,
  Check,
  Copy,
  ExternalLink,
  Globe,
  Link2,
  Loader2,
  MapPin,
  Pencil,
  Search,
  Trash2,
  Users,
} from "lucide-react";
import { ConfirmDialog, Modal } from "@/components/ui/modal";
import LocalTime from "@/components/ui/local-time";
import { useToast } from "@/components/ui/toast";
import { Switch } from "@/components/ui/switch";
import NewLinkButton from "@/components/dashboard/new-link-button";
import { copyText } from "@/lib/client";
import { hostOf, percent } from "@/lib/format";
import type { LinkDTO } from "@/lib/types";

type Filter = "all" | "active" | "paused";
type Sort = "newest" | "clicks" | "recent";

export default function LinksManager({ links }: { links: LinkDTO[] }) {
  const router = useRouter();
  const toast = useToast();
  const [, startTransition] = useTransition();

  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState<Filter>("all");
  const [sort, setSort] = useState<Sort>("newest");

  // Optimistic view of changes until the server data refreshes.
  const [overrides, setOverrides] = useState<Record<string, Partial<LinkDTO>>>({});
  const [removed, setRemoved] = useState<Set<string>>(new Set());
  const [busyId, setBusyId] = useState<string | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const [toDelete, setToDelete] = useState<LinkDTO | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [toEdit, setToEdit] = useState<LinkDTO | null>(null);
  const [editUrl, setEditUrl] = useState("");
  const [saving, setSaving] = useState(false);

  const items = useMemo(
    () =>
      links
        .filter((l) => !removed.has(l.id))
        .map((l) => ({ ...l, ...overrides[l.id] })),
    [links, overrides, removed]
  );

  const counts = {
    all: items.length,
    active: items.filter((l) => l.isActive).length,
    paused: items.filter((l) => !l.isActive).length,
  };

  const visible = useMemo(() => {
    const q = query.trim().toLowerCase();

    return items
      .filter((l) => {
        if (filter === "active" && !l.isActive) return false;
        if (filter === "paused" && l.isActive) return false;
        if (q && !`${l.code} ${l.url}`.toLowerCase().includes(q)) return false;
        return true;
      })
      .sort((a, b) => {
        if (sort === "clicks") return b.clicks - a.clicks;
        if (sort === "recent") {
          return (b.lastVisitAt ?? "").localeCompare(a.lastVisitAt ?? "");
        }
        return b.createdAt.localeCompare(a.createdAt);
      });
  }, [items, query, filter, sort]);

  function refresh() {
    startTransition(() => router.refresh());
  }

  async function handleCopy(link: LinkDTO) {
    if (await copyText(link.shortUrl)) {
      setCopiedId(link.id);
      toast("Link copied");
      window.setTimeout(() => setCopiedId((c) => (c === link.id ? null : c)), 1800);
    } else {
      toast("Couldn’t copy the link", "error");
    }
  }

  async function toggleActive(link: LinkDTO, next: boolean) {
    setBusyId(link.id);
    setOverrides((o) => ({ ...o, [link.id]: { ...o[link.id], isActive: next } }));

    try {
      const res = await fetch("/api/short-links", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: link.id, isActive: next }),
      });
      if (!res.ok) throw new Error();
      toast(next ? "Link resumed" : "Link paused — visitors will see a 404");
      refresh();
    } catch {
      setOverrides((o) => ({ ...o, [link.id]: { ...o[link.id], isActive: !next } }));
      toast("Couldn’t update the link", "error");
    } finally {
      setBusyId(null);
    }
  }

  async function confirmDelete() {
    if (!toDelete) return;
    setDeleting(true);

    try {
      const res = await fetch(`/api/short-links?id=${toDelete.id}`, { method: "DELETE" });
      if (!res.ok) throw new Error();

      const id = toDelete.id;
      setRemoved((r) => new Set(r).add(id));
      setToDelete(null);
      toast("Link and its visitor data deleted");
      refresh();
    } catch {
      toast("Couldn’t delete the link", "error");
    } finally {
      setDeleting(false);
    }
  }

  async function saveEdit() {
    if (!toEdit) return;
    setSaving(true);

    const trimmed = editUrl.trim();
    const next = /^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`;

    try {
      const res = await fetch("/api/short-links", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: toEdit.id, url: next }),
      });
      const data = (await res.json()) as { message?: string };
      if (!res.ok) throw new Error(data.message || "Couldn’t save");

      const id = toEdit.id;
      setOverrides((o) => ({ ...o, [id]: { ...o[id], url: next } }));
      setToEdit(null);
      toast("Destination updated");
      refresh();
    } catch (err) {
      toast(err instanceof Error ? err.message : "Couldn’t save", "error");
    } finally {
      setSaving(false);
    }
  }

  if (links.length === 0) {
    return (
      <div className="rounded-3xl border border-dashed border-white/10 bg-white/[0.02] px-6 py-20 text-center">
        <div className="mx-auto mb-5 flex h-14 w-14 items-center justify-center rounded-2xl bg-indigo-500/10">
          <Link2 className="h-7 w-7 text-indigo-400" />
        </div>
        <h3 className="text-lg font-semibold">Create your first link</h3>
        <p className="mx-auto mt-2 max-w-sm text-sm leading-6 text-zinc-500">
          Paste any URL, pick a name, and share it. You’ll see where the people
          who open it are — if they choose to share.
        </p>
        <div className="mt-6 flex justify-center">
          <NewLinkButton label="Create a link" />
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center gap-2.5">
        <div className="relative min-w-[220px] flex-1">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-500" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search links…"
            aria-label="Search links"
            className="w-full rounded-xl border border-white/10 bg-white/[0.03] py-2.5 pl-9 pr-3 text-sm outline-none transition placeholder:text-zinc-600 focus:border-indigo-500/60"
          />
        </div>

        <div role="group" aria-label="Filter" className="inline-flex rounded-xl border border-white/10 bg-white/[0.03] p-0.5">
          {(["all", "active", "paused"] as Filter[]).map((f) => (
            <button
              key={f}
              type="button"
              onClick={() => setFilter(f)}
              aria-pressed={filter === f}
              className={`rounded-[10px] px-3 py-1.5 text-xs font-medium capitalize transition ${
                filter === f ? "bg-white/10 text-white" : "text-zinc-500 hover:text-zinc-200"
              }`}
            >
              {f} <span className="text-zinc-600">{counts[f]}</span>
            </button>
          ))}
        </div>

        <select
          value={sort}
          onChange={(e) => setSort(e.target.value as Sort)}
          aria-label="Sort links"
          className="rounded-xl border border-white/10 bg-[#141418] px-3 py-2.5 text-xs text-zinc-300 outline-none focus:border-indigo-500/60"
        >
          <option value="newest">Newest first</option>
          <option value="clicks">Most clicks</option>
          <option value="recent">Latest visitor</option>
        </select>
      </div>

      {visible.length === 0 ? (
        <p className="rounded-2xl border border-white/[0.08] bg-white/[0.02] px-6 py-14 text-center text-sm text-zinc-500">
          No links match your search.
        </p>
      ) : (
        <ul className="space-y-3">
          {visible.map((link) => (
            <li
              key={link.id}
              className={`animate-fade-up rounded-2xl border bg-white/[0.03] p-4 transition hover:bg-white/[0.045] sm:p-5 ${
                link.isActive ? "border-white/[0.08]" : "border-white/[0.05] opacity-70"
              }`}
            >
              <div className="flex flex-col gap-4 lg:flex-row lg:items-center">
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2.5">
                    <span
                      className={`h-2 w-2 shrink-0 rounded-full ${
                        link.isActive ? "bg-emerald-400" : "bg-zinc-600"
                      }`}
                      title={link.isActive ? "Active" : "Paused"}
                    />
                    <Link
                      href={`/dashboard/links/${link.code}`}
                      className="truncate text-[15px] font-semibold text-zinc-100 transition hover:text-indigo-300"
                    >
                      /{link.code}
                    </Link>
                    {!link.isActive && (
                      <span className="rounded-md bg-zinc-800 px-1.5 py-0.5 text-[10px] font-medium uppercase tracking-wide text-zinc-400">
                        Paused
                      </span>
                    )}
                  </div>

                  <p className="mt-1.5 truncate text-xs text-indigo-300/80">{link.shortUrl}</p>
                  <p
                    className="mt-1 flex items-center gap-1.5 truncate text-xs text-zinc-500"
                    title={link.url}
                  >
                    <ArrowUpRight className="h-3 w-3 shrink-0" />
                    <Globe className="h-3 w-3 shrink-0" />
                    {hostOf(link.url)}
                  </p>
                </div>

                <div className="flex items-center gap-6 text-xs">
                  <div>
                    <p className="flex items-center gap-1.5 text-zinc-500">
                      <Users className="h-3 w-3" /> Clicks
                    </p>
                    <p className="mt-0.5 text-lg font-semibold tabular-nums">{link.clicks}</p>
                  </div>
                  <div>
                    <p className="flex items-center gap-1.5 text-zinc-500">
                      <MapPin className="h-3 w-3" /> Located
                    </p>
                    <p className="mt-0.5 text-lg font-semibold tabular-nums">
                      {link.shared}
                      <span className="ml-1 text-xs font-normal text-zinc-500">
                        {link.clicks > 0 ? `${percent(link.shared, link.clicks)}%` : ""}
                      </span>
                    </p>
                  </div>
                  <div className="hidden sm:block">
                    <p className="text-zinc-500">Last visit</p>
                    <p className="mt-1 text-sm text-zinc-300">
                      {link.lastVisitAt ? <LocalTime iso={link.lastVisitAt} /> : "—"}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-1.5 border-t border-white/[0.06] pt-3 lg:border-0 lg:pt-0">
                  <button
                    type="button"
                    onClick={() => void handleCopy(link)}
                    className="inline-flex items-center gap-2 rounded-xl border border-white/10 px-3 py-2 text-xs font-medium text-zinc-200 transition hover:border-indigo-500/40 hover:bg-indigo-500/10 hover:text-indigo-200"
                  >
                    {copiedId === link.id ? (
                      <Check className="h-3.5 w-3.5 text-emerald-400" />
                    ) : (
                      <Copy className="h-3.5 w-3.5" />
                    )}
                    {copiedId === link.id ? "Copied" : "Copy"}
                  </button>

                  <Link
                    href={`/dashboard/links/${link.code}`}
                    className="inline-flex items-center gap-2 rounded-xl border border-white/10 px-3 py-2 text-xs font-medium text-zinc-200 transition hover:bg-white/5"
                  >
                    <MapPin className="h-3.5 w-3.5" />
                    Visitors
                  </Link>

                  <a
                    href={link.shortUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label="Open link in a new tab"
                    title="Open link"
                    className="rounded-xl p-2 text-zinc-500 transition hover:bg-white/10 hover:text-white"
                  >
                    <ExternalLink className="h-4 w-4" />
                  </a>
                  <button
                    type="button"
                    onClick={() => { setToEdit(link); setEditUrl(link.url); }}
                    aria-label="Edit destination"
                    title="Edit destination"
                    className="rounded-xl p-2 text-zinc-500 transition hover:bg-white/10 hover:text-white"
                  >
                    <Pencil className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setToDelete(link)}
                    aria-label="Delete link"
                    title="Delete link"
                    className="rounded-xl p-2 text-zinc-500 transition hover:bg-red-500/10 hover:text-red-400"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>

                  <div className="ml-1 flex items-center">
                    {busyId === link.id ? (
                      <Loader2 className="h-5 w-5 animate-spin text-zinc-500" />
                    ) : (
                      <Switch
                        checked={link.isActive}
                        onChange={(next) => void toggleActive(link, next)}
                        label={link.isActive ? "Pause link" : "Resume link"}
                      />
                    )}
                  </div>
                </div>
              </div>
            </li>
          ))}
        </ul>
      )}

      <ConfirmDialog
        open={!!toDelete}
        title="Delete this link?"
        description={`/${toDelete?.code ?? ""} will stop working and all of its ${toDelete?.clicks ?? 0} recorded visits will be permanently deleted. This can’t be undone.`}
        confirmLabel="Delete link"
        loading={deleting}
        onConfirm={() => void confirmDelete()}
        onCancel={() => !deleting && setToDelete(null)}
      />

      <Modal
        open={!!toEdit}
        onClose={() => !saving && setToEdit(null)}
        title="Edit destination"
        description={toEdit ? `Where /${toEdit.code} sends people.` : undefined}
      >
        <form
          onSubmit={(e) => {
            e.preventDefault();
            void saveEdit();
          }}
          className="space-y-5"
        >
          <input
            type="text"
            inputMode="url"
            autoFocus
            spellCheck={false}
            value={editUrl}
            onChange={(e) => setEditUrl(e.target.value)}
            aria-label="Destination URL"
            className="w-full rounded-xl border border-white/10 bg-black/30 px-4 py-3 text-sm outline-none transition focus:border-indigo-500/60 focus:ring-4 focus:ring-indigo-500/10"
          />
          <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
            <button
              type="button"
              onClick={() => setToEdit(null)}
              disabled={saving}
              className="rounded-xl border border-white/10 px-4 py-2.5 text-sm font-medium text-zinc-300 transition hover:bg-white/5"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving || !editUrl.trim()}
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-indigo-500 disabled:opacity-50"
            >
              {saving && <Loader2 className="h-4 w-4 animate-spin" />}
              Save changes
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
