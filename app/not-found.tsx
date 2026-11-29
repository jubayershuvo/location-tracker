import Link from "next/link";
import { Link2 } from "lucide-react";

export default function NotFound() {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-[#09090b] px-4 text-center">
      <div className="mb-6 flex h-14 w-14 items-center justify-center rounded-2xl bg-white/5">
        <Link2 className="h-7 w-7 text-zinc-500" />
      </div>
      <p className="text-sm font-medium text-indigo-400">404</p>
      <h1 className="mt-2 text-2xl font-semibold tracking-tight">Link not found</h1>
      <p className="mt-2 max-w-sm text-sm leading-6 text-zinc-500">
        This link doesn’t exist, was deleted, or has been paused by its owner.
      </p>
      <Link
        href="/"
        className="mt-8 rounded-xl bg-white px-5 py-2.5 text-sm font-semibold text-zinc-900 transition hover:bg-zinc-200"
      >
        Go home
      </Link>
    </div>
  );
}
