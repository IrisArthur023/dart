import { useCallback, useEffect, useState } from 'react'
import { ArrowRight, CheckCircle2, Clock, FolderKanban, BookOpen, FileText, Users } from 'lucide-react'
import SurgeShell from '../components/SurgeShell'
import DashboardCalendar from '../components/DashboardCalendar'
import TaskViewCard from '../components/TaskViewCard'
import WeatherVital from '../components/WeatherVital'
import { getAccount, getPlanStatus } from '../api/auth'
import { api } from '../api/endpoints'
import { loadWorkspace } from '../api/store'

function DocumentsVital() {
  return <article className="prism-card rounded-2xl p-5">
    <div className="flex items-center gap-2 text-[var(--accent-text)]"><FileText className="h-4 w-4"/><span className="text-[10px] font-bold uppercase tracking-[0.14em]">Documents</span></div>
    <p className="mt-3 text-sm text-[var(--muted)]">Open your cloud files</p>
    <div className="mt-3 grid gap-2">
      <a href="https://drive.google.com/drive/my-drive" target="_blank" rel="noreferrer" className="btn-glass flex items-center gap-2.5 rounded-xl px-3 py-2.5 text-sm font-semibold no-underline"><img src={`${import.meta.env.BASE_URL}logos/google-drive.jpeg`} alt="Google Drive" className="h-5 w-5 shrink-0 rounded object-cover"/>Google Drive<ArrowRight className="ml-auto h-3.5 w-3.5"/></a>
      <a href="https://onedrive.live.com/" target="_blank" rel="noreferrer" className="btn-glass flex items-center gap-2.5 rounded-xl px-3 py-2.5 text-sm font-semibold no-underline"><img src={`${import.meta.env.BASE_URL}logos/onedrive.jpeg`} alt="OneDrive" className="h-5 w-5 shrink-0 rounded object-cover"/>OneDrive<ArrowRight className="ml-auto h-3.5 w-3.5"/></a>
    </div>
  </article>
}

export default function DashboardPage({ route }) {
  const account = getAccount()
  const isStudent = account?.role === 'student'
  const plan = getPlanStatus()
  const [data, setData] = useState(null)

  const refresh = useCallback(() => {
    loadWorkspace(account?.role).then(setData).catch(() => {})
  }, [account?.role])

  useEffect(() => {
    refresh()
  }, [refresh])

  const handleToggleIssue = async (issue) => {
    const nextStatus = issue.status === 'Done' ? 'Todo' : 'Done'
    await api.issues.moveStatus(issue.id, nextStatus)
    refresh()
  }

  const projects = data?.projects || []
  const issues = data?.issues || []
  const openIssues = issues.filter((i) => i.status !== 'Done')
  const doneIssues = issues.filter((i) => i.status === 'Done')
  const cardsDue = (data?.study?.flashcards || []).filter((c) => !c.nextReviewAt || new Date(c.nextReviewAt) <= new Date()).length

  return (
    <SurgeShell route={route} account={account}>
      <section className="space-y-6">
        <div className=" flex flex-wrap items-center gap-x-8 gap-y-4 rounded-3xl px-5 py-4 sm:px-7">
          <div className="min-w-[190px] flex-1">
            <p className="text-[10px] font-bold uppercase tracking-[0.14em] text-[var(--accent-text)]">
              {isStudent ? 'Student workspace' : 'Workplace workspace'}
            </p>
            <h1 className="mt-1 text-2xl font-bold tracking-tight text-[var(--text)]">
              Welcome back, {data?.profile?.name?.split(' ')[0] || account?.name?.split(' ')[0] || 'there'}
            </h1>
          </div>

          <div className="flex flex-1 flex-wrap items-center justify-center gap-x-7 gap-y-3">
            <a href="#/projects" className="inline-flex items-center gap-2 text-[var(--text)] no-underline transition hover:text-[var(--accent-text)]" aria-label={`${projects.length} active projects`}>
              <FolderKanban className="h-4 w-4 text-[var(--accent-text)]" />
              <span className="text-lg font-semibold">{projects.length}</span>
              <span className="text-xs text-[var(--muted)]">Projects</span>
            </a>
            <a href="#/my-work" className="inline-flex items-center gap-2 text-[var(--text)] no-underline transition hover:text-sky-300" aria-label={`${openIssues.length} open tasks`}>
              <Clock className="h-4 w-4 text-sky-300" />
              <span className="text-lg font-semibold">{openIssues.length}</span>
              <span className="text-xs text-[var(--muted)]">Open tasks</span>
            </a>
            <div className="inline-flex items-center gap-2 text-[var(--text)]" aria-label={`${doneIssues.length} completed tasks`}>
              <CheckCircle2 className="h-4 w-4 text-emerald-300" />
              <span className="text-lg font-semibold">{doneIssues.length}</span>
              <span className="text-xs text-[var(--muted)]">Done</span>
            </div>
            <a href={isStudent ? '#/study/review' : '#/settings/billing'} className="inline-flex items-center gap-2 text-[var(--text)] no-underline transition hover:text-amber-200" aria-label={isStudent ? `${cardsDue} cards ready` : `${plan.remainingHours.toFixed(1)} hours of AI remaining`}>
              <BookOpen className="h-4 w-4 text-amber-300" />
              <span className="text-lg font-semibold">{isStudent ? cardsDue : (plan.limitSeconds === null ? '∞' : `${plan.remainingHours.toFixed(1)}h`)}</span>
              <span className="text-xs text-[var(--muted)]">{isStudent ? 'Cards' : 'AI left'}</span>
            </a>
          </div>

          <div className="flex flex-wrap items-center justify-center gap-2">
            {isStudent ? 
              (
              <a href="#/team" className="btn-3d inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-sm font-bold no-underline">
                <Users className="h-4 w-4" /><span>View team</span>
              </a>
            ) : null}
            <a href="#/assistant" aria-label="Open AI assistant" className="btn-glass inline-flex h-10 w-10 items-center justify-center rounded-xl p-1 no-underline">
              <svg viewBox="0 0 200 200" width="28" height="28" xmlns="http://www.w3.org/2000/svg" aria-hidden="true" className="h-7 w-7 shrink-0">
                <defs>
                  <radialGradient id="dashboardOrbGrad" cx="40%" cy="40%" r="65%" fx="35%" fy="35%">
                    <stop offset="0%" stopColor="#1e7bff" />
                    <stop offset="55%" stopColor="#3895ff" />
                    <stop offset="88%" stopColor="#6bb5ff" />
                    <stop offset="100%" stopColor="#8ac7ff" />
                  </radialGradient>
                  <style>{`
                    .dashboard-orb-character { transform-origin: 100px 100px; animation: dashboardBodyGesture 10s ease-in-out infinite; }
                    .dashboard-orb-face { transform-origin: 125px 80px; animation: dashboardFaceGesture 10s ease-in-out infinite; }
                    .dashboard-orb-eye-left { transform-origin: 104px 66px; animation: dashboardBlinkLeft 10s ease-in-out infinite; }
                    .dashboard-orb-eye-right { transform-origin: 150px 61px; animation: dashboardBlinkRight 10s ease-in-out infinite; }
                    .dashboard-orb-mouth-smile { animation: dashboardSmileState 10s ease-in-out infinite; }
                    .dashboard-orb-mouth-talk { transform-origin: 128px 104px; animation: dashboardTalkState 10s ease-in-out infinite; }
                    @keyframes dashboardBodyGesture {
                      0%, 100% { transform: translateY(0px) scale(1, 1); }
                      15% { transform: translateY(-4px) scale(0.99, 1.01); }
                      30% { transform: translateY(3px) scale(1.02, 0.98); }
                      45% { transform: translateY(-6px) scale(0.98, 1.02); }
                      60% { transform: translateY(0px) scale(1, 1); }
                      75% { transform: translateY(-3px) rotate(3deg); }
                      90% { transform: translateY(0px) rotate(0deg); }
                    }
                    @keyframes dashboardFaceGesture {
                      0%, 100% { transform: rotate(-7deg) translate(0, 0); }
                      25% { transform: rotate(-3deg) translate(3px, -2px); }
                      50% { transform: rotate(-10deg) translate(-2px, 1px); }
                      75% { transform: rotate(-4deg) translate(2px, -3px); }
                    }
                    @keyframes dashboardBlinkLeft {
                      0%, 12%, 16%, 55%, 59%, 100% { transform: scaleY(1); }
                      14%, 57% { transform: scaleY(0.08); }
                    }
                    @keyframes dashboardBlinkRight {
                      0%, 12%, 16%, 55%, 59%, 70%, 86%, 100% { transform: scaleY(1); }
                      14%, 57% { transform: scaleY(0.08); }
                      74%, 82% { transform: scaleY(0.1); }
                    }
                    @keyframes dashboardSmileState {
                      0%, 33%, 66%, 100% { opacity: 1; }
                      35%, 64% { opacity: 0; }
                    }
                    @keyframes dashboardTalkState {
                      0%, 33%, 66%, 100% { opacity: 0; transform: scaleY(0.2); }
                      35% { opacity: 1; transform: scaleY(0.8); }
                      40% { opacity: 1; transform: scaleY(0.3); }
                      45% { opacity: 1; transform: scaleY(1.1); }
                      50% { opacity: 1; transform: scaleY(0.4); }
                      55% { opacity: 1; transform: scaleY(1); }
                      60% { opacity: 1; transform: scaleY(0.3); }
                      64% { opacity: 0; transform: scaleY(0.2); }
                    }
                    @media (prefers-reduced-motion: reduce) {
                      .dashboard-orb-character,
                      .dashboard-orb-face,
                      .dashboard-orb-eye-left,
                      .dashboard-orb-eye-right,
                      .dashboard-orb-mouth-smile,
                      .dashboard-orb-mouth-talk { animation: none; }
                    }
                  `}</style>
                </defs>
                <g className="dashboard-orb-character">
                  <circle cx="100" cy="100" r="92" fill="url(#dashboardOrbGrad)" />
                  <g className="dashboard-orb-face">
                    <rect className="dashboard-orb-eye-left" x="92" y="43" width="24" height="46" rx="12" fill="#ffffff" />
                    <rect className="dashboard-orb-eye-right" x="138" y="38" width="24" height="46" rx="12" fill="#ffffff" />
                    <path className="dashboard-orb-mouth-smile" d="M 114 102 Q 128 115 142 100" fill="none" stroke="#ffffff" strokeWidth="6.5" strokeLinecap="round" />
                    <rect className="dashboard-orb-mouth-talk" x="116" y="96" width="24" height="18" rx="9" fill="#ffffff" />
                  </g>
                </g>
              </svg>
            </a>
          </div>
        </div>

        <section aria-labelledby="dashboard-vitals-title" className="space-y-4">
          <div><p className="text-[10px] font-bold uppercase tracking-[0.16em] text-[var(--accent-text)]">Daily essentials</p><h2 id="dashboard-vitals-title" className="mt-1 text-xl font-semibold text-[var(--text)]">Vitals</h2></div>
          <div className="grid gap-4 xl:grid-cols-[minmax(0,1.8fr)_minmax(260px,0.7fr)]">
            <div className="prism-card rounded-2xl p-3 sm:p-4"><DashboardCalendar events={data?.calendarEvents || []} projects={projects} issues={issues} /></div>
            <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-1"><WeatherVital/><DocumentsVital/></div>
          </div>
        </section>

        <section aria-labelledby="dashboard-work-title" className="space-y-4">
        <div><p className="text-[10px] font-bold uppercase tracking-[0.16em] text-[var(--accent-text)]">Workspace activity</p><h2 id="dashboard-work-title" className="mt-1 text-xl font-semibold text-[var(--text)]">Work overview</h2></div>
        <div className="grid gap-5 lg:grid-cols-3">
          <div className="card-3d rounded-2xl p-5 lg:col-span-2">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-semibold text-[var(--text)]">Active projects</h2>
              <a href="#/projects" className="text-xs font-medium text-[var(--accent-text)] no-underline hover:underline">See all</a>
            </div>
            <div className="mt-4 grid gap-3 sm:grid-cols-2">
              {projects.slice(0, 4).map((project) => {
                const projIssues = issues.filter((i) => i.projectId === project.id)
                const done = projIssues.filter((i) => i.status === 'Done').length
                const pct = projIssues.length ? Math.round((done / projIssues.length) * 100) : 0
                return (
                  <a
                    key={project.id}
                    href={`#/projects/${encodeURIComponent(project.id)}/board`}
                    className="rounded-xl border border-[var(--border)]/15 bg-[var(--sidebar)]/75 p-4 no-underline transition hover:border-[var(--border-strong)]/45"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="truncate font-semibold text-[var(--text)]">{project.name}</span>
                      <span className="shrink-0 rounded-full border border-[var(--border)]/20 bg-[var(--surface)] px-2 py-0.5 text-[10px] text-[var(--muted)]">
                        {project.status}
                      </span>
                    </div>
                    <p className="mt-1.5 line-clamp-2 text-xs text-[var(--muted)]">{project.description}</p>
                    <div className="mt-3 flex items-center justify-between text-[11px] text-[var(--muted)]">
                      <span>{done}/{projIssues.length} tasks done</span>
                      <span>Due {project.due}</span>
                    </div>
                    <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-[var(--border)]/20">
                      <div className="h-full rounded-full bg-[var(--accent)]" style={{ width: `${pct}%` }} />
                    </div>
                  </a>
                )
              })}
            </div>
          </div>

          <TaskViewCard
            issues={issues}
            events={data?.calendarEvents || []}
            isStudent={isStudent}
            onToggleIssue={handleToggleIssue}
          />
        </div>
        </section>
      </section>
    </SurgeShell>
  )
}
