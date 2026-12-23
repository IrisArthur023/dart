import { useEffect, useState } from 'react'
import { Download, Trash2, CheckCircle2, RotateCcw } from 'lucide-react'
import SurgeShell from '../components/SurgeShell'
import { getAccount, getPlanStatus, resetUsageSeconds } from '../api/auth'
import { api } from '../api/endpoints'
import { loadWorkspace, resetWorkspaceData } from '../api/store'

const TABS = [
  { key: 'profile', label: 'Profile', href: '/settings/profile' },
  { key: 'notifications', label: 'Notifications', href: '/settings/notifications' },
  { key: 'integrations', label: 'Integrations', href: '/settings/integrations' },
  { key: 'privacy', label: 'Privacy', href: '/settings/privacy' },
  { key: 'billing', label: 'Billing', href: '/settings/billing' },
]

export default function SettingsPage({ route }) {
  const account = getAccount()
  const section = route.section || 'profile'
  const [profile, setProfile] = useState({ name: account?.name || '', email: '', bio: '', notifications: {}, privacy: {} })
  const [saved, setSaved] = useState('')
  const [plan, setPlan] = useState(getPlanStatus())

  useEffect(() => {
    loadWorkspace().then((ws) => setProfile(ws.profile || {})).catch(() => {})
    setPlan(getPlanStatus())
  }, [section])

  const saveProfile = async (patch, label = 'Saved.') => {
    await api.me.update(patch)
    setSaved(label)
    setTimeout(() => setSaved(''), 2000)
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
    setSaved('Workspace exported as JSON.')
  }

  return (
    <SurgeShell route={route} account={account}>
      <section className="space-y-6">
        <div>
          <p className="text-xs font-bold uppercase tracking-[0.14em] text-[var(--accent-text)]">Settings</p>
          <h1 className="mt-1 text-3xl font-bold tracking-tight text-[var(--text)] capitalize">{section}</h1>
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
            onSubmit={(e) => { e.preventDefault(); saveProfile({ name: profile.name, email: profile.email, bio: profile.bio }, 'Profile updated.') }}
            className="card-3d max-w-2xl space-y-4 rounded-2xl p-6"
          >
            <label className="grid gap-1.5 text-xs text-zinc-300">
              Display name
              <input value={profile.name || ''} onChange={(e) => setProfile({ ...profile, name: e.target.value })} className="input-recessed rounded-xl px-3.5 py-2 text-sm" />
            </label>
            <label className="grid gap-1.5 text-xs text-zinc-300">
              Email
              <input type="email" value={profile.email || ''} onChange={(e) => setProfile({ ...profile, email: e.target.value })} className="input-recessed rounded-xl px-3.5 py-2 text-sm" />
            </label>
            <label className="grid gap-1.5 text-xs text-zinc-300">
              Bio
              <textarea rows={3} value={profile.bio || ''} onChange={(e) => setProfile({ ...profile, bio: e.target.value })} className="input-recessed rounded-xl px-3.5 py-2 text-sm" />
            </label>
            <button type="submit" className="btn-3d rounded-xl px-5 py-2 text-sm font-bold">Save profile</button>
          </form>
        )}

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
          <div className="card-3d max-w-2xl space-y-4 rounded-2xl p-6">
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
              <button type="button" onClick={async () => { await resetWorkspaceData(); setSaved('Demo data restored.') }} className="btn-glass inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-medium">
                <RotateCcw className="h-3.5 w-3.5" /> Reset data
              </button>
            </div>
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-rose-500/30 bg-rose-500/10 p-4">
              <div>
                <h2 className="text-sm font-semibold text-rose-200">Delete account</h2>
                <p className="text-xs text-rose-300/80">Signs out and clears the active local session (`/api/v1/me`).</p>
              </div>
              <button type="button" onClick={async () => { await api.me.deleteAccount(); window.location.hash = '/sign-in' }} className="inline-flex items-center gap-1.5 rounded-xl border border-rose-400/40 bg-rose-500/20 px-4 py-2 text-xs font-semibold text-rose-100 hover:bg-rose-500/30">
                <Trash2 className="h-3.5 w-3.5" /> Delete
              </button>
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
                onClick={async () => { await api.billing.checkout('free'); setPlan(getPlanStatus()); setSaved('Switched to Free plan.') }}
                className="btn-glass mt-4 w-full rounded-xl py-2 text-xs font-semibold"
              >
                {plan.plan === 'free' ? 'Current plan' : 'Switch to Free'}
              </button>
              <button
                type="button"
                onClick={() => { resetUsageSeconds(); setPlan(getPlanStatus()); setSaved('Demo AI usage counter reset.') }}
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
                onClick={async () => { await api.billing.checkout('pro'); setPlan(getPlanStatus()); setSaved('Upgraded to Pro (local demo checkout).') }}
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
