import type { Metadata } from "next";
import Link from "next/link";
import { AlertCircle, ArrowLeft, Link2, MapPin, ShieldCheck } from "lucide-react";
import Logo, { GoogleIcon } from "@/components/ui/logo";

export const metadata: Metadata = { title: "Sign in" };

const ERRORS: Record<string, string> = {
  google_denied: "Google sign-in was cancelled. You can try again whenever you’re ready.",
  invalid_state: "Your sign-in session expired. Please try again.",
  google_failed: "We couldn’t complete sign-in with Google. Please try again.",
  unverified_email: "Your Google account’s email address isn’t verified.",
  not_configured:
    "Google sign-in isn’t set up yet. Add GOOGLE_CLIENT_ID and GOOGLE_CLIENT_SECRET to your environment.",
  server: "Something went wrong on our side. Please try again in a moment.",
};

export default async function SigninPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>;
}) {
  const { error } = await searchParams;
  const message = error ? ERRORS[error] ?? ERRORS.server : null;

  return (
    <div className="relative flex min-h-screen flex-col items-center justify-center overflow-hidden bg-[#09090b] px-4 py-12">
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_top,rgba(99,102,241,0.2),transparent_55%)]"
      />

      <Link
        href="/"
        className="absolute left-5 top-5 inline-flex items-center gap-2 text-sm text-zinc-500 transition hover:text-white sm:left-8 sm:top-7"
      >
        <ArrowLeft className="h-4 w-4" />
        Back
      </Link>

      <div className="animate-fade-up relative w-full max-w-sm">
        <div className="mb-8 flex justify-center">
          <Logo />
        </div>

        <div className="rounded-3xl border border-white/10 bg-white/[0.04] p-7 shadow-2xl shadow-black/40 backdrop-blur sm:p-8">
          <h1 className="text-center text-2xl font-semibold tracking-tight">
            Welcome
          </h1>
          <p className="mt-2 text-center text-sm leading-6 text-zinc-400">
            Sign in with Google to open your dashboard. New here? Your account
            is created automatically.
          </p>

          {message && (
            <div
              role="alert"
              className="mt-6 flex items-start gap-2.5 rounded-xl border border-red-500/20 bg-red-500/10 p-3.5 text-sm text-red-300"
            >
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
              <span>{message}</span>
            </div>
          )}

          {/* Plain <a>: this is a server redirect, not a page to prefetch. */}
          <a
            href="/api/auth/google"
            className="mt-7 flex w-full items-center justify-center gap-3 rounded-xl bg-white px-5 py-3.5 text-sm font-semibold text-zinc-900 transition hover:bg-zinc-200 active:scale-[0.98]"
          >
            <GoogleIcon />
            Continue with Google
          </a>

          <ul className="mt-7 space-y-3 border-t border-white/[0.07] pt-6 text-xs text-zinc-500">
            <li className="flex items-center gap-3">
              <Link2 className="h-4 w-4 shrink-0 text-indigo-400" />
              You get a personal code for all your links
            </li>
            <li className="flex items-center gap-3">
              <MapPin className="h-4 w-4 shrink-0 text-indigo-400" />
              See visitor locations on a live map
            </li>
            <li className="flex items-center gap-3">
              <ShieldCheck className="h-4 w-4 shrink-0 text-indigo-400" />
              We only read your name, email and photo
            </li>
          </ul>
        </div>
      </div>
    </div>
  );
}
