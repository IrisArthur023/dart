import { API_MODE, ApiError, apiRequest, buildQuery, paginate } from './client'
import { addUsageSeconds, getAccount, getPlanStatus, signOut, updateAccount } from './auth'
import { exportWorkspaceJson, loadWorkspace, updateWorkspace } from './store'

/**
 * Unified /api/v1 service contract.
 * Every function maps 1:1 to a planned backend endpoint so switching from
 * local development mode to the real backend only requires setting VITE_API_MODE=live.
 */

function requireSignedIn() {
  const account = getAccount()
  if (!account) throw new ApiError(401, 'UNAUTHORIZED', 'Sign in required.')
  return account
}

function requireRole(role) {
  const account = requireSignedIn()
  if (account.role !== role) {
    throw new ApiError(403, 'FORBIDDEN', `This endpoint requires a ${role} account.`)
  }
  return account
}

function requireAiQuota() {
  const plan = getPlanStatus()
  if (plan.exhausted) {
    throw new ApiError(402, 'PLAN_LIMIT_REACHED', 'Your free 5-hour AI study limit has been used up.')
  }
  return plan
}

export const TEMPLATES = [
  {
    id: 'tpl-semester-research',
    title: 'Semester Research Project',
    category: 'Student',
    color: 'mint',
    description: 'Literature review, methodology milestones, citation audit, and final presentation.',
    milestones: ['Lock research question', 'Complete lit review', 'Analyze findings', 'Present final deck'],
    issues: [
      { title: 'Gather 10 peer-reviewed sources', priority: 'High', status: 'Todo' },
      { title: 'Outline research methodology', priority: 'Medium', status: 'Todo' },
      { title: 'Draft executive summary', priority: 'Medium', status: 'Todo' },
    ],
  },
  {
    id: 'tpl-exam-sprint',
    title: 'Exam Prep Sprint',
    category: 'Student',
    color: 'violet',
    description: 'Two-week focused revision schedule with spaced recall checkpoints and practice exams.',
    milestones: ['Audit weak topics', 'Complete flashcard deck', 'Timed mock exam'],
    issues: [
      { title: 'Summarize lecture notes', priority: 'High', status: 'Todo' },
      { title: 'Generate flashcards for key terms', priority: 'High', status: 'Todo' },
      { title: 'Review missed mock exam items', priority: 'Urgent', status: 'Todo' },
    ],
  },
  {
    id: 'tpl-product-launch',
    title: 'Product Launch Playbook',
    category: 'Workplace',
    color: 'amber',
    description: 'Cross-functional launch checklist covering scope, enablement, QA, and post-launch review.',
    milestones: ['Scope & KPIs locked', 'Enablement ready', 'Go-live', 'Retrospective'],
    issues: [
      { title: 'Finalize launch KPI targets', priority: 'High', status: 'Todo' },
      { title: 'Prepare support FAQ doc', priority: 'Medium', status: 'Todo' },
      { title: 'Run pre-launch smoke check', priority: 'Urgent', status: 'Todo' },
    ],
  },
  {
    id: 'tpl-client-onboarding',
    title: 'Client Onboarding Flow',
    category: 'Workplace',
    color: 'sky',
    description: 'Structured kickoff, workspace setup, security verification, and handoff milestones.',
    milestones: ['Kickoff call', 'Workspace configuration', 'Training session', 'Success handoff'],
    issues: [
      { title: 'Send kickoff agenda', priority: 'Medium', status: 'Todo' },
      { title: 'Verify SSO credentials', priority: 'High', status: 'Todo' },
    ],
  },
]

const RESEARCH_CATALOG = [
  { id: 'r1', title: 'Urban Green Spaces and Pollinator Resilience', authors: 'M. Boateng, L. Osei', year: 2025, venue: 'Journal of Urban Ecology', tags: ['ecology', 'pollinators', 'cities'], summary: 'Compares pollinator richness across shaded tree corridors, pocket gardens, and open parklands.' },
  { id: 'r2', title: 'Spaced Retrieval Practice in STEM Classrooms', authors: 'H. Park, D. Alvarez', year: 2024, venue: 'Cognitive Science Review', tags: ['memory', 'study', 'flashcards'], summary: 'Demonstrates 29% higher long-term retention when active recall is paired with expanding intervals.' },
  { id: 'r3', title: 'Microclimate Mitigation Through Canopy Density', authors: 'S. Mensah, K. Appiah', year: 2026, venue: 'Environmental Studies Quarterly', tags: ['climate', 'heat island', 'trees'], summary: 'Quantifies afternoon temperature drops under varying urban canopy percentages.' },
  { id: 'r4', title: 'Indian Ocean Maritime Trade Networks (1200–1600)', authors: 'R. Patel, A. Hassan', year: 2023, venue: 'Global History Forum', tags: ['history', 'trade', 'culture'], summary: 'Maps monsoon-driven commercial routes connecting East Africa, Arabia, India, and Southeast Asia.' },
  { id: 'r5', title: 'Checking Linear Regression Assumptions in Small Samples', authors: 'T. Nguyen', year: 2025, venue: 'Applied Statistics Notebook', tags: ['statistics', 'regression', 'assumptions'], summary: 'Practical diagnostic guide for residual plots, heteroscedasticity, and influential outliers.' },
]

export const api = {
  // ---- Auth & Account ----
  me: {
    get: async () => {
      if (API_MODE === 'live') return apiRequest('/me')
      const account = requireSignedIn()
      const data = await loadWorkspace(account.role)
      return { ...account, profile: data.profile, plan: getPlanStatus() }
    },
    update: async (patch) => {
      if (API_MODE === 'live') return apiRequest('/me', { method: 'PATCH', body: patch })
      const account = requireSignedIn()
      if (patch.name) updateAccount({ name: patch.name })
      await updateWorkspace((data) => {
        data.profile = {
          ...data.profile,
          ...patch,
          notifications: patch.notifications ? { ...data.profile.notifications, ...patch.notifications } : data.profile.notifications,
          privacy: patch.privacy ? { ...data.profile.privacy, ...patch.privacy } : data.profile.privacy,
        }
        return data
      }, account.role)
      return { ok: true }
    },
    exportData: async () => {
      if (API_MODE === 'live') return apiRequest('/me/export')
      const account = requireSignedIn()
      return exportWorkspaceJson(account.role)
    },
    deleteAccount: async () => {
      if (API_MODE === 'live') return apiRequest('/me', { method: 'DELETE' })
      requireSignedIn()
      signOut()
      return { deleted: true }
    },
    plan: async () => {
      if (API_MODE === 'live') return apiRequest('/me/plan')
      requireSignedIn()
      return getPlanStatus()
    },
  },

  // ---- Projects & Issues ----
  projects: {
    list: async (params = {}) => {
      if (API_MODE === 'live') return apiRequest(`/projects${buildQuery(params)}`)
      requireSignedIn()
      const data = await loadWorkspace()
      return paginate(data.projects, params)
    },
    get: async (id) => {
      if (API_MODE === 'live') return apiRequest(`/projects/${encodeURIComponent(id)}`)
      requireSignedIn()
      const data = await loadWorkspace()
      const project = data.projects.find((p) => p.id === id)
      if (!project) throw new ApiError(404, 'NOT_FOUND', `Project "${id}" was not found.`)
      return { project, issues: data.issues.filter((i) => i.projectId === id) }
    },
    create: async (payload) => {
      if (API_MODE === 'live') return apiRequest('/projects', { method: 'POST', body: payload })
      const account = requireSignedIn()
      const created = {
        id: `p-${Date.now()}`,
        name: payload.name.trim(),
        description: payload.description?.trim() || 'New Grove project.',
        status: payload.status || 'In progress',
        owner: account.name || 'You',
        due: payload.due || '2027-01-15',
        members: payload.members || [account.name || 'You'],
        color: payload.color || 'violet',
        milestones: [],
        notes: '',
      }
      await updateWorkspace((data) => {
        data.projects.unshift(created)
        data.activity.unshift(`${created.owner} created ${created.name}`)
        return data
      })
      return created
    },
    update: async (id, patch) => {
      if (API_MODE === 'live') return apiRequest(`/projects/${encodeURIComponent(id)}`, { method: 'PATCH', body: patch })
      requireSignedIn()
      let updated = null
      await updateWorkspace((data) => {
        data.projects = data.projects.map((p) => {
          if (p.id !== id) return p
          updated = { ...p, ...patch }
          return updated
        })
        return data
      })
      if (!updated) throw new ApiError(404, 'NOT_FOUND', `Project "${id}" was not found.`)
      return updated
    },
    remove: async (id) => {
      if (API_MODE === 'live') return apiRequest(`/projects/${encodeURIComponent(id)}`, { method: 'DELETE' })
      requireSignedIn()
      await updateWorkspace((data) => {
        data.projects = data.projects.filter((p) => p.id !== id)
        data.issues = data.issues.filter((i) => i.projectId !== id)
        return data
      })
      return { deleted: true }
    },
    addMember: async (id, memberName) => {
      if (API_MODE === 'live') return apiRequest(`/projects/${encodeURIComponent(id)}/members`, { method: 'POST', body: { member: memberName } })
      requireSignedIn()
      return updateWorkspace((data) => {
        data.projects = data.projects.map((p) => p.id === id && !p.members.includes(memberName)
          ? { ...p, members: [...p.members, memberName] }
          : p)
        return data
      })
    },
    removeMember: async (id, memberName) => {
      if (API_MODE === 'live') return apiRequest(`/projects/${encodeURIComponent(id)}/members/${encodeURIComponent(memberName)}`, { method: 'DELETE' })
      requireSignedIn()
      return updateWorkspace((data) => {
        data.projects = data.projects.map((p) => p.id === id
          ? { ...p, members: p.members.filter((m) => m !== memberName) }
          : p)
        return data
      })
    },
    addMilestone: async (id, title, due) => {
      if (API_MODE === 'live') return apiRequest(`/projects/${encodeURIComponent(id)}/milestones`, { method: 'POST', body: { title, due } })
      requireSignedIn()
      return updateWorkspace((data) => {
        data.projects = data.projects.map((p) => p.id === id
          ? { ...p, milestones: [...(p.milestones || []), { id: `m-${Date.now()}`, title, due: due || '', done: false }] }
          : p)
        return data
      })
    },
    toggleMilestone: async (id, milestoneId) => {
      requireSignedIn()
      return updateWorkspace((data) => {
        data.projects = data.projects.map((p) => p.id === id
          ? { ...p, milestones: (p.milestones || []).map((m) => m.id === milestoneId ? { ...m, done: !m.done } : m) }
          : p)
        return data
      })
    },
  },

  issues: {
    listMyWork: async (filters = {}) => {
      if (API_MODE === 'live') return apiRequest(`/me/work${buildQuery(filters)}`)
      requireSignedIn()
      const data = await loadWorkspace()
      const projectMap = Object.fromEntries(data.projects.map((p) => [p.id, p.name]))
      let items = data.issues.map((issue) => ({ ...issue, projectName: projectMap[issue.projectId] || 'Project' }))
      if (filters.projectId && filters.projectId !== 'all') items = items.filter((i) => i.projectId === filters.projectId)
      if (filters.priority && filters.priority !== 'all') items = items.filter((i) => i.priority === filters.priority)
      if (filters.status && filters.status !== 'all') items = items.filter((i) => i.status === filters.status)
      if (filters.q) {
        const q = filters.q.toLowerCase()
        items = items.filter((i) => i.title.toLowerCase().includes(q) || (i.description || '').toLowerCase().includes(q))
      }
      return paginate(items, filters)
    },
    create: async (projectId, payload) => {
      if (API_MODE === 'live') return apiRequest(`/projects/${encodeURIComponent(projectId)}/issues`, { method: 'POST', body: payload })
      const account = requireSignedIn()
      const created = {
        id: `i-${Date.now()}`,
        projectId,
        title: payload.title.trim(),
        description: payload.description?.trim() || '',
        status: payload.status || 'Todo',
        priority: payload.priority || 'Medium',
        owner: payload.owner || account.name || 'You',
        due: payload.due || '',
        checklist: [],
        comments: [],
        activity: [`Created by ${account.name || 'You'}`],
      }
      await updateWorkspace((data) => {
        data.issues.unshift(created)
        data.activity.unshift(`${created.owner} created ${created.title}`)
        return data
      })
      return created
    },
    update: async (id, patch) => {
      if (API_MODE === 'live') return apiRequest(`/issues/${encodeURIComponent(id)}`, { method: 'PATCH', body: patch })
      requireSignedIn()
      await updateWorkspace((data) => {
        data.issues = data.issues.map((i) => i.id === id ? { ...i, ...patch } : i)
        return data
      })
      return { ok: true }
    },
    moveStatus: async (id, status) => {
      if (API_MODE === 'live') return apiRequest(`/issues/${encodeURIComponent(id)}/status`, { method: 'PATCH', body: { status } })
      const account = requireSignedIn()
      await updateWorkspace((data) => {
        data.issues = data.issues.map((i) => i.id === id
          ? { ...i, status, activity: [`${account.name || 'You'} moved to ${status}`, ...(i.activity || [])] }
          : i)
        return data
      })
      return { ok: true, status }
    },
    addComment: async (id, text) => {
      if (API_MODE === 'live') return apiRequest(`/issues/${encodeURIComponent(id)}/comments`, { method: 'POST', body: { text } })
      const account = requireSignedIn()
      await updateWorkspace((data) => {
        data.issues = data.issues.map((i) => i.id === id
          ? { ...i, comments: [...(i.comments || []), text], activity: [`${account.name || 'You'} commented`, ...(i.activity || [])] }
          : i)
        return data
      })
      return { ok: true }
    },
    remove: async (id) => {
      if (API_MODE === 'live') return apiRequest(`/issues/${encodeURIComponent(id)}`, { method: 'DELETE' })
      requireSignedIn()
      await updateWorkspace((data) => {
        data.issues = data.issues.filter((i) => i.id !== id)
        return data
      })
      return { deleted: true }
    },
  },

  templates: {
    list: async () => {
      if (API_MODE === 'live') return apiRequest('/templates')
      requireSignedIn()
      return paginate(TEMPLATES, { page: 1, limit: 20 })
    },
    apply: async (templateId) => {
      if (API_MODE === 'live') return apiRequest(`/templates/${encodeURIComponent(templateId)}/apply`, { method: 'POST' })
      const account = requireSignedIn()
      const template = TEMPLATES.find((t) => t.id === templateId)
      if (!template) throw new ApiError(404, 'NOT_FOUND', 'Template not found.')
      const projectId = `p-${Date.now()}`
      const project = {
        id: projectId,
        name: template.title,
        description: template.description,
        status: 'In progress',
        owner: account.name || 'You',
        due: '2027-01-20',
        members: [account.name || 'You'],
        color: template.color,
        milestones: template.milestones.map((title, idx) => ({ id: `${projectId}-m-${idx}`, title, due: '', done: false })),
        notes: `Created from the "${template.title}" template.`,
      }
      const issues = template.issues.map((issue, idx) => ({
        id: `i-${Date.now()}-${idx}`,
        projectId,
        title: issue.title,
        description: '',
        status: issue.status,
        priority: issue.priority,
        owner: account.name || 'You',
        due: '',
        checklist: [],
        comments: [],
        activity: [`Created from template ${template.title}`],
      }))
      await updateWorkspace((data) => {
        data.projects.unshift(project)
        data.issues.unshift(...issues)
        data.activity.unshift(`Applied template ${template.title}`)
        return data
      })
      return project
    },
  },

  // ---- AI Planning & Study Sessions ----
  ai: {
    usage: async () => {
      if (API_MODE === 'live') return apiRequest('/ai/usage')
      requireSignedIn()
      return getPlanStatus()
    },
    createProposal: async (prompt, projectId) => {
      if (API_MODE === 'live') return apiRequest('/ai/plan', { method: 'POST', body: { prompt, projectId } })
      requireSignedIn()
      requireAiQuota()
      const clean = prompt.trim()
      const proposal = {
        id: `prop-${Date.now()}`,
        prompt: clean,
        projectId,
        status: 'pending',
        createdAt: new Date().toISOString(),
        summary: `Proposed 3 actionable tasks based on "${clean.slice(0, 72)}"`,
        tasks: [
          { title: `Scope & outline: ${clean.slice(0, 38)}`, priority: 'High', status: 'Todo' },
          { title: `Core execution milestone for ${clean.slice(0, 30)}`, priority: 'Medium', status: 'Todo' },
          { title: `Review, verify & polish deliverables`, priority: 'Medium', status: 'Todo' },
        ],
      }
      await updateWorkspace((data) => {
        data.proposals = [proposal, ...(data.proposals || [])]
        return data
      })
      return proposal
    },
    acceptProposal: async (proposalId) => {
      if (API_MODE === 'live') return apiRequest(`/ai/plan/${encodeURIComponent(proposalId)}/accept`, { method: 'POST' })
      const account = requireSignedIn()
      let appliedCount = 0
      await updateWorkspace((data) => {
        const proposal = (data.proposals || []).find((p) => p.id === proposalId)
        if (!proposal || proposal.status === 'accepted') return data
        const targetProject = proposal.projectId || data.projects[0]?.id
        if (!targetProject) return data
        const createdIssues = proposal.tasks.map((task, idx) => ({
          id: `ai-i-${Date.now()}-${idx}`,
          projectId: targetProject,
          title: task.title,
          description: `Accepted from AI plan proposal: ${proposal.prompt}`,
          status: task.status,
          priority: task.priority,
          owner: account.name || 'You',
          due: '',
          checklist: [],
          comments: [],
          activity: ['Added via accepted AI proposal'],
        }))
        data.issues.unshift(...createdIssues)
        appliedCount = createdIssues.length
        data.proposals = data.proposals.map((p) => p.id === proposalId ? { ...p, status: 'accepted' } : p)
        data.activity.unshift(`Accepted AI plan (${appliedCount} tasks added)`)
        return data
      })
      return { accepted: true, appliedCount }
    },
    startStudySession: async (goal) => {
      if (API_MODE === 'live') return apiRequest('/ai/study-sessions', { method: 'POST', body: { goal } })
      requireRole('student')
      requireAiQuota()
      const session = { id: `sess-${Date.now()}`, goal: goal || 'Focused study block', startedAt: new Date().toISOString(), secondsLogged: 0, status: 'active' }
      await updateWorkspace((data) => {
        data.study.sessions = [session, ...(data.study.sessions || []).slice(0, 14)]
        return data
      })
      return session
    },
    heartbeatStudySession: async (sessionId, deltaSeconds = 15) => {
      if (API_MODE === 'live') return apiRequest(`/ai/study-sessions/${encodeURIComponent(sessionId)}/heartbeat`, { method: 'POST', body: { deltaSeconds } })
      requireRole('student')
      const plan = addUsageSeconds(deltaSeconds)
      if (plan.exhausted) {
        throw new ApiError(402, 'PLAN_LIMIT_REACHED', 'Free 5-hour AI study limit reached. Session ended automatically.')
      }
      return { ok: true, plan }
    },
    endStudySession: async (sessionId, secondsLogged) => {
      if (API_MODE === 'live') return apiRequest(`/ai/study-sessions/${encodeURIComponent(sessionId)}/end`, { method: 'POST', body: { secondsLogged } })
      requireRole('student')
      await updateWorkspace((data) => {
        data.study.sessions = (data.study.sessions || []).map((s) => s.id === sessionId ? { ...s, status: 'ended', secondsLogged } : s)
        return data
      })
      return { ended: true }
    },
  },

  // ---- Student-Only: Research & Study Pods ----
  study: {
    generateFromNotes: async (notesText) => {
      if (API_MODE === 'live') return apiRequest('/study/flashcards/generate', { method: 'POST', body: { notes: notesText } })
      requireRole('student')
      requireAiQuota()
      const sentences = notesText
        .split(/[\n.]+/)
        .map((s) => s.trim())
        .filter((s) => s.length > 14)
        .slice(0, 4)
      const generated = sentences.map((sentence, idx) => ({
        id: `gen-${Date.now()}-${idx}`,
        deck: 'Generated',
        front: `Recall key idea: "${sentence.slice(0, 48)}${sentence.length > 48 ? '…' : ''}"`,
        back: sentence,
        repetitions: 0,
        intervalDays: 0,
        nextReviewAt: null,
      }))
      if (generated.length > 0) {
        await updateWorkspace((data) => {
          data.study.flashcards = [...generated, ...(data.study.flashcards || [])]
          return data
        })
      }
      return { created: generated.length, cards: generated }
    },
    searchResearch: async (query = '') => {
      if (API_MODE === 'live') return apiRequest(`/research${buildQuery({ q: query })}`)
      requireRole('student')
      const q = query.trim().toLowerCase()
      const matches = !q
        ? RESEARCH_CATALOG
        : RESEARCH_CATALOG.filter((item) => (
            item.title.toLowerCase().includes(q)
            || item.summary.toLowerCase().includes(q)
            || item.tags.some((t) => t.toLowerCase().includes(q))
            || item.authors.toLowerCase().includes(q)
          ))
      return paginate(matches, { page: 1, limit: 20 })
    },
    listPods: async () => {
      if (API_MODE === 'live') return apiRequest('/pods')
      requireRole('student')
      const data = await loadWorkspace('Student')
      return paginate(data.pods || [], { page: 1, limit: 20 })
    },
    createPod: async (payload) => {
      if (API_MODE === 'live') return apiRequest('/pods', { method: 'POST', body: payload })
      const account = requireRole('student')
      const code = `${(payload.subject || 'POD').slice(0, 3).toUpperCase()}-${Math.floor(1000 + Math.random() * 9000)}`
      const pod = {
        id: `pod-${Date.now()}`,
        name: payload.name.trim(),
        subject: payload.subject?.trim() || 'General',
        description: payload.description?.trim() || 'Collaborative study group.',
        code,
        members: [account.name || 'You'],
        deadlines: [],
        focusActive: false,
      }
      await updateWorkspace((data) => {
        data.pods = [pod, ...(data.pods || [])]
        return data
      }, 'Student')
      return pod
    },
    joinPod: async (code) => {
      if (API_MODE === 'live') return apiRequest(`/pods/join/${encodeURIComponent(code)}`, { method: 'POST' })
      const account = requireRole('student')
      const normalized = code.trim().toUpperCase()
      let joined = null
      await updateWorkspace((data) => {
        data.pods = (data.pods || []).map((pod) => {
          if (pod.code !== normalized) return pod
          joined = pod
          return pod.members.includes(account.name || 'You')
            ? pod
            : { ...pod, members: [...pod.members, account.name || 'You'] }
        })
        return data
      }, 'Student')
      if (!joined) throw new ApiError(404, 'POD_NOT_FOUND', `No study pod matches join code "${normalized}".`)
      return joined
    },
    togglePodFocus: async (podId) => {
      requireRole('student')
      return updateWorkspace((data) => {
        data.pods = (data.pods || []).map((p) => p.id === podId ? { ...p, focusActive: !p.focusActive } : p)
        return data
      }, 'Student')
    },
    addPodDeadline: async (podId, title, date) => {
      requireRole('student')
      return updateWorkspace((data) => {
        data.pods = (data.pods || []).map((p) => p.id === podId
          ? { ...p, deadlines: [...(p.deadlines || []), { id: `dl-${Date.now()}`, title, date }] }
          : p)
        return data
      }, 'Student')
    },
  },

  // ---- Calendar & Notion ----
  calendar: {
    listEvents: async () => {
      if (API_MODE === 'live') return apiRequest('/calendar/events')
      requireSignedIn()
      const data = await loadWorkspace()
      return paginate(data.calendarEvents || [], { page: 1, limit: 50 })
    },
    createEvent: async (payload) => {
      if (API_MODE === 'live') return apiRequest('/calendar/events', { method: 'POST', body: payload })
      requireSignedIn()
      const ev = { id: `ev-${Date.now()}`, ...payload }
      await updateWorkspace((data) => {
        data.calendarEvents = [...(data.calendarEvents || []), ev]
        return data
      })
      return ev
    },
    deleteEvent: async (id) => {
      if (API_MODE === 'live') return apiRequest(`/calendar/events/${encodeURIComponent(id)}`, { method: 'DELETE' })
      requireSignedIn()
      await updateWorkspace((data) => {
        data.calendarEvents = (data.calendarEvents || []).filter((e) => e.id !== id)
        return data
      })
      return { deleted: true }
    },
    connect: async () => {
      if (API_MODE === 'live') return apiRequest('/calendar/connect', { method: 'POST' })
      requireSignedIn()
      return updateWorkspace((data) => {
        data.integrations.calendar = { connected: true, provider: 'Google Calendar', lastSyncedAt: new Date().toISOString() }
        return data
      })
    },
    sync: async () => {
      if (API_MODE === 'live') return apiRequest('/calendar/sync', { method: 'POST' })
      requireSignedIn()
      return updateWorkspace((data) => {
        data.integrations.calendar.lastSyncedAt = new Date().toISOString()
        return data
      })
    },
    disconnect: async () => {
      if (API_MODE === 'live') return apiRequest('/calendar/disconnect', { method: 'POST' })
      requireSignedIn()
      return updateWorkspace((data) => {
        data.integrations.calendar = { connected: false, provider: 'Google Calendar', lastSyncedAt: null }
        return data
      })
    },
  },

  notion: {
    connect: async (workspaceName = 'Personal Notion') => {
      if (API_MODE === 'live') return apiRequest('/integrations/notion/connect', { method: 'POST', body: { workspaceName } })
      requireSignedIn()
      return updateWorkspace((data) => {
        data.integrations.notion = { ...data.integrations.notion, connected: true, workspaceName, lastSyncedAt: new Date().toISOString() }
        return data
      })
    },
    importPages: async () => {
      if (API_MODE === 'live') return apiRequest('/integrations/notion/import', { method: 'POST' })
      requireSignedIn()
      return updateWorkspace((data) => {
        const imported = { id: `nt-${Date.now()}`, title: 'Lecture Notes — Imported', direction: 'imported', at: new Date().toISOString() }
        data.integrations.notion.syncedNotes = [imported, ...(data.integrations.notion.syncedNotes || [])]
        data.integrations.notion.lastSyncedAt = imported.at
        return data
      })
    },
    exportNote: async (noteId, title = 'Project Notes') => {
      if (API_MODE === 'live') return apiRequest(`/integrations/notion/export/${encodeURIComponent(noteId)}`, { method: 'POST' })
      requireSignedIn()
      return updateWorkspace((data) => {
        const exported = { id: `nt-${Date.now()}`, title, direction: 'exported', at: new Date().toISOString() }
        data.integrations.notion.syncedNotes = [exported, ...(data.integrations.notion.syncedNotes || [])]
        data.integrations.notion.lastSyncedAt = exported.at
        return data
      })
    },
    disconnect: async () => {
      if (API_MODE === 'live') return apiRequest('/integrations/notion', { method: 'DELETE' })
      requireSignedIn()
      return updateWorkspace((data) => {
        data.integrations.notion = { connected: false, workspaceName: '', lastSyncedAt: null, syncedNotes: [] }
        return data
      })
    },
  },

  // ---- Billing ----
  billing: {
    checkout: async (plan = 'pro') => {
      if (API_MODE === 'live') return apiRequest('/billing/checkout', { method: 'POST', body: { plan } })
      requireSignedIn()
      updateAccount({ plan })
      return { ok: true, plan }
    },
  },
}
