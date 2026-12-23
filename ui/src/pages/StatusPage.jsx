import { ShieldAlert, ArrowLeft } from 'lucide-react'

export default function StatusPage({ code, title, detail, action, href }) {
  return (
    <main className="grid min-h-screen place-items-center bg-[var(--background)] p-4 text-[var(--text)]">
      <section className="window-3d w-full max-w-md rounded-3xl p-8 text-center" aria-labelledby="status-title">
        <span className="mx-auto grid h-14 w-14 place-items-center rounded-2xl border border-[var(--accent)]/40 bg-[var(--accent)]/20 text-[var(--accent-text)]">
          <ShieldAlert className="h-7 w-7" />
        </span>
        <p className="mt-5 text-xs font-bold uppercase tracking-[0.18em] text-[var(--accent-text)]">Grove · {code}</p>
        <h1 id="status-title" className="mt-2 text-3xl font-bold tracking-tight text-[var(--text)]">{title}</h1>
        <p className="mt-3 text-sm leading-relaxed text-[var(--muted)]">{detail}</p>
        <a
          className="btn-3d mt-6 inline-flex items-center gap-2 rounded-xl px-5 py-2.5 text-sm font-bold no-underline"
          href={`#${href}`}
        >
          <ArrowLeft className="h-4 w-4" />
          <span>{action}</span>
        </a>
      </section>
    </main>
  )
}
