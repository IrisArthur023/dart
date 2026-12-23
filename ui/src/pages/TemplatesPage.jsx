import { useEffect, useState } from 'react'
import { LayoutTemplate, ArrowRight } from 'lucide-react'
import SurgeShell from '../components/SurgeShell'
import { getAccount } from '../api/auth'
import { api } from '../api/endpoints'

export default function TemplatesPage({ route }) {
  const account = getAccount()
  const [templates, setTemplates] = useState([])
  const [applying, setApplying] = useState('')

  useEffect(() => {
    api.templates.list().then((res) => setTemplates(res.items || [])).catch(() => {})
  }, [])

  const apply = async (id) => {
    setApplying(id)
    try {
      const project = await api.templates.apply(id)
      window.location.hash = `/projects/${encodeURIComponent(project.id)}/board`
    } finally {
      setApplying('')
    }
  }

  return (
    <SurgeShell route={route} account={account}>
      <section className="space-y-6">
        <div>
          <p className="text-xs font-bold uppercase tracking-[0.14em] text-[var(--accent-text)]">Templates</p>
          <h1 className="mt-1 text-3xl font-bold tracking-tight text-[var(--text)]">Start faster with ready-made workflows</h1>
          <p className="mt-1 text-sm text-[var(--muted)]">Apply a template to create a project with pre-populated milestones and tasks.</p>
        </div>

        <div className="grid gap-4 md:grid-cols-2">
          {templates.map((tpl) => (
            <article key={tpl.id} className="card-3d flex flex-col rounded-2xl p-6">
              <div className="flex items-start justify-between gap-3">
                <span className="grid h-10 w-10 place-items-center rounded-xl border border-[var(--accent)]/40 bg-[var(--accent)]/20 text-[var(--accent-text)]">
                  <LayoutTemplate className="h-5 w-5" />
                </span>
                <span className="rounded-full border border-white/10 bg-white/5 px-2.5 py-0.5 text-[11px] text-zinc-300">
                  {tpl.category}
                </span>
              </div>
              <h2 className="mt-4 text-lg font-semibold text-white">{tpl.title}</h2>
              <p className="mt-1.5 flex-1 text-sm text-zinc-400">{tpl.description}</p>
              <div className="mt-4 flex flex-wrap gap-1.5">
                {tpl.milestones.map((m) => (
                  <span key={m} className="rounded-lg border border-white/10 bg-black/25 px-2 py-1 text-[11px] text-zinc-300">
                    {m}
                  </span>
                ))}
              </div>
              <button
                type="button"
                disabled={applying === tpl.id}
                onClick={() => apply(tpl.id)}
                className="btn-3d mt-5 inline-flex items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-sm font-bold disabled:opacity-50"
              >
                <span>{applying === tpl.id ? 'Creating…' : 'Apply template'}</span>
                <ArrowRight className="h-4 w-4" />
              </button>
            </article>
          ))}
        </div>
      </section>
    </SurgeShell>
  )
}
