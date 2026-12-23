import { callBridge } from './bridge'
import { getAccount } from './auth'

const LOCAL_PREFIX = 'surge.localdb.v1.'

const DEFAULT_SEEDS = {
  Student: {
    profile: {
      name: 'Ama Mensah',
      email: 'ama@example.edu',
      bio: 'Environmental science student exploring urban ecology and applied stats.',
      major: 'Environmental Science',
      notifications: { deadlines: true, podReminders: true, reviewStreak: true, weeklyDigest: false },
      privacy: { shareProgressInPods: true, analyticsOptIn: false },
    },
    study: {
      flashcards: [
        { id: 'sc1', deck: 'Ecology', front: 'What is urban heat island effect?', back: 'Urban areas can become warmer than nearby rural areas because buildings, roads, and reduced vegetation absorb and retain heat.', repetitions: 1, intervalDays: 1, nextReviewAt: null },
        { id: 'sc2', deck: 'Ecology', front: 'Name one way tree cover can reduce local heat.', back: 'Shade limits direct solar heating of streets and buildings, while evapotranspiration cools the surrounding air.', repetitions: 0, intervalDays: 0, nextReviewAt: null },
        { id: 'sc3', deck: 'Statistics', front: 'What does a p-value represent?', back: 'The probability of observing data at least as extreme as the sample result, assuming the null hypothesis is true.', repetitions: 0, intervalDays: 0, nextReviewAt: null },
      ],
      notes: [
        { id: 'sn1', topic: 'Pollinator transects', body: 'Survey three green spaces during morning sun to standardize counts across shaded and open beds.', createdAt: '2026-12-20T09:30:00.000Z', kind: 'teach-back' },
      ],
      sessions: [],
    },
    projects: [
      { id: 's1', name: 'Urban biodiversity study', description: 'Explore how green spaces support pollinators across the neighbourhood.', status: 'In progress', owner: 'Ama', due: '2026-12-28', members: ['Ama', 'Esi', 'Kofi'], color: 'mint', milestones: [{ id: 'm1', title: 'Set research question', due: '2026-12-18', done: true }, { id: 'm2', title: 'Collect field observations', due: '2026-12-24', done: false }, { id: 'm3', title: 'Share final presentation', due: '2026-12-28', done: false }], notes: 'Meet at the library on Thursday. Keep survey scope to three locations.' },
      { id: 's2', name: 'History seminar presentation', description: 'Build a collaborative seminar about trade routes and cultural exchange.', status: 'In progress', owner: 'Esi', due: '2026-12-23', members: ['Ama', 'Esi', 'Kojo'], color: 'violet', milestones: [{ id: 'm4', title: 'Choose sources', due: '2026-12-19', done: true }, { id: 'm5', title: 'Shape the story', due: '2026-12-21', done: false }, { id: 'm6', title: 'Rehearse together', due: '2026-12-23', done: false }], notes: 'Highlight maps showing Indian Ocean and trans-Saharan exchange.' },
      { id: 's3', name: 'Statistics problem set', description: 'Complete and review this week’s applied statistics exercises.', status: 'In review', owner: 'Ama', due: '2026-12-25', members: ['Ama', 'Kofi'], color: 'amber', milestones: [{ id: 'm7', title: 'Complete questions 1–4', due: '2026-12-20', done: true }, { id: 'm8', title: 'Peer review', due: '2026-12-22', done: false }, { id: 'm9', title: 'Submit', due: '2026-12-25', done: false }], notes: 'Double-check assumptions in question four.' },
    ],
    issues: [
      { id: 'si1', projectId: 's1', title: 'Choose field observation locations', description: 'Pick three accessible locations and confirm observation times.', status: 'Todo', priority: 'High', owner: 'Ama', due: '2026-12-23', checklist: [{ text: 'List candidate locations', done: true }, { text: 'Confirm access', done: false }], comments: ['Esi can check the north garden.'], activity: ['Issue created by Ama'] },
      { id: 'si2', projectId: 's1', title: 'Draft the research question', description: 'Write a focused question that can be answered from our observations.', status: 'Done', priority: 'Medium', owner: 'Esi', due: '2026-12-18', checklist: [], comments: [], activity: ['Marked done by Esi'] },
      { id: 'si3', projectId: 's1', title: 'Collect pollinator observations', description: 'Record a short observation at each selected green space.', status: 'In progress', priority: 'Medium', owner: 'Ama', due: '2026-12-24', checklist: [{ text: 'Prepare observation sheet', done: true }, { text: 'Visit locations', done: false }], comments: [], activity: ['Started by Ama'] },
      { id: 'si4', projectId: 's2', title: 'Build presentation outline', description: 'Arrange sources into a clear narrative for the seminar.', status: 'In review', priority: 'High', owner: 'Ama', due: '2026-12-22', checklist: [], comments: ['Could we add a map to the opening?'], activity: ['Sent for review'] },
      { id: 'si5', projectId: 's2', title: 'Check citations and sources', description: 'Review citations and make sure each source supports its section.', status: 'Todo', priority: 'Medium', owner: 'Esi', due: '2026-12-23', checklist: [], comments: [], activity: [] },
      { id: 'si6', projectId: 's3', title: 'Review question four assumptions', description: 'Confirm the model assumptions and include a short explanation.', status: 'Todo', priority: 'Urgent', owner: 'Ama', due: '2026-12-22', checklist: [], comments: [], activity: ['Flagged for attention'] },
      { id: 'si7', projectId: 's3', title: 'Finish problem set', description: 'Complete the remaining calculations and proofread the answers.', status: 'In progress', priority: 'High', owner: 'Kofi', due: '2026-12-24', checklist: [], comments: [], activity: [] },
    ],
    pods: [
      { id: 'pod-ecology', name: 'Ecology Finals Pod', code: 'ECO-4821', subject: 'Urban Ecology', members: ['Ama', 'Esi', 'Kofi'], description: 'Daily 25/5 focus blocks leading up to the biodiversity presentation.', deadlines: [{ id: 'd1', title: 'Field log upload', date: '2026-12-24' }, { id: 'd2', title: 'Slide deck freeze', date: '2026-12-27' }], focusActive: false },
      { id: 'pod-stats', name: 'Applied Stats Circle', code: 'STA-9104', subject: 'Statistics', members: ['Ama', 'Kojo'], description: 'Collaborative problem-set walkthroughs and formula recall drills.', deadlines: [{ id: 'd3', title: 'Problem set #4', date: '2026-12-25' }], focusActive: true },
    ],
    calendarEvents: [
      { id: 'ev1', title: 'Field survey at North Garden', date: '2026-12-23', time: '09:00', category: 'Project', notes: 'Bring transect sheets and camera.' },
      { id: 'ev2', title: 'History seminar rehearsal', date: '2026-12-24', time: '14:30', category: 'Study', notes: 'Room 204 library study suite.' },
      { id: 'ev3', title: 'Statistics problem set due', date: '2026-12-25', time: '23:59', category: 'Deadline', notes: 'Upload PDF to course portal.' },
    ],
    integrations: {
      calendar: { connected: false, provider: 'Google Calendar', lastSyncedAt: null },
      notion: { connected: false, workspaceName: '', lastSyncedAt: null, syncedNotes: [] },
    },
    proposals: [],
    activity: ['Esi completed Draft the research question', 'Kofi commented on Statistics problem set', 'Ama created Urban biodiversity study'],
  },
  Workplace: {
    profile: {
      name: 'Alex Morgan',
      email: 'alex@example.com',
      bio: 'Product lead coordinating cross-functional launches and client onboarding.',
      title: 'Lead Product Manager',
      notifications: { deadlines: true, podReminders: false, reviewStreak: false, weeklyDigest: true },
      privacy: { shareProgressInPods: true, analyticsOptIn: true },
    },
    team: [
      { id: 'tm1', name: 'Alex Morgan', role: 'Lead Product Manager', status: 'Online', capacity: 82, activeIssues: 3, department: 'Product' },
      { id: 'tm2', name: 'Riley Chen', role: 'Solutions Engineer', status: 'In focus', capacity: 68, activeIssues: 2, department: 'Engineering' },
      { id: 'tm3', name: 'Sam Patel', role: 'Customer Enablement', status: 'Online', capacity: 54, activeIssues: 1, department: 'Support' },
      { id: 'tm4', name: 'Jamie Brooks', role: 'Product Designer', status: 'Away', capacity: 76, activeIssues: 2, department: 'Design' },
    ],
    projects: [
      { id: 'w1', name: 'Spring product launch', description: 'Coordinate launch readiness across product, marketing, and support.', status: 'In progress', owner: 'Alex', due: '2027-01-16', members: ['Alex', 'Riley', 'Sam'], color: 'mint', milestones: [{ id: 'wm1', title: 'Confirm launch scope', due: '2026-12-28', done: true }, { id: 'wm2', title: 'Complete readiness review', due: '2027-01-08', done: false }, { id: 'wm3', title: 'Launch and learn', due: '2027-01-16', done: false }], notes: 'Weekly cross-team check-in on Wednesday.' },
      { id: 'w2', name: 'Northstar client onboarding', description: 'Create a clear onboarding path for the new Northstar account.', status: 'In review', owner: 'Riley', due: '2027-01-08', members: ['Alex', 'Riley', 'Jamie'], color: 'violet', milestones: [{ id: 'wm4', title: 'Kickoff', due: '2026-12-18', done: true }, { id: 'wm5', title: 'Configure workspace', due: '2026-12-30', done: false }, { id: 'wm6', title: 'Handoff', due: '2027-01-08', done: false }], notes: 'Coordinate SSO test window with Northstar IT.' },
    ],
    issues: [
      { id: 'wi1', projectId: 'w1', title: 'Confirm launch success measures', description: 'Align on the small set of outcomes we will review after launch.', status: 'Todo', priority: 'High', owner: 'Alex', due: '2026-12-26', checklist: [{ text: 'Draft measures', done: true }, { text: 'Review with leads', done: false }], comments: [], activity: ['Created by Alex'] },
      { id: 'wi2', projectId: 'w1', title: 'Prepare support enablement', description: 'Share product notes and common questions with the support team.', status: 'In progress', priority: 'Medium', owner: 'Sam', due: '2026-12-29', checklist: [], comments: [], activity: [] },
      { id: 'wi3', projectId: 'w1', title: 'Review launch page', description: 'Check the launch page for accuracy and readiness.', status: 'In review', priority: 'High', owner: 'Alex', due: '2026-12-24', checklist: [], comments: ['Copy review is ready.'], activity: [] },
      { id: 'wi4', projectId: 'w2', title: 'Schedule the client kickoff', description: 'Find a suitable time for the onboarding kickoff.', status: 'Done', priority: 'Medium', owner: 'Riley', due: '2026-12-18', checklist: [], comments: [], activity: [] },
    ],
    calendarEvents: [
      { id: 'wev1', title: 'Cross-team launch sync', date: '2026-12-23', time: '10:00', category: 'Team', notes: 'Review readiness checklist and blockers.' },
      { id: 'wev2', title: 'Northstar SSO walkthrough', date: '2026-12-28', time: '15:00', category: 'Client', notes: 'Include Riley and Jamie.' },
    ],
    integrations: {
      calendar: { connected: false, provider: 'Google Calendar', lastSyncedAt: null },
      notion: { connected: false, workspaceName: '', lastSyncedAt: null, syncedNotes: [] },
    },
    proposals: [],
    activity: ['Sam updated support enablement', 'Riley moved client onboarding to review', 'Alex added launch success measures'],
  },
}

function normalizeWorkspaceData(raw, workspace) {
  const seed = structuredClone(DEFAULT_SEEDS[workspace])
  const data = { ...seed, ...(raw || {}) }
  data.profile = { ...seed.profile, ...(raw?.profile || {}) }
  data.integrations = {
    calendar: { ...seed.integrations.calendar, ...(raw?.integrations?.calendar || {}) },
    notion: { ...seed.integrations.notion, ...(raw?.integrations?.notion || {}) },
  }
  data.projects = (data.projects || []).map((project) => ({
    ...project,
    milestones: (project.milestones || []).map((m, i) => (
      typeof m === 'string'
        ? { id: `${project.id}-m-${i}`, title: m, due: project.due || '', done: false }
        : m
    )),
  }))
  data.issues = data.issues || []
  data.calendarEvents = data.calendarEvents || seed.calendarEvents
  data.proposals = data.proposals || []
  data.activity = data.activity || []
  if (workspace === 'Student') {
    data.study = { ...seed.study, ...(raw?.study || {}) }
    data.pods = data.pods || seed.pods
  } else {
    data.team = data.team || seed.team
  }
  return data
}

export function workspaceNameForRole(role) {
  return (role || getAccount()?.role) === 'workplace' ? 'Workplace' : 'Student'
}

export async function loadWorkspace(roleOverride) {
  const workspace = workspaceNameForRole(roleOverride)
  try {
    const data = await callBridge('loadData', workspace)
    return normalizeWorkspaceData(data, workspace)
  } catch {
    const raw = localStorage.getItem(LOCAL_PREFIX + workspace)
    if (raw) {
      try {
        return normalizeWorkspaceData(JSON.parse(raw), workspace)
      } catch {
        // fall through to seed
      }
    }
    const seed = structuredClone(DEFAULT_SEEDS[workspace])
    localStorage.setItem(LOCAL_PREFIX + workspace, JSON.stringify(seed))
    return seed
  }
}

export async function saveWorkspace(data, roleOverride) {
  const workspace = workspaceNameForRole(roleOverride)
  try {
    await callBridge('saveData', workspace, JSON.stringify(data))
  } catch {
    localStorage.setItem(LOCAL_PREFIX + workspace, JSON.stringify(data))
  }
  return data
}

export async function updateWorkspace(mutator, roleOverride) {
  const current = await loadWorkspace(roleOverride)
  const next = await mutator(structuredClone(current))
  return saveWorkspace(next, roleOverride)
}

export async function exportWorkspaceJson(roleOverride) {
  const data = await loadWorkspace(roleOverride)
  return JSON.stringify(data, null, 2)
}

export async function resetWorkspaceData(roleOverride) {
  const workspace = workspaceNameForRole(roleOverride)
  const seed = structuredClone(DEFAULT_SEEDS[workspace])
  localStorage.setItem(LOCAL_PREFIX + workspace, JSON.stringify(seed))
  try {
    await callBridge('saveData', workspace, JSON.stringify(seed))
  } catch {
    // browser fallback already updated
  }
  return seed
}
