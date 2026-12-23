import { useCallback, useEffect, useState } from 'react'
import { Plus, X, CheckCircle2, Circle, MessageSquare, UserPlus, Trash2, ArrowLeft } from 'lucide-react'
import SurgeShell from '../components/SurgeShell'
import StatusPage from './StatusPage'
import { getAccount } from '../api/auth'
import { api } from '../api/endpoints'

const STATUSES = ['Todo', 'In progress', 'In review', 'Done']
const TABS = [
  { key: 'overview', label: 'Overview', suffix: '' },
  { key: 'board', label: 'Board', suffix: '/board' },
  { key: 'list', label: 'List', suffix: '/list' },
  { key: 'milestones', label: 'Milestones', suffix: '/milestones' },
  { key: 'notes', label: 'Notes', suffix: '/notes' },
  { key: 'members', label: 'Members', suffix: '/members' },
]

export default function ProjectDetailPage({ route }) {
  const account = getAccount()
  const { projectId, section = 'board', issueId } = route
  const [project, setProject] = useState(null)
  const [issues, setIssues] = useState([])
  const [notFound, setNotFound] = useState(false)
  const [newIssueTitle, setNewIssueTitle] = useState('')
  const [newIssuePriority, setNewIssuePriority] = useState('Medium')
  const [newMilestone, setNewMilestone] = useState('')
  const [newMilestoneDue, setNewMilestoneDue] = useState('')
  const [notesDraft, setNotesDraft] = useState('')
  const [notesSaved, setNotesSaved] = useState(false)
  const [newMember, setNewMember] = useState('')
  const [commentText, setCommentText] = useState('')

  const load = useCallback(async () => {
    try {
      const data = await api.projects.get(projectId)
      setProject(data.project)
      setIssues(data.issues)
      setNotesDraft(data.project.notes || '')
      setNotFound(false)
    } catch {
      setNotFound(true)
    }
  }, [projectId])

  useEffect(() => {
    load()
  }, [load])

  if (notFound) {
    return <StatusPage code="404" title="Project not found" detail={`No project matches ID "${projectId}".`} action="Back to projects" href="/projects" />
  }

  const activeIssue = issueId ? issues.find((i) => i.id === issueId) : null
  const activeTab = issueId ? 'board' : section

  const addIssue = async (e) => {
    e.preventDefault()
    if (!newIssueTitle.trim()) return
    await api.issues.create(projectId, { title: newIssueTitle, priority: newIssuePriority })
    setNewIssueTitle('')
    await load()
  }

  const saveNotes = async () => {
    await api.projects.update(projectId, { notes: notesDraft })
    setNotesSaved(true)
    setTimeout(() => setNotesSaved(false), 1800)
    await load()
  }

  const addMilestone = async (e) => {
    e.preventDefault()
    if (!newMilestone.trim()) return
    await api.projects.addMilestone(projectId, newMilestone.trim(), newMilestoneDue)
    setNewMilestone('')
    setNewMilestoneDue('')
    await load()
  }

  const addMember = async (e) => {
    e.preventDefault()
    if (!newMember.trim()) return
    await api.projects.addMember(projectId, newMember.trim())
    setNewMember('')
    await load()
  }

  const addComment = async (e) => {
    e.preventDefault()
    if (!commentText.trim() || !activeIssue) return
    await api.issues.addComment(activeIssue.id, commentText.trim())
    setCommentText('')
    await load()
  }

  return (
    <SurgeShell route={route} account={account}>
      <section className="space-y-6">
        <div>
          <a href="#/projects" className="inline-flex items-center gap-1.5 text-xs text-[var(--muted)] no-underline transition hover:text-[var(--accent-text)]">
            <ArrowLeft className="h-3.5 w-3.5" /> Back to projects
          </a>
          <div className="mt-2 flex flex-wrap items-end justify-between gap-3">
            <div>
              <h1 className="text-3xl font-bold tracking-tight text-white">{project?.name || 'Loading…'}</h1>
              <p className="mt-1 text-sm text-zinc-400">{project?.description}</p>
            </div>
            <span className="rounded-full border border-[var(--accent)]/40 bg-[var(--accent)]/20 px-3 py-1 text-xs font-medium text-[var(--text)]">
              {project?.status || 'In progress'}
            </span>
          </div>
        </div>

        {/* Sub-page Tabs */}
        <div className="flex flex-wrap gap-1.5 border-b border-white/10 pb-3">
          {TABS.map((tab) => {
            const isCurrent = activeTab === tab.key
            return (
              <a
                key={tab.key}
                href={`#/projects/${encodeURIComponent(projectId)}${tab.suffix}`}
                className={`rounded-xl px-3.5 py-1.5 text-xs font-semibold no-underline transition ${
                  isCurrent
                    ? 'btn-3d'
                    : 'btn-glass'
                }`}
              >
                {tab.label}
              </a>
            )
          })}
        </div>

        {/* Quick Create Issue Bar */}
        {(activeTab === 'board' || activeTab === 'list' || activeTab === 'overview') && (
          <form onSubmit={addIssue} className="card-3d flex flex-wrap items-center gap-2.5 rounded-2xl p-3">
            <input
              value={newIssueTitle}
              onChange={(e) => setNewIssueTitle(e.target.value)}
              placeholder="Add a new issue to this project…"
              className="input-recessed min-w-[200px] flex-1 rounded-xl px-3 py-2 text-sm"
            />
            <select value={newIssuePriority} onChange={(e) => setNewIssuePriority(e.target.value)} className="input-recessed rounded-xl px-3 py-2 text-sm">
              <option>Urgent</option>
              <option>High</option>
              <option>Medium</option>
              <option>Low</option>
            </select>
            <button type="submit" className="btn-3d inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-sm font-bold">
              <Plus className="h-4 w-4" /> Add issue
            </button>
          </form>
        )}

        {/* Overview */}
        {activeTab === 'overview' && project && (
          <div className="grid gap-4 md:grid-cols-3">
            <div className="card-3d rounded-2xl p-5">
              <p className="text-xs uppercase tracking-wider text-zinc-400">Owner</p>
              <p className="mt-2 text-xl font-semibold text-white">{project.owner}</p>
            </div>
            <div className="card-3d rounded-2xl p-5">
              <p className="text-xs uppercase tracking-wider text-zinc-400">Due date</p>
              <p className="mt-2 text-xl font-semibold text-white">{project.due || 'Unscheduled'}</p>
            </div>
            <div className="card-3d rounded-2xl p-5">
              <p className="text-xs uppercase tracking-wider text-zinc-400">Total issues</p>
              <p className="mt-2 text-xl font-semibold text-white">{issues.length}</p>
            </div>
          </div>
        )}

        {/* Board */}
        {activeTab === 'board' && (
          <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
            {STATUSES.map((col) => {
              const colIssues = issues.filter((i) => i.status === col)
              return (
                <div key={col} className="card-3d flex flex-col rounded-2xl p-3.5">
                  <div className="mb-3 flex items-center justify-between px-1">
                    <h2 className="text-xs font-bold uppercase tracking-wider text-zinc-300">{col}</h2>
                    <span className="rounded-full bg-white/10 px-2 py-0.5 text-[11px] text-zinc-300">{colIssues.length}</span>
                  </div>
                  <div className="space-y-2.5">
                    {colIssues.map((issue) => (
                      <div key={issue.id} className="rounded-xl border border-[var(--border)]/15 bg-[var(--sidebar)]/70 p-3 transition hover:border-[var(--accent)]/50">
                        <a
                          href={`#/projects/${encodeURIComponent(projectId)}/issues/${encodeURIComponent(issue.id)}`}
                          className="block text-sm font-semibold text-[var(--text)] no-underline transition hover:text-[var(--accent-text)]"
                        >
                          {issue.title}
                        </a>
                        <div className="mt-2.5 flex items-center justify-between gap-2">
                          <span className="text-[11px] text-zinc-400">{issue.priority}</span>
                          <select
                            value={issue.status}
                            onChange={async (e) => { await api.issues.moveStatus(issue.id, e.target.value); await load() }}
                            className="input-recessed rounded-md px-1.5 py-0.5 text-[11px]"
                            aria-label={`Move ${issue.title}`}
                          >
                            {STATUSES.map((s) => <option key={s} value={s}>{s}</option>)}
                          </select>
                        </div>
                      </div>
                    ))}
                    {colIssues.length === 0 && (
                      <p className="rounded-xl border border-dashed border-white/10 p-4 text-center text-xs text-zinc-500">Empty</p>
                    )}
                  </div>
                </div>
              )
            })}
          </div>
        )}

        {/* List */}
        {activeTab === 'list' && (
          <div className="card-3d overflow-hidden rounded-2xl">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-white/10 bg-white/[0.03] text-xs uppercase text-zinc-400">
                <tr>
                  <th className="px-4 py-3">Title</th>
                  <th className="px-4 py-3">Owner</th>
                  <th className="px-4 py-3">Priority</th>
                  <th className="px-4 py-3">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/[0.06]">
                {issues.map((issue) => (
                  <tr key={issue.id} className="hover:bg-white/[0.03]">
                    <td className="px-4 py-3">
                      <a href={`#/projects/${encodeURIComponent(projectId)}/issues/${encodeURIComponent(issue.id)}`} className="font-medium text-[var(--text)] no-underline transition hover:text-[var(--accent-text)]">
                        {issue.title}
                      </a>
                    </td>
                    <td className="px-4 py-3 text-zinc-300">{issue.owner}</td>
                    <td className="px-4 py-3 text-zinc-300">{issue.priority}</td>
                    <td className="px-4 py-3">
                      <select
                        value={issue.status}
                        onChange={async (e) => { await api.issues.moveStatus(issue.id, e.target.value); await load() }}
                        className="input-recessed rounded-lg px-2 py-1 text-xs"
                      >
                        {STATUSES.map((s) => <option key={s} value={s}>{s}</option>)}
                      </select>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {/* Milestones */}
        {activeTab === 'milestones' && project && (
          <div className="card-3d space-y-4 rounded-2xl p-5">
            <form onSubmit={addMilestone} className="flex flex-wrap gap-2">
              <input value={newMilestone} onChange={(e) => setNewMilestone(e.target.value)} placeholder="New milestone title…" className="input-recessed flex-1 rounded-xl px-3 py-2 text-sm" />
              <input type="date" value={newMilestoneDue} onChange={(e) => setNewMilestoneDue(e.target.value)} className="input-recessed rounded-xl px-3 py-2 text-sm" />
              <button type="submit" className="btn-3d rounded-xl px-4 py-2 text-sm font-bold">Add</button>
            </form>
            <ul className="space-y-2.5">
              {(project.milestones || []).map((m) => (
                <li key={m.id} className="flex items-center justify-between rounded-xl border border-white/10 bg-black/25 px-4 py-3">
                  <button
                    type="button"
                    onClick={async () => { await api.projects.toggleMilestone(projectId, m.id); await load() }}
                    className="flex items-center gap-3 text-left text-sm"
                  >
                    {m.done ? <CheckCircle2 className="h-5 w-5 text-emerald-400" /> : <Circle className="h-5 w-5 text-zinc-500" />}
                    <span className={m.done ? 'text-zinc-500 line-through' : 'font-medium text-white'}>{m.title}</span>
                  </button>
                  <span className="text-xs text-zinc-400">{m.due || 'No date'}</span>
                </li>
              ))}
            </ul>
          </div>
        )}

        {/* Notes */}
        {activeTab === 'notes' && (
          <div className="card-3d space-y-3 rounded-2xl p-5">
            <textarea
              value={notesDraft}
              onChange={(e) => setNotesDraft(e.target.value)}
              rows={10}
              placeholder="Write meeting notes, research logs, or planning context…"
              className="input-recessed w-full rounded-xl p-4 text-sm leading-relaxed"
            />
            <div className="flex items-center justify-between">
              <span className="text-xs text-emerald-300">{notesSaved ? 'Notes saved to workspace.' : ''}</span>
              <div className="flex gap-2">
                <a href="#/integrations/notion" className="btn-glass rounded-xl px-3.5 py-2 text-xs font-medium no-underline">Export to Notion</a>
                <button type="button" onClick={saveNotes} className="btn-3d rounded-xl px-4 py-2 text-sm font-bold">Save notes</button>
              </div>
            </div>
          </div>
        )}

        {/* Members */}
        {activeTab === 'members' && project && (
          <div className="card-3d space-y-4 rounded-2xl p-5">
            <form onSubmit={addMember} className="flex gap-2">
              <input value={newMember} onChange={(e) => setNewMember(e.target.value)} placeholder="Invite collaborator by name or email…" className="input-recessed flex-1 rounded-xl px-3 py-2 text-sm" />
              <button type="submit" className="btn-3d inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-sm font-bold">
                <UserPlus className="h-4 w-4" /> Add
              </button>
            </form>
            <div className="grid gap-2.5 sm:grid-cols-2">
              {(project.members || []).map((member) => (
                <div key={member} className="flex items-center justify-between rounded-xl border border-white/10 bg-black/25 px-4 py-3">
                  <div className="flex items-center gap-3">
                    <span className="grid h-8 w-8 place-items-center rounded-full bg-[var(--accent)]/25 text-xs font-bold text-[var(--accent-text)]">
                      {member.slice(0, 1).toUpperCase()}
                    </span>
                    <span className="text-sm font-medium text-white">{member}</span>
                  </div>
                  <button
                    type="button"
                    onClick={async () => { await api.projects.removeMember(projectId, member); await load() }}
                    className="rounded-lg p-1.5 text-zinc-500 hover:bg-rose-500/15 hover:text-rose-300"
                    aria-label={`Remove ${member}`}
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Issue Drawer (/projects/:id/issues/:issueId) */}
        {activeIssue && (
          <div className="fixed inset-0 z-50 flex justify-end">
            <div className="fixed inset-0 bg-black/60 backdrop-blur-sm" onClick={() => { window.location.hash = `/projects/${encodeURIComponent(projectId)}/board` }} />
            <aside className="window-3d relative z-10 flex h-full w-full max-w-lg flex-col overflow-y-auto border-l border-white/15 p-6">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="text-xs font-bold uppercase tracking-wider text-[var(--accent-text)]">{project?.name} · {activeIssue.id}</p>
                  <h2 className="mt-1 text-2xl font-bold text-white">{activeIssue.title}</h2>
                </div>
                <a href={`#/projects/${encodeURIComponent(projectId)}/board`} className="btn-glass rounded-xl p-2" aria-label="Close issue drawer">
                  <X className="h-4 w-4" />
                </a>
              </div>

              <div className="mt-5 grid grid-cols-2 gap-3">
                <label className="grid gap-1 text-xs text-zinc-400">
                  Status
                  <select
                    value={activeIssue.status}
                    onChange={async (e) => { await api.issues.moveStatus(activeIssue.id, e.target.value); await load() }}
                    className="input-recessed rounded-xl px-3 py-2 text-sm text-white"
                  >
                    {STATUSES.map((s) => <option key={s} value={s}>{s}</option>)}
                  </select>
                </label>
                <label className="grid gap-1 text-xs text-zinc-400">
                  Priority
                  <select
                    value={activeIssue.priority}
                    onChange={async (e) => { await api.issues.update(activeIssue.id, { priority: e.target.value }); await load() }}
                    className="input-recessed rounded-xl px-3 py-2 text-sm text-white"
                  >
                    {['Urgent', 'High', 'Medium', 'Low'].map((p) => <option key={p} value={p}>{p}</option>)}
                  </select>
                </label>
              </div>

              <div className="mt-5 rounded-xl border border-white/10 bg-black/25 p-4 text-sm text-zinc-300">
                {activeIssue.description || 'No description added yet.'}
              </div>

              <div className="mt-6">
                <h3 className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-zinc-400">
                  <MessageSquare className="h-3.5 w-3.5" /> Comments ({activeIssue.comments?.length || 0})
                </h3>
                <ul className="mt-3 space-y-2">
                  {(activeIssue.comments || []).map((c, idx) => (
                    <li key={idx} className="rounded-xl border border-white/10 bg-white/[0.03] px-3 py-2 text-sm text-zinc-200">{c}</li>
                  ))}
                </ul>
                <form onSubmit={addComment} className="mt-3 flex gap-2">
                  <input value={commentText} onChange={(e) => setCommentText(e.target.value)} placeholder="Write a comment…" className="input-recessed flex-1 rounded-xl px-3 py-2 text-sm" />
                  <button type="submit" className="btn-3d rounded-xl px-3.5 py-2 text-xs font-bold">Post</button>
                </form>
              </div>

              <div className="mt-6">
                <h3 className="text-xs font-bold uppercase tracking-wider text-zinc-400">Activity</h3>
                <ul className="mt-2 space-y-1.5 text-xs text-zinc-400">
                  {(activeIssue.activity || []).map((a, idx) => <li key={idx}>• {a}</li>)}
                </ul>
              </div>

              <button
                type="button"
                onClick={async () => {
                  await api.issues.remove(activeIssue.id)
                  window.location.hash = `/projects/${encodeURIComponent(projectId)}/board`
                }}
                className="mt-auto rounded-xl border border-rose-500/30 bg-rose-500/10 px-4 py-2 text-xs font-semibold text-rose-200 hover:bg-rose-500/20"
              >
                Delete issue
              </button>
            </aside>
          </div>
        )}
      </section>
    </SurgeShell>
  )
}
