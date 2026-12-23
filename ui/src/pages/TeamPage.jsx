import { useEffect, useState } from 'react'
import { Users, Mail } from 'lucide-react'
import SurgeShell from '../components/SurgeShell'
import { getAccount } from '../api/auth'
import { loadWorkspace } from '../api/store'

const statusTone = {
  Online: 'bg-emerald-400',
  'In focus': 'bg-[var(--accent)]',
  Away: 'bg-amber-400',
}

export default function TeamPage({ route }) {
  const account = getAccount()
  const [team, setTeam] = useState([])

  useEffect(() => {
    loadWorkspace('Workplace').then((ws) => setTeam(ws.team || [])).catch(() => {})
  }, [])

  return (
    <SurgeShell route={route} account={account}>
      <section className="space-y-6">
        <div>
          <p className="text-xs font-bold uppercase tracking-[0.14em] text-[var(--accent-text)]">Workplace only</p>
          <h1 className="mt-1 text-3xl font-bold tracking-tight text-[var(--text)]">Team directory & capacity</h1>
          <p className="mt-1 text-sm text-[var(--muted)]">Monitor workload across departments and coordinate shared launches.</p>
        </div>

        <div className="grid gap-4 md:grid-cols-2">
          {team.map((member) => (
            <article key={member.id} className="card-3d rounded-2xl p-5">
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-3.5">
                  <span className="grid h-11 w-11 place-items-center rounded-2xl border border-sky-400/30 bg-sky-500/15 text-sm font-bold text-sky-200">
                    {member.name.slice(0, 1)}
                  </span>
                  <div>
                    <h2 className="font-semibold text-white">{member.name}</h2>
                    <p className="text-xs text-zinc-400">{member.role} · {member.department}</p>
                  </div>
                </div>
                <span className="inline-flex items-center gap-1.5 rounded-full border border-white/10 bg-white/5 px-2.5 py-0.5 text-[11px] text-zinc-300">
                  <span className={`h-1.5 w-1.5 rounded-full ${statusTone[member.status] || 'bg-zinc-400'}`} />
                  {member.status}
                </span>
              </div>

              <div className="mt-4">
                <div className="flex justify-between text-xs text-zinc-400">
                  <span>Capacity utilization</span>
                  <span>{member.capacity}% · {member.activeIssues} active issues</span>
                </div>
                <div className="mt-1.5 h-2 overflow-hidden rounded-full bg-white/10">
                  <div className="h-full rounded-full bg-[var(--accent)]" style={{ width: `${member.capacity}%` }} />
                </div>
              </div>

              <div className="mt-4 flex items-center gap-2 text-xs text-zinc-400">
                <Users className="h-3.5 w-3.5" />
                <span>{member.department}</span>
                <Mail className="ml-auto h-3.5 w-3.5 text-zinc-500" />
              </div>
            </article>
          ))}
        </div>
      </section>
    </SurgeShell>
  )
}
