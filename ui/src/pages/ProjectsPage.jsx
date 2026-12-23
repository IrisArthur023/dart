import { useCallback, useEffect, useState } from 'react'
import { Plus, Trash2, Users, Calendar } from 'lucide-react'
import SurgeShell from '../components/SurgeShell'
import { getAccount } from '../api/auth'
import { api } from '../api/endpoints'

const accentBar = {
  mint: 'from-emerald-400 to-teal-500',
  violet: 'from-violet-400 to-fuchsia-500',
  amber: 'from-amber-400 to-orange-500',
  sky: 'from-sky-400 to-blue-500',
}

export default function ProjectsPage({ route }) {
  const account = getAccount()
  const [projects, setProjects] = useState([])
  const [showCreate, setShowCreate] = useState(false)
  const [name, setName] = useState('')
  const [description, setDescription] = useState('')
  const [due, setDue] = useState('2027-01-15')
  const [color, setColor] = useState('violet')

  const load = useCallback(async () => {
    const res = await api.projects.list({ page: 1, limit: 50 })
    setProjects(res.items || [])
  }, [])

  useEffect(() => {
    load().catch(() => {})
  }, [load])

  const create = async (e) => {
    e.preventDefault()
    if (!name.trim()) return
    await api.projects.create({ name, description, due, color })
    setName('')
    setDescription('')
    setShowCreate(false)
    await load()
  }

  const remove = async (id) => {
    await api.projects.remove(id)
    await load()
  }

  return (
    <SurgeShell route={route} account={account}>
      <section className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.14em] text-[var(--accent-text)]">Projects</p>
            <h1 className="mt-1 text-3xl font-bold tracking-tight text-[var(--text)]">Your workspace projects</h1>
          </div>
          <button type="button" onClick={() => setShowCreate((v) => !v)} className="btn-3d inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-sm font-bold">
            <Plus className="h-4 w-4" />
            <span>{showCreate ? 'Close' : 'New project'}</span>
          </button>
        </div>

        {showCreate && (
          <form onSubmit={create} className="card-3d grid gap-4 rounded-2xl p-5 sm:grid-cols-2">
            <label className="grid gap-1.5 text-xs text-zinc-300">
              Project name
              <input value={name} onChange={(e) => setName(e.target.value)} required placeholder="e.g. Capstone Literature Review" className="input-recessed rounded-xl px-3 py-2 text-sm" />
            </label>
            <label className="grid gap-1.5 text-xs text-zinc-300">
              Target due date
              <input type="date" value={due} onChange={(e) => setDue(e.target.value)} className="input-recessed rounded-xl px-3 py-2 text-sm" />
            </label>
            <label className="grid gap-1.5 text-xs text-zinc-300 sm:col-span-2">
              Description
              <textarea value={description} onChange={(e) => setDescription(e.target.value)} rows={2} placeholder="What are you working toward?" className="input-recessed rounded-xl px-3 py-2 text-sm" />
            </label>
            <div className="flex items-center gap-2 sm:col-span-2">
              <span className="text-xs text-zinc-400">Accent:</span>
              {Object.keys(accentBar).map((c) => (
                <button
                  key={c}
                  type="button"
                  onClick={() => setColor(c)}
                  className={`h-6 w-6 rounded-full bg-gradient-to-br ${accentBar[c]} ${color === c ? 'ring-2 ring-white ring-offset-2 ring-offset-zinc-900' : 'opacity-60'}`}
                  aria-label={`Select ${c} accent`}
                />
              ))}
              <button type="submit" className="btn-3d ml-auto rounded-xl px-4 py-2 text-sm font-bold">Create project</button>
            </div>
          </form>
        )}

        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {projects.map((project) => (
            <article key={project.id} className="card-3d flex flex-col overflow-hidden rounded-2xl">
              <div className={`h-1.5 bg-gradient-to-r ${accentBar[project.color] || accentBar.violet}`} />
              <div className="flex flex-1 flex-col p-5">
                <div className="flex items-start justify-between gap-2">
                  <a href={`#/projects/${encodeURIComponent(project.id)}/board`} className="text-lg font-semibold text-[var(--text)] no-underline transition hover:text-[var(--accent-text)]">
                    {project.name}
                  </a>
                  <button type="button" onClick={() => remove(project.id)} className="rounded-lg p-1.5 text-zinc-500 hover:bg-rose-500/15 hover:text-rose-300" aria-label={`Delete ${project.name}`}>
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
                <p className="mt-2 flex-1 text-sm text-zinc-400">{project.description}</p>
                <div className="mt-4 flex items-center gap-4 text-xs text-zinc-400">
                  <span className="inline-flex items-center gap-1"><Users className="h-3.5 w-3.5" /> {project.members?.length || 1}</span>
                  <span className="inline-flex items-center gap-1"><Calendar className="h-3.5 w-3.5" /> {project.due || '—'}</span>
                </div>
                <div className="mt-4 flex flex-wrap gap-2">
                  {['board', 'list', 'milestones', 'notes', 'members'].map((tab) => (
                    <a
                      key={tab}
                      href={`#/projects/${encodeURIComponent(project.id)}/${tab}`}
                      className="btn-glass rounded-lg px-2.5 py-1 text-[11px] font-medium capitalize no-underline"
                    >
                      {tab}
                    </a>
                  ))}
                </div>
              </div>
            </article>
          ))}
        </div>
      </section>
    </SurgeShell>
  )
}
