import { useMemo, useState } from 'react'
import {
  BadgeCheck,
  BookOpen,
  CalendarDays,
  CheckCircle2,
  Database,
  FileSpreadsheet,
  FileText,
  Globe,
  Layers,
  MessageSquare,
  Palette,
  Presentation,
  Search,
  Sparkles,
  Unplug,
  X,
} from 'lucide-react'

const STORAGE_KEY = 'grove.mcp.demo.connections'

const DEMO_SERVERS = [
  {
    id: 'google-calendar',
    name: 'Google Calendar',
    provider: 'Google',
    kind: 'Connector',
    description: 'Manage your schedule and coordinate meetings effortlessly',
    icon: CalendarDays,
    iconBg: 'bg-[#1a73e8]/18 text-[#6ea8fe]',
    logo: 'logos/google-calendar.jpeg',
    authType: 'oauth',
    defaultNote: '',
  },
  {
    id: 'google-sheets',
    name: 'Google Sheets',
    provider: 'Google',
    kind: 'Connector',
    description: 'Read, analyze, and update your spreadsheets',
    icon: FileSpreadsheet,
    iconBg: 'bg-[#0f9d58]/18 text-[#6bd59b]',
    logo: 'logos/google-sheets.jpeg',
    authType: 'oauth',
    defaultNote: '',
  },
  {
    id: 'microsoft-365',
    name: 'Microsoft 365',
    provider: 'Microsoft',
    kind: 'Connector',
    description: 'Connect your Outlook mail, calendar, and files to Grove',
    icon: Layers,
    iconBg: 'bg-[#0078d4]/18 text-[#66b2ff]',
    logo: 'logos/microsoft-365.jpeg',
    authType: 'oauth',
    defaultNote: '',
  },
  {
    id: 'canva',
    name: 'Canva',
    provider: 'Canva',
    kind: 'Connector',
    description: 'Search, create, autofill, and export Canva designs',
    icon: Palette,
    iconBg: 'bg-[#00c4cc]/18 text-[#6ce5e8]',
    logo: 'logos/canva.jpeg',
    authType: 'oauth',
    defaultNote: '',
  },
  {
    id: 'slack',
    name: 'Slack',
    provider: 'Slack',
    kind: 'Connector',
    description: 'Send messages, create canvases, and fetch Slack data',
    icon: MessageSquare,
    iconBg: 'bg-[#e01e5a]/18 text-[#f27ca3]',
    logo: 'logos/slack.jpeg',
    authType: 'oauth',
    defaultNote: '',
  },
  {
    id: 'notion',
    name: 'Notion',
    provider: 'Notion',
    kind: 'Connector',
    description: 'Connect your Notion workspace to search, update, and post notes',
    icon: FileText,
    iconBg: 'bg-white/12 text-[var(--text)]',
    logo: 'logos/notion.jpeg',
    authType: 'oauth',
    defaultNote: '',
  },
  {
    id: 'google-docs',
    name: 'Google Docs',
    provider: 'Google',
    kind: 'Connector',
    description: 'Edit, comment on, and summarize your documents',
    icon: BookOpen,
    iconBg: 'bg-[#4285f4]/18 text-[#8ab4f8]',
    logo: 'logos/google-docs.jpeg',
    authType: 'oauth',
    defaultNote: '',
  },
  {
    id: 'google-slides',
    name: 'Google Slides',
    provider: 'Google',
    kind: 'Connector',
    description: 'Read, edit, and add slides to your presentations',
    icon: Presentation,
    iconBg: 'bg-[#f4b400]/18 text-[#f9d66b]',
    logo: 'logos/google-slides.jpeg',
    authType: 'oauth',
    defaultNote: '',
  },
  {
    id: 'supabase',
    name: 'Supabase',
    provider: 'Supabase',
    kind: 'Connector',
    description: 'Manage databases, authentication, and storage',
    icon: Database,
    iconBg: 'bg-[#3ecf8e]/18 text-[#7be0b1]',
    logo: 'logos/supabase.jpeg',
    authType: 'token',
    defaultNote: 'Demo preview — no backend server configured yet.',
  },
  {
    id: 'linear',
    name: 'Linear',
    provider: 'Linear',
    kind: 'Connector',
    description: 'Manage issues, projects & team workflows in Linear',
    icon: Sparkles,
    iconBg: 'bg-[#5e6ad2]/20 text-[#9aa5f5]',
    logo: 'logos/linear.jpeg',
    authType: 'token',
    defaultNote: '',
  },
  {
    id: 'atlassian',
    name: 'Atlassian',
    provider: 'Atlassian',
    kind: 'Connector',
    description: 'Search, read and update Jira, Confluence, and Bitbucket',
    icon: Globe,
    iconBg: 'bg-[#2684ff]/18 text-[#7ab3ff]',
    logo: 'logos/atlassian.png',
    authType: 'oauth',
    defaultNote: '',
  },
  {
    id: 'custom-mcp',
    name: 'Custom MCP server',
    provider: 'Self-hosted',
    kind: 'MCP server',
    description: 'Connect your own local or remote MCP server URL',
    icon: Database,
    iconBg: 'bg-[var(--accent)]/20 text-[var(--accent-text)]',
    authType: 'custom',
    defaultNote: 'Demo preview — backend transport is not wired yet.',
  },
]

function ServerLogo({ server, sizeClass = 'h-9 w-9 rounded-lg', iconClass = 'h-[18px] w-[18px]' }) {
  const [failed, setFailed] = useState(false)
  const Icon = server.icon
  if (server.logo && !failed) {
    return (
      <span className={`grid shrink-0 place-items-center overflow-hidden bg-white/10 ${sizeClass}`}>
        <img
          src={`${import.meta.env.BASE_URL}${server.logo}`}
          alt={`${server.name} logo`}
          onError={() => setFailed(true)}
          className="h-full w-full object-cover"
        />
      </span>
    )
  }
  return (
    <span className={`grid shrink-0 place-items-center ${server.iconBg} ${sizeClass}`}>
      <Icon className={iconClass} strokeWidth={1.9} />
    </span>
  )
}

function loadConnections() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    return raw ? JSON.parse(raw) : { 'google-calendar': { connectedAt: 'Demo', label: 'Google Workspace' } }
  } catch {
    return {}
  }
}

function saveConnections(map) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(map))
  } catch {
    // ignore storage errors in demo mode
  }
}

export default function McpConnectorsDemo() {
  const [connections, setConnections] = useState(loadConnections)
  const [query, setQuery] = useState('')
  const [activeServer, setActiveServer] = useState(null)
  const [serverUrl, setServerUrl] = useState('')
  const [token, setToken] = useState('')
  const [accountLabel, setAccountLabel] = useState('')
  const [statusNote, setStatusNote] = useState('')

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase()
    if (!q) return DEMO_SERVERS
    return DEMO_SERVERS.filter((s) => (
      s.name.toLowerCase().includes(q)
      || s.description.toLowerCase().includes(q)
      || s.provider.toLowerCase().includes(q)
    ))
  }, [query])

  const connectedCount = useMemo(
    () => DEMO_SERVERS.filter((s) => Boolean(connections[s.id])).length,
    [connections],
  )

  const openModal = (server) => {
    const existing = connections[server.id]
    setActiveServer(server)
    setServerUrl(existing?.url || '')
    setAccountLabel(existing?.label || '')
    setToken('')
  }

  const closeModal = () => {
    setActiveServer(null)
    setServerUrl('')
    setToken('')
    setAccountLabel('')
  }

  const handleConnect = (event) => {
    event.preventDefault()
    if (!activeServer) return
    const next = {
      ...connections,
      [activeServer.id]: {
        connectedAt: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        label: accountLabel.trim() || `${activeServer.provider} (demo)`,
        url: serverUrl.trim(),
      },
    }
    setConnections(next)
    saveConnections(next)
    setStatusNote(`Simulated connection to ${activeServer.name}. Backend authentication is not configured yet.`)
    closeModal()
  }

  const handleDisconnect = (server) => {
    const next = { ...connections }
    delete next[server.id]
    setConnections(next)
    saveConnections(next)
    setStatusNote(`Disconnected ${server.name} (demo).`)
    if (activeServer?.id === server.id) closeModal()
  }

  return (
    <section className="card-3d rounded-2xl p-6" aria-labelledby="mcp-connectors-heading">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-[var(--accent-text)]">
              MCP servers
            </p>
            <span className="rounded-full border border-[var(--border)]/20 bg-[var(--sidebar)] px-2 py-0.5 text-[10px] font-medium text-[var(--muted)]">
              Demo preview · backend not connected
            </span>
          </div>
          <h2 id="mcp-connectors-heading" className="mt-1 text-xl font-semibold text-[var(--text)]">
            Connected apps &amp; servers
          </h2>
          <p className="mt-1 text-xs text-[var(--muted)]">
            Authenticate external MCP servers to pull context into Grove. {connectedCount} of {DEMO_SERVERS.length} simulated as connected.
          </p>
        </div>

        <div className="relative w-full sm:w-64">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[var(--muted)]" />
          <label htmlFor="mcp-search" className="sr-only">Filter MCP servers</label>
          <input
            id="mcp-search"
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Filter connectors…"
            className="input-recessed w-full rounded-xl py-1.5 pl-8 pr-3 text-xs"
          />
        </div>
      </div>

      {statusNote && (
        <p className="mt-4 rounded-xl border border-[var(--accent)]/35 bg-[var(--accent)]/15 px-3.5 py-2 text-xs text-[var(--text)]" role="status">
          {statusNote}
        </p>
      )}

      <p className="mt-5 mb-2 text-xs font-medium text-[var(--muted)]">Most used first</p>

      <div className="grid grid-cols-1 gap-x-8 md:grid-cols-2">
        {filtered.map((server) => {
          const conn = connections[server.id]
          const isConnected = Boolean(conn)

          return (
            <div
              key={server.id}
              className="group flex items-start gap-3.5 border-b border-[var(--border)]/12 py-3.5 transition hover:border-[var(--border)]/28"
            >
              <div className="mt-0.5">
                <ServerLogo server={server} />
              </div>

              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-1.5">
                  <span className="truncate text-sm font-semibold text-[var(--text)]">
                    {server.name}
                  </span>
                  <BadgeCheck className="h-3.5 w-3.5 shrink-0 text-[var(--muted)]" aria-label="Verified" />
                  {isConnected && (
                    <span className="ml-1 inline-flex items-center gap-1 rounded-full bg-[var(--accent)]/20 px-2 py-0.5 text-[10px] font-medium text-[#8fd1ab]">
                      <CheckCircle2 className="h-2.5 w-2.5" />
                      Connected
                    </span>
                  )}
                </div>

                <p className="mt-0.5 truncate text-xs text-[var(--muted)]">
                  {server.description}
                </p>

                {server.defaultNote && !isConnected && (
                  <p className="mt-1 text-[11px] text-[var(--text)]/70">
                    {server.defaultNote}
                  </p>
                )}

                <p className="mt-1 text-[11px] text-[var(--muted)]/85">
                  {server.kind} · By {server.provider}
                </p>
              </div>

              <button
                type="button"
                onClick={() => openModal(server)}
                className={`mt-1 shrink-0 rounded-full px-3 py-1 text-[11px] font-medium transition ${
                  isConnected
                    ? 'border border-[var(--border)]/20 bg-[var(--sidebar)] text-[var(--muted)] hover:text-[var(--text)]'
                    : 'border border-[var(--border)]/20 bg-[var(--surface-raised)] text-[var(--text)] hover:border-[var(--accent)]/60 hover:bg-[var(--accent)]/20'
                }`}
              >
                {isConnected ? 'Manage' : 'Connect'}
              </button>
            </div>
          )
        })}

        {filtered.length === 0 && (
          <p className="col-span-full py-6 text-center text-xs text-[var(--muted)]">
            No MCP servers matched &ldquo;{query}&rdquo;.
          </p>
        )}
      </div>

      {/* Demo authentication modal */}
      {activeServer && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-xs"
          role="dialog"
          aria-modal="true"
          aria-labelledby="mcp-modal-title"
          onClick={closeModal}
        >
          <form
            onSubmit={handleConnect}
            onClick={(e) => e.stopPropagation()}
            className="window-3d w-full max-w-md space-y-4 rounded-2xl p-5"
          >
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-3">
                <ServerLogo server={activeServer} sizeClass="h-10 w-10 rounded-xl" iconClass="h-5 w-5" />
                <div>
                  <h3 id="mcp-modal-title" className="text-lg font-semibold text-[var(--text)]">
                    {connections[activeServer.id] ? `Manage ${activeServer.name}` : `Connect ${activeServer.name}`}
                  </h3>
                  <p className="text-xs text-[var(--muted)]">{activeServer.kind} · By {activeServer.provider}</p>
                </div>
              </div>
              <button
                type="button"
                onClick={closeModal}
                aria-label="Close modal"
                className="grid h-7 w-7 place-items-center rounded-full text-[var(--muted)] transition hover:bg-white/10 hover:text-[var(--text)]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <p className="rounded-xl border border-[var(--border)]/15 bg-[var(--sidebar)] px-3 py-2 text-xs leading-relaxed text-[var(--muted)]">
              <strong className="text-[var(--text)]">Demo mode:</strong> This does not send real credentials or contact {activeServer.provider}. Authentication will be wired when the MCP backend is connected.
            </p>

            {activeServer.authType === 'custom' && (
              <label className="grid gap-1.5 text-xs text-[var(--muted)]">
                MCP server URL
                <input
                  type="url"
                  value={serverUrl}
                  onChange={(e) => setServerUrl(e.target.value)}
                  placeholder="https://mcp.example.com/sse"
                  className="input-recessed rounded-xl px-3 py-2 text-sm"
                />
              </label>
            )}

            <label className="grid gap-1.5 text-xs text-[var(--muted)]">
              Account or workspace label
              <input
                type="text"
                value={accountLabel}
                onChange={(e) => setAccountLabel(e.target.value)}
                placeholder={`e.g. ${activeServer.provider} Workspace`}
                className="input-recessed rounded-xl px-3 py-2 text-sm"
              />
            </label>

            {activeServer.authType !== 'oauth' && (
              <label className="grid gap-1.5 text-xs text-[var(--muted)]">
                Access token (demo placeholder)
                <input
                  type="password"
                  value={token}
                  onChange={(e) => setToken(e.target.value)}
                  placeholder="Not stored or sent"
                  className="input-recessed rounded-xl px-3 py-2 text-sm"
                />
              </label>
            )}

            <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
              {connections[activeServer.id] ? (
                <button
                  type="button"
                  onClick={() => handleDisconnect(activeServer)}
                  className="btn-glass inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-medium text-rose-300"
                >
                  <Unplug className="h-3.5 w-3.5" />
                  Disconnect
                </button>
              ) : (
                <span />
              )}

              <div className="flex items-center gap-2">
                <button type="button" onClick={closeModal} className="btn-glass rounded-xl px-3.5 py-2 text-xs font-medium">
                  Cancel
                </button>
                <button type="submit" className="btn-3d rounded-xl px-4 py-2 text-xs font-bold">
                  {connections[activeServer.id] ? 'Save demo state' : activeServer.authType === 'oauth' ? 'Simulate sign-in' : 'Simulate connect'}
                </button>
              </div>
            </div>
          </form>
        </div>
      )}
    </section>
  )
}
