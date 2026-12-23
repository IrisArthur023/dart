import { useState } from 'react'
import { RotateCw, Sparkles, Check } from 'lucide-react'

export function FlashcardReview({ card, count, onRate }) {
  const [flipped, setFlipped] = useState(false)

  if (!card) {
    return (
      <section className="card-3d rounded-2xl p-6">
        <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-[var(--accent-text)]">Spaced review</p>
        <h2 className="mt-1.5 text-xl font-semibold text-white">Review queue clear</h2>
        <p className="mt-2 text-sm text-zinc-400">Add a card or generate cards from your notes to keep practicing.</p>
      </section>
    )
  }

  return (
    <section className="card-3d rounded-2xl p-6">
      <div className="flex items-center justify-between">
        <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-[var(--accent-text)]">
          Spaced review · {count} ready
        </p>
        <span className="rounded-full border border-white/10 bg-white/5 px-2.5 py-0.5 text-[11px] text-zinc-300">
          {card.deck || 'General'}
        </span>
      </div>
      <h2 className="mt-1.5 text-xl font-semibold text-white">A moment to remember</h2>

      <button
        type="button"
        onClick={() => setFlipped((v) => !v)}
        aria-label={flipped ? 'Show prompt' : 'Reveal answer'}
        className="mt-4 grid min-h-[180px] w-full place-content-center gap-3 rounded-2xl border border-[var(--accent)]/40 bg-gradient-to-br from-[var(--accent)]/20 via-[var(--surface-raised)] to-[var(--sidebar)] p-6 text-center shadow-[inset_0_1px_0_color-mix(in_srgb,var(--text)_10%,transparent)] transition hover:border-[var(--accent)]/70"
      >
        <span className="text-lg font-semibold leading-snug text-white sm:text-xl">
          {flipped ? card.back : card.front}
        </span>
        <small className="inline-flex items-center justify-center gap-1.5 text-xs text-zinc-400">
          <RotateCw className="h-3 w-3" />
          {flipped ? 'Answer · click to flip back' : 'Prompt · click to reveal answer'}
        </small>
      </button>

      {flipped && (
        <div className="mt-4 grid grid-cols-4 gap-2" aria-label="Rate how well you remembered">
          {[
            { label: 'Again', tone: 'hover:border-rose-400/50 hover:text-rose-200' },
            { label: 'Hard', tone: 'hover:border-amber-400/50 hover:text-amber-200' },
            { label: 'Good', tone: 'hover:border-sky-400/50 hover:text-sky-200' },
            { label: 'Easy', tone: 'hover:border-emerald-400/50 hover:text-emerald-200' },
          ].map(({ label, tone }, rating) => (
            <button
              key={label}
              type="button"
              onClick={() => { onRate(card.id, rating); setFlipped(false) }}
              className={`btn-glass rounded-xl py-2 text-xs font-semibold ${tone}`}
            >
              {label}
            </button>
          ))}
        </div>
      )}
    </section>
  )
}

export function FlashcardForm({ onAdd }) {
  const [front, setFront] = useState('')
  const [back, setBack] = useState('')
  const [deck, setDeck] = useState('General')

  return (
    <section className="card-3d rounded-2xl p-6">
      <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-[var(--accent-text)]">Build your deck</p>
      <h2 className="mt-1.5 text-xl font-semibold text-white">Make a flashcard</h2>
      <form
        className="mt-4 grid gap-3"
        onSubmit={(event) => {
          event.preventDefault()
          onAdd(front.trim(), back.trim(), deck.trim() || 'General')
          setFront('')
          setBack('')
        }}
      >
        <label className="grid gap-1 text-xs text-zinc-300">
          Deck
          <input value={deck} onChange={(e) => setDeck(e.target.value)} maxLength={40} className="input-recessed rounded-xl px-3 py-2 text-sm" />
        </label>
        <label className="grid gap-1 text-xs text-zinc-300">
          Prompt
          <input value={front} onChange={(e) => setFront(e.target.value)} required maxLength={300} placeholder="Question or key concept" className="input-recessed rounded-xl px-3 py-2 text-sm" />
        </label>
        <label className="grid gap-1 text-xs text-zinc-300">
          Answer
          <textarea value={back} onChange={(e) => setBack(e.target.value)} required rows={3} maxLength={1000} placeholder="Clear, concise explanation" className="input-recessed rounded-xl px-3 py-2 text-sm" />
        </label>
        <button className="btn-3d rounded-xl px-4 py-2.5 text-sm font-bold" type="submit">Add card</button>
      </form>
    </section>
  )
}

export function GenerateFromNotesCard({ onGenerate }) {
  const [notes, setNotes] = useState('')
  const [busy, setBusy] = useState(false)

  return (
    <section className="card-3d rounded-2xl p-6">
      <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-[var(--accent-text)]">AI card generator</p>
      <h2 className="mt-1.5 text-xl font-semibold text-white">Generate cards from notes</h2>
      <p className="mt-1 text-xs text-zinc-400">Paste study notes to extract active-recall flashcards (`/api/v1/study/flashcards/generate`).</p>
      <form
        className="mt-4 grid gap-3"
        onSubmit={async (e) => {
          e.preventDefault()
          if (!notes.trim()) return
          setBusy(true)
          try {
            await onGenerate(notes)
            setNotes('')
          } finally {
            setBusy(false)
          }
        }}
      >
        <textarea
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
          rows={4}
          required
          placeholder="Paste bullet points or lecture sentences separated by periods or new lines…"
          className="input-recessed rounded-xl px-3 py-2 text-sm"
        />
        <button type="submit" disabled={busy} className="btn-3d inline-flex items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-sm font-bold disabled:opacity-50">
          <Sparkles className="h-4 w-4" />
          <span>{busy ? 'Generating…' : 'Generate flashcards'}</span>
        </button>
      </form>
    </section>
  )
}

export function RecallQuiz({ card, onReveal }) {
  const [answer, setAnswer] = useState('')
  const [message, setMessage] = useState('')

  return (
    <section className="card-3d rounded-2xl p-6">
      <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-[var(--accent-text)]">Self-test</p>
      <h2 className="mt-1.5 text-xl font-semibold text-white">Recall without looking</h2>
      {card ? (
        <form
          className="mt-4 grid gap-3"
          onSubmit={(event) => {
            event.preventDefault()
            const exact = answer.trim().toLowerCase() === card.back.trim().toLowerCase()
            setMessage(exact ? 'That matches the answer!' : 'Good attempt — compare your response with the revealed answer.')
          }}
        >
          <p className="rounded-xl border-l-2 border-[var(--accent)] bg-[var(--sidebar)]/70 px-3.5 py-2.5 text-sm font-medium text-[var(--text)]">
            {card.front}
          </p>
          <label className="grid gap-1 text-xs text-zinc-300">
            Your answer
            <input value={answer} onChange={(e) => { setAnswer(e.target.value); setMessage('') }} className="input-recessed rounded-xl px-3 py-2 text-sm" />
          </label>
          <div className="flex items-center gap-2">
            <button className="btn-glass flex-1 rounded-xl py-2 text-xs font-semibold" type="submit">Check answer</button>
            <button className="btn-glass flex-1 rounded-xl py-2 text-xs font-semibold text-[var(--accent-text)]" type="button" onClick={onReveal}>Reveal answer</button>
          </div>
          {message && (
            <p role="status" className="inline-flex items-center gap-1.5 text-xs text-[var(--accent-text)]">
              <Check className="h-3.5 w-3.5" /> {message}
            </p>
          )}
        </form>
      ) : (
        <p className="mt-3 text-sm text-zinc-400">Add cards to make a recall quiz from your own notes.</p>
      )}
    </section>
  )
}

export function TeachBackForm({ onSave }) {
  const [topic, setTopic] = useState('')
  const [body, setBody] = useState('')

  return (
    <section className="card-3d rounded-2xl p-6">
      <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-[var(--accent-text)]">Teach it back</p>
      <h2 className="mt-1.5 text-xl font-semibold text-white">Explain it in your own words</h2>
      <form
        className="mt-4 grid gap-3"
        onSubmit={(event) => {
          event.preventDefault()
          onSave(topic.trim(), body.trim())
          setTopic('')
          setBody('')
        }}
      >
        <label className="grid gap-1 text-xs text-zinc-300">
          Topic
          <input value={topic} onChange={(e) => setTopic(e.target.value)} placeholder="What did you study?" maxLength={120} className="input-recessed rounded-xl px-3 py-2 text-sm" />
        </label>
        <label className="grid gap-1 text-xs text-zinc-300">
          Your explanation
          <textarea value={body} onChange={(e) => setBody(e.target.value)} rows={4} required maxLength={2000} placeholder="Explain it as if you were talking to a friend…" className="input-recessed rounded-xl px-3 py-2 text-sm" />
        </label>
        <button className="btn-3d rounded-xl px-4 py-2.5 text-sm font-bold" type="submit">Save reflection</button>
      </form>
    </section>
  )
}
