import { useEffect, useMemo, useState } from 'react'
import { Plus, Trash2 } from 'lucide-react'
import { loadWorkspace, updateWorkspace } from '../../api/store'

function formatDuration(minutes) {
  const m = Math.max(0, Math.round(Number(minutes) || 0))
  if (m < 60) return `${m} min`
  const hours = Math.floor(m / 60)
  const rest = m % 60
  return rest ? `${hours}h ${rest}m` : `${hours}h`
}

function formatDate(iso) {
  const date = new Date(iso)
  if (Number.isNaN(date.getTime())) return ''
  return date.toLocaleDateString(undefined, { month: 'short', day: 'numeric' })
}

export default function StudyTrackerSection({ onSaved }) {
  const [sessions, setSessions] = useState([])
  const [loading, setLoading] = useState(true)
  const [subject, setSubject] = useState('')
  const [minutes, setMinutes] = useState(30)
  const [error, setError] = useState('')
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    let active = true
    loadWorkspace()
      .then((ws) => {
        if (!active) return
        setSessions(ws.manualStudySessions || [])
      })
      .catch(() => {})
      .finally(() => {
        if (active) setLoading(false)
      })
    return () => { active = false }
  }, [])

  const weekMinutes = useMemo(() => {
    const now = new Date()
    const start = new Date(now)
    start.setHours(0, 0, 0, 0)
    start.setDate(now.getDate() - ((now.getDay() + 6) % 7))
    return sessions
      .filter((s) => new Date(s.startedAt) >= start)
      .reduce((sum, s) => sum + (Number(s.minutes) || 0), 0)
  }, [sessions])

  const totalMinutes = useMemo(
    () => sessions.reduce((sum, s) => sum + (Number(s.minutes) || 0), 0),
    [sessions],
  )

  const addSession = async (event) => {
    event.preventDefault()
    setError('')
    const mins = Number(minutes)
    if (!subject.trim()) return setError('Add what you studied.')
    if (!Number.isFinite(mins) || mins < 1 || mins > 1440) {
      return setError('Duration must be between 1 and 1440 minutes.')
    }

    setSaving(true)
    try {
      const created = {
        id: `log-${Date.now()}`,
        subject: subject.trim(),
        minutes: mins,
        startedAt: new Date().toISOString(),
        source: 'manual',
      }
      await updateWorkspace((ws) => {
        ws.manualStudySessions = [created, ...(ws.manualStudySessions || [])]
        return ws
      })
      setSessions((prev) => [created, ...prev])
      setSubject('')
      setMinutes(30)
      onSaved?.('Study session logged.')
    } catch (err) {
      setError(err?.message || 'Could not save that session.')
    } finally {
      setSaving(false)
    }
  }

  const removeSession = async (id) => {
    await updateWorkspace((ws) => {
      ws.manualStudySessions = (ws.manualStudySessions || []).filter((s) => s.id !== id)
      return ws
    })
    setSessions((prev) => prev.filter((s) => s.id !== id))
    onSaved?.('Study session removed.')
  }

  return (
    <div className="card-3d max-w-2xl space-y-5 rounded-2xl p-6">
      <div>
        <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-[var(--accent-text)]">Study tracker</p>
        <h2 className="mt-1 text-xl font-semibold text-[var(--text)]">Log your study time</h2>
        <p className="mt-1 text-xs text-[var(--muted)]">A quiet record of the hours you put in.</p>
      </div>

      <div className="grid grid-cols-2 gap-3">
        <div className="rounded-xl border border-[var(--border)]/15 bg-[var(--sidebar)] p-4">
          <p className="text-[11px] uppercase tracking-wider text-[var(--muted)]">This week</p>
          <p className="mt-1 text-2xl font-semibold text-[var(--text)]" style={{ fontFamily: 'var(--font-display)' }}>
            {formatDuration(weekMinutes)}
          </p>
        </div>
        <div className="rounded-xl border border-[var(--border)]/15 bg-[var(--sidebar)] p-4">
          <p className="text-[11px] uppercase tracking-wider text-[var(--muted)]">All time</p>
          <p className="mt-1 text-2xl font-semibold text-[var(--text)]" style={{ fontFamily: 'var(--font-display)' }}>
            {formatDuration(totalMinutes)}
          </p>
        </div>
      </div>

      <form onSubmit={addSession} className="space-y-3 border-t border-[var(--border)]/15 pt-4" noValidate>
        <div className="grid gap-3 sm:grid-cols-[1fr_140px]">
          <label className="grid gap-1.5 text-xs text-[var(--muted)]">
            What did you study?
            <input
              value={subject}
              onChange={(e) => setSubject(e.target.value)}
              placeholder="e.g. Pharmacology — chapter 4"
              maxLength={120}
              required
              className="input-recessed rounded-xl px-3.5 py-2 text-sm"
            />
          </label>
          <label className="grid gap-1.5 text-xs text-[var(--muted)]">
            Duration (min)
            <input
              type="number"
              min="1"
              max="1440"
              value={minutes}
              onChange={(e) => setMinutes(e.target.value)}
              required
              className="input-recessed rounded-xl px-3.5 py-2 text-sm"
            />
          </label>
        </div>
        {error && <p className="text-xs text-rose-300" role="alert">{error}</p>}
        <button type="submit" disabled={saving} className="btn-3d inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-bold">
          <Plus className="h-3.5 w-3.5" />
          {saving ? 'Saving…' : 'Log session'}
        </button>
      </form>

      <div className="border-t border-[var(--border)]/15 pt-4">
        <div className="mb-2 flex items-center justify-between">
          <h3 className="text-base font-semibold text-[var(--text)]">Recent sessions</h3>
          <span className="text-xs text-[var(--muted)]">{sessions.length} logged</span>
        </div>
        {loading ? (
          <p className="text-xs text-[var(--muted)]">Loading…</p>
        ) : sessions.length === 0 ? (
          <p className="text-xs text-[var(--muted)]">No sessions yet. Log your first study block above.</p>
        ) : (
          <ul className="space-y-2">
            {sessions.slice(0, 30).map((session) => (
              <li
                key={session.id}
                className="flex items-center justify-between gap-3 rounded-xl border border-[var(--border)]/12 bg-[var(--sidebar)] px-3.5 py-2.5"
              >
                <div className="min-w-0">
                  <p className="truncate text-sm text-[var(--text)]">{session.subject || 'General study'}</p>
                  <p className="text-xs text-[var(--muted)]">
                    {formatDate(session.startedAt)} · {formatDuration(session.minutes)}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => removeSession(session.id)}
                  aria-label={`Delete session: ${session.subject || 'general study'}`}
                  className="rounded-lg p-1.5 text-[var(--muted)] transition hover:bg-white/10 hover:text-rose-300"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  )
}
