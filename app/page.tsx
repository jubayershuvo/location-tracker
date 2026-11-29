import Link from "next/link";
import {
  BarChart3,
  Link2,
  MapPin,
  ShieldCheck,
  Sparkles,
  Users,
} from "lucide-react";
import Logo, { GoogleIcon } from "@/components/ui/logo";
import { getSession } from "@/lib/session";

const features = [
  {
    icon: Link2,
    title: "Your own link space",
    text: "Every account gets a personal code, so all of your links live at /your-code/any-name.",
  },
  {
    icon: MapPin,
    title: "Detailed visitor locations",
    text: "See city, country, exact coordinates, accuracy, device, browser and language for every visitor.",
  },
  {
    icon: BarChart3,
    title: "Clear analytics",
    text: "Clicks over time, top links, share rates and a live map — filter, search and export to CSV.",
  },
  {
    icon: ShieldCheck,
    title: "Consent-first for visitors",
    text: "People are told exactly what’s shared and can always continue without sharing.",
  },
];

export default async function Home() {
  const session = await getSession();

  return (
    <div className="relative min-h-screen overflow-hidden bg-[#09090b]">
      {/* Background glow */}
      <div
        aria-hidden
        className="pointer-events-none absolute inset-x-0 top-0 h-[620px] bg-[radial-gradient(ellipse_at_top,rgba(99,102,241,0.22),transparent_60%)]"
      />

      <header className="relative mx-auto flex max-w-6xl items-center justify-between px-5 py-5 sm:px-8">
        <Logo />
        {session ? (
          <Link
            href="/dashboard"
            className="rounded-xl bg-white px-4 py-2 text-sm font-semibold text-zinc-900 transition hover:bg-zinc-200"
          >
            Open dashboard
          </Link>
        ) : (
          <Link
            href="/signin"
            className="rounded-xl border border-white/10 px-4 py-2 text-sm font-medium text-zinc-200 transition hover:bg-white/5"
          >
            Sign in
          </Link>
        )}
      </header>

      <main className="relative mx-auto max-w-6xl px-5 pb-24 pt-14 sm:px-8 sm:pt-20">
        <div className="animate-fade-up mx-auto max-w-3xl text-center">
          <span className="inline-flex items-center gap-2 rounded-full border border-indigo-400/20 bg-indigo-400/[0.07] px-3.5 py-1.5 text-xs font-medium text-indigo-200">
            <Sparkles className="h-3.5 w-3.5" />
            Short links that show where visitors are
          </span>

          <h1 className="mt-6 text-4xl font-semibold leading-[1.1] tracking-tight sm:text-6xl">
            Know who’s opening
            <br />
            <span className="bg-gradient-to-r from-indigo-300 via-violet-300 to-fuchsia-300 bg-clip-text text-transparent">
              your links, and where
            </span>
          </h1>

          <p className="mx-auto mt-6 max-w-xl text-base leading-7 text-zinc-400 sm:text-lg">
            Create short links under your own personal code. When someone opens
            one, they choose whether to share their location — and you see it on
            a map.
          </p>

          <div className="mt-9 flex flex-col items-center justify-center gap-3 sm:flex-row">
            <Link
              href={session ? "/dashboard" : "/signin"}
              className="inline-flex items-center gap-3 rounded-2xl bg-white px-6 py-3.5 text-sm font-semibold text-zinc-900 shadow-xl shadow-white/5 transition hover:bg-zinc-200 active:scale-[0.98]"
            >
              {!session && <GoogleIcon className="h-5 w-5" />}
              {session ? "Go to dashboard" : "Continue with Google"}
            </Link>
          </div>

          <div className="mx-auto mt-10 inline-flex max-w-full items-center gap-2 overflow-x-auto rounded-2xl border border-white/10 bg-white/[0.03] px-4 py-3 font-mono text-xs text-zinc-400 sm:text-sm">
            <span className="text-zinc-600">https://</span>
            yourdomain.com/
            <span className="rounded-md bg-indigo-500/15 px-1.5 py-0.5 text-indigo-300">
              k7m2qx9a
            </span>
            /
            <span className="rounded-md bg-violet-500/15 px-1.5 py-0.5 text-violet-300">
              summer-promo
            </span>
          </div>
        </div>

        <div className="mt-24 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {features.map(({ icon: Icon, title, text }, i) => (
            <div
              key={title}
              style={{ animationDelay: `${i * 70}ms` }}
              className="animate-fade-up rounded-2xl border border-white/[0.08] bg-white/[0.03] p-6 transition hover:border-white/15 hover:bg-white/[0.05]"
            >
              <div className="mb-4 flex h-10 w-10 items-center justify-center rounded-xl bg-indigo-500/10">
                <Icon className="h-5 w-5 text-indigo-400" />
              </div>
              <h3 className="text-sm font-semibold">{title}</h3>
              <p className="mt-2 text-sm leading-6 text-zinc-500">{text}</p>
            </div>
          ))}
        </div>

        <div className="mx-auto mt-24 max-w-3xl rounded-3xl border border-white/[0.08] bg-white/[0.03] p-8 text-center sm:p-10">
          <Users className="mx-auto mb-4 h-7 w-7 text-indigo-400" />
          <h2 className="text-xl font-semibold tracking-tight">
            Built on visitor consent
          </h2>
          <p className="mx-auto mt-3 max-w-xl text-sm leading-6 text-zinc-400">
            Visitors see who shared the link, where it goes and what will be
            shared before their browser ever asks for location. If they decline,
            they’re sent on their way — no location is stored and their IP
            address is never saved.
          </p>
        </div>
      </main>

      <footer className="relative border-t border-white/[0.06] py-6 text-center text-xs text-zinc-600">
        © {new Date().getFullYear()} Tracker
      </footer>
    </div>
  );
}
