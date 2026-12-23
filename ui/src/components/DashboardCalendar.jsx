import { useMemo, useState } from 'react'
import { ChevronLeft, ChevronRight, ArrowRight } from 'lucide-react'

const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']

const PILL_STYLES = {
  Deadline: 'border-rose-400/30 bg-rose-500/20 text-rose-200',
  Project: 'border-[var(--accent)]/50 bg-[var(--accent)]/25 text-[var(--text)]',
  Study: 'border-emerald-400/30 bg-emerald-500/20 text-emerald-200',
  Team: 'border-sky-400/30 bg-sky-500/20 text-sky-200',
  Client: 'border-amber-400/30 bg-amber-500/20 text-amber-200',
  Issue: 'border-sky-400/30 bg-sky-500/18 text-sky-200',
}

function toKey(year, month, day) {
  return `${year}-${String(month + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`
}

export default function DashboardCalendar({ events = [], projects = [], issues = [] }) {
  const today = new Date()
  const todayKey = toKey(today.getFullYear(), today.getMonth(), today.getDate())
  const [view, setView] = useState(() => ({ year: today.getFullYear(), month: today.getMonth() }))

  const monthLabel = useMemo(
    () => new Intl.DateTimeFormat('en-US', { month: 'long', year: 'numeric' }).format(new Date(view.year, view.month, 1)),
    [view.year, view.month],
  )

  const itemsByDate = useMemo(() => {
    const map = {}
    const push = (dateStr, item) => {
      if (!dateStr) return
      const key = dateStr.slice(0, 10)
      if (!map[key]) map[key] = []
      map[key].push(item)
    }

    events.forEach((ev) => {
      push(ev.date, {
        id: `ev-${ev.id}`,
        title: ev.title,
        kind: ev.category || 'Study',
        href: '#/calendar',
      })
    })

    projects.forEach((project) => {
      push(project.due, {
        id: `proj-${project.id}`,
        title: `${project.name} due`,
        kind: 'Project',
        href: `#/projects/${encodeURIComponent(project.id)}/board`,
      })
    })

    issues.forEach((issue) => {
      if (issue.status === 'Done') return
      push(issue.due, {
        id: `issue-${issue.id}`,
        title: issue.title,
        kind: issue.priority === 'Urgent' ? 'Deadline' : 'Issue',
        href: `#/projects/${encodeURIComponent(issue.projectId)}/issues/${encodeURIComponent(issue.id)}`,
      })
    })

    return map
  }, [events, projects, issues])

  const cells = useMemo(() => {
    const firstDay = new Date(view.year, view.month, 1)
    const startWeekday = firstDay.getDay()
    const daysInMonth = new Date(view.year, view.month + 1, 0).getDate()
    const daysInPrevMonth = new Date(view.year, view.month, 0).getDate()

    const grid = []
    // Leading days from previous month
    for (let i = startWeekday - 1; i >= 0; i--) {
      const day = daysInPrevMonth - i
      const prevDate = new Date(view.year, view.month - 1, day)
      grid.push({
        day,
        inMonth: false,
        key: toKey(prevDate.getFullYear(), prevDate.getMonth(), day),
      })
    }
    // Current month days
    for (let day = 1; day <= daysInMonth; day++) {
      grid.push({
        day,
        inMonth: true,
        key: toKey(view.year, view.month, day),
      })
    }
    // Trailing days to complete the final row (multiple of 7)
    const remainder = grid.length % 7
    if (remainder !== 0) {
      const needed = 7 - remainder
      for (let day = 1; day <= needed; day++) {
        const nextDate = new Date(view.year, view.month + 1, day)
        grid.push({
          day,
          inMonth: false,
          key: toKey(nextDate.getFullYear(), nextDate.getMonth(), day),
        })
      }
    }
    return grid
  }, [view.year, view.month])

  const shiftMonth = (delta) => {
    setView((prev) => {
      const next = new Date(prev.year, prev.month + delta, 1)
      return { year: next.getFullYear(), month: next.getMonth() }
    })
  }

  return (
    <section aria-labelledby="dashboard-calendar-title" className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 id="dashboard-calendar-title" className="text-lg font-semibold text-[var(--text)]">
          Calendar overview
        </h2>
        <div className="flex items-center gap-2">
          <div className="inline-flex items-center gap-1 rounded-xl border border-[var(--border)]/20 bg-[var(--sidebar)] p-0.5">
            <button
              type="button"
              onClick={() => shiftMonth(-1)}
              className="rounded-lg p-1.5 text-[var(--muted)] transition hover:bg-[var(--surface)] hover:text-[var(--text)]"
              aria-label="Previous month"
            >
              <ChevronLeft className="h-3.5 w-3.5" />
            </button>
            <span className="min-w-[120px] px-1 text-center text-xs font-medium text-[var(--text)]">
              {monthLabel}
            </span>
            <button
              type="button"
              onClick={() => shiftMonth(1)}
              className="rounded-lg p-1.5 text-[var(--muted)] transition hover:bg-[var(--surface)] hover:text-[var(--text)]"
              aria-label="Next month"
            >
              <ChevronRight className="h-3.5 w-3.5" />
            </button>
          </div>
          <a
            href="#/calendar"
            className="inline-flex items-center gap-1 text-xs font-medium text-[var(--accent-text)] no-underline transition hover:text-[var(--text)]"
          >
            Full calendar <ArrowRight className="h-3 w-3" />
          </a>
        </div>
      </div>

      <div className="dashboard-prism overflow-hidden rounded-2xl">
        <div className="overflow-x-auto">
          <div className="min-w-[640px]">
            {/* Weekday headers */}
            <div className="grid grid-cols-7 border-b border-[var(--border)]/18 bg-[var(--sidebar)]">
              {WEEKDAYS.map((day) => (
                <div
                  key={day}
                  className="border-r border-[var(--border)]/14 px-3 py-2.5 text-[11px] font-semibold uppercase tracking-wider text-[var(--muted)] last:border-r-0"
                >
                  {day}
                </div>
              ))}
            </div>

            {/* Day grid */}
            <div className="grid grid-cols-7">
              {cells.map((cell, idx) => {
                const isToday = cell.key === todayKey
                const dayItems = itemsByDate[cell.key] || []
                const visibleItems = dayItems.slice(0, 2)
                const extraCount = dayItems.length - visibleItems.length

                return (
                  <div
                    key={cell.key}
                    className={`min-h-[96px] border-b border-r border-[var(--border)]/14 p-2 transition hover:bg-[var(--surface-raised)]/60 ${
                      (idx + 1) % 7 === 0 ? 'border-r-0' : ''
                    } ${cell.inMonth ? 'bg-[var(--surface)]' : 'bg-[var(--sidebar)]/70'}`}
                  >
                    <div className="flex items-center justify-between">
                      <span
                        className={`inline-flex h-6 min-w-[24px] items-center justify-center rounded-full px-1 text-xs font-semibold ${
                          isToday
                            ? 'bg-[var(--accent)] text-[var(--accent-soft-text)]'
                            : cell.inMonth
                              ? 'text-[var(--text)]'
                              : 'text-[var(--muted)]/55'
                        }`}
                      >
                        {cell.day}
                      </span>
                    </div>

                    <div className="mt-1.5 space-y-1">
                      {visibleItems.map((item) => (
                        <a
                          key={item.id}
                          href={item.href}
                          title={item.title}
                          className={`block truncate rounded-md border px-1.5 py-0.5 text-[10px] font-medium no-underline transition hover:brightness-115 ${
                            PILL_STYLES[item.kind] || PILL_STYLES.Study
                          }`}
                        >
                          {item.title}
                        </a>
                      ))}
                      {extraCount > 0 && (
                        <a
                          href="#/calendar"
                          className="block px-1 text-[10px] font-medium text-[var(--muted)] no-underline hover:text-[var(--accent-text)]"
                        >
                          +{extraCount} more
                        </a>
                      )}
                    </div>
                  </div>
                )
              })}
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}
