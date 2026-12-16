import Link from "next/link";

export default function Home() {
  return (
    <section className="flex flex-col h-full item-center justify-center text-white space-y-4">
      <div className="mx-auto grid w-full max-w-6xl gap-14 lg:grid-cols-[1.1fr_0.9fr] lg:items-center mb-8">
        <div className="max-w-2xl">
          <p className="mb-5 text-sm font-semibold uppercase tracking-[0.28em] text-sky-300">Arcky-Tech Dashboards</p>
          <h1 className="text-5xl font-bold leading-[1.05] tracking-tight sm:text-7xl">YouTube, Finance, Discord</h1>
          <p className="mt-7 max-w-xl text-lg leading-8 text-slate-300 sm:text-xl mb-6">
            Connect to YouTube for the Youtube Dashboard, Google for Finances and Discord for Bot Management.
          </p>
        </div>
        <div className="border-l border-slate-700/80 pl-7 sm:pl-10">
          <p className="text-sm font-semibold uppercase tracking-[0.2em] text-slate-400">Workspace</p>
          <p className="mt-4 text-3xl font-semibold text-slate-100">Everything you need in one place</p>
          <div className="mt-4 grid gap-4 text-sm text-slate-300 sm:grid-cols-2 lg:grid-cols-1">
            <Link className="border-t border-slate-700/80 pt-4" href="/youtube">YouTube Dashboard</Link>
            <Link className="border-t border-slate-700/80 pt-4" href="/finance">Finance Tracking</Link>
            <Link className="border-t border-slate-700/80 pt-4" href="/discord">Discord Bot Management</Link>
          </div>
        </div>
      </div>
    </section>
  );
}
