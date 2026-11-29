"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Check, Copy, ExternalLink, Loader2, RefreshCw, Trash2 } from "lucide-react";
import { ConfirmDialog } from "@/components/ui/modal";
import { useToast } from "@/components/ui/toast";
import { Switch } from "@/components/ui/switch";
import { copyText } from "@/lib/client";

/** Copy / open / pause / refresh / delete for the link detail page. */
export default function LinkActions({
  id,
  code,
  shortUrl,
  isActive,
  clicks,
}: {
  id: string;
  code: string;
  shortUrl: string;
  isActive: boolean;
  clicks: number;
}) {
  const router = useRouter();
  const toast = useToast();

  const [active, setActive] = useState(isActive);
  const [busy, setBusy] = useState(false);
  const [copied, setCopied] = useState(false);
  const [confirm, setConfirm] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [refreshing, setRefreshing] = useState(false);

  async function copy() {
    if (await copyText(shortUrl)) {
      setCopied(true);
      toast("Link copied");
      window.setTimeout(() => setCopied(false), 1800);
    }
  }

  async function toggle(next: boolean) {
    setBusy(true);
    setActive(next);
    try {
      const res = await fetch("/api/short-links", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id, isActive: next }),
      });
      if (!res.ok) throw new Error();
      toast(next ? "Link resumed" : "Link paused — visitors will see a 404");
      router.refresh();
    } catch {
      setActive(!next);
      toast("Couldn’t update the link", "error");
    } finally {
      setBusy(false);
    }
  }

  async function remove() {
    setDeleting(true);
    try {
      const res = await fetch(`/api/short-links?id=${id}`, { method: "DELETE" });
      if (!res.ok) throw new Error();
      toast("Link deleted");
      router.push("/dashboard/links");
      router.refresh();
    } catch {
      toast("Couldn’t delete the link", "error");
      setDeleting(false);
    }
  }

  function refresh() {
    setRefreshing(true);
    router.refresh();
    window.setTimeout(() => setRefreshing(false), 800);
  }

  return (
    <>
      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={() => void copy()}
          className="inline-flex items-center gap-2 rounded-xl bg-white px-3.5 py-2 text-xs font-semibold text-zinc-900 transition hover:bg-zinc-200"
        >
          {copied ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
          {copied ? "Copied" : "Copy link"}
        </button>

        <a
          href={shortUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-2 rounded-xl border border-white/10 px-3.5 py-2 text-xs font-medium text-zinc-200 transition hover:bg-white/5"
        >
          <ExternalLink className="h-3.5 w-3.5" />
          Open
        </a>

        <button
          type="button"
          onClick={refresh}
          className="inline-flex items-center gap-2 rounded-xl border border-white/10 px-3.5 py-2 text-xs font-medium text-zinc-200 transition hover:bg-white/5"
        >
          <RefreshCw className={`h-3.5 w-3.5 ${refreshing ? "animate-spin" : ""}`} />
          Refresh
        </button>

        <div className="flex items-center gap-2.5 rounded-xl border border-white/10 px-3 py-1.5">
          <span className="text-xs text-zinc-400">{active ? "Active" : "Paused"}</span>
          {busy ? (
            <Loader2 className="h-5 w-5 animate-spin text-zinc-500" />
          ) : (
            <Switch
              checked={active}
              onChange={(n) => void toggle(n)}
              label={active ? "Pause link" : "Resume link"}
            />
          )}
        </div>

        <button
          type="button"
          onClick={() => setConfirm(true)}
          aria-label="Delete link"
          title="Delete link"
          className="rounded-xl border border-red-500/20 p-2.5 text-red-400 transition hover:bg-red-500/10"
        >
          <Trash2 className="h-4 w-4" />
        </button>
      </div>

      <ConfirmDialog
        open={confirm}
        title="Delete this link?"
        description={`/${code} will stop working and all ${clicks} recorded visits will be permanently deleted. This can’t be undone.`}
        confirmLabel="Delete link"
        loading={deleting}
        onConfirm={() => void remove()}
        onCancel={() => !deleting && setConfirm(false)}
      />
    </>
  );
}
