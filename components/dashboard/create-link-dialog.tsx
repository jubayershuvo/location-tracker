"use client";

import { FormEvent, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import {
  AlertCircle,
  ArrowRight,
  Check,
  Copy,
  Globe,
  Loader2,
  Plus,
  Shuffle,
} from "lucide-react";
import { Modal } from "@/components/ui/modal";
import { useToast } from "@/components/ui/toast";
import { useDashboard } from "@/components/dashboard/dashboard-context";
import {
  copyText,
  normalizeSlug,
  randomSlug,
  suggestSlug,
} from "@/lib/client";

type SlugState = "idle" | "checking" | "ok" | "taken" | "invalid";

interface Created {
  code: string;
  shortUrl: string;
}

export default function CreateLinkDialog({
  open,
  onClose,
}: {
  open: boolean;
  onClose: () => void;
}) {
  const { user, origin } = useDashboard();
  const router = useRouter();
  const toast = useToast();

  const [url, setUrl] = useState("");
  const [slug, setSlug] = useState("");
  const [slugTouched, setSlugTouched] = useState(false);
  const [slugState, setSlugState] = useState<SlugState>("idle");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [created, setCreated] = useState<Created | null>(null);
  const [copied, setCopied] = useState(false);

  const timer = useRef<number | null>(null);
  const latest = useRef("");

  const host = origin.replace(/^https?:\/\//, "");

  function reset() {
    setUrl("");
    setSlug("");
    setSlugTouched(false);
    setSlugState("idle");
    setError("");
    setCreated(null);
    setCopied(false);
  }

  function close() {
    onClose();
    // Let the closing state settle before clearing the form.
    window.setTimeout(reset, 200);
  }

  function checkSlug(value: string) {
    latest.current = value;
    if (timer.current) window.clearTimeout(timer.current);

    if (!value) {
      setSlugState("idle");
      return;
    }

    setSlugState("checking");

    timer.current = window.setTimeout(async () => {
      try {
        const res = await fetch(
          `/api/short-links/check?code=${encodeURIComponent(value)}`,
          { cache: "no-store" }
        );
        const data = (await res.json()) as { valid: boolean; available: boolean };

        // Ignore answers for a name the person has already changed.
        if (latest.current !== value) return;

        setSlugState(!data.valid ? "invalid" : data.available ? "ok" : "taken");
      } catch {
        if (latest.current === value) setSlugState("idle");
      }
    }, 350);
  }

  function updateSlug(value: string, touched = true) {
    const clean = normalizeSlug(value).slice(0, 80);
    setSlug(clean);
    if (touched) setSlugTouched(true);
    setError("");
    checkSlug(clean);
  }

  function updateUrl(value: string) {
    setUrl(value);
    setError("");

    if (!slugTouched) {
      const suggestion = suggestSlug(value.trim());
      setSlug(suggestion);
      checkSlug(suggestion);
    }
  }

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError("");

    const trimmed = url.trim();
    const withProtocol = /^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`;

    setSubmitting(true);

    try {
      const res = await fetch("/api/short-links", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ url: withProtocol, code: slug }),
      });

      const data = (await res.json()) as {
        message?: string;
        link?: { code: string; shortUrl: string };
      };

      if (!res.ok || !data.link) {
        throw new Error(data.message || "Could not create the link");
      }

      setCreated({ code: data.link.code, shortUrl: data.link.shortUrl });
      toast("Link created");
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong");
    } finally {
      setSubmitting(false);
    }
  }

  async function copyCreated() {
    if (!created) return;
    if (await copyText(created.shortUrl)) {
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    }
  }

  const canSubmit =
    !!url.trim() &&
    !!slug &&
    slugState !== "taken" &&
    slugState !== "invalid" &&
    !submitting;

  const hint =
    slugState === "checking"
      ? { text: "Checking availability…", cls: "text-zinc-500" }
      : slugState === "ok"
        ? { text: "Available", cls: "text-emerald-400" }
        : slugState === "taken"
          ? { text: "You already use this name", cls: "text-red-400" }
          : slugState === "invalid"
            ? { text: "Use letters, numbers, dots, - or _", cls: "text-red-400" }
            : { text: "Letters, numbers, dots, hyphens and underscores", cls: "text-zinc-600" };

  return (
    <Modal
      open={open}
      onClose={close}
      title={created ? "Your link is ready" : "Create a new link"}
      description={
        created
          ? "Share it anywhere — locations will appear in your dashboard."
          : "Paste a destination and choose a name for your link."
      }
    >
      {created ? (
        <div className="space-y-5">
          <div className="flex items-center gap-2 rounded-2xl border border-indigo-500/25 bg-indigo-500/[0.07] p-4">
            <code className="min-w-0 flex-1 break-all text-sm font-medium text-indigo-200">
              {created.shortUrl}
            </code>
            <button
              type="button"
              onClick={() => void copyCreated()}
              className="inline-flex shrink-0 items-center gap-2 rounded-xl bg-indigo-600 px-3.5 py-2 text-xs font-semibold text-white transition hover:bg-indigo-500"
            >
              {copied ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
              {copied ? "Copied" : "Copy"}
            </button>
          </div>

          <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
            <button
              type="button"
              onClick={reset}
              className="rounded-xl border border-white/10 px-4 py-2.5 text-sm font-medium text-zinc-300 transition hover:bg-white/5"
            >
              Create another
            </button>
            <button
              type="button"
              onClick={() => {
                const code = created.code;
                close();
                router.push(`/dashboard/links/${code}`);
              }}
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-white px-4 py-2.5 text-sm font-semibold text-zinc-900 transition hover:bg-zinc-200"
            >
              View link
              <ArrowRight className="h-4 w-4" />
            </button>
          </div>
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="space-y-5">
          <div>
            <label htmlFor="cl-url" className="mb-2 block text-sm font-medium text-zinc-300">
              Destination URL
            </label>
            <div className="relative">
              <Globe className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-500" />
              <input
                id="cl-url"
                type="text"
                inputMode="url"
                autoFocus
                autoComplete="off"
                spellCheck={false}
                value={url}
                onChange={(e) => updateUrl(e.target.value)}
                placeholder="https://example.com/page"
                className="w-full rounded-xl border border-white/10 bg-black/30 py-3 pl-10 pr-4 text-sm outline-none transition placeholder:text-zinc-600 focus:border-indigo-500/60 focus:ring-4 focus:ring-indigo-500/10"
              />
            </div>
          </div>

          <div>
            <div className="mb-2 flex items-center justify-between">
              <label htmlFor="cl-slug" className="text-sm font-medium text-zinc-300">
                Link name
              </label>
              <button
                type="button"
                onClick={() => updateSlug(randomSlug(), true)}
                className="inline-flex items-center gap-1.5 text-xs font-medium text-indigo-400 transition hover:text-indigo-300"
              >
                <Shuffle className="h-3.5 w-3.5" />
                Random
              </button>
            </div>

            <div className="flex overflow-hidden rounded-xl border border-white/10 bg-black/30 transition focus-within:border-indigo-500/60 focus-within:ring-4 focus-within:ring-indigo-500/10">
              <span className="flex max-w-[55%] shrink-0 items-center truncate border-r border-white/10 px-3 text-xs text-zinc-500">
                {host}/{user.uniqueCode}/
              </span>
              <input
                id="cl-slug"
                type="text"
                autoComplete="off"
                spellCheck={false}
                maxLength={80}
                value={slug}
                onChange={(e) => updateSlug(e.target.value)}
                placeholder="my-link"
                className="min-w-0 flex-1 bg-transparent px-3 py-3 text-sm outline-none placeholder:text-zinc-600"
              />
              <span className="flex items-center pr-3">
                {slugState === "checking" && (
                  <Loader2 className="h-4 w-4 animate-spin text-zinc-500" />
                )}
                {slugState === "ok" && <Check className="h-4 w-4 text-emerald-400" />}
                {(slugState === "taken" || slugState === "invalid") && (
                  <AlertCircle className="h-4 w-4 text-red-400" />
                )}
              </span>
            </div>
            <p className={`mt-2 text-xs ${hint.cls}`}>{hint.text}</p>
          </div>

          {error && (
            <div
              role="alert"
              className="flex items-start gap-2 rounded-xl border border-red-500/20 bg-red-500/10 p-3 text-sm text-red-300"
            >
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          <button
            type="submit"
            disabled={!canSubmit}
            className="flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-indigo-500 to-violet-600 px-5 py-3 text-sm font-semibold text-white shadow-lg shadow-indigo-600/20 transition hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-50 disabled:shadow-none"
          >
            {submitting ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                Creating…
              </>
            ) : (
              <>
                <Plus className="h-4 w-4" />
                Create link
              </>
            )}
          </button>
        </form>
      )}
    </Modal>
  );
}
