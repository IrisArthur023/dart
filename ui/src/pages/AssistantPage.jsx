import { useCallback, useEffect, useId, useRef, useState } from 'react'
import {
  AudioLines,
  Check,
  CheckCircle2,
  Clock,
  FolderKanban,
  HeartPulse,
  Mic,
  Pause,
  Play,
  Plus,
  RotateCcw,
  Send,
  Sparkles,
  Square,
  Timer,
  X,
} from 'lucide-react'
import SurgeShell from '../components/SurgeShell'
import { canStartStudySession, getAccount, getPlanStatus } from '../api/auth'
import { api } from '../api/endpoints'
import { loadWorkspace } from '../api/store'

function AssistantOrb({ size = 176, animate = true }) {
  const gradId = useId()
  return (
    <svg
      viewBox="0 0 200 200"
      width={size}
      height={size}
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
      className="shrink-0 select-none"
    >
      <defs>
        <radialGradient id={gradId} cx="40%" cy="40%" r="65%" fx="35%" fy="35%">
          <stop offset="0%" stopColor="#1e7bff" />
          <stop offset="55%" stopColor="#3895ff" />
          <stop offset="88%" stopColor="#6bb5ff" />
          <stop offset="100%" stopColor="#8ac7ff" />
        </radialGradient>
        {animate && (
          <style>{`
            .orb-body-${gradId.replace(/:/g, '')} { transform-origin: 100px 100px; animation: orbFloat 9s ease-in-out infinite; }
            .orb-face-${gradId.replace(/:/g, '')} { transform-origin: 125px 80px; animation: orbLook 9s ease-in-out infinite; }
            .orb-eye-l-${gradId.replace(/:/g, '')} { transform-origin: 104px 66px; animation: orbBlink 7s ease-in-out infinite; }
            .orb-eye-r-${gradId.replace(/:/g, '')} { transform-origin: 150px 61px; animation: orbBlink 7s ease-in-out infinite; }
            @keyframes orbFloat {
              0%, 100% { transform: translateY(0) scale(1); }
              50% { transform: translateY(-4px) scale(0.995, 1.005); }
            }
            @keyframes orbLook {
              0%, 100% { transform: rotate(-7deg) translate(0, 0); }
              30% { transform: rotate(-4deg) translate(2px, -2px); }
              65% { transform: rotate(-9deg) translate(-2px, 1px); }
            }
            @keyframes orbBlink {
              0%, 44%, 48%, 100% { transform: scaleY(1); }
              46% { transform: scaleY(0.1); }
            }
            @media (prefers-reduced-motion: reduce) {
              .orb-body-${gradId.replace(/:/g, '')},
              .orb-face-${gradId.replace(/:/g, '')},
              .orb-eye-l-${gradId.replace(/:/g, '')},
              .orb-eye-r-${gradId.replace(/:/g, '')} { animation: none; }
            }
          `}</style>
        )}
      </defs>

      <g className={animate ? `orb-body-${gradId.replace(/:/g, '')}` : undefined}>
        <circle cx="100" cy="100" r="92" fill={`url(#${gradId})`} />
        <g
          className={animate ? `orb-face-${gradId.replace(/:/g, '')}` : undefined}
          transform={animate ? undefined : 'rotate(-7 125 80)'}
        >
          <rect
            className={animate ? `orb-eye-l-${gradId.replace(/:/g, '')}` : undefined}
            x="92"
            y="43"
            width="24"
            height="46"
            rx="12"
            fill="#ffffff"
          />
          <rect
            className={animate ? `orb-eye-r-${gradId.replace(/:/g, '')}` : undefined}
            x="138"
            y="38"
            width="24"
            height="46"
            rx="12"
            fill="#ffffff"
          />
          <rect x="116" y="96" width="24" height="18" rx="9" fill="#ffffff" />
        </g>
      </g>
    </svg>
  )
}

const SUGGESTIONS = [
  'Break down my project',
  'Review pending proposals',
  'Suggest a focus goal',
]

const MODEL_OPTIONS = [
  { id: 'grove-fast', name: 'Grove Fast', detail: 'Quick planning & answers' },
  { id: 'grove-pro', name: 'Grove Pro', detail: 'Deeper breakdowns & structure' },
]

const EFFORT_OPTIONS = ['Low', 'Medium', 'High']

function ProposalCard({ proposal, projects, onAccept }) {
  const target = projects.find((p) => p.id === proposal.projectId)
  const accepted = proposal.status === 'accepted'
  return (
    <article className="mt-3 rounded-2xl border border-[var(--border)]/15 bg-[var(--surface)] p-4 text-[var(--text)] shadow-sm">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0 flex-1">
          <p className="text-[11px] font-semibold uppercase tracking-[0.08em] text-[var(--accent)]">
            {target?.name || 'Project'} · {accepted ? 'Accepted' : 'Pending approval'}
          </p>
          <h3
            className="mt-1 text-base font-semibold text-[var(--text)]"
            style={{ fontFamily: 'var(--font-body)' }}
          >
            {proposal.summary}
          </h3>
        </div>
        {accepted ? (
          <span className="inline-flex items-center gap-1.5 rounded-full border border-[var(--accent)]/30 bg-[var(--accent)]/12 px-3 py-1 text-xs font-medium text-[var(--accent)]">
            <CheckCircle2 className="h-3.5 w-3.5" /> Applied
          </span>
        ) : (
          <button
            type="button"
            onClick={() => onAccept(proposal.id)}
            className="rounded-full bg-[var(--accent)] px-4 py-1.5 text-xs font-semibold text-[var(--accent-soft-text)] transition hover:brightness-110"
          >
            Accept & add tasks
          </button>
        )}
      </div>
      <ul className="mt-3 grid gap-2 sm:grid-cols-3">
        {proposal.tasks.map((task, idx) => (
          <li key={idx} className="rounded-xl border border-[var(--border)]/10 bg-[var(--sidebar)] p-2.5 text-xs">
            <p className="font-semibold text-[var(--text)]">{task.title}</p>
            <p className="mt-1 text-[var(--muted)]">{task.priority} · {task.status}</p>
          </li>
        ))}
      </ul>
    </article>
  )
}

export default function AssistantPage({ route }) {
  const account = getAccount()
  const isStudent = account?.role === 'student'

  const [projects, setProjects] = useState([])
  const [proposals, setProposals] = useState([])
  const [projectId, setProjectId] = useState('')
  const [input, setInput] = useState('')
  const [messages, setMessages] = useState([])
  const [submitting, setSubmitting] = useState(false)
  const [plan, setPlan] = useState(() => getPlanStatus())

  // Composer toolbar state
  const [composerMode, setComposerMode] = useState('chat')
  const [selectedModel, setSelectedModel] = useState(MODEL_OPTIONS[0].id)
  const [effort, setEffort] = useState('Medium')
  const [plusMenuOpen, setPlusMenuOpen] = useState(false)
  const [modelMenuOpen, setModelMenuOpen] = useState(false)
  const [voiceActive, setVoiceActive] = useState(false)
  const textareaRef = useRef(null)
  const composerRef = useRef(null)

  // Focus / study session state
  const [focusPanelOpen, setFocusPanelOpen] = useState(false)
  const [goal, setGoal] = useState('Finish ecology review notes')
  const [sessionId, setSessionId] = useState(null)
  const [sessionRunning, setSessionRunning] = useState(false)
  const [sessionStatus, setSessionStatus] = useState('Ready to begin')
  const [sessionError, setSessionError] = useState('')
  const heartbeatRef = useRef(null)
  const sessionSecondsRef = useRef(0)
  const startedAtRef = useRef(null)
  const messagesEndRef = useRef(null)

  const load = useCallback(async () => {
    const ws = await loadWorkspace()
    setProjects(ws.projects || [])
    setProposals(ws.proposals || [])
    setPlan(getPlanStatus())
    setProjectId((prev) => prev || ws.projects?.[0]?.id || '')
    return ws
  }, [])

  useEffect(() => {
    load().catch(() => {})
  }, [load])

  useEffect(() => () => {
    if (heartbeatRef.current) clearInterval(heartbeatRef.current)
  }, [])

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages])

  useEffect(() => {
    if (!plusMenuOpen && !modelMenuOpen) return undefined
    const handleOutside = (event) => {
      if (composerRef.current && !composerRef.current.contains(event.target)) {
        setPlusMenuOpen(false)
        setModelMenuOpen(false)
      }
    }
    const handleKey = (event) => {
      if (event.key === 'Escape') {
        setPlusMenuOpen(false)
        setModelMenuOpen(false)
      }
    }
    document.addEventListener('mousedown', handleOutside)
    document.addEventListener('keydown', handleKey)
    return () => {
      document.removeEventListener('mousedown', handleOutside)
      document.removeEventListener('keydown', handleKey)
    }
  }, [plusMenuOpen, modelMenuOpen])

  useEffect(() => {
    const el = textareaRef.current
    if (!el) return
    el.style.height = 'auto'
    el.style.height = `${Math.min(el.scrollHeight, 160)}px`
  }, [input])

  const stopSession = async (reason = 'Session ended') => {
    setSessionRunning(false)
    if (heartbeatRef.current) {
      clearInterval(heartbeatRef.current)
      heartbeatRef.current = null
    }
    if (startedAtRef.current) {
      sessionSecondsRef.current += Math.max(0, Math.round((Date.now() - startedAtRef.current) / 1000))
      startedAtRef.current = null
    }
    if (sessionId && isStudent) {
      await api.ai.endStudySession(sessionId, sessionSecondsRef.current).catch(() => {})
    }
    setSessionId(null)
    sessionSecondsRef.current = 0
    setSessionStatus(reason)
  }

  const startSession = async (overrideGoal) => {
    const activeGoal = (overrideGoal ?? goal).trim() || 'Focused work block'
    if (overrideGoal !== undefined) setGoal(activeGoal)
    setFocusPanelOpen(true)

    if (isStudent && !canStartStudySession()) {
      setSessionError('Free 5-hour AI study limit reached. Upgrade in billing to start another session.')
      return
    }
    setSessionError('')

    try {
      if (isStudent) {
        let activeId = sessionId
        if (!activeId) {
          const created = await api.ai.startStudySession(activeGoal)
          activeId = created.id
          setSessionId(activeId)
          sessionSecondsRef.current = 0
        }
        startedAtRef.current = Date.now()
        setSessionRunning(true)
        setSessionStatus('Live · heartbeat syncing every 15s')
        if (heartbeatRef.current) clearInterval(heartbeatRef.current)
        heartbeatRef.current = setInterval(async () => {
          try {
            const res = await api.ai.heartbeatStudySession(activeId, 15)
            setPlan(res.plan)
          } catch (err) {
            setSessionError(err.message || 'Heartbeat stopped — session ended.')
            await stopSession('Quota reached')
          }
        }, 15000)
      } else {
        setSessionId((prev) => prev || `focus-${Date.now()}`)
        startedAtRef.current = Date.now()
        setSessionRunning(true)
        setSessionStatus('Live · focus timer active')
      }
    } catch (err) {
      setSessionError(err.message || 'Could not start focus session.')
    }
  }

  const pauseSession = () => {
    setSessionRunning(false)
    if (heartbeatRef.current) {
      clearInterval(heartbeatRef.current)
      heartbeatRef.current = null
    }
    if (startedAtRef.current) {
      sessionSecondsRef.current += Math.max(0, Math.round((Date.now() - startedAtRef.current) / 1000))
      startedAtRef.current = null
    }
    setSessionStatus('Paused')
  }

  const accept = async (proposalId) => {
    try {
      const res = await api.ai.acceptProposal(proposalId)
      await load()
      setMessages((current) => [
        ...current,
        {
          role: 'assistant',
          text: `Accepted! Added ${res.appliedCount} task(s) to your project board.`,
        },
      ])
    } catch (err) {
      setMessages((current) => [
        ...current,
        { role: 'assistant', text: err.message || 'Could not accept proposal.', isError: true },
      ])
    }
  }

  const handleSend = async (rawText, overrideMode) => {
    const text = rawText.trim()
    if (!text || submitting) return

    const modeToUse = overrideMode || composerMode
    setInput('')
    setPlusMenuOpen(false)
    setModelMenuOpen(false)
    setSubmitting(true)
    setMessages((current) => [...current, { role: 'user', text }])

    const lower = text.toLowerCase()
    const activeProject = projects.find((p) => p.id === projectId) || projects[0]

    try {
      if (lower.includes('pending') || (lower.includes('review') && lower.includes('proposal'))) {
        const ws = await load()
        const allProposals = ws.proposals || []
        const pending = allProposals.filter((p) => p.status !== 'accepted')
        const replyText = allProposals.length === 0
          ? 'You have no draft proposals yet. Describe what you want to plan below and I will create a proposal for your approval.'
          : `You have ${pending.length} pending proposal(s) out of ${allProposals.length} total. Review them below and click "Accept & add tasks" whenever you are ready.`
        setMessages((current) => [
          ...current,
          { role: 'assistant', text: replyText, proposalIds: allProposals.map((p) => p.id) },
        ])
        return
      }

      if (lower.includes('suggest a focus goal') || lower === 'focus goal' || (lower.includes('focus') && (lower.includes('goal') || lower.includes('suggest')))) {
        const suggestedGoal = activeProject
          ? `Complete the next milestone step for ${activeProject.name}`
          : 'Finish one concrete deliverable in a focused block'
        const replyText = activeProject
          ? `Try starting a guided focus session around "${activeProject.name}" — for example: "${suggestedGoal}".`
          : `Pick one concrete deliverable you can finish in a single focused block — for example: "${suggestedGoal}".`
        setMessages((current) => [
          ...current,
          { role: 'assistant', text: replyText, suggestedGoal },
        ])
        return
      }

      if (modeToUse === 'chat' && lower !== 'break down my project' && !lower.includes('plan') && !lower.includes('break down') && !lower.includes('proposal') && !lower.includes('task')) {
        const replyText = activeProject
          ? `I'm in Chat mode looking at "${activeProject.name}". Switch to Plan mode (or say "break down my project") whenever you want me to draft tasks you can review and accept.`
          : 'I\'m in Chat mode. Switch to Plan mode whenever you want me to draft a structured proposal of tasks for your approval.'
        setMessages((current) => [
          ...current,
          { role: 'assistant', text: replyText },
        ])
        return
      }

      const planPrompt = lower === 'break down my project' && activeProject
        ? `Break down ${activeProject.name} into actionable tasks`
        : text

      const created = await api.ai.createProposal(planPrompt, activeProject?.id || '')
      await load()
      setMessages((current) => [
        ...current,
        {
          role: 'assistant',
          text: `I drafted a proposal${activeProject ? ` for ${activeProject.name}` : ''}. Nothing in your project changes until you click Accept.`,
          proposalIds: [created.id],
        },
      ])
    } catch (err) {
      setMessages((current) => [
        ...current,
        { role: 'assistant', text: err.message || 'Could not process your request.', isError: true },
      ])
    } finally {
      setSubmitting(false)
    }
  }

  const activeModel = MODEL_OPTIONS.find((m) => m.id === selectedModel) || MODEL_OPTIONS[0]
  const activeProjectName = projects.find((p) => p.id === projectId)?.name || ''
  const hasMessages = messages.length > 0

  return (
    <SurgeShell route={route} account={account}>
      <div className="flex min-h-0 flex-1 flex-col bg-transparent text-[var(--text)]">
        {/* Top Assistant Header */}
        <header className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--border)]/20 bg-transparent px-5 py-3 md:px-7">
          <div className="flex items-center gap-3">
            <AssistantOrb size={38} animate={false} />
            <div>
              <h1 className="text-[19px] font-semibold leading-tight text-[var(--text)]">
                Planning assistant
              </h1>
              <p className="text-xs text-[var(--muted)]">Proposal &amp; focus guide</p>
            </div>
          </div>

          <div className="flex items-center gap-2.5">
            {hasMessages && (
              <button
                type="button"
                onClick={() => setMessages([])}
                className="inline-flex items-center gap-1.5 rounded-full border border-[var(--border)]/15 bg-[var(--sidebar)] px-3.5 py-2 text-xs font-medium text-[var(--text)] transition hover:bg-[var(--surface)]"
                title="Clear conversation"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                <span>New chat</span>
              </button>
            )}

            {!sessionId && !focusPanelOpen ? (
              <button
                type="button"
                onClick={() => startSession()}
                className="rounded-full bg-[var(--surface-contrast)] px-5 py-2.5 text-[13px] font-medium text-[var(--surface-contrast-text)] transition hover:brightness-110"
              >
                Start focus session
              </button>
            ) : (
              <button
                type="button"
                onClick={() => setFocusPanelOpen((v) => !v)}
                className="inline-flex items-center gap-2 rounded-full bg-[var(--surface-contrast)] px-4 py-2 text-[13px] font-medium text-[var(--surface-contrast-text)] transition hover:brightness-110"
              >
                <HeartPulse className={`h-3.5 w-3.5 ${sessionRunning ? 'animate-pulse text-[var(--accent)]' : 'text-[var(--muted)]'}`} />
                <span>{sessionRunning ? 'Focus active' : sessionId ? 'Focus paused' : 'Focus session'}</span>
              </button>
            )}
          </div>
        </header>

        {/* Collapsible Focus Session Bar */}
        {focusPanelOpen && (
          <div className="border-b border-[var(--border)]/15 bg-[var(--sidebar)] px-5 py-3 md:px-7">
            <div className="mx-auto flex max-w-[960px] flex-wrap items-center gap-3">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-[var(--border)]/15 bg-[var(--surface)] px-3 py-1 text-xs text-[var(--muted)]">
                <HeartPulse className={`h-3.5 w-3.5 ${sessionRunning ? 'animate-pulse text-[var(--accent)]' : 'text-[var(--muted)]'}`} />
                {sessionStatus}
              </span>

              <label htmlFor="study-session-goal" className="sr-only">Study session goal</label>
              <input
                id="study-session-goal"
                value={goal}
                onChange={(e) => setGoal(e.target.value)}
                placeholder="What is your goal for this focus session?"
                className="min-w-[200px] flex-1 rounded-full border border-[var(--border)]/15 bg-[var(--surface)] px-4 py-1.5 text-sm text-[var(--text)] placeholder:text-[var(--muted)] focus:border-[var(--accent)] focus:outline-none"
              />

              <div className="flex flex-wrap items-center gap-2">
                {!sessionRunning ? (
                  <button
                    type="button"
                    onClick={() => startSession()}
                    className="inline-flex items-center gap-1.5 rounded-full bg-[var(--accent)] px-4 py-1.5 text-xs font-semibold text-[var(--accent-soft-text)] transition hover:brightness-110"
                  >
                    <Play className="h-3.5 w-3.5" />
                    <span>{sessionId ? 'Resume' : 'Start'}</span>
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={pauseSession}
                    className="inline-flex items-center gap-1.5 rounded-full border border-[var(--border)]/20 bg-[var(--surface)] px-3.5 py-1.5 text-xs font-semibold text-[var(--text)] transition hover:bg-[var(--sidebar)]"
                  >
                    <Pause className="h-3.5 w-3.5" />
                    <span>Pause</span>
                  </button>
                )}

                {sessionId && (
                  <button
                    type="button"
                    onClick={() => stopSession('Session ended')}
                    className="inline-flex items-center gap-1.5 rounded-full border border-[var(--border)]/20 bg-[var(--surface)] px-3.5 py-1.5 text-xs font-medium text-[var(--text)] transition hover:bg-[var(--sidebar)]"
                  >
                    <Square className="h-3.5 w-3.5" />
                    <span>End</span>
                  </button>
                )}

                <a
                  href="#/settings/billing"
                  className="inline-flex items-center gap-1 rounded-full border border-[var(--border)]/12 bg-[var(--surface)] px-3 py-1.5 text-xs text-[var(--muted)] no-underline transition hover:border-[var(--border)]/30"
                >
                  <Clock className="h-3.5 w-3.5 text-[var(--accent)]" />
                  {plan.limitSeconds === null ? 'Unlimited' : `${plan.remainingHours.toFixed(1)}h left`}
                </a>

                {!sessionRunning && !sessionId && (
                  <button
                    type="button"
                    onClick={() => setFocusPanelOpen(false)}
                    aria-label="Close focus bar"
                    className="grid h-7 w-7 place-items-center rounded-full text-[var(--muted)] transition hover:bg-black/5 hover:text-[var(--text)]"
                  >
                    <X className="h-4 w-4" />
                  </button>
                )}
              </div>
            </div>

            {sessionError && (
              <p className="mx-auto mt-2 max-w-[960px] text-xs text-rose-600" role="alert">
                {sessionError}{' '}
                <a href="#/settings/billing" className="font-medium text-[var(--accent)] underline">View plans</a>
              </p>
            )}
          </div>
        )}

        {/* Main Workspace Canvas */}
        <div className="flex min-h-0 flex-1 flex-col">
          {!hasMessages ? (
            <div className="flex flex-1 flex-col items-center justify-center px-4 py-8 text-center">
              <AssistantOrb size={172} />
              <h2 className="mt-5 text-[28px] font-semibold tracking-tight text-[var(--text)] sm:text-[30px]">
                What are we working on?
              </h2>
              <p className="mt-2.5 max-w-[380px] text-[15px] leading-relaxed text-[var(--muted)]">
                Tell me what you want to plan or focus on, and I can help structure your next steps.
              </p>
            </div>
          ) : (
            <div className="flex-1 overflow-y-auto px-4 py-6" aria-live="polite">
              <div className="mx-auto w-full max-w-[660px] space-y-4">
                {messages.map((msg, idx) => (
                  <div
                    key={`${msg.role}-${idx}`}
                    className={msg.role === 'user' ? 'flex justify-end' : 'flex justify-start'}
                  >
                    <div
                      className={
                        msg.role === 'user'
                          ? 'max-w-[82%] rounded-2xl bg-[var(--surface-contrast)] px-4 py-2.5 text-sm leading-relaxed text-[var(--surface-contrast-text)]'
                          : `w-full rounded-2xl border px-4 py-3 text-sm leading-relaxed ${
                              msg.isError
                                ? 'border-rose-200 bg-rose-50 text-rose-800'
                                : 'border-[var(--border)]/12 bg-[var(--sidebar)] text-[var(--text)]'
                            }`
                      }
                    >
                      <p>{msg.text}</p>

                      {msg.suggestedGoal && (
                        <div className="mt-3">
                          <button
                            type="button"
                            onClick={() => startSession(msg.suggestedGoal)}
                            className="inline-flex items-center gap-1.5 rounded-full bg-[var(--surface-contrast)] px-4 py-1.5 text-xs font-medium text-[var(--surface-contrast-text)] transition hover:brightness-110"
                          >
                            <Play className="h-3 w-3" />
                            Start focus session with this goal
                          </button>
                        </div>
                      )}

                      {msg.proposalIds && msg.proposalIds.length > 0 && (
                        <div>
                          {msg.proposalIds
                            .map((id) => proposals.find((p) => p.id === id))
                            .filter(Boolean)
                            .map((prop) => (
                              <ProposalCard
                                key={prop.id}
                                proposal={prop}
                                projects={projects}
                                onAccept={accept}
                              />
                            ))}
                        </div>
                      )}
                    </div>
                  </div>
                ))}
                <div ref={messagesEndRef} />
              </div>
            </div>
          )}

          {/* Bottom Composer */}
          <div ref={composerRef} className="mx-auto w-full max-w-[680px] shrink-0 px-4 pb-5 pt-2">
            <div className="mb-3 flex flex-wrap items-center gap-2">
              {SUGGESTIONS.map((suggestion) => (
                <button
                  key={suggestion}
                  type="button"
                  onClick={() => handleSend(suggestion, suggestion === 'Break down my project' ? 'plan' : undefined)}
                  disabled={submitting}
                  className="rounded-full border border-[var(--border)]/12 bg-[var(--surface-contrast)] px-4 py-1.5 text-[13px] font-normal text-[var(--surface-contrast-text)] transition hover:brightness-110 disabled:opacity-50"
                >
                  {suggestion}
                </button>
              ))}
            </div>

            <form
              onSubmit={(e) => {
                e.preventDefault()
                handleSend(input)
              }}
              className="relative rounded-[24px] border border-[var(--border)]/15 bg-[var(--surface-contrast)] px-4 pb-3 pt-3.5 shadow-[0_14px_34px_rgba(0,0,0,0.28)] transition focus-within:border-[var(--border)]/30"
            >
              <label htmlFor="assistant-prompt-input" className="sr-only">
                Ask about planning or focus
              </label>
              <textarea
                ref={textareaRef}
                id="assistant-prompt-input"
                rows={2}
                value={input}
                onChange={(e) => setInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && !e.shiftKey) {
                    e.preventDefault()
                    handleSend(input)
                  }
                }}
                placeholder={
                  composerMode === 'plan'
                    ? 'What project or goal should we break down?'
                    : 'Ask about planning or focus...'
                }
                className="min-h-[52px] max-h-[160px] w-full resize-none bg-transparent text-[15px] leading-relaxed text-[var(--surface-contrast-text)] placeholder:text-[var(--muted)] focus:outline-none"
              />

              {/* Composer Bottom Toolbar */}
              <div className="mt-2 flex flex-wrap items-center justify-between gap-2">
                {/* Left controls: + menu & Mode toggle */}
                <div className="relative flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setPlusMenuOpen((v) => !v)
                      setModelMenuOpen(false)
                    }}
                    aria-label="More actions"
                    aria-expanded={plusMenuOpen}
                    aria-haspopup="menu"
                    className={`grid h-8 w-8 place-items-center rounded-full text-[var(--surface-contrast-text)]/80 transition hover:bg-white/10 hover:text-[var(--surface-contrast-text)] ${
                      plusMenuOpen ? 'bg-white/12 text-[var(--surface-contrast-text)]' : ''
                    }`}
                  >
                    <Plus className="h-[18px] w-[18px]" strokeWidth={1.9} />
                  </button>

                  {plusMenuOpen && (
                    <div
                      role="menu"
                      className="absolute bottom-[calc(100%+12px)] left-0 z-40 w-64 rounded-2xl border border-[var(--border)]/18 bg-[var(--surface-contrast)] p-2 text-[var(--surface-contrast-text)] shadow-[0_18px_40px_rgba(0,0,0,0.45)]"
                    >
                      <button
                        type="button"
                        role="menuitem"
                        onClick={() => {
                          setPlusMenuOpen(false)
                          startSession()
                        }}
                        className="flex w-full items-center gap-2.5 rounded-xl px-2.5 py-2 text-left text-xs font-medium transition hover:bg-white/8"
                      >
                        <Timer className="h-3.5 w-3.5 text-[var(--accent)]" />
                        <span>Start focus session</span>
                      </button>
                      <button
                        type="button"
                        role="menuitem"
                        onClick={() => {
                          setPlusMenuOpen(false)
                          handleSend('Review pending proposals')
                        }}
                        className="flex w-full items-center gap-2.5 rounded-xl px-2.5 py-2 text-left text-xs font-medium transition hover:bg-white/8"
                      >
                        <Sparkles className="h-3.5 w-3.5 text-[var(--accent)]" />
                        <span>Review pending proposals</span>
                      </button>

                      {projects.length > 0 && (
                        <div className="mt-1.5 border-t border-white/10 pt-1.5">
                          <p className="px-2.5 py-1 text-[10px] font-semibold uppercase tracking-[0.12em] text-[var(--muted)]">
                            Target project
                          </p>
                          <div className="max-h-36 space-y-0.5 overflow-y-auto">
                            {projects.map((p) => {
                              const selected = p.id === projectId
                              return (
                                <button
                                  key={p.id}
                                  type="button"
                                  role="menuitemradio"
                                  aria-checked={selected}
                                  onClick={() => {
                                    setProjectId(p.id)
                                    setPlusMenuOpen(false)
                                  }}
                                  className={`flex w-full items-center justify-between gap-2 rounded-xl px-2.5 py-1.5 text-left text-xs transition ${
                                    selected ? 'bg-white/12 font-semibold' : 'text-[var(--surface-contrast-text)]/80 hover:bg-white/8'
                                  }`}
                                >
                                  <span className="flex min-w-0 items-center gap-2">
                                    <FolderKanban className="h-3.5 w-3.5 shrink-0 text-[var(--muted)]" />
                                    <span className="truncate">{p.name}</span>
                                  </span>
                                  {selected && <Check className="h-3.5 w-3.5 shrink-0 text-[var(--accent)]" />}
                                </button>
                              )
                            })}
                          </div>
                        </div>
                      )}
                    </div>
                  )}

                  {/* Chat / Plan segmented pill */}
                  <div
                    role="group"
                    aria-label="Assistant mode"
                    className="inline-flex items-center rounded-full bg-white/[0.06] p-0.5"
                  >
                    {[
                      { id: 'chat', label: 'Chat' },
                      { id: 'plan', label: 'Plan' },
                    ].map((tab) => {
                      const active = composerMode === tab.id
                      return (
                        <button
                          key={tab.id}
                          type="button"
                          onClick={() => setComposerMode(tab.id)}
                          aria-pressed={active}
                          className={`rounded-full px-3.5 py-1 text-[13px] font-medium transition ${
                            active
                              ? 'bg-white/[0.16] text-[var(--surface-contrast-text)] shadow-sm'
                              : 'text-[var(--muted)] hover:text-[var(--surface-contrast-text)]'
                          }`}
                        >
                          {tab.label}
                        </button>
                      )
                    })}
                  </div>

                  {activeProjectName && (
                    <span className="hidden max-w-[140px] truncate rounded-full px-2 py-0.5 text-[11px] text-[var(--muted)] sm:inline-block">
                      {activeProjectName}
                    </span>
                  )}
                </div>

                {/* Right controls: Model/Effort selector, Mic, Voice/Send */}
                <div className="relative flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => {
                      setModelMenuOpen((v) => !v)
                      setPlusMenuOpen(false)
                    }}
                    aria-expanded={modelMenuOpen}
                    aria-haspopup="menu"
                    className="inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[13px] transition hover:bg-white/10"
                  >
                    <span className="font-medium text-[var(--surface-contrast-text)]">{activeModel.name}</span>
                    <span className="text-[var(--muted)]">{effort}</span>
                  </button>

                  {modelMenuOpen && (
                    <div
                      role="menu"
                      className="absolute bottom-[calc(100%+12px)] right-0 z-40 w-60 rounded-2xl border border-[var(--border)]/18 bg-[var(--surface-contrast)] p-2 text-[var(--surface-contrast-text)] shadow-[0_18px_40px_rgba(0,0,0,0.45)]"
                    >
                      <p className="px-2.5 py-1 text-[10px] font-semibold uppercase tracking-[0.12em] text-[var(--muted)]">
                        Model
                      </p>
                      <div className="space-y-0.5">
                        {MODEL_OPTIONS.map((option) => {
                          const selected = option.id === selectedModel
                          return (
                            <button
                              key={option.id}
                              type="button"
                              role="menuitemradio"
                              aria-checked={selected}
                              onClick={() => setSelectedModel(option.id)}
                              className={`flex w-full items-start justify-between gap-2 rounded-xl px-2.5 py-2 text-left transition ${
                                selected ? 'bg-white/12' : 'hover:bg-white/8'
                              }`}
                            >
                              <div>
                                <p className="text-xs font-semibold">{option.name}</p>
                                <p className="text-[11px] text-[var(--muted)]">{option.detail}</p>
                              </div>
                              {selected && <Check className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[var(--accent)]" />}
                            </button>
                          )
                        })}
                      </div>

                      <div className="mt-2 border-t border-white/10 pt-2">
                        <p className="px-2.5 pb-1.5 text-[10px] font-semibold uppercase tracking-[0.12em] text-[var(--muted)]">
                          Reasoning
                        </p>
                        <div className="grid grid-cols-3 gap-1 rounded-xl bg-white/[0.06] p-1">
                          {EFFORT_OPTIONS.map((level) => {
                            const active = effort === level
                            return (
                              <button
                                key={level}
                                type="button"
                                onClick={() => setEffort(level)}
                                className={`rounded-lg py-1 text-[11px] font-medium transition ${
                                  active
                                    ? 'bg-white/[0.16] text-[var(--surface-contrast-text)]'
                                    : 'text-[var(--muted)] hover:text-[var(--surface-contrast-text)]'
                                }`}
                              >
                                {level}
                              </button>
                            )
                          })}
                        </div>
                      </div>
                    </div>
                  )}

                  <button
                    type="button"
                    onClick={() => setVoiceActive((v) => !v)}
                    aria-label={voiceActive ? 'Stop voice input' : 'Voice input'}
                    aria-pressed={voiceActive}
                    title={voiceActive ? 'Voice input active (preview)' : 'Voice input (preview)'}
                    className={`grid h-8 w-8 place-items-center rounded-full transition ${
                      voiceActive
                        ? 'bg-[var(--accent)] text-[var(--accent-soft-text)]'
                        : 'text-[var(--surface-contrast-text)]/80 hover:bg-white/10 hover:text-[var(--surface-contrast-text)]'
                    }`}
                  >
                    <Mic className="h-[17px] w-[17px]" strokeWidth={1.9} />
                  </button>

                  {input.trim() ? (
                    <button
                      type="submit"
                      disabled={submitting}
                      aria-label="Send message"
                      className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-[var(--accent)] text-[var(--accent-soft-text)] transition hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-55"
                    >
                      <Send className="h-3.5 w-3.5" />
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => startSession()}
                      aria-label="Start focus session"
                      title="Start focus session"
                      className="grid h-8 w-8 shrink-0 place-items-center rounded-full text-[var(--surface-contrast-text)]/80 transition hover:bg-white/10 hover:text-[var(--surface-contrast-text)]"
                    >
                      <AudioLines className="h-[17px] w-[17px]" strokeWidth={1.9} />
                    </button>
                  )}
                </div>
              </div>
            </form>

            <p className="mt-2.5 text-center text-[12px] text-[var(--muted)]">
              Proposal-first: you approve every change.
            </p>
          </div>
        </div>
      </div>
    </SurgeShell>
  )
}
