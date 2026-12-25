import AuthPage from '../pages/AuthPage'
import OnboardingPage from '../pages/OnboardingPage'
import DashboardPage from '../pages/DashboardPage'
import MyWorkPage from '../pages/MyWorkPage'
import ProjectsPage from '../pages/ProjectsPage'
import ProjectDetailPage from '../pages/ProjectDetailPage'
import AssistantPage from '../pages/AssistantPage'
import TemplatesPage from '../pages/TemplatesPage'
import CalendarPage from '../pages/CalendarPage'
import NotionPage from '../pages/NotionPage'
import SettingsPage from '../pages/SettingsPage'
import StudyToolsPage from '../pages/StudyToolsPage'
import ResearchPage from '../pages/ResearchPage'
import PodsPage from '../pages/PodsPage'
import TeamPage from '../pages/TeamPage'

const staticRoutes = {
  '/': { component: DashboardPage, title: 'Dashboard' },
  '/my-work': { component: MyWorkPage, title: 'My work' },
  '/projects': { component: ProjectsPage, title: 'Projects' },
  '/assistant': { component: AssistantPage, title: 'AI planning & study assistant' },
  '/templates': { component: TemplatesPage, title: 'Templates' },
  '/calendar': { component: CalendarPage, title: 'Calendar' },
  '/integrations/notion': { component: NotionPage, title: 'Notion integration' },
  '/settings/profile': { component: SettingsPage, title: 'Profile settings', section: 'profile' },
  '/settings/tracker': { component: SettingsPage, title: 'Study tracker settings', section: 'tracker' },
  '/settings/documents': { component: SettingsPage, title: 'Document settings', section: 'documents' },
  '/settings/ai': { component: SettingsPage, title: 'AI access settings', section: 'ai' },
  '/settings/notifications': { component: SettingsPage, title: 'Notification settings', section: 'notifications' },
  '/settings/integrations': { component: SettingsPage, title: 'Integration settings', section: 'integrations' },
  '/settings/privacy': { component: SettingsPage, title: 'Privacy settings', section: 'privacy' },
  '/settings/billing': { component: SettingsPage, title: 'Plan and billing', section: 'billing' },
  '/study': { component: StudyToolsPage, title: 'Study hub', role: 'student', tool: 'hub' },
  '/study/review': { component: StudyToolsPage, title: 'Flashcard review', role: 'student', tool: 'review' },
  '/study/recall': { component: StudyToolsPage, title: 'Recall practice', role: 'student', tool: 'recall' },
  '/study/teach-back': { component: StudyToolsPage, title: 'Teach it back', role: 'student', tool: 'teach-back' },
  '/research': { component: ResearchPage, title: 'Research library', role: 'student' },
  '/pods': { component: PodsPage, title: 'Study pods', role: 'student' },
  '/team': { component: TeamPage, title: 'Team', role: 'workplace' },
  '/sign-in': { component: AuthPage, public: true, mode: 'sign-in' },
  '/sign-up': { component: AuthPage, public: true, mode: 'sign-up' },
  '/onboarding': { component: OnboardingPage, public: true },
}

function decode(value) {
  try { return decodeURIComponent(value) } catch { return value }
}

export function resolveRoute(path) {
  if (staticRoutes[path]) return { ...staticRoutes[path], path }

  const pod = path.match(/^\/pods\/([^/]+)$/)
  if (pod) return { component: PodsPage, title: `Study pod ${decode(pod[1])}`, role: 'student', path, id: decode(pod[1]) }

  const issue = path.match(/^\/projects\/([^/]+)\/issues\/([^/]+)$/)
  if (issue) {
    return {
      component: ProjectDetailPage,
      title: 'Issue details',
      path,
      projectId: decode(issue[1]),
      issueId: decode(issue[2]),
      section: 'board',
    }
  }

  const projectPage = path.match(/^\/projects\/([^/]+)(?:\/(board|list|milestones|notes|members))?$/)
  if (projectPage) {
    const section = projectPage[2] || 'overview'
    return {
      component: ProjectDetailPage,
      title: section === 'overview' ? 'Project overview' : `Project ${section}`,
      path,
      projectId: decode(projectPage[1]),
      section,
    }
  }

  return { component: null, path, title: 'Page not found', notFound: true }
}
