import { useMemo, useState } from 'react'
import { Check } from 'lucide-react'

function toDateKey(date) {
  const y = date.getFullYear()
  const m = String(date.getMonth() + 1).padStart(2, '0')
  const d = String(date.getDate()).padStart(2, '0')
  return `${y}-${m}-${d}`
}

function parseLocalDate(dateStr) {
  if (!dateStr || typeof dateStr !== 'string') return null
  const match = dateStr.match(/^(\d{4})-(\d{2})-(\d{2})/)
  if (!match) return null
  return new Date(Number(match[1]), Number(match[2]) - 1, Number(match[3]))
}

function parseMinutes(timeStr) {
  if (!timeStr || typeof timeStr !== 'string' || !timeStr.includes(':')) return 9 * 60
  const [h, m] = timeStr.split(':').map(Number)
  return (Number.isFinite(h) ? h : 9) * 60 + (Number.isFinite(m) ? m : 0)
}

function formatRange(timeStr, durationMin = 60) {
  const start = parseMinutes(timeStr)
  const end = start + (Number(durationMin) || 60)
  const fmt = (mins) => `${String(Math.floor(mins / 60) % 24).padStart(2, '0')}:${String(mins % 60).padStart(2, '0')}`
  return `${fmt(start)} to ${fmt(end)}`
}

function formatCountdown(event, now, todayKey, tomorrowKey) {
  const timeRange = formatRange(event.time, event.duration)
  if (event.date === todayKey) {
    const startMins = parseMinutes(event.time)
    const nowMins = now.getHours() * 60 + now.getMinutes()
    const diff = startMins - nowMins
    if (diff > 0 && diff < 60) return `${timeRange}, starts in ${diff} minute${diff === 1 ? '' : 's'}`
    if (diff >= 60) {
      const hrs = Math.round(diff / 60)
      return `${timeRange}, starts in ${hrs} hour${hrs === 1 ? '' : 's'}`
    }
    if (diff <= 0 && diff > -(Number(event.duration) || 60)) return `${timeRange}, in progress`
    return `${timeRange}, today`
  }
  if (event.date === tomorrowKey) return `${timeRange}, tomorrow`
  const d = parseLocalDate(event.date)
  if (!d) return timeRange
  const dayLabel = d.toLocaleDateString(undefined, { weekday: 'short', month: 'short', day: 'numeric' })
  return `${timeRange}, ${dayLabel}`
}

function priorityStyle(priority) {
  switch (priority) {
    case 'Urgent':
    case 'High':
      return 'bg-[#B45448]/20 text-[#E49A90]'
    case 'Medium':
      return 'bg-[#C4A152]/20 text-[#E5CE96]'
    case 'Low':
    default:
      return 'bg-[#446955]/25 text-[#9CC2AC]'
  }
}

export default function TaskViewCard({
  issues = [],
  events = [],
  isStudent = false,
  onToggleIssue,
}) {
  const [expanded, setExpanded] = useState({
    overdue: false,
    today: true,
    tomorrow: true,
    week: true,
  })
  const [busyId, setBusyId] = useState(null)

  const now = useMemo(() => new Date(), [])
  const todayStart = useMemo(() => new Date(now.getFullYear(), now.getMonth(), now.getDate()), [now])
  const todayKey = useMemo(() => toDateKey(todayStart), [todayStart])
  const tomorrowKey = useMemo(() => {
    const d = new Date(todayStart)
    d.setDate(d.getDate() + 1)
    return toDateKey(d)
  }, [todayStart])
  const weekEndKey = useMemo(() => {
    const d = new Date(todayStart)
    d.setDate(d.getDate() + 7)
    return toDateKey(d)
  }, [todayStart])

  const { overdue, today, tomorrow, week } = useMemo(() => {
    const open = issues.filter((i) => i.status !== 'Done')
    const buckets = { overdue: [], today: [], tomorrow: [], week: [] }

    for (const issue of open) {
      if (!issue.due) continue
      const key = issue.due.slice(0, 10)
      if (!/^\d{4}-\d{2}-\d{2}$/.test(key)) continue
      if (key < todayKey) buckets.overdue.push(issue)
      else if (key === todayKey) buckets.today.push(issue)
      else if (key === tomorrowKey) buckets.tomorrow.push(issue)
      else if (key <= weekEndKey) buckets.week.push(issue)
    }

    const byPriority = { Urgent: 0, High: 1, Medium: 2, Low: 3 }
    const sorter = (a, b) => {
      const dateCmp = (a.due || '').localeCompare(b.due || '')
      if (dateCmp !== 0) return dateCmp
      return (byPriority[a.priority] ?? 2) - (byPriority[b.priority] ?? 2)
    }

    buckets.overdue.sort(sorter)
    buckets.today.sort(sorter)
    buckets.tomorrow.sort(sorter)
    buckets.week.sort(sorter)
    return buckets
  }, [issues, todayKey, tomorrowKey, weekEndKey])

  const todayEvents = useMemo(
    () => events.filter((e) => e.date === todayKey),
    [events, todayKey],
  )

  const nextUpEvent = useMemo(() => {
    const nowMins = now.getHours() * 60 + now.getMinutes()
    const upcoming = events
      .filter((e) => e.date && e.date >= todayKey)
      .sort((a, b) => {
        if (a.date !== b.date) return a.date.localeCompare(b.date)
        return parseMinutes(a.time) - parseMinutes(b.time)
      })

    const activeOrFutureToday = upcoming.find((e) => {
      if (e.date !== todayKey) return true
      const endMins = parseMinutes(e.time) + (Number(e.duration) || 60)
      return endMins > nowMins
    })
    return activeOrFutureToday || upcoming[0] || null
  }, [events, todayKey, now])

  const handleToggle = async (issue) => {
    if (!onToggleIssue || busyId === issue.id) return
    setBusyId(issue.id)
    try {
      await onToggleIssue(issue)
    } finally {
      setBusyId(null)
    }
  }

  const toggleSection = (key) => {
    setExpanded((prev) => ({ ...prev, [key]: !prev[key] }))
  }

  const sections = [
    { key: 'overdue', label: 'Overdue', items: overdue },
    { key: 'today', label: 'Today', items: today },
    { key: 'tomorrow', label: 'Tomorrow', items: tomorrow },
    { key: 'week', label: 'This week', items: week },
  ]

  const hasAnyScheduled = sections.some((s) => s.items.length > 0)

  return (
    <div className="dashboard-prism flex flex-col rounded-2xl p-5">
      {/* Top summary counts */}
      <div className="flex flex-wrap items-baseline gap-x-5 gap-y-2">
        <div className="flex items-baseline gap-1.5">
          <span
            className="text-2xl font-medium leading-none text-[#7DAE90]"
            style={{ fontFamily: 'var(--font-display)' }}
          >
            {today.length}
          </span>
          <span className="text-xs text-[var(--muted)]">
            {today.length === 1 ? 'task today' : 'tasks today'}
          </span>
        </div>

        <div className="flex items-baseline gap-1.5">
          <span
            className="text-2xl font-medium leading-none text-[#D88276]"
            style={{ fontFamily: 'var(--font-display)' }}
          >
            {overdue.length}
          </span>
          <span className="text-xs text-[var(--muted)]">overdue</span>
        </div>

        <div className="flex items-baseline gap-1.5">
          <span
            className="text-2xl font-medium leading-none text-[var(--text)]/80"
            style={{ fontFamily: 'var(--font-display)' }}
          >
            {todayEvents.length}
          </span>
          <span className="text-xs text-[var(--muted)]">
            {isStudent
              ? (todayEvents.length === 1 ? 'class' : 'classes')
              : (todayEvents.length === 1 ? 'event' : 'events')}
          </span>
        </div>
      </div>

      {/* Next up */}
      <div className="mt-5">
        <p
          className="text-sm font-medium text-[#7DAE90]"
          style={{ fontFamily: 'var(--font-display)' }}
        >
          Next up
        </p>
        {nextUpEvent ? (
          <>
            <h2 className="mt-0.5 text-[24px] font-medium leading-tight text-[var(--text)]">
              {nextUpEvent.title}
            </h2>
            <p className="mt-1 text-xs text-[var(--muted)]">
              {formatCountdown(nextUpEvent, now, todayKey, tomorrowKey)}
            </p>
          </>
        ) : (
          <p className="mt-1 text-sm text-[var(--muted)]">
            No upcoming {isStudent ? 'classes' : 'events'} scheduled.
          </p>
        )}
      </div>

      {/* Tasks by due date */}
      <div className="mt-6">
        <div className="flex items-center justify-between gap-2">
          <h3 className="text-[16px] font-medium text-[var(--muted)]">Tasks by due date</h3>
          <a
            href="#/my-work"
            className="text-[11px] font-medium text-[var(--accent-text)] no-underline hover:underline"
          >
            All work
          </a>
        </div>

        {!hasAnyScheduled ? (
          <p className="mt-3 text-xs text-[var(--muted)]">
            No open tasks due today or this week.
          </p>
        ) : (
          <div className="mt-2.5 space-y-2.5">
            {sections.map(({ key, label, items }) => {
              if (items.length === 0) return null
              const isOpen = expanded[key]
              return (
                <div key={key}>
                  <button
                    type="button"
                    onClick={() => toggleSection(key)}
                    aria-expanded={isOpen}
                    className="flex w-full items-center gap-1.5 py-1 text-left text-[15px] text-[var(--muted)] transition hover:text-[var(--text)]"
                    style={{ fontFamily: 'var(--font-display)' }}
                  >
                    <span className="inline-block w-2.5 text-[10px] leading-none" aria-hidden="true">
                      {isOpen ? '▾' : '▸'}
                    </span>
                    <span>{label}</span>
                    <span
                      className="ml-0.5 text-xs text-[var(--muted)]/80"
                      style={{ fontFamily: 'var(--font-body)' }}
                    >
                      {items.length}
                    </span>
                  </button>

                  {isOpen && (
                    <ul className="mt-0.5 divide-y divide-[var(--border)]/12">
                      {items.map((task) => {
                        const isDone = task.status === 'Done'
                        return (
                          <li key={task.id} className="flex items-center justify-between gap-3 py-2.5">
                            <div className="flex min-w-0 items-center gap-2.5">
                              <button
                                type="button"
                                onClick={() => handleToggle(task)}
                                disabled={busyId === task.id}
                                aria-label={`Mark "${task.title}" as ${isDone ? 'todo' : 'done'}`}
                                className={`grid h-[18px] w-[18px] shrink-0 place-items-center rounded-full border-[1.5px] transition ${
                                  isDone
                                    ? 'border-[var(--accent)] bg-[var(--accent)] text-[var(--accent-soft-text)]'
                                    : 'border-[var(--muted)]/80 hover:border-[var(--accent)]'
                                } disabled:opacity-50`}
                              >
                                {isDone && <Check className="h-2.5 w-2.5" strokeWidth={3} />}
                              </button>
                              <span className={`truncate text-sm text-[var(--text)] ${isDone ? 'line-through opacity-55' : ''}`}>
                                {task.title}
                              </span>
                            </div>

                            <span
                              className={`shrink-0 rounded-full px-2.5 py-0.5 text-[11px] font-medium ${priorityStyle(task.priority)}`}
                            >
                              {task.priority || 'Medium'}
                            </span>
                          </li>
                        )
                      })}
                    </ul>
                  )}
                </div>
              )
            })}
          </div>
        )}
      </div>
    </div>
  )
}
