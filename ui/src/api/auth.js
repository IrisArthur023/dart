const ACCOUNT_KEY = 'surge.account'
const SIGNUP_KEY = 'surge.pendingRole'
const USAGE_KEY = 'surge.aiStudySeconds'
export const FREE_AI_LIMIT_SECONDS = 5 * 60 * 60

function readJson(key, fallback = null) {
  try {
    return JSON.parse(localStorage.getItem(key) || 'null') ?? fallback
  } catch {
    return fallback
  }
}

export function getAccount() {
  return readJson(ACCOUNT_KEY)
}

export function updateAccount(patch) {
  const current = getAccount()
  if (!current) return null
  const next = { ...current, ...patch }
  localStorage.setItem(ACCOUNT_KEY, JSON.stringify(next))
  return next
}

export function signInWithGoogleStub(role) {
  const defaultName = role === 'workplace' ? 'Alex Morgan' : 'Ama Mensah'
  const account = {
    id: `demo-${role}`,
    role,
    plan: 'free',
    name: defaultName,
    provider: 'google-placeholder',
  }
  localStorage.setItem(ACCOUNT_KEY, JSON.stringify(account))
  return account
}

export function beginSignUp(role) {
  localStorage.setItem(SIGNUP_KEY, role)
}

export function getPendingRole() {
  return localStorage.getItem(SIGNUP_KEY) || ''
}

export function completeOnboarding(name) {
  const role = getPendingRole()
  if (!role) return null
  const account = {
    id: `demo-${role}`,
    role,
    plan: 'free',
    name: name.trim(),
    provider: 'google-placeholder',
  }
  localStorage.setItem(ACCOUNT_KEY, JSON.stringify(account))
  localStorage.removeItem(SIGNUP_KEY)
  return account
}

export function signOut() {
  localStorage.removeItem(ACCOUNT_KEY)
}

export function getPlanUsage() {
  return Number(localStorage.getItem(USAGE_KEY) || 0)
}

export function addUsageSeconds(deltaSeconds) {
  const next = Math.max(0, getPlanUsage() + Number(deltaSeconds || 0))
  localStorage.setItem(USAGE_KEY, String(next))
  return getPlanStatus()
}

export function resetUsageSeconds() {
  localStorage.setItem(USAGE_KEY, '0')
  return getPlanStatus()
}

export function getPlanStatus() {
  const account = getAccount()
  const plan = account?.plan || 'free'
  const usedSeconds = getPlanUsage()
  const limitSeconds = plan === 'free' ? FREE_AI_LIMIT_SECONDS : null
  const remainingSeconds = limitSeconds === null ? null : Math.max(0, limitSeconds - usedSeconds)
  return {
    plan,
    usedSeconds,
    limitSeconds,
    remainingSeconds,
    usedHours: Number((usedSeconds / 3600).toFixed(2)),
    remainingHours: remainingSeconds === null ? null : Number((remainingSeconds / 3600).toFixed(2)),
    exhausted: limitSeconds !== null && remainingSeconds <= 0,
  }
}

export function canStartStudySession() {
  return !getPlanStatus().exhausted
}
