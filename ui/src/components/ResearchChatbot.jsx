import { useState } from 'react'
import { Bot, Send, Sparkles, X } from 'lucide-react'

function ResearchCharacter() {
  return (
    <svg viewBox="0 0 200 200" width="200" height="200" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
      <defs>
        <radialGradient id="sphereGrad" cx="40%" cy="40%" r="65%" fx="35%" fy="35%">
          <stop offset="0%" stopColor="#1e7bff" />
          <stop offset="55%" stopColor="#3895ff" />
          <stop offset="88%" stopColor="#6bb5ff" />
          <stop offset="100%" stopColor="#8ac7ff" />
        </radialGradient>
        <style>{`
          .character { transform-origin: 100px 100px; animation: bodyGesture 10s ease-in-out infinite; }
          .face { transform-origin: 125px 80px; animation: faceGesture 10s ease-in-out infinite; }
          .eye-left { transform-origin: 104px 66px; animation: blinkLeft 10s ease-in-out infinite; }
          .eye-right { transform-origin: 150px 61px; animation: blinkRight 10s ease-in-out infinite; }
          .mouth-smile { animation: smileState 10s ease-in-out infinite; }
          .mouth-talk { transform-origin: 128px 104px; animation: talkState 10s ease-in-out infinite; }
          @keyframes bodyGesture {
            0%, 100% { transform: translateY(0) scale(1); }
            15% { transform: translateY(-4px) scale(.99, 1.01); }
            30% { transform: translateY(3px) scale(1.02, .98); }
            45% { transform: translateY(-6px) scale(.98, 1.02); }
            60% { transform: translateY(0) scale(1); }
            75% { transform: translateY(-3px) rotate(3deg); }
            90% { transform: translateY(0) rotate(0); }
          }
          @keyframes faceGesture {
            0%, 100% { transform: rotate(-7deg) translate(0, 0); }
            25% { transform: rotate(-3deg) translate(3px, -2px); }
            50% { transform: rotate(-10deg) translate(-2px, 1px); }
            75% { transform: rotate(-4deg) translate(2px, -3px); }
          }
          @keyframes blinkLeft {
            0%, 12%, 16%, 55%, 59%, 100% { transform: scaleY(1); }
            14%, 57% { transform: scaleY(.08); }
          }
          @keyframes blinkRight {
            0%, 12%, 16%, 55%, 59%, 70%, 86%, 100% { transform: scaleY(1); }
            14%, 57% { transform: scaleY(.08); }
            74%, 82% { transform: scaleY(.1); }
          }
          @keyframes smileState {
            0%, 33%, 66%, 100% { opacity: 1; }
            35%, 64% { opacity: 0; }
          }
          @keyframes talkState {
            0%, 33%, 66%, 100% { opacity: 0; transform: scaleY(.2); }
            35% { opacity: 1; transform: scaleY(.8); }
            40% { opacity: 1; transform: scaleY(.3); }
            45% { opacity: 1; transform: scaleY(1.1); }
            50% { opacity: 1; transform: scaleY(.4); }
            55% { opacity: 1; transform: scaleY(1); }
            60% { opacity: 1; transform: scaleY(.3); }
            64% { opacity: 0; transform: scaleY(.2); }
          }
          @media (prefers-reduced-motion: reduce) {
            .character, .face, .eye-left, .eye-right, .mouth-smile, .mouth-talk { animation: none; }
          }
        `}</style>
      </defs>

      <g className="character">
        <circle cx="100" cy="100" r="92" fill="url(#sphereGrad)" />
        <g className="face">
          <rect className="eye-left" x="92" y="43" width="24" height="46" rx="12" fill="#ffffff" />
          <rect className="eye-right" x="138" y="38" width="24" height="46" rx="12" fill="#ffffff" />
          <path className="mouth-smile" d="M 114 102 Q 128 115 142 100" fill="none" stroke="#ffffff" strokeWidth="6.5" strokeLinecap="round" />
          <rect className="mouth-talk" x="116" y="96" width="24" height="18" rx="9" fill="#ffffff" />
        </g>
      </g>
    </svg>
  )
}

const MODE_CONFIG = {
  research: {
    title: 'Research assistant',
    subtitle: 'Interactive study guide',
    greeting: 'Hi! I can help you explore this research library, compare papers, or refine a question.',
    placeholder: 'Ask about your research…',
    suggestions: [
      'Summarize my search results',
      'Compare these papers',
      'Suggest a research question',
    ],
  },
  assistant: {
    title: 'Planning assistant',
    subtitle: 'Proposal & focus guide',
    greeting: 'Hi! Tell me what you want to plan or focus on, and I can help structure your next steps.',
    placeholder: 'Ask about planning or focus…',
    suggestions: [
      'Break down my project',
      'Review pending proposals',
      'Suggest a focus goal',
    ],
  },
}

function buildResearchReply(message, papers, query) {
  const lower = message.toLowerCase()
  if (papers.length === 0) {
    return 'Try clearing or broadening your search query first so I have papers in view to analyze.'
  }
  if (lower.includes('summarize')) {
    const titles = papers.slice(0, 3).map((p) => `"${p.title}" (${p.year})`).join(', ')
    return `You currently have ${papers.length} paper(s)${query ? ` matching "${query}"` : ''}: ${titles}. ${papers[0].summary}`
  }
  if (lower.includes('compare')) {
    if (papers.length < 2) {
      return `There is 1 paper in view ("${papers[0].title}"). Clear the filter or search broadly to compare multiple studies.`
    }
    return `"${papers[0].title}" focuses on ${papers[0].tags.join(', ')}, while "${papers[1].title}" explores ${papers[1].tags.join(', ')}. Consider bridging their methods around ${papers[0].tags[0] || 'your core variable'}.`
  }
  if (lower.includes('question')) {
    const top = papers[0]
    return `Based on "${top.title}", a focused research question could be: "How do variations in ${top.tags[0] || 'key conditions'} influence measurable outcomes across ${top.tags[1] || 'study contexts'}?"`
  }
  return `Looking at "${papers[0].title}" (${papers[0].venue}, ${papers[0].year}): ${papers[0].summary} You can ask me to summarize, compare papers, or draft a research question.`
}

function buildAssistantReply(message, projects, proposals) {
  const lower = message.toLowerCase()
  const activeProject = projects[0]
  const pending = proposals.filter((p) => p.status !== 'accepted')

  if (lower.includes('pending') || lower.includes('proposal')) {
    if (proposals.length === 0) {
      return 'You have no draft proposals yet. Enter a goal in the planner on the left to generate one.'
    }
    return `You have ${pending.length} pending proposal(s) out of ${proposals.length} total. Review the tasks on the left and click "Accept & add tasks" when ready.`
  }
  if (lower.includes('focus') || lower.includes('goal')) {
    return activeProject
      ? `Try starting a guided session around "${activeProject.name}" — for example: "Complete the next milestone step for ${activeProject.name}".`
      : 'Pick one concrete deliverable you can finish in a single focused block and enter it as your session goal.'
  }
  if (activeProject) {
    return `For "${activeProject.name}" (due ${activeProject.due || 'soon'}), try typing a goal like "Break down ${activeProject.name} into weekly milestones" in the planner to draft tasks before committing them.`
  }
  return 'Describe your goal in the planning form on the left to create a draft proposal — nothing changes in your workspace until you accept.'
}

export default function ResearchChatbot({
  mode = 'research',
  papers = [],
  query = '',
  projects = [],
  proposals = [],
}) {
  const cfg = MODE_CONFIG[mode] || MODE_CONFIG.research
  const [open, setOpen] = useState(true)
  const [input, setInput] = useState('')
  const [messages, setMessages] = useState([
    { role: 'assistant', text: cfg.greeting },
  ])

  const sendMessage = (text) => {
    const message = text.trim()
    if (!message) return

    const reply = mode === 'assistant'
      ? buildAssistantReply(message, projects, proposals)
      : buildResearchReply(message, papers, query)

    setMessages((current) => [
      ...current,
      { role: 'user', text: message },
      { role: 'assistant', text: reply },
    ])
    setInput('')
  }

  if (!open) {
    return (
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="btn-3d fixed bottom-5 right-5 z-40 flex items-center gap-2 rounded-full px-4 py-3 text-sm font-semibold shadow-2xl"
        aria-label={`Open ${cfg.title.toLowerCase()}`}
      >
        <Bot className="h-5 w-5" />
        <span>{cfg.title}</span>
      </button>
    )
  }

  return (
    <aside
      aria-label={cfg.title}
      className="card-3d flex h-[min(640px,calc(100vh-8rem))] w-full flex-col overflow-hidden rounded-3xl lg:sticky lg:top-20"
    >
      <header className="flex items-center justify-between border-b border-[var(--border)]/18 bg-[var(--sidebar)] px-4 py-3">
        <div className="flex items-center gap-2.5">
          <span className="grid h-8 w-8 place-items-center rounded-xl border border-[var(--accent)]/40 bg-[var(--accent)]/20 text-[var(--accent-text)]">
            <Sparkles className="h-4 w-4" />
          </span>
          <div>
            <h2 className="text-sm font-semibold text-[var(--text)]">{cfg.title}</h2>
            <p className="text-[11px] text-[var(--muted)]">{cfg.subtitle}</p>
          </div>
        </div>
        <button
          type="button"
          onClick={() => setOpen(false)}
          className="grid h-8 w-8 place-items-center rounded-full text-[var(--muted)] transition hover:bg-[var(--surface)] hover:text-[var(--text)]"
          aria-label={`Minimize ${cfg.title.toLowerCase()}`}
          title="Minimize"
        >
          <X className="h-4 w-4" />
        </button>
      </header>

      <div className="grid min-h-0 flex-1 grid-rows-[176px_1fr]">
        <div className="flex items-center justify-center border-b border-[var(--border)]/15 bg-gradient-to-b from-[#1e7bff]/12 via-[var(--sidebar)]/40 to-transparent">
          <div className="h-[164px] w-[164px]">
            <ResearchCharacter />
          </div>
        </div>

        <div className="flex min-h-0 flex-col">
          <div className="flex-1 space-y-3 overflow-y-auto p-4" aria-live="polite">
            {messages.map((message, index) => (
              <div
                key={`${message.role}-${index}`}
                className={`max-w-[88%] rounded-2xl px-3.5 py-2.5 text-sm leading-relaxed ${
                  message.role === 'user'
                    ? 'ml-auto bg-[var(--accent)] text-[var(--accent-soft-text)]'
                    : 'border border-[var(--border)]/15 bg-[var(--sidebar)] text-[var(--text)]'
                }`}
              >
                {message.text}
              </div>
            ))}
          </div>

          <div className="border-t border-[var(--border)]/18 bg-[var(--sidebar)]/70 p-3">
            <div className="mb-2.5 flex flex-wrap gap-1.5">
              {cfg.suggestions.map((suggestion) => (
                <button
                  key={suggestion}
                  type="button"
                  onClick={() => sendMessage(suggestion)}
                  className="btn-glass rounded-full px-2.5 py-1 text-[11px] text-[var(--muted)] hover:text-[var(--text)]"
                >
                  {suggestion}
                </button>
              ))}
            </div>
            <form
              onSubmit={(event) => {
                event.preventDefault()
                sendMessage(input)
              }}
              className="flex gap-2"
            >
              <label htmlFor={`chat-message-${mode}`} className="sr-only">Message {cfg.title.toLowerCase()}</label>
              <input
                id={`chat-message-${mode}`}
                value={input}
                onChange={(event) => setInput(event.target.value)}
                placeholder={cfg.placeholder}
                className="input-recessed min-w-0 flex-1 rounded-xl px-3 py-2 text-sm"
              />
              <button
                type="submit"
                disabled={!input.trim()}
                className="btn-3d grid h-10 w-10 shrink-0 place-items-center rounded-xl disabled:cursor-not-allowed disabled:opacity-40"
                aria-label="Send message"
              >
                <Send className="h-4 w-4" />
              </button>
            </form>
          </div>
        </div>
      </div>
    </aside>
  )
}
