import { useEffect, useState } from 'react'
import { Download, Trash2, CheckCircle2, RotateCcw, ShieldCheck, AlertTriangle } from 'lucide-react'
import SurgeShell from '../components/SurgeShell'
import StudyTrackerSection from '../components/settings/StudyTrackerSection'
import DocumentsSection from '../components/settings/DocumentsSection'
import AISection from '../components/settings/AISection'
import { getAccount, getPlanStatus, resetUsageSeconds } from '../api/auth'
import { api } from '../api/endpoints'
import { loadWorkspace, resetWorkspaceData } from '../api/store'

const TABS = [
  { key: 'profile', label: 'Profile', href: '/settings/profile' },
  { key: 'tracker', label: 'Study tracker', href: '/settings/tracker' },
  { key: 'documents', label: 'Documents', href: '/settings/documents' },
  { key: 'ai', label: 'AI access', href: '/settings/ai' },
  { key: 'notifications', label: 'Notifications', href: '/settings/notifications' },
  { key: 'integrations', label: 'Integrations', href: '/settings/integrations' },
  { key: 'privacy', label: 'Privacy', href: '/settings/privacy' },
  { key: 'billing', label: 'Billing', href: '/settings/billing' },
]

const DAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']

const CURRENCIES = [
  { code: 'USD', name: 'US Dollar' },
  { code: 'GBP', name: 'British Pound' },
  { code: 'EUR', name: 'Euro' },
  { code: 'CAD', name: 'Canadian Dollar' },
  { code: 'AUD', name: 'Australian Dollar' },
  { code: 'NGN', name: 'Nigerian Naira' },
  { code: 'GHS', name: 'Ghanaian Cedi' },
  { code: 'INR', name: 'Indian Rupee' },
  { code: 'KES', name: 'Kenyan Shilling' },
  { code: 'ZAR', name: 'South African Rand' },
]

export default function SettingsPage({ route }) {
  const account = getAccount()
  const section = route.section || 'profile'
  const [profile, setProfile] = useState({
    name: account?.name || '',
    email: '',
    bio: '',
    course: '',
    level: 'university_yr1',
    examDate: '',
    studyDays: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri'],
    timeWindow: 'evenings',
    breakStyle: 'short_often',
    weeklyHoursGoal: 15,
    currency: 'USD',
    monthlyBudget: 50,
    notifications: {},
    privacy: {},
  })
  const [saved, setSaved] = useState('')
  const [plan, setPlan] = useState(getPlanStatus())
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false)

  useEffect(() => {
    loadWorkspace()
      .then((ws) => {
        if (ws.profile) {
          setProfile((prev) => ({
            ...prev,
            ...ws.profile,
            studyDays: ws.profile.studyDays || prev.studyDays,
          }))
        }
      })
      .catch(() => {})
    setPlan(getPlanStatus())
    setShowDeleteConfirm(false)
  }, [section])

  const notifySaved = (label = 'Saved.') => {
    setSaved(label)
    setTimeout(() => setSaved(''), 2500)
  }

  const saveProfile = async (patch, label = 'Saved.') => {
    await api.me.update(patch)
    notifySaved(label)
  }

  const toggleDay = (day) => {
    const current = profile.studyDays || []
    const next = current.includes(day) ? current.filter((d) => d !== day) : [...current, day]
    setProfile({ ...profile, studyDays: next })
  }

  const handleExport = async () => {
    const json = await api.me.exportData()
    const blob = new Blob([json], { type: 'application/json' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `grove-${account?.role || 'workspace'}-export.json`
    a.click()
    URL.revokeObjectURL(url)
    notifySaved('Workspace exported as JSON.')
  }

  return (
    <SurgeShell route={route} account={account}>
      <section className="space-y-6">
        <div>
          <p className="text-xs font-bold uppercase tracking-[0.14em] text-[var(--accent-text)]">Settings</p>
          <h1 className="mt-1 text-3xl font-bold tracking-tight text-[var(--text)] capitalize">{section === 'tracker' ? 'Study tracker' : section === 'ai' ? 'AI access' : section}</h1>
        </div>

        <div className="flex flex-wrap gap-1.5 border-b border-white/10 pb-3">
          {TABS.map((tab) => (
            <a
              key={tab.key}
              href={`#${tab.href}`}
              className={`rounded-xl px-3.5 py-1.5 text-xs font-semibold no-underline ${section === tab.key ? 'btn-3d' : 'btn-glass'}`}
            >
              {tab.label}
            </a>
          ))}
        </div>

        {saved && (
          <p className="inline-flex items-center gap-1.5 rounded-xl border border-emerald-400/30 bg-emerald-500/15 px-3 py-2 text-xs text-emerald-200" role="status">
            <CheckCircle2 className="h-3.5 w-3.5" /> {saved}
          </p>
        )}

        {section === 'profile' && (
          <form
            onSubmit={(e) => {
              e.preventDefault()
              saveProfile(
                {
                  name: profile.name,
                  email: profile.email,
                  bio: profile.bio,
                  course: profile.course,
                  level: profile.level,
                  examDate: profile.examDate,
                  studyDays: profile.studyDays,
                  timeWindow: profile.timeWindow,
                  breakStyle: profile.breakStyle,
                  weeklyHoursGoal: Number(profile.weeklyHoursGoal) || 15,
                  currency: profile.currency,
                  monthlyBudget: Math.max(0, Number(profile.monthlyBudget) || 0),
                },
                'Profile & study preferences updated.',
              )
            }}
            className="max-w-2xl space-y-5"
          >
            <div className="card-3d space-y-4 rounded-2xl p-6">
              <h2 className="text-lg font-semibold text-[var(--text)]">Account details</h2>
              <label className="grid gap-1.5 text-xs text-[var(--muted)]">
                Display name
                <input value={profile.name || ''} onChange={(e) => setProfile({ ...profile, name: e.target.value })} className="input-recessed rounded-xl px-3.5 py-2 text-sm" />
              </label>
              <label className="grid gap-1.5 text-xs text-[var(--muted)]">
                Email
                <input type="email" value={profile.email || ''} onChange={(e) => setProfile({ ...profile, email: e.target.value })} className="input-recessed rounded-xl px-3.5 py-2 text-sm" />
              </label>
              <label className="grid gap-1.5 text-xs text-[var(--muted)]">
                Bio
                <textarea rows={3} value={profile.bio || ''} onChange={(e) => setProfile({ ...profile, bio: e.target.value })} className="input-recessed rounded-xl px-3.5 py-2 text-sm" />
              </label>
            </div>

            <div className="card-3d space-y-4 rounded-2xl p-6">
              <h2 className="text-lg font-semibold text-[var(--text)]">Academic &amp; study rhythm</h2>
              <label className="grid gap-1.5 text-xs text-[var(--muted)]">
                Course or subject
                <input
                  value={profile.course || ''}
                  onChange={(e) => setProfile({ ...profile, course: e.target.value })}
                  placeholder="e.g. Molecular Biology"
                  className="input-recessed rounded-xl px-3.5 py-2 text-sm"
                />
              </label>

              <div className="grid gap-3 sm:grid-cols-2">
                <label className="grid gap-1.5 text-xs text-[var(--muted)]">
                  Level
                  <select
                    value={profile.level || 'university_yr1'}
                    onChange={(e) => setProfile({ ...profile, level: e.target.value })}
                    className="input-recessed rounded-xl px-3.5 py-2 text-sm"
                  >
                    <option value="high_school">High School</option>
                    <option value="university_yr1">University — 1st Year</option>
                    <option value="university_yr2">University — 2nd Year</option>
                    <option value="university_yr3">University — 3rd Year</option>
                    <option value="university_yr4">University — 4th Year</option>
                    <option value="postgraduate">Postgraduate</option>
                    <option value="professional">Professional Exam</option>
                    <option value="self_study">Self-Study</option>
                  </select>
                </label>

                <label className="grid gap-1.5 text-xs text-[var(--muted)]">
                  Target exam date
                  <input
                    type="date"
                    value={profile.examDate || ''}
                    onChange={(e) => setProfile({ ...profile, examDate: e.target.value })}
                    className="input-recessed rounded-xl px-3.5 py-2 text-sm"
                  />
                </label>
              </div>

              <div className="space-y-1.5">
                <span className="text-xs text-[var(--muted)]">Study days</span>
                <div className="flex flex-wrap gap-1.5">
                  {DAYS.map((day) => {
                    const active = (profile.studyDays || []).includes(day)
                    return (
                      <button
                        key={day}
                        type="button"
                        onClick={() => toggleDay(day)}
                        aria-pressed={active}
                        className={`rounded-full border px-3 py-1 text-xs font-medium transition ${
                          active
                            ? 'border-[var(--accent)] bg-[var(--accent)] text-[var(--accent-soft-text)]'
                            : 'border-[var(--border)]/20 bg-[var(--sidebar)] text-[var(--muted)] hover:text-[var(--text)]'
                        }`}
                      >
                        {day}
                      </button>
                    )
                  })}
                </div>
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                <label className="grid gap-1.5 text-xs text-[var(--muted)]">
                  Preferred time window
                  <select
                    value={profile.timeWindow || 'evenings'}
                    onChange={(e) => setProfile({ ...profile, timeWindow: e.target.value })}
                    className="input-recessed rounded-xl px-3.5 py-2 text-sm"
                  >
                    <option value="mornings">Mornings (6 AM – 11 AM)</option>
                    <option value="afternoons">Afternoons (12 PM – 5 PM)</option>
                    <option value="evenings">Evenings (6 PM – 11 PM)</option>
                    <option value="flexible">Flexible</option>
                  </select>
                </label>

                <label className="grid gap-1.5 text-xs text-[var(--muted)]">
                  Break style
                  <select
                    value={profile.breakStyle || 'short_often'}
                    onChange={(e) => setProfile({ ...profile, breakStyle: e.target.value })}
                    className="input-recessed rounded-xl px-3.5 py-2 text-sm"
                  >
                    <option value="short_often">Short and often (25/5)</option>
                    <option value="long_rare">Long and rare (60/15)</option>
                    <option value="mix">Gentle mix</option>
                  </select>
                </label>
              </div>

              <label className="grid gap-1.5 text-xs text-[var(--muted)]">
                <span>Weekly study goal: <strong className="text-[var(--text)]">{profile.weeklyHoursGoal ?? 15} hours</strong></span>
                <input
                  type="range"
                  min="2"
                  max="50"
                  step="1"
                  value={profile.weeklyHoursGoal ?? 15}
                  onChange={(e) => setProfile({ ...profile, weeklyHoursGoal: Number(e.target.value) })}
                  className="accent-[var(--accent)]"
                />
              </label>
            </div>

            <div className="card-3d space-y-4 rounded-2xl p-6">
              <h2 className="text-lg font-semibold text-[var(--text)]">Currency &amp; budget</h2>
              <div className="grid gap-3 sm:grid-cols-2">
                <label className="grid gap-1.5 text-xs text-[var(--muted)]">
                  Currency
                  <select
                    value={profile.currency || 'USD'}
                    onChange={(e) => setProfile({ ...profile, currency: e.target.value })}
                    className="input-recessed rounded-xl px-3.5 py-2 text-sm"
                  >
                    {CURRENCIES.map((c) => (
                      <option key={c.code} value={c.code}>{c.code} — {c.name}</option>
                    ))}
                  </select>
                </label>

                <label className="grid gap-1.5 text-xs text-[var(--muted)]">
                  Monthly study budget ({profile.currency || 'USD'})
                  <input
                    type="number"
                    min="0"
                    value={profile.monthlyBudget ?? 0}
                    onChange={(e) => setProfile({ ...profile, monthlyBudget: Math.max(0, Number(e.target.value)) })}
                    className="input-recessed rounded-xl px-3.5 py-2 text-sm"
                  />
                </label>
              </div>
            </div>

            <button type="submit" className="btn-3d rounded-xl px-5 py-2.5 text-sm font-bold">
              Save profile &amp; preferences
            </button>
          </form>
        )}

        {section === 'tracker' && <StudyTrackerSection onSaved={notifySaved} />}
        {section === 'documents' && <DocumentsSection onSaved={notifySaved} />}
        {section === 'ai' && <AISection onSaved={notifySaved} />}

        {section === 'notifications' && (
          <div className="card-3d max-w-2xl space-y-3 rounded-2xl p-6">
            {[
              { key: 'deadlines', label: 'Deadline reminders', desc: 'Get alerted 24 hours before a project or issue is due.' },
              { key: 'podReminders', label: 'Study pod focus invites', desc: 'Notify when someone starts a shared focus session.' },
              { key: 'reviewStreak', label: 'Flashcard review nudges', desc: 'Gentle daily prompt when spaced-review cards are due.' },
              { key: 'weeklyDigest', label: 'Weekly summary', desc: 'Monday digest of completed tasks and upcoming milestones.' },
            ].map((item) => (
              <label key={item.key} className="flex cursor-pointer items-center justify-between rounded-xl border border-white/10 bg-black/25 px-4 py-3">
                <div>
                  <span className="block text-sm font-medium text-white">{item.label}</span>
                  <span className="text-xs text-zinc-400">{item.desc}</span>
                </div>
                <input
                  type="checkbox"
                  checked={Boolean(profile.notifications?.[item.key])}
                  onChange={(e) => {
                    const next = { ...profile.notifications, [item.key]: e.target.checked }
                    setProfile({ ...profile, notifications: next })
                    saveProfile({ notifications: next }, 'Notification preference saved.')
                  }}
                  className="h-4 w-4 accent-[var(--accent)]"
                />
              </label>
            ))}
          </div>
        )}

        {section === 'integrations' && (
          <div className="grid max-w-2xl gap-4 sm:grid-cols-2">
            <a href="#/calendar" className="card-3d rounded-2xl p-5 no-underline">
              <h2 className="font-semibold text-white">Google Calendar</h2>
              <p className="mt-1 text-xs text-zinc-400">Sync study blocks and project deadlines.</p>
              <span className="mt-3 inline-block text-xs font-medium text-[var(--accent-text)]">Manage →</span>
            </a>
            <a href="#/integrations/notion" className="card-3d rounded-2xl p-5 no-underline">
              <h2 className="font-semibold text-white">Notion</h2>
              <p className="mt-1 text-xs text-zinc-400">Import and export notes with your workspace.</p>
              <span className="mt-3 inline-block text-xs font-medium text-[var(--accent-text)]">Manage →</span>
            </a>
          </div>
        )}

        {section === 'privacy' && (
          <div className="max-w-2xl space-y-5">
            <div className="card-3d space-y-3 rounded-2xl p-6">
              <h2 className="text-lg font-semibold text-[var(--text)]">What Grove stores</h2>
              <ul className="list-disc space-y-1.5 pl-5 text-xs leading-relaxed text-[var(--muted)]">
                <li><strong className="text-[var(--text)]">Study sessions</strong> — subject, duration, and start time. Kept until you delete them.</li>
                <li><strong className="text-[var(--text)]">Documents metadata</strong> — file names, types, sizes, and optional small text previews stored locally.</li>
                <li><strong className="text-[var(--text)]">Study plan &amp; preferences</strong> — course, schedule, break style, currency, and monthly budget.</li>
                <li><strong className="text-[var(--text)]">Projects &amp; tasks</strong> — saved in your local SQLite database through the PyQt bridge.</li>
              </ul>
              <div className="flex items-start gap-2 rounded-xl border border-[var(--accent)]/35 bg-[var(--accent)]/12 px-3.5 py-2.5 text-xs text-[var(--text)]">
                <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-[var(--accent-text)]" />
                <span>Your study time and budget preferences are strictly private and never shared with pods or leaderboards.</span>
              </div>
            </div>

            <div className="card-3d space-y-4 rounded-2xl p-6">
              <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-white/10 bg-black/25 p-4">
                <div>
                  <h2 className="text-sm font-semibold text-white">Export workspace data</h2>
                  <p className="text-xs text-zinc-400">Download your local data as JSON (`/api/v1/me/export`).</p>
                </div>
                <button type="button" onClick={handleExport} className="btn-glass inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-medium">
                  <Download className="h-3.5 w-3.5" /> Export JSON
                </button>
              </div>
              <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-white/10 bg-black/25 p-4">
                <div>
                  <h2 className="text-sm font-semibold text-white">Reset demo data</h2>
                  <p className="text-xs text-zinc-400">Restore default sample projects, issues, and flashcards.</p>
                </div>
                <button type="button" onClick={async () => { await resetWorkspaceData(); notifySaved('Demo data restored.') }} className="btn-glass inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-medium">
                  <RotateCcw className="h-3.5 w-3.5" /> Reset data
                </button>
              </div>
              <div className="space-y-3 rounded-xl border border-rose-500/30 bg-rose-500/10 p-4">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h2 className="text-sm font-semibold text-rose-200">Delete account</h2>
                    <p className="text-xs text-rose-300/80">Signs out and clears the active local session (`/api/v1/me`).</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setShowDeleteConfirm(true)}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-rose-400/40 bg-rose-500/20 px-4 py-2 text-xs font-semibold text-rose-100 hover:bg-rose-500/30"
                  >
                    <Trash2 className="h-3.5 w-3.5" /> Delete
                  </button>
                </div>
                {showDeleteConfirm && (
                  <div className="flex items-start gap-2.5 rounded-xl border border-rose-400/40 bg-black/30 p-3 text-xs text-rose-100" role="alert">
                    <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-rose-300" />
                    <div className="space-y-2">
                      <p><strong>Are you sure?</strong> This will sign you out and clear your active local session.</p>
                      <div className="flex gap-2">
                        <button type="button" onClick={() => setShowDeleteConfirm(false)} className="btn-glass rounded-lg px-3 py-1.5 text-xs">
                          Cancel
                        </button>
                        <button
                          type="button"
                          onClick={async () => { await api.me.deleteAccount(); window.location.hash = '/sign-in' }}
                          className="rounded-lg bg-rose-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-rose-500"
                        >
                          Yes, delete
                        </button>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>
        )}

        {section === 'billing' && (
          <div className="grid max-w-3xl gap-4 md:grid-cols-2">
            <div className="card-3d rounded-2xl p-6">
              <p className="text-xs font-bold uppercase tracking-wider text-zinc-400">Free plan</p>
              <p className="mt-2 text-3xl font-bold text-white">$0<span className="text-sm font-normal text-zinc-400">/mo</span></p>
              <p className="mt-2 text-xs text-zinc-400">Includes 5 hours of AI study time tracked via server heartbeat.</p>
              <p className="mt-4 text-xs text-zinc-300">Used: <strong>{plan.usedHours.toFixed(2)}h</strong> / 5.00h</p>
              <button
                type="button"
                onClick={async () => { await api.billing.checkout('free'); setPlan(getPlanStatus()); notifySaved('Switched to Free plan.') }}
                className="btn-glass mt-4 w-full rounded-xl py-2 text-xs font-semibold"
              >
                {plan.plan === 'free' ? 'Current plan' : 'Switch to Free'}
              </button>
              <button
                type="button"
                onClick={() => { resetUsageSeconds(); setPlan(getPlanStatus()); notifySaved('Demo AI usage counter reset.') }}
                className="mt-2 w-full rounded-xl py-1.5 text-[11px] text-zinc-400 hover:text-zinc-200"
              >
                Reset demo usage counter
              </button>
            </div>
            <div className="card-3d rounded-2xl border-[var(--accent)]/60 p-6">
              <p className="text-xs font-bold uppercase tracking-wider text-[var(--accent-text)]">Grove Pro</p>
              <p className="mt-2 text-3xl font-bold text-white">$9<span className="text-sm font-normal text-zinc-400">/mo</span></p>
              <p className="mt-2 text-xs text-zinc-300">Unlimited AI study sessions, priority proposal planning, and full Notion sync.</p>
              <button
                type="button"
                onClick={async () => { await api.billing.checkout('pro'); setPlan(getPlanStatus()); notifySaved('Upgraded to Pro (local demo checkout).') }}
                className="btn-3d mt-5 w-full rounded-xl py-2.5 text-sm font-bold"
              >
                {plan.plan === 'pro' ? 'Active plan' : 'Upgrade to Pro'}
              </button>
            </div>
          </div>
        )}
      </section>
    </SurgeShell>
  )
}
