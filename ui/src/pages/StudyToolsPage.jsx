import { useCallback, useEffect, useMemo, useState } from 'react'
import { Timer } from 'lucide-react'
import SurgeShell from '../components/SurgeShell'
import { FlashcardForm, FlashcardReview, GenerateFromNotesCard, RecallQuiz, TeachBackForm } from '../components/StudyToolCards'
import McpConnectorsDemo from '../components/McpConnectorsDemo'
import { addFlashcard, listFlashcards, listStudyNotes, reviewFlashcard, saveTeachBack } from '../api/study'
import { api } from '../api/endpoints'
import { getAccount } from '../api/auth'

const readyNow = (card) => !card.nextReviewAt || new Date(card.nextReviewAt) <= new Date()

const SUBNAV = [
  { key: 'hub', label: 'Study hub', href: '/study' },
  { key: 'review', label: 'Review', href: '/study/review' },
  { key: 'recall', label: 'Recall', href: '/study/recall' },
  { key: 'teach-back', label: 'Teach back', href: '/study/teach-back' },
]

export default function StudyToolsPage({ route }) {
  const [cards, setCards] = useState([])
  const [notes, setNotes] = useState([])
  const [deckFilter, setDeckFilter] = useState('All')
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(true)

  const load = useCallback(async () => {
    setLoading(true)
    try {
      const [nextCards, nextNotes] = await Promise.all([listFlashcards(), listStudyNotes()])
      setCards(nextCards)
      setNotes(nextNotes)
      setError('')
    } catch (requestError) {
      setError(requestError.message || 'Could not load your study tools.')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    load()
  }, [load])

  const decks = useMemo(() => ['All', ...new Set(cards.map((c) => c.deck || 'General'))], [cards])
  const filteredCards = useMemo(
    () => (deckFilter === 'All' ? cards : cards.filter((c) => (c.deck || 'General') === deckFilter)),
    [cards, deckFilter],
  )
  const readyCards = useMemo(() => filteredCards.filter(readyNow), [filteredCards])
  const activeCard = readyCards[0] || filteredCards[0] || null

  const add = async (front, back, deck) => {
    try {
      await addFlashcard(front, back, deck)
      setMessage('Flashcard added to your review queue.')
      await load()
    } catch (err) {
      setError(err.message || 'Could not add that card.')
    }
  }

  const rate = async (id, rating) => {
    try {
      await reviewFlashcard(id, rating)
      setMessage('Review saved. Keep going at your own pace.')
      await load()
    } catch (err) {
      setError(err.message || 'Could not save the review.')
    }
  }

  const save = async (topic, body) => {
    try {
      await saveTeachBack(topic || 'Study reflection', body)
      setMessage('Your explanation is saved below.')
      setError('')
      await load()
    } catch (err) {
      setError(err.message || 'Could not save your reflection.')
    }
  }

  const generate = async (notesText) => {
    try {
      const res = await api.study.generateFromNotes(notesText)
      setMessage(`Generated ${res.created} flashcard(s) from your notes.`)
      setError('')
      await load()
    } catch (err) {
      setError(err.message || 'Could not generate flashcards.')
    }
  }

  const tool = route.tool || 'hub'
  const showReview = tool === 'hub' || tool === 'review'
  const showRecall = tool === 'hub' || tool === 'recall'
  const showForm = tool === 'hub' || tool === 'review'
  const showTeachBack = tool === 'hub' || tool === 'teach-back'

  return (
    <SurgeShell route={route} account={getAccount()}>
      <section className="space-y-6" aria-labelledby="study-heading">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.14em] text-[var(--accent-text)]">Study tools</p>
            <h1 id="study-heading" className="mt-1 text-3xl font-bold tracking-tight text-[var(--text)]">Learn, one idea at a time.</h1>
            <p className="mt-1 text-sm text-[var(--muted)]">Spaced reviews, active recall, AI card generation, and Feynman teach-back reflections.</p>
          </div>
          <a href="#/assistant" className="btn-3d inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-sm font-bold no-underline">
            <Timer className="h-4 w-4" />
            <span>AI study session</span>
          </a>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 pb-3">
          <div className="flex flex-wrap gap-1.5">
            {SUBNAV.map((item) => (
              <a
                key={item.key}
                href={`#${item.href}`}
                className={`rounded-xl px-3.5 py-1.5 text-xs font-semibold no-underline ${tool === item.key ? 'btn-3d' : 'btn-glass'}`}
              >
                {item.label}
              </a>
            ))}
          </div>
          <div className="flex flex-wrap items-center gap-1.5">
            {decks.map((d) => (
              <button
                key={d}
                type="button"
                onClick={() => setDeckFilter(d)}
                className={`rounded-full border px-2.5 py-1 text-[11px] font-medium transition ${
                  deckFilter === d
                    ? 'border-[var(--accent)]/60 bg-[var(--accent)]/25 text-[var(--text)]'
                    : 'border-[var(--border)]/20 bg-[var(--surface)] text-[var(--muted)] hover:text-[var(--text)]'
                }`}
              >
                {d}
              </button>
            ))}
          </div>
        </div>

        {error && <p className="rounded-xl border border-rose-500/40 bg-rose-500/15 px-4 py-2.5 text-xs text-rose-200" role="alert">{error}</p>}
        {message && <p className="rounded-xl border border-[var(--accent)]/40 bg-[var(--accent)]/20 px-4 py-2.5 text-xs text-[var(--text)]" role="status">{message}</p>}

        {loading ? (
          <p className="text-sm text-zinc-400" role="status">Loading your study tools…</p>
        ) : (
          <div className="space-y-6">
            <div className="grid gap-5 lg:grid-cols-2">
              {showReview && <FlashcardReview card={activeCard} count={readyCards.length} onRate={rate} />}
              {showForm && <FlashcardForm onAdd={add} />}
              {showRecall && <RecallQuiz card={activeCard} onReveal={() => setMessage(activeCard ? `Answer: ${activeCard.back}` : 'Add a flashcard to start recall practice.')} />}
              {showTeachBack && <TeachBackForm onSave={save} />}
              {tool === 'hub' && <GenerateFromNotesCard onGenerate={generate} />}
              {showTeachBack && notes.length > 0 && (
                <section className="card-3d rounded-2xl p-6">
                  <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-[var(--accent-text)]">Saved reflections</p>
                  <h2 className="mt-1.5 text-xl font-semibold text-white">Recent teach-backs</h2>
                  <ul className="mt-4 space-y-3">
                    {notes.slice(0, 5).map((note) => (
                      <li key={note.id} className="rounded-xl border border-white/10 bg-black/25 p-3.5">
                        <p className="text-sm font-semibold text-white">{note.topic}</p>
                        <p className="mt-1 text-xs leading-relaxed text-zinc-400">{note.body}</p>
                      </li>
                    ))}
                  </ul>
                </section>
              )}
            </div>

            {tool === 'hub' && <McpConnectorsDemo />}
          </div>
        )}
      </section>
    </SurgeShell>
  )
}
