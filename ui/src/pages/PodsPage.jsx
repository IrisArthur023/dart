import { useCallback, useEffect, useState } from 'react'
import { UsersRound, Plus, ArrowLeft, Calendar, Zap } from 'lucide-react'
import SurgeShell from '../components/SurgeShell'
import StatusPage from './StatusPage'
import { getAccount } from '../api/auth'
import { api } from '../api/endpoints'

export default function PodsPage({ route }) {
  const account = getAccount()
  const podId = route.id
  const [pods, setPods] = useState([])
  const [joinCode, setJoinCode] = useState('')
  const [name, setName] = useState('')
  const [subject, setSubject] = useState('')
  const [dlTitle, setDlTitle] = useState('')
  const [dlDate, setDlDate] = useState('')
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')

  const load = useCallback(async () => {
    const res = await api.study.listPods()
    setPods(res.items || [])
  }, [])

  useEffect(() => {
    load().catch(() => {})
  }, [load])

  const create = async (e) => {
    e.preventDefault()
    if (!name.trim()) return
    const created = await api.study.createPod({ name, subject })
    setName('')
    setSubject('')
    setMessage(`Created pod "${created.name}" (join code: ${created.code}).`)
    setError('')
    await load()
  }

  const join = async (e) => {
    e.preventDefault()
    if (!joinCode.trim()) return
    try {
      const joined = await api.study.joinPod(joinCode)
      setJoinCode('')
      setMessage(`Joined "${joined.name}".`)
      setError('')
      await load()
    } catch (err) {
      setError(err.message || 'Could not join pod.')
    }
  }

  if (podId) {
    const pod = pods.find((p) => p.id === podId)
    if (pods.length > 0 && !pod) {
      return <StatusPage code="404" title="Study pod not found" detail={`No pod matches "${podId}".`} action="Back to pods" href="/pods" />
    }
    return (
      <SurgeShell route={route} account={account}>
        <section className="space-y-6">
          <a href="#/pods" className="inline-flex items-center gap-1.5 text-xs text-[var(--muted)] no-underline transition hover:text-[var(--accent-text)]">
            <ArrowLeft className="h-3.5 w-3.5" /> Back to study pods
          </a>
          {pod && (
            <>
              <div className="card-3d flex flex-wrap items-start justify-between gap-4 rounded-2xl p-6">
                <div>
                  <p className="text-xs font-bold uppercase tracking-wider text-[var(--accent-text)]">{pod.subject} · Code: {pod.code}</p>
                  <h1 className="mt-1 text-3xl font-bold text-white">{pod.name}</h1>
                  <p className="mt-2 text-sm text-zinc-400">{pod.description}</p>
                </div>
                <button
                  type="button"
                  onClick={async () => { await api.study.togglePodFocus(pod.id); await load() }}
                  className={pod.focusActive ? 'btn-glass inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-sm text-emerald-300' : 'btn-3d inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-sm font-bold'}
                >
                  <Zap className="h-4 w-4" />
                  {pod.focusActive ? 'Shared focus active' : 'Start shared focus'}
                </button>
              </div>

              <div className="grid gap-5 md:grid-cols-2">
                <div className="card-3d rounded-2xl p-5">
                  <h2 className="text-base font-semibold text-white">Members ({pod.members.length})</h2>
                  <ul className="mt-3 space-y-2">
                    {pod.members.map((m) => (
                      <li key={m} className="flex items-center gap-3 rounded-xl border border-white/10 bg-black/25 px-3 py-2 text-sm text-white">
                        <span className="grid h-7 w-7 place-items-center rounded-full bg-[var(--accent)]/25 text-xs font-bold text-[var(--accent-text)]">{m.slice(0, 1)}</span>
                        {m}
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="card-3d rounded-2xl p-5">
                  <h2 className="text-base font-semibold text-white">Shared deadlines</h2>
                  <form
                    onSubmit={async (e) => {
                      e.preventDefault()
                      if (!dlTitle.trim()) return
                      await api.study.addPodDeadline(pod.id, dlTitle.trim(), dlDate)
                      setDlTitle('')
                      setDlDate('')
                      await load()
                    }}
                    className="mt-3 flex flex-wrap gap-2"
                  >
                    <input value={dlTitle} onChange={(e) => setDlTitle(e.target.value)} placeholder="Add deadline…" className="input-recessed flex-1 rounded-xl px-3 py-1.5 text-xs" />
                    <input type="date" value={dlDate} onChange={(e) => setDlDate(e.target.value)} className="input-recessed rounded-xl px-3 py-1.5 text-xs" />
                    <button type="submit" className="btn-3d rounded-xl px-3 py-1.5 text-xs font-bold">Add</button>
                  </form>
                  <ul className="mt-3 space-y-2">
                    {(pod.deadlines || []).map((d) => (
                      <li key={d.id} className="flex items-center justify-between rounded-xl border border-white/10 bg-black/25 px-3 py-2 text-sm">
                        <span className="text-white">{d.title}</span>
                        <span className="inline-flex items-center gap-1 text-xs text-zinc-400"><Calendar className="h-3 w-3" /> {d.date || 'TBD'}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
            </>
          )}
        </section>
      </SurgeShell>
    )
  }

  return (
    <SurgeShell route={route} account={account}>
      <section className="space-y-6">
        <div>
          <p className="text-xs font-bold uppercase tracking-[0.14em] text-[var(--accent-text)]">Student collaboration</p>
          <h1 className="mt-1 text-3xl font-bold tracking-tight text-white">Study pods</h1>
          <p className="mt-1 text-sm text-zinc-400">Share deadlines, join by code, and run synchronized focus sessions.</p>
        </div>

        {message && <p className="rounded-xl border border-emerald-400/30 bg-emerald-500/15 px-4 py-2 text-xs text-emerald-200">{message}</p>}
        {error && <p className="rounded-xl border border-rose-500/40 bg-rose-500/15 px-4 py-2 text-xs text-rose-200">{error}</p>}

        <div className="grid gap-4 md:grid-cols-2">
          <form onSubmit={create} className="card-3d space-y-3 rounded-2xl p-5">
            <h2 className="text-sm font-semibold text-white">Create a pod</h2>
            <input value={name} onChange={(e) => setName(e.target.value)} required placeholder="Pod name" className="input-recessed w-full rounded-xl px-3 py-2 text-sm" />
            <input value={subject} onChange={(e) => setSubject(e.target.value)} placeholder="Subject (e.g. Biology)" className="input-recessed w-full rounded-xl px-3 py-2 text-sm" />
            <button type="submit" className="btn-3d inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-sm font-bold">
              <Plus className="h-4 w-4" /> Create pod
            </button>
          </form>

          <form onSubmit={join} className="card-3d flex flex-col justify-between space-y-3 rounded-2xl p-5">
            <div className="space-y-3">
              <h2 className="text-sm font-semibold text-white">Join with invite code</h2>
              <p className="text-xs text-[var(--muted)]">Try <code className="text-[var(--accent-text)]">ECO-4821</code> or <code className="text-[var(--accent-text)]">STA-9104</code>.</p>
              <input value={joinCode} onChange={(e) => setJoinCode(e.target.value)} required placeholder="e.g. ECO-4821" className="input-recessed w-full rounded-xl px-3 py-2 text-sm uppercase" />
            </div>
            <button type="submit" className="btn-glass w-fit rounded-xl px-4 py-2 text-sm font-semibold">Join pod</button>
          </form>
        </div>

        <div className="grid gap-4 md:grid-cols-2">
          {pods.map((pod) => (
            <a key={pod.id} href={`#/pods/${encodeURIComponent(pod.id)}`} className="card-3d rounded-2xl p-5 no-underline">
              <div className="flex items-start justify-between gap-2">
                <span className="grid h-10 w-10 place-items-center rounded-xl border border-[var(--accent)]/40 bg-[var(--accent)]/20 text-[var(--accent-text)]">
                  <UsersRound className="h-5 w-5" />
                </span>
                <span className={`rounded-full border px-2.5 py-0.5 text-[11px] ${pod.focusActive ? 'border-emerald-400/30 bg-emerald-500/15 text-emerald-200' : 'border-white/10 bg-white/5 text-zinc-400'}`}>
                  {pod.focusActive ? 'Focus live' : pod.code}
                </span>
              </div>
              <h3 className="mt-3 text-lg font-semibold text-white">{pod.name}</h3>
              <p className="mt-1 text-xs text-zinc-400">{pod.subject} · {pod.members.length} members · {pod.deadlines?.length || 0} deadlines</p>
            </a>
          ))}
        </div>
      </section>
    </SurgeShell>
  )
}
