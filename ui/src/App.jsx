import { useHashRoute } from './hooks/useHashRoute'
import { resolveRoute } from './routes/routes'
import { RequireAuth, RequireRole } from './routes/guards'
import StatusPage from './pages/StatusPage'

export default function App() {
  const path = useHashRoute()
  const route = resolveRoute(path)
  if (route.notFound) {
    return <StatusPage code="404" title="Page not found" detail={`No Grove page matches ${path}.`} action="Return to dashboard" href="/" />
  }

  const Page = route.component
  let page = <Page route={route} mode={route.mode} />
  if (route.public) return page
  if (route.role) page = <RequireRole role={route.role}>{page}</RequireRole>
  return <RequireAuth>{page}</RequireAuth>
}
