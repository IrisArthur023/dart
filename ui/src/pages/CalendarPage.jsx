import { useCallback, useEffect, useMemo, useState } from 'react'
import {
  ChevronLeft,
  ChevronRight,
  Plus,
  RefreshCw,
  Search,
  Trash2,
  X,
  Link2,
  Unlink,
  Calendar as CalendarIcon,
} from 'lucide-react'
import SurgeShell from '../components/SurgeShell'
import { getAccount } from '../api/auth'
import { api } from '../api/endpoints'
import { loadWorkspace } from '../api/store'

const HOURS = Array.from({ length: 12 }, (_, i) => i + 8) // 08:00 - 19:00
const HOUR_HEIGHT = 56
const WEEKDAYS_SHORT = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']
const WEEKDAYS_MINI = ['M', 'T', 'W', 'T', 'F', 'S', 'S']

const CATEGORIES = [
  { key: 'Study', label: 'Study sessions', dot: '#446955', card: 'bg-[var(--accent)]/20 border-l-[var(--accent)] text-[var(--text)]' },
  { key: 'Project', label: 'Projects', dot: '#60a5fa', card: 'bg-[#172538]/90 border-l-[#60a5fa] text-[#dbeafe]' },
  { key: 'Deadline', label: 'Deadlines', dot: '#fbbf24', card: 'bg-[#352817]/90 border-l-[#fbbf24] text-[#fde68a]' },
  { key: 'Team', label: 'Team / Client', dot: '#34d399', card: 'bg-[#15332b]/90 border-l-[#34d399] text-[#a7f3d0]' },
]

function categoryMeta(category) {
  if (category === 'Client') return CATEGORIES[3]
  return CATEGORIES.find((c) => c.key === category) || CATEGORIES[0]
}

function toDateKey(date) {
  const y = date.getFullYear()
  const m = String(date.getMonth() + 1).padStart(2, '0')
  const d = String(date.getDate()).padStart(2, '0')
  return `${y}-${m}-${d}`
}

function startOfWeekMon(date) {
  const d = new Date(date.getFullYear(), date.getMonth(), date.getDate())
  const day = d.getDay() // 0 = Sun, 1 = Mon ...
  const diff = day === 0 ? -6 : 1 - day
  d.setDate(d.getDate() + diff)
  return d
}

function parseTimeToMinutes(timeStr) {
  if (!timeStr || !timeStr.includes(':')) return 9 * 60
  const [h, m] = timeStr.split(':').map(Number)
  return (Number.isFinite(h) ? h : 9) * 60 + (Number.isFinite(m) ? m : 0)
}

function formatRange(timeStr, durationMin = 60) {
  const start = parseTimeToMinutes(timeStr)
  const end = start + durationMin
  const fmt = (mins) => `${String(Math.floor(mins / 60) % 24).padStart(2, '0')}:${String(mins % 60).padStart(2, '0')}`
  return `${fmt(start)} to ${fmt(end)}`
}

export default function CalendarPage({ route }) {
  const account = getAccount()
  const today = useMemo(() => new Date(), [])
  const todayKey = useMemo(() => toDateKey(today), [today])

  const [events, setEvents] = useState([])
  const [syncStatus, setSyncStatus] = useState({ connected: false, provider: 'Google Calendar', lastSyncedAt: null })
  const [selectedDate, setSelectedDate] = useState(() => new Date())
  const [miniMonth, setMiniMonth] = useState(() => ({ year: today.getFullYear(), month: today.getMonth() }))
  const [visibleCategories, setVisibleCategories] = useState(() => ({
    Study: true,
    Project: true,
    Deadline: true,
    Team: true,
  }))
  const [viewMode, setViewMode] = useState('week')
  const [searchOpen, setSearchOpen] = useState(false)
  const [searchQuery, setSearchQuery] = useState('')
  const [panelOpen, setPanelOpen] = useState(true)

  // Right-side "New task" panel state
  const [title, setTitle] = useState('')
  const [notes, setNotes] = useState('')
  const [time, setTime] = useState('10:30')
  const [duration, setDuration] = useState('45')
  const [category, setCategory] = useState('Study')
  const [notifyMe, setNotifyMe] = useState(true)

  const load = useCallback(async () => {
    const ws = await loadWorkspace()
    setEvents(ws.calendarEvents || [])
    setSyncStatus(ws.integrations?.calendar || { connected: false, provider: 'Google Calendar', lastSyncedAt: null })
  }, [])

  useEffect(() => {
    load().catch(() => {})
  }, [load])

  const weekDays = useMemo(() => {
    const start = startOfWeekMon(selectedDate)
    return Array.from({ length: 7 }, (_, i) => {
      const d = new Date(start.getFullYear(), start.getMonth(), start.getDate() + i)
      return { date: d, key: toDateKey(d), label: WEEKDAYS_SHORT[i], dayNum: d.getDate() }
    })
  }, [selectedDate])

  const rangeLabel = useMemo(() => {
    const first = weekDays[0].date
    const last = weekDays[6].date
    const fmtMonth = (d) => d.toLocaleString('en-US', { month: 'short' })
    if (first.getMonth() === last.getMonth()) {
      return `${fmtMonth(first)} ${first.getFullYear()}`
    }
    return `${fmtMonth(first)} – ${fmtMonth(last)} ${last.getFullYear()}`
  }, [weekDays])

  const miniCells = useMemo(() => {
    const firstOfMonth = new Date(miniMonth.year, miniMonth.month, 1)
    const start = startOfWeekMon(firstOfMonth)
    return Array.from({ length: 35 }, (_, i) => {
      const d = new Date(start.getFullYear(), start.getMonth(), start.getDate() + i)
      return {
        date: d,
        key: toDateKey(d),
        dayNum: d.getDate(),
        inMonth: d.getMonth() === miniMonth.month,
      }
    })
  }, [miniMonth])

  const eventDateSet = useMemo(() => new Set(events.map((e) => (e.date || '').slice(0, 10))), [events])

  const filteredEvents = useMemo(() => {
    const q = searchQuery.trim().toLowerCase()
    return events.filter((ev) => {
      const catKey = ev.category === 'Client' ? 'Team' : (ev.category || 'Study')
      if (!visibleCategories[catKey]) return false
      if (q && !ev.title.toLowerCase().includes(q) && !(ev.notes || '').toLowerCase().includes(q)) return false
      return true
    })
  }, [events, visibleCategories, searchQuery])

  const wordCount = useMemo(
    () => (notes.trim() ? notes.trim().split(/\s+/).length : 0),
    [notes],
  )

  const handleSelectDate = (date) => {
    setSelectedDate(date)
    setMiniMonth({ year: date.getFullYear(), month: date.getMonth() })
  }

  const shiftWeek = (delta) => {
    const next = new Date(selectedDate.getFullYear(), selectedDate.getMonth(), selectedDate.getDate() + delta * 7)
    handleSelectDate(next)
  }

  const handleAddTask = async (e) => {
    e.preventDefault()
    if (!title.trim()) return
    await api.calendar.createEvent({
      title: title.trim(),
      date: toDateKey(selectedDate),
      time,
      category,
      duration: Number(duration) || 60,
      notes: notes.trim(),
    })
    setTitle('')
    setNotes('')
    await load()
  }

  const selectedDateLabel = selectedDate.toLocaleDateString('en-US', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
  })

  const currentMinutes = today.getHours() * 60 + today.getMinutes()
  const nowLineTop = ((currentMinutes - 8 * 60) / 60) * HOUR_HEIGHT
  const showNowLine = nowLineTop >= 0 && nowLineTop <= HOURS.length * HOUR_HEIGHT

  return (
    <SurgeShell route={route} account={account}>
      <div className="flex min-h-0 flex-1 flex-col overflow-hidden border-y border-[var(--border)]/20 bg-[var(--surface)] text-[var(--text)]">
        {/* Calendar Top Toolbar */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--border)]/20 bg-[var(--sidebar)] px-4 py-3">
          <div className="flex flex-wrap items-center gap-3">
            <div className="flex items-center gap-2 pr-2">
              <CalendarIcon className="h-5 w-5 text-[var(--accent-text)]" />
              <h1 className="text-2xl font-normal tracking-normal text-[var(--text)]">Calendar</h1>
            </div>

            <button
              type="button"
              onClick={() => handleSelectDate(new Date())}
              className="btn-glass rounded-full px-3.5 py-1 text-xs font-medium"
            >
              Today
            </button>

            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={() => shiftWeek(-1)}
                aria-label="Previous week"
                className="rounded-full p-1 text-[var(--muted)] transition hover:bg-[var(--surface)] hover:text-[var(--text)]"
              >
                <ChevronLeft className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={() => shiftWeek(1)}
                aria-label="Next week"
                className="rounded-full p-1 text-[var(--muted)] transition hover:bg-[var(--surface)] hover:text-[var(--text)]"
              >
                <ChevronRight className="h-4 w-4" />
              </button>
            </div>

            <span className="text-lg text-[var(--text)]" style={{ fontFamily: 'var(--font-display)' }}>
              {rangeLabel}
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {searchOpen && (
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Filter events…"
                className="input-recessed rounded-full px-3 py-1 text-xs"
              />
            )}
            <button
              type="button"
              onClick={() => setSearchOpen((v) => !v)}
              aria-label="Search calendar"
              className="rounded-full p-1.5 text-[var(--muted)] transition hover:bg-[var(--surface)] hover:text-[var(--text)]"
            >
              <Search className="h-4 w-4" />
            </button>

            <select
              value={viewMode}
              onChange={(e) => setViewMode(e.target.value)}
              aria-label="Calendar view mode"
              className="input-recessed rounded-full px-3 py-1 text-xs"
            >
              <option value="week">Week</option>
              <option value="agenda">Agenda</option>
            </select>

            {syncStatus.connected ? (
              <>
                <button
                  type="button"
                  onClick={async () => { await api.calendar.sync(); await load() }}
                  className="btn-glass inline-flex items-center gap-1 rounded-full px-3 py-1 text-xs text-[var(--accent-text)]"
                >
                  <RefreshCw className="h-3 w-3" /> Sync
                </button>
                <button
                  type="button"
                  onClick={async () => { await api.calendar.disconnect(); await load() }}
                  className="btn-glass inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs text-[var(--muted)] hover:text-rose-300"
                  aria-label="Disconnect Google Calendar"
                >
                  <Unlink className="h-3 w-3" />
                </button>
              </>
            ) : (
              <button
                type="button"
                onClick={async () => { await api.calendar.connect(); await load() }}
                className="btn-glass inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs"
              >
                <Link2 className="h-3 w-3" /> Connect
              </button>
            )}
          </div>
        </div>

        {/* Main 3-Column Body */}
        <div className="grid min-h-0 flex-1 lg:grid-cols-[228px_minmax(0,1fr)_auto]">
          {/* Left Panel */}
          <aside className="flex flex-col gap-6 border-b border-[var(--border)]/20 bg-[var(--sidebar)] p-4 lg:border-b-0 lg:border-r">
            <button
              type="button"
              onClick={() => setPanelOpen(true)}
              className="btn-3d flex w-full items-center justify-center gap-1.5 rounded-full px-4 py-2.5 text-sm font-semibold"
            >
              <Plus className="h-4 w-4" />
              <span>New task</span>
            </button>

            {/* Mini Month Calendar */}
            <div>
              <div className="mb-3 flex items-center justify-between">
                <h2 className="text-base text-[var(--text)]">
                  {new Date(miniMonth.year, miniMonth.month, 1).toLocaleString('en-US', { month: 'long', year: 'numeric' })}
                </h2>
                <div className="flex items-center gap-0.5">
                  <button
                    type="button"
                    onClick={() => setMiniMonth((m) => {
                      const d = new Date(m.year, m.month - 1, 1)
                      return { year: d.getFullYear(), month: d.getMonth() }
                    })}
                    className="rounded p-1 text-[var(--muted)] transition hover:bg-[var(--surface)] hover:text-[var(--text)]"
                    aria-label="Previous month"
                  >
                    <ChevronLeft className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setMiniMonth((m) => {
                      const d = new Date(m.year, m.month + 1, 1)
                      return { year: d.getFullYear(), month: d.getMonth() }
                    })}
                    className="rounded p-1 text-[var(--muted)] transition hover:bg-[var(--surface)] hover:text-[var(--text)]"
                    aria-label="Next month"
                  >
                    <ChevronRight className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-7 gap-y-1 text-center text-[11px]">
                {WEEKDAYS_MINI.map((label, i) => (
                  <span key={i} className="pb-1 text-[var(--muted)]">{label}</span>
                ))}
                {miniCells.map((cell) => {
                  const isSelected = cell.key === toDateKey(selectedDate)
                  const hasEvent = eventDateSet.has(cell.key)
                  return (
                    <button
                      key={cell.key}
                      type="button"
                      onClick={() => handleSelectDate(cell.date)}
                      className={`relative mx-auto flex h-7 w-7 flex-col items-center justify-center rounded-full text-xs transition ${
                        isSelected
                          ? 'bg-[var(--accent)] font-bold text-[var(--accent-soft-text)]'
                          : cell.inMonth
                            ? 'text-[var(--text)] hover:bg-[var(--surface)]'
                            : 'text-[var(--muted)]/55 hover:bg-[var(--surface)]/50'
                      }`}
                    >
                      <span>{cell.dayNum}</span>
                      {hasEvent && !isSelected && (
                        <span className="absolute bottom-0.5 h-1 w-1 rounded-full bg-[var(--accent-text)]" />
                      )}
                    </button>
                  )
                })}
              </div>
            </div>

            {/* Category Filters */}
            <div>
              <h3 className="mb-3 text-base text-[var(--text)]">My calendars</h3>
              <div className="space-y-2.5">
                {CATEGORIES.map((cat) => (
                  <label key={cat.key} className="flex cursor-pointer items-center gap-2.5 text-sm text-[var(--text)]/90">
                    <input
                      type="checkbox"
                      checked={Boolean(visibleCategories[cat.key])}
                      onChange={(e) => setVisibleCategories((prev) => ({ ...prev, [cat.key]: e.target.checked }))}
                      className="h-4 w-4 rounded accent-[var(--accent)]"
                      style={{ accentColor: cat.dot }}
                    />
                    <span>{cat.label}</span>
                  </label>
                ))}
              </div>
            </div>

            <p className="mt-auto pt-4 text-[11px] leading-relaxed text-[var(--muted)]">
              {syncStatus.connected
                ? `Synced with ${syncStatus.provider}${syncStatus.lastSyncedAt ? ` · ${new Date(syncStatus.lastSyncedAt).toLocaleTimeString()}` : ''}.`
                : 'Local calendar active. Connect Google Calendar above to sync.'}
            </p>
          </aside>

          {/* Center Grid / Agenda */}
          <div className="min-h-0 min-w-0 overflow-auto bg-[var(--background)]">
            {viewMode === 'week' ? (
              <div className="min-w-[680px]">
                {/* Day Headers */}
                <div className="grid grid-cols-[54px_repeat(7,1fr)] border-b border-[var(--border)]/18">
                  <div className="border-r border-[var(--border)]/18 p-2 text-[10px] text-[var(--muted)]" />
                  {weekDays.map((day) => {
                    const isSelected = day.key === toDateKey(selectedDate)
                    return (
                      <button
                        key={day.key}
                        type="button"
                        onClick={() => handleSelectDate(day.date)}
                        className={`flex flex-col items-center gap-1 border-r border-[var(--border)]/18 py-2.5 transition last:border-r-0 ${
                          isSelected ? 'bg-[var(--surface)]' : 'hover:bg-[var(--surface)]/40'
                        }`}
                      >
                        <span className="text-[11px] text-[var(--muted)]">{day.label}</span>
                        <span
                          className={`grid h-8 w-8 place-items-center rounded-full text-sm font-medium ${
                            isSelected
                              ? 'bg-[var(--accent)] font-bold text-[var(--accent-soft-text)]'
                              : 'text-[var(--text)]'
                          }`}
                        >
                          {day.dayNum}
                        </span>
                      </button>
                    )
                  })}
                </div>

                {/* All-day Strip */}
                <div className="grid grid-cols-[54px_repeat(7,1fr)] border-b border-[var(--border)]/18 text-[10px] text-[var(--muted)]">
                  <div className="border-r border-[var(--border)]/18 px-2 py-1.5">All day</div>
                  {weekDays.map((day) => (
                    <div key={day.key} className="min-h-[26px] border-r border-[var(--border)]/18 last:border-r-0" />
                  ))}
                </div>

                {/* Hourly Grid */}
                <div className="relative grid grid-cols-[54px_repeat(7,1fr)]">
                  {/* Time Labels */}
                  <div className="border-r border-[var(--border)]/18">
                    {HOURS.map((hour) => (
                      <div
                        key={hour}
                        style={{ height: HOUR_HEIGHT }}
                        className="pr-2 pt-1 text-right text-[10px] text-[var(--muted)]"
                      >
                        {String(hour).padStart(2, '0')}:00
                      </div>
                    ))}
                  </div>

                  {/* Day Columns */}
                  {weekDays.map((day) => {
                    const isSelected = day.key === toDateKey(selectedDate)
                    const isToday = day.key === todayKey
                    const dayEvents = filteredEvents.filter((ev) => (ev.date || '').slice(0, 10) === day.key)

                    return (
                      <div
                        key={day.key}
                        className={`relative border-r border-[var(--border)]/18 last:border-r-0 ${
                          isSelected ? 'bg-[var(--surface)]/55' : ''
                        }`}
                        style={{ height: HOURS.length * HOUR_HEIGHT }}
                      >
                        {HOURS.map((hour) => (
                          <button
                            key={hour}
                            type="button"
                            onClick={() => {
                              handleSelectDate(day.date)
                              setTime(`${String(hour).padStart(2, '0')}:00`)
                              setPanelOpen(true)
                            }}
                            aria-label={`Add task on ${day.key} at ${hour}:00`}
                            style={{ height: HOUR_HEIGHT }}
                            className="block w-full border-b border-[var(--border)]/14 text-left transition hover:bg-[var(--surface)]/35"
                          />
                        ))}

                        {/* Current time indicator line */}
                        {isToday && showNowLine && (
                          <div
                            style={{ top: nowLineTop }}
                            className="pointer-events-none absolute left-0 right-0 z-20 flex items-center"
                          >
                            <span className="-ml-1 h-2 w-2 rounded-full bg-[#fb7185]" />
                            <div className="h-[1.5px] flex-1 bg-[#fb7185]" />
                          </div>
                        )}

                        {/* Events */}
                        {dayEvents.map((ev) => {
                          const startMin = parseTimeToMinutes(ev.time)
                          const dur = Number(ev.duration) || 60
                          const top = Math.max(2, ((startMin - 8 * 60) / 60) * HOUR_HEIGHT)
                          const height = Math.max(36, (dur / 60) * HOUR_HEIGHT - 3)
                          const meta = categoryMeta(ev.category)
                          return (
                            <div
                              key={ev.id}
                              style={{ top, height }}
                              className={`group absolute left-1 right-1 z-10 overflow-hidden rounded-lg border-l-[3px] px-2 py-1.5 text-left ${meta.card}`}
                            >
                              <div className="flex items-start justify-between gap-1">
                                <p className="truncate text-xs font-semibold leading-tight">{ev.title}</p>
                                <button
                                  type="button"
                                  onClick={async (e) => {
                                    e.stopPropagation()
                                    await api.calendar.deleteEvent(ev.id)
                                    await load()
                                  }}
                                  aria-label={`Delete ${ev.title}`}
                                  className="shrink-0 opacity-0 transition hover:text-rose-300 group-hover:opacity-100"
                                >
                                  <Trash2 className="h-3 w-3" />
                                </button>
                              </div>
                              <p className="mt-0.5 text-[10px] opacity-75">{formatRange(ev.time, dur)}</p>
                            </div>
                          )
                        })}
                      </div>
                    )
                  })}
                </div>
              </div>
            ) : (
              <div className="space-y-3 p-5">
                {filteredEvents.map((ev) => {
                  const meta = categoryMeta(ev.category)
                  return (
                    <article key={ev.id} className={`flex items-start justify-between gap-3 rounded-xl border-l-[3px] p-4 ${meta.card}`}>
                      <div>
                        <h3 className="text-base font-semibold">{ev.title}</h3>
                        <p className="mt-0.5 text-xs opacity-75">{ev.date} · {formatRange(ev.time, ev.duration || 60)} · {ev.category}</p>
                        {ev.notes && <p className="mt-1.5 text-xs opacity-85">{ev.notes}</p>}
                      </div>
                      <button
                        type="button"
                        onClick={async () => { await api.calendar.deleteEvent(ev.id); await load() }}
                        aria-label={`Delete ${ev.title}`}
                        className="rounded-lg p-1.5 opacity-70 hover:bg-black/20 hover:text-rose-300 hover:opacity-100"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </article>
                  )
                })}
                {filteredEvents.length === 0 && (
                  <p className="py-10 text-center text-sm text-zinc-500">No events match your filters.</p>
                )}
              </div>
            )}
          </div>

          {/* Right Panel: New Task */}
          {panelOpen && (
            <form
              onSubmit={handleAddTask}
              className="flex w-full flex-col gap-5 border-t border-[var(--border)]/20 bg-[var(--surface)] p-5 lg:w-[290px] lg:border-l lg:border-t-0"
            >
              <div className="flex items-start justify-between">
                <div>
                  <h2 className="text-2xl font-normal text-[var(--text)]">New task</h2>
                  <p className="mt-0.5 text-xs text-[var(--muted)]">{selectedDateLabel}</p>
                </div>
                <button
                  type="button"
                  onClick={() => setPanelOpen(false)}
                  aria-label="Close new task panel"
                  className="rounded-lg p-1 text-[var(--muted)] transition hover:bg-[var(--sidebar)] hover:text-[var(--text)]"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              <label className="grid gap-1.5">
                <span className="text-sm text-[var(--text)]/85" style={{ fontFamily: 'var(--font-display)' }}>
                  What is on for today?
                </span>
                <input
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  required
                  placeholder="Anatomy revision"
                  className="input-recessed rounded-xl px-3.5 py-2.5 text-sm"
                />
              </label>

              <label className="grid gap-1.5">
                <span className="text-sm text-[var(--text)]/85" style={{ fontFamily: 'var(--font-display)' }}>
                  Describe your mission
                </span>
                <textarea
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  rows={4}
                  placeholder="Finish the chapter, redo diagrams from memory, and write flashcards."
                  className="input-recessed rounded-xl px-3.5 py-2.5 text-sm leading-relaxed"
                />
                <span className="text-[11px] text-[var(--muted)]">{wordCount} of 50 words</span>
              </label>

              <label className="flex cursor-pointer items-center justify-between">
                <span className="text-sm text-[var(--text)]/85" style={{ fontFamily: 'var(--font-display)' }}>
                  Notify me
                </span>
                <button
                  type="button"
                  role="switch"
                  aria-checked={notifyMe}
                  onClick={() => setNotifyMe((v) => !v)}
                  className={`relative h-6 w-11 rounded-full transition ${notifyMe ? 'bg-[var(--accent)]' : 'bg-[var(--border-strong)]/40'}`}
                >
                  <span
                    className={`absolute top-0.5 h-5 w-5 rounded-full bg-[var(--accent-soft-text)] transition ${notifyMe ? 'left-[22px]' : 'left-0.5'}`}
                  />
                </button>
              </label>

              <div className="grid grid-cols-2 gap-3">
                <label className="grid gap-1.5">
                  <span className="text-xs text-[var(--muted)]" style={{ fontFamily: 'var(--font-display)' }}>
                    Start time
                  </span>
                  <input
                    type="time"
                    value={time}
                    onChange={(e) => setTime(e.target.value)}
                    className="input-recessed rounded-xl px-2.5 py-2 text-xs"
                  />
                </label>
                <label className="grid gap-1.5">
                  <span className="text-xs text-[var(--muted)]" style={{ fontFamily: 'var(--font-display)' }}>
                    Duration
                  </span>
                  <select
                    value={duration}
                    onChange={(e) => setDuration(e.target.value)}
                    className="input-recessed rounded-xl px-2.5 py-2 text-xs"
                  >
                    <option value="30">30 minutes</option>
                    <option value="45">45 minutes</option>
                    <option value="60">60 minutes</option>
                    <option value="90">90 minutes</option>
                    <option value="120">120 minutes</option>
                  </select>
                </label>
              </div>

              <label className="grid gap-1.5">
                <span className="text-xs text-[var(--muted)]" style={{ fontFamily: 'var(--font-display)' }}>
                  Category
                </span>
                <select
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                  className="input-recessed rounded-xl px-3 py-2 text-xs"
                >
                  <option value="Study">Study sessions</option>
                  <option value="Project">Projects</option>
                  <option value="Deadline">Deadlines</option>
                  <option value="Team">Team / Client</option>
                </select>
              </label>

              <div className="mt-auto flex items-center justify-end gap-2.5 pt-2">
                <button
                  type="button"
                  onClick={() => { setTitle(''); setNotes(''); setPanelOpen(false) }}
                  className="btn-glass rounded-full px-4 py-2 text-xs font-medium"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="btn-3d rounded-full px-5 py-2 text-xs font-semibold"
                >
                  Add task
                </button>
              </div>
            </form>
          )}
        </div>
      </div>
    </SurgeShell>
  )
}
