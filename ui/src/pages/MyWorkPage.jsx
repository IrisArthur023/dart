import { useCallback, useEffect, useState } from 'react'
import { Filter, ArrowUpRight } from 'lucide-react'
import SurgeShell from '../components/SurgeShell'
import { getAccount } from '../api/auth'
import { api } from '../api/endpoints'
import { loadWorkspace } from '../api/store'

const STATUSES = ['Todo', 'In progress', 'In review', 'Done']
const PRIORITIES = ['Urgent', 'High', 'Medium', 'Low']

const priorityBadge = {
  Urgent: 'border-rose-400/40 bg-rose-500/20 text-rose-200',
  High: 'border-amber-400/40 bg-amber-500/20 text-amber-200',
  Medium: 'border-sky-400/40 bg-sky-500/20 text-sky-200',
  Low: 'border-zinc-400/30 bg-white/10 text-zinc-300',
}

export default function MyWorkPage({ route }) {
  const account = getAccount()
  const [projects, setProjects] = useState([])
  const [result, setResult] = useState({ items: [], pagination: { page: 1, total: 0, totalPages: 1 } })
  const [projectId, setProjectId] = useState('all')
  const [priority, setPriority] = useState('all')
  const [status, setStatus] = useState('all')
  const [q, setQ] = useState('')
  const [page, setPage] = useState(1)

  const load = useCallback(async () => {
    const ws = await loadWorkspace()
    setProjects(ws.projects || [])
    const res = await api.issues.listMyWork({ projectId, priority, status, q, page, limit: 10 })
    setResult(res)
  }, [projectId, priority, status, q, page])

  useEffect(() => {
    load().catch(() => {})
  }, [load])

  const move = async (id, nextStatus) => {
    await api.issues.moveStatus(id, nextStatus)
    await load()
  }

  return (
    <SurgeShell route={route} account={account}>
      <section className="space-y-5">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.14em] text-[var(--accent-text)]">My work</p>
            <h1 className="mt-1 text-3xl font-bold tracking-tight text-white">Your issues & tasks</h1>
            <p className="mt-1 text-sm text-zinc-400">Filter by project, priority, or status. Powered by `/api/v1/me/work`.</p>
          </div>
          <span className="rounded-full border border-white/10 bg-white/5 px-3 py-1 text-xs text-zinc-300">
            {result.pagination.total} total
          </span>
        </div>

        <div className="card-3d flex flex-wrap items-center gap-3 rounded-2xl p-4">
          <Filter className="h-4 w-4 text-[var(--accent-text)]" />
          <input
            type="search"
            placeholder="Filter by title…"
            value={q}
            onChange={(e) => { setQ(e.target.value); setPage(1) }}
            className="input-recessed rounded-xl px-3 py-1.5 text-sm sm:w-52"
          />
          <select value={projectId} onChange={(e) => { setProjectId(e.target.value); setPage(1) }} className="input-recessed rounded-xl px-3 py-1.5 text-sm">
            <option value="all">All projects</option>
            {projects.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
          </select>
          <select value={priority} onChange={(e) => { setPriority(e.target.value); setPage(1) }} className="input-recessed rounded-xl px-3 py-1.5 text-sm">
            <option value="all">All priorities</option>
            {PRIORITIES.map((p) => <option key={p} value={p}>{p}</option>)}
          </select>
          <select value={status} onChange={(e) => { setStatus(e.target.value); setPage(1) }} className="input-recessed rounded-xl px-3 py-1.5 text-sm">
            <option value="all">All statuses</option>
            {STATUSES.map((s) => <option key={s} value={s}>{s}</option>)}
          </select>
        </div>

        <div className="card-3d overflow-hidden rounded-2xl">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-white/10 bg-white/[0.03] text-xs uppercase tracking-wider text-zinc-400">
                <tr>
                  <th className="px-4 py-3">Issue</th>
                  <th className="px-4 py-3">Project</th>
                  <th className="px-4 py-3">Priority</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3">Due</th>
                  <th className="px-4 py-3 text-right">Open</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/[0.06]">
                {result.items.map((issue) => (
                  <tr key={issue.id} className="transition hover:bg-white/[0.03]">
                    <td className="px-4 py-3 font-medium text-white">{issue.title}</td>
                    <td className="px-4 py-3 text-zinc-300">{issue.projectName}</td>
                    <td className="px-4 py-3">
                      <span className={`inline-flex rounded-full border px-2.5 py-0.5 text-xs font-medium ${priorityBadge[issue.priority] || priorityBadge.Medium}`}>
                        {issue.priority}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      <select
                        value={issue.status}
                        onChange={(e) => move(issue.id, e.target.value)}
                        className="input-recessed rounded-lg px-2 py-1 text-xs"
                        aria-label={`Change status for ${issue.title}`}
                      >
                        {STATUSES.map((s) => <option key={s} value={s}>{s}</option>)}
                      </select>
                    </td>
                    <td className="px-4 py-3 text-xs text-zinc-400">{issue.due || '—'}</td>
                    <td className="px-4 py-3 text-right">
                      <a
                        href={`#/projects/${encodeURIComponent(issue.projectId)}/issues/${encodeURIComponent(issue.id)}`}
                        className="btn-glass inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-xs no-underline"
                      >
                        View <ArrowUpRight className="h-3 w-3" />
                      </a>
                    </td>
                  </tr>
                ))}
                {result.items.length === 0 && (
                  <tr>
                    <td colSpan={6} className="px-4 py-10 text-center text-zinc-400">
                      No issues match your current filters.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
          {result.pagination.totalPages > 1 && (
            <div className="flex items-center justify-between border-t border-white/10 px-4 py-3 text-xs text-zinc-400">
              <span>Page {result.pagination.page} of {result.pagination.totalPages}</span>
              <div className="flex gap-2">
                <button type="button" disabled={page <= 1} onClick={() => setPage((p) => p - 1)} className="btn-glass rounded-lg px-3 py-1 disabled:opacity-40">Previous</button>
                <button type="button" disabled={page >= result.pagination.totalPages} onClick={() => setPage((p) => p + 1)} className="btn-glass rounded-lg px-3 py-1 disabled:opacity-40">Next</button>
              </div>
            </div>
          )}
        </div>
      </section>
    </SurgeShell>
  )
}
