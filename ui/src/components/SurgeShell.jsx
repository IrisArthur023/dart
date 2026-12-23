import { useEffect, useMemo, useRef, useState } from 'react'
import {
  LayoutDashboard,
  CheckSquare,
  FolderKanban,
  Sparkles,
  LayoutTemplate,
  CalendarDays,
  BookOpen,
  Library,
  UsersRound,
  Users,
  Settings,
  LogOut,
  Search,
  ChevronDown,
  FileText,
} from 'lucide-react'
import { getPlanStatus, signInWithGoogleStub, signOut } from '../api/auth'

const studentMoreNav = [
  { label: 'AI assistant', href: '/assistant', icon: Sparkles },
  { label: 'Research', href: '/research', icon: Library },
  { label: 'Study pods', href: '/pods', icon: UsersRound },
  { label: 'Templates', href: '/templates', icon: LayoutTemplate },
  { label: 'Notion', href: '/integrations/notion', icon: FileText },
  { label: 'Settings', href: '/settings/profile', icon: Settings },
]

const workplaceMoreNav = [
  { label: 'AI assistant', href: '/assistant', icon: Sparkles },
  { label: 'Templates', href: '/templates', icon: LayoutTemplate },
  { label: 'Notion', href: '/integrations/notion', icon: FileText },
  { label: 'Settings', href: '/settings/profile', icon: Settings },
]

function isActive(currentPath, href) {
  if (href === '/') return currentPath === '/'
  if (href === '/settings/profile') return currentPath.startsWith('/settings')
  return currentPath === href || currentPath.startsWith(`${href}/`)
}

export default function SurgeShell({ route, account, children }) {
  const isStudent = account?.role === 'student'
  const plan = getPlanStatus()

  const primaryNav = useMemo(
    () => (
      isStudent
        ? [
            { label: 'Work', href: '/my-work', icon: CheckSquare },
            { label: 'Projects', href: '/projects', icon: FolderKanban },
            { label: 'Study', href: '/study', icon: BookOpen },
            { label: 'Calendar', href: '/calendar', icon: CalendarDays },
          ]
        : [
            { label: 'Work', href: '/my-work', icon: CheckSquare },
            { label: 'Projects', href: '/projects', icon: FolderKanban },
            { label: 'Team', href: '/team', icon: Users },
            { label: 'Calendar', href: '/calendar', icon: CalendarDays },
          ]
    ),
    [isStudent],
  )

  const moreNav = isStudent ? studentMoreNav : workplaceMoreNav

  const [moreOpen, setMoreOpen] = useState(false)
  const [accountOpen, setAccountOpen] = useState(false)
  const [searchQuery, setSearchQuery] = useState('')
  const navRef = useRef(null)

  useEffect(() => {
    setMoreOpen(false)
    setAccountOpen(false)
  }, [route.path])

  useEffect(() => {
    if (!moreOpen && !accountOpen) return undefined
    const handleOutside = (event) => {
      if (navRef.current && !navRef.current.contains(event.target)) {
        setMoreOpen(false)
        setAccountOpen(false)
      }
    }
    const handleEscape = (event) => {
      if (event.key === 'Escape') {
        setMoreOpen(false)
        setAccountOpen(false)
      }
    }
    document.addEventListener('mousedown', handleOutside)
    document.addEventListener('keydown', handleEscape)
    return () => {
      document.removeEventListener('mousedown', handleOutside)
      document.removeEventListener('keydown', handleEscape)
    }
  }, [moreOpen, accountOpen])

  const handleSearchSubmit = (event) => {
    event.preventDefault()
    const q = searchQuery.trim()
    if (!q) return
    setMoreOpen(false)
    if (isStudent && (q.toLowerCase().includes('paper') || q.toLowerCase().includes('research'))) {
      window.location.hash = '/research'
    } else {
      window.location.hash = '/my-work'
    }
  }

  const accountPillLabel = account?.email || account?.name || (isStudent ? 'ama@example.edu' : 'alex@example.com')
  const moreIsActive = moreNav.some((item) => isActive(route.path, item.href))
  const isAssistant = route.path === '/assistant'
  const isFullBleed = route.path === '/calendar' || isAssistant

  return (
    <div
      className={`flex min-h-screen flex-col ${isAssistant ? 'bg-[var(--background)] text-[var(--text)]' : 'bg-[var(--background)] text-[var(--text)]'}`}
      style={isAssistant ? {
        backgroundImage: 'radial-gradient(ellipse 120% 60% at 50% -8%, rgba(30, 123, 255, 0.35) 0%, rgba(56, 149, 255, 0.2) 40%, rgba(138, 199, 255, 0.08) 70%, rgba(255, 255, 255, 0) 100%), linear-gradient(180deg, rgba(30, 123, 255, 0.25) 0%, rgba(56, 149, 255, 0.1) 30%, rgba(255, 255, 255, 0) 50%)',
      } : undefined}
    >
      {/* Floating Pill Navigation Bar */}
      <header className={`sticky top-0 z-30 px-3 py-3 md:px-6 ${isAssistant ? 'bg-transparent' : 'bg-gradient-to-b from-[var(--background)] via-[var(--background)]/85 to-transparent'}`}>
        <div ref={navRef} className="relative mx-auto flex w-full max-w-fit items-center justify-center">
          <nav
            aria-label="Primary navigation"
            className="flex max-w-full items-center gap-1 rounded-full border border-[var(--border)]/22 bg-[var(--sidebar)] p-1.5 shadow-[0_14px_34px_rgba(0,0,0,0.42)] backdrop-blur-md sm:gap-2"
          >
            {/* Left Circular Brand Button */}
            <a
              href="#/"
              aria-label="Grove dashboard"
              title="Dashboard"
              className={`grid h-10 w-10 shrink-0 place-items-center rounded-full bg-[#F4F2EE] transition hover:scale-[1.03] ${
                isActive(route.path, '/') ? 'ring-2 ring-[var(--accent)] ring-offset-2 ring-offset-[var(--sidebar)]' : ''
              }`}
            >
              <img
                src={`${import.meta.env.BASE_URL}surge-logo.svg`}
                alt="Grove"
                className="h-6 w-6 object-contain"
              />
            </a>

            {/* Center Navigation Links */}
            <div className="flex min-w-0 items-center gap-0.5 overflow-x-auto px-1 sm:gap-1 sm:px-2">
              {primaryNav.map(({ label, href }) => {
                const active = isActive(route.path, href)
                return (
                  <a
                    key={href}
                    href={`#${href}`}
                    aria-current={active ? 'page' : undefined}
                    className={`shrink-0 rounded-full px-3 py-1.5 text-xs font-medium no-underline transition sm:px-3.5 sm:text-[13px] ${
                      active
                        ? 'bg-[var(--surface)] text-[var(--text)]'
                        : 'text-[var(--muted)] hover:text-[var(--text)]'
                    }`}
                  >
                    {label}
                  </a>
                )
              })}

              <button
                type="button"
                onClick={() => {
                  setMoreOpen((v) => !v)
                  setAccountOpen(false)
                }}
                aria-expanded={moreOpen}
                aria-haspopup="menu"
                className={`inline-flex shrink-0 items-center gap-1 rounded-full px-3 py-1.5 text-xs font-medium transition sm:px-3.5 sm:text-[13px] ${
                  moreOpen || moreIsActive
                    ? 'bg-[var(--surface)] text-[var(--text)]'
                    : 'text-[var(--muted)] hover:text-[var(--text)]'
                }`}
              >
                <span>More</span>
                <ChevronDown className={`h-3 w-3 transition-transform ${moreOpen ? 'rotate-180' : ''}`} />
              </button>
            </div>

            {/* Right Contrasting Account Pill */}
            <button
              type="button"
              onClick={() => {
                setAccountOpen((v) => !v)
                setMoreOpen(false)
              }}
              aria-expanded={accountOpen}
              aria-haspopup="menu"
              title="Account & workspace options"
              className="h-10 max-w-[140px] shrink-0 truncate rounded-full bg-[#F4F2EE] px-4 text-xs font-semibold text-[#171717] transition hover:brightness-95 sm:max-w-[200px] sm:px-5 sm:text-[13px]"
            >
              {accountPillLabel}
            </button>
          </nav>

          {/* More Popover Menu */}
          {moreOpen && (
            <div
              role="menu"
              className="window-3d absolute left-1/2 top-[calc(100%+10px)] z-50 w-72 -translate-x-1/2 rounded-2xl p-2.5"
            >
              <form onSubmit={handleSearchSubmit} className="relative mb-2">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[var(--muted)]" />
                <label htmlFor="global-search" className="sr-only">Search Grove</label>
                <input
                  id="global-search"
                  type="search"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search tasks or notes…"
                  className="input-recessed w-full rounded-xl py-1.5 pl-8 pr-3 text-xs"
                />
              </form>

              <p className="px-2.5 py-1 text-[10px] font-bold uppercase tracking-[0.14em] text-[var(--muted)]">
                Workspace tools
              </p>
              <div className="space-y-0.5">
                <a
                  href="#/"
                  role="menuitem"
                  className={`flex items-center justify-between rounded-xl px-2.5 py-2 text-xs font-medium no-underline transition ${
                    isActive(route.path, '/')
                      ? 'bg-[var(--accent)]/20 text-[var(--text)]'
                      : 'text-[var(--text)] hover:bg-[var(--surface)]'
                  }`}
                >
                  <span className="flex items-center gap-2.5">
                    <LayoutDashboard className="h-3.5 w-3.5 text-[var(--accent-text)]" />
                    <span>Dashboard</span>
                  </span>
                </a>
                {moreNav.map(({ label, href, icon: Icon }) => {
                  const active = isActive(route.path, href)
                  return (
                    <a
                      key={href}
                      href={`#${href}`}
                      role="menuitem"
                      className={`flex items-center justify-between rounded-xl px-2.5 py-2 text-xs font-medium no-underline transition ${
                        active
                          ? 'bg-[var(--accent)]/20 text-[var(--text)]'
                          : 'text-[var(--text)] hover:bg-[var(--surface)]'
                      }`}
                    >
                      <span className="flex items-center gap-2.5">
                        <Icon className="h-3.5 w-3.5 text-[var(--accent-text)]" />
                        <span>{label}</span>
                      </span>
                      {active && (
                        <span className="h-1.5 w-1.5 rounded-full bg-[var(--accent)]" aria-hidden="true" />
                      )}
                    </a>
                  )
                })}
              </div>
            </div>
          )}

          {/* Account Popover Menu */}
          {accountOpen && (
            <div
              role="menu"
              className="window-3d absolute right-0 top-[calc(100%+10px)] z-50 w-64 rounded-2xl p-3"
            >
              <div className="border-b border-[var(--border)]/18 pb-2.5">
                <p className="truncate text-sm font-semibold text-[var(--text)]">{account?.name || 'Grove User'}</p>
                <p className="truncate text-xs text-[var(--muted)]">{accountPillLabel}</p>
              </div>

              <div className="py-2.5">
                <p className="mb-1.5 text-[10px] font-bold uppercase tracking-[0.14em] text-[var(--muted)]">
                  Workspace mode
                </p>
                <div className="grid grid-cols-2 gap-1 rounded-xl border border-[var(--border)]/20 bg-[var(--sidebar)] p-1">
                  {['student', 'workplace'].map((roleValue) => {
                    const selected = (account?.role || 'student') === roleValue
                    return (
                      <button
                        key={roleValue}
                        type="button"
                        onClick={() => {
                          if (!selected) {
                            signInWithGoogleStub(roleValue)
                            window.location.hash = '/'
                            window.location.reload()
                          }
                        }}
                        className={`rounded-lg py-1.5 text-xs font-medium capitalize transition ${
                          selected
                            ? 'bg-[var(--accent)] text-[var(--accent-soft-text)]'
                            : 'text-[var(--muted)] hover:text-[var(--text)]'
                        }`}
                      >
                        {roleValue}
                      </button>
                    )
                  })}
                </div>
              </div>

              <div className="space-y-1 border-t border-[var(--border)]/18 pt-2">
                <a
                  href="#/settings/billing"
                  role="menuitem"
                  className="flex items-center justify-between rounded-xl px-2.5 py-2 text-xs font-medium text-[var(--text)] no-underline transition hover:bg-[var(--surface)]"
                >
                  <span>AI plan</span>
                  <span className="rounded-full bg-[var(--accent)]/20 px-2 py-0.5 text-[11px] text-[var(--accent-text)]">
                    {plan.limitSeconds === null ? 'Pro · ∞' : `${plan.remainingHours.toFixed(1)}h left`}
                  </span>
                </a>
                <a
                  href="#/settings/profile"
                  role="menuitem"
                  className="flex items-center gap-2 rounded-xl px-2.5 py-2 text-xs font-medium text-[var(--text)] no-underline transition hover:bg-[var(--surface)]"
                >
                  <Settings className="h-3.5 w-3.5 text-[var(--muted)]" />
                  <span>Settings</span>
                </a>
                <button
                  type="button"
                  role="menuitem"
                  onClick={() => {
                    signOut()
                    window.location.hash = '/sign-in'
                  }}
                  className="flex w-full items-center gap-2 rounded-xl px-2.5 py-2 text-left text-xs font-medium text-rose-300 transition hover:bg-rose-500/15"
                >
                  <LogOut className="h-3.5 w-3.5" />
                  <span>Sign out</span>
                </button>
              </div>
            </div>
          )}
        </div>
      </header>

      {/* Main Content */}
      <main className={isFullBleed
        ? 'flex min-h-0 w-full max-w-none flex-1 px-0 py-0'
        : 'mx-auto w-full max-w-[1360px] flex-1 px-4 pb-8 pt-3 md:px-7 md:pb-10 md:pt-4'}>
        {children}
      </main>
    </div>
  )
}
