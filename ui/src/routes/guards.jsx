import { useEffect } from 'react'
import { getAccount, canStartStudySession } from '../api/auth'
import StatusPage from '../pages/StatusPage'

export function RequireAuth({ children }) {
  const account = getAccount()
  useEffect(() => {
    if (!account && window.location.hash !== '#/sign-in') window.location.hash = '/sign-in'
  }, [account])
  if (!account) {
    return <StatusPage code="401" title="Sign in required" detail="Sign in to open this Grove workspace." action="Sign in" href="/sign-in" />
  }
  return children
}

export function RequireRole({ role, children }) {
  const account = getAccount()
  if (account?.role !== role) {
    return <StatusPage code="403" title="No access" detail={`This page is only available to ${role} accounts.`} action="Return to dashboard" href="/" />
  }
  return children
}

export function RequireStudyPlan({ children }) {
  if (!canStartStudySession()) {
    return <StatusPage code="402" title="Your free study time is used up" detail="The free plan includes five hours of AI study time. Upgrade to start another session." action="View plans" href="/settings/billing" />
  }
  return children
}
